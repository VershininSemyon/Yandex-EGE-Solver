
import re
from contextlib import asynccontextmanager
from dataclasses import asdict
from uuid import UUID

import uvicorn
from core.exceptions import (
    InvalidVariantIdError,
    KompegeSolveError,
    YandexSolveError,
)
from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware

from api.config import settings
from api.database import engine
from api.dependencies import (
    KompegeServiceDep,
    ShkolkovoServiceDep,
    SolutionServiceDep,
    UserIPDep,
    YandexServiceDep,
)
from api.enums import VariantType
from api.exceptions import SolutionNotFoundError, SolutionOwnershipError
from api.middleware import RateLimitMiddleware
from api.redis_manager import redis_manager
from api.schemas import (
    KompegeSolveRequest,
    YandexSolveRequest,
    SolutionCreateSchema,
    SolutionReadSchema,
    SolutionDetailSchema,
)

YANDEX_VARIANT_ID_PATTERN = re.compile(
    r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-"
    r"[0-9a-fA-F]{4}-[0-9a-fA-F]{12}"
)
YANDEX_SUBJECT_SLUG_PATTERN = re.compile(
    r"/ege/(inf|math-prof|math-base)(?:/|$)"
)
YANDEX_SUBJECT_IDS = {
    "inf": "ac7328ca-dd3d-4bea-8566-9c3177273a57",
    "math-prof": "9c27ab4a-4331-4339-b559-e9696f128357",
    "math-base": "ab703703-a8a5-4fde-bb7d-12ecfb6792ba",
}
SHKOLKOVO_VARIANT_HASH_PATTERN = re.compile(r"[A-Za-z0-9_-]{10,64}")
SHKOLKOVO_SOLVE_VARIANT_PATH_PATTERN = re.compile(
    r"/solve-variant/([A-Za-z0-9_-]+)"
)
KOMPEGE_VARIANT_ID_PATTERN = re.compile(r"\d+")
KOMPEGE_KIM_PARAM_PATTERN = re.compile(r"[?&]kim=(\d+)")


def normalize_yandex_variant_id(variant_id: str) -> str:
    match = YANDEX_VARIANT_ID_PATTERN.search(variant_id)

    if match is None:
        raise InvalidVariantIdError("Неверный id варианта")

    return str(UUID(match.group(0)))


def get_yandex_subject_id(variant_id: str) -> str:
    match = YANDEX_SUBJECT_SLUG_PATTERN.search(variant_id)
    slug = match.group(1) if match else "inf"

    return YANDEX_SUBJECT_IDS[slug]


def normalize_kompege_variant_id(variant_id: str) -> str:
    value = variant_id.strip()
    match = KOMPEGE_KIM_PARAM_PATTERN.search(value)
    candidate = match.group(1) if match else value

    if not KOMPEGE_VARIANT_ID_PATTERN.fullmatch(candidate):
        raise InvalidVariantIdError("Неверный id варианта")

    return candidate


def normalize_shkolkovo_variant_id(variant_id: str) -> str:
    value = variant_id.strip()
    match = SHKOLKOVO_SOLVE_VARIANT_PATH_PATTERN.search(value)
    candidate = match.group(1) if match else value

    if not SHKOLKOVO_VARIANT_HASH_PATTERN.fullmatch(candidate):
        raise InvalidVariantIdError("Неверный id варианта")

    return candidate


@asynccontextmanager
async def lifespan(app: FastAPI):
    await redis_manager.connect()
    try:
        yield
    finally:
        await redis_manager.disconnect()
        await engine.dispose()

app = FastAPI(lifespan=lifespan, root_path="/api")

app.add_middleware(
    RateLimitMiddleware,
    requests_limit=settings.RATE_LIMIT_REQUESTS_LIMIT,
    window_seconds=settings.RATE_LIMIT_WINDOW_SECONDS,
    excluded_routes=[
        "/openapi.json",
        "/docs",
        "/redoc",
        "/health",
        "/solutions"
    ],
    skip_password=settings.RATE_LIMIT_SKIP_PASSWORD.strip(),
)

if settings.CORS_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )



@app.get("/health")
async def health_check() -> dict:
    return {"status": "ok"}


@app.get("/yandex/variants/{variant_id:path}")
async def get_yandex_variant(
    variant_id: str,
    user_ip: UserIPDep,
    solution_service: SolutionServiceDep,
    service: YandexServiceDep,
):
    try:
        normalized_variant_id = normalize_yandex_variant_id(variant_id)

        variant = await service.solve(normalized_variant_id)
        await solution_service.create_solution(
            SolutionCreateSchema(
                variant_id=normalized_variant_id,
                variant_type=VariantType.YANDEX,
                tasks_count=len(variant.tasks),
            ),
            user_ip,
        )

        return {
            "variant_id": variant.variant_id,
            "title": variant.title,
            "tasks": [
                asdict(task)
                for task in variant.tasks
            ],
        }
    except InvalidVariantIdError as error:
        raise HTTPException(status_code=400, detail=str(error))


@app.post("/yandex/variants/{variant_id:path}/solve")
async def solve_yandex_variant(
    variant_id: str,
    request: YandexSolveRequest,
    service: YandexServiceDep,
):
    try:
        normalized_variant_id = normalize_yandex_variant_id(variant_id)
        subject_id = get_yandex_subject_id(variant_id)

        return await service.auto_solve(
            variant_id=normalized_variant_id,
            subject_id=subject_id,
            duration_ms=request.duration_ms,
        )
    except (InvalidVariantIdError, YandexSolveError) as error:
        raise HTTPException(status_code=400, detail=str(error))


@app.get("/kompege/variants/{variant_id:path}")
async def get_kompege_variant(
    variant_id: str,
    user_ip: UserIPDep,
    solution_service: SolutionServiceDep,
    service: KompegeServiceDep,
):
    try:
        normalized_variant_id = normalize_kompege_variant_id(variant_id)

        variant = await service.solve(normalized_variant_id)
        await solution_service.create_solution(
            SolutionCreateSchema(
                variant_id=normalized_variant_id,
                variant_type=VariantType.KOMPEGE,
                tasks_count=len(variant.tasks),
            ),
            user_ip,
        )

        return {
            "description": variant.description,
            "tasks": [
                asdict(task)
                for task in variant.tasks
            ],
        }
    except InvalidVariantIdError as error:
        raise HTTPException(status_code=400, detail=str(error))


@app.post("/kompege/variants/{variant_id:path}/solve")
async def solve_kompege_variant(
    variant_id: str,
    request: KompegeSolveRequest,
    service: KompegeServiceDep,
):
    try:
        normalized_variant_id = normalize_kompege_variant_id(variant_id)

        return await service.auto_solve(
            variant_id=normalized_variant_id,
            duration_ms=request.duration_ms,
        )
    except (InvalidVariantIdError, KompegeSolveError) as error:
        raise HTTPException(status_code=400, detail=str(error))


@app.get("/shkolkovo/variants/{variant_id:path}")
async def get_shkolkovo_variant(
    variant_id: str,
    user_ip: UserIPDep,
    solution_service: SolutionServiceDep,
    service: ShkolkovoServiceDep,
):
    try:
        normalized_variant_id = normalize_shkolkovo_variant_id(variant_id)

        variant = await service.solve(normalized_variant_id)
        await solution_service.create_solution(
            SolutionCreateSchema(
                variant_id=normalized_variant_id,
                variant_type=VariantType.SHKOLKOVO,
                tasks_count=len(variant.tasks),
            ),
            user_ip,
        )

        return {
            "variant_id": variant.variant_id,
            "title": variant.title,
            "tasks": [
                asdict(task)
                for task in variant.tasks
            ],
        }
    except InvalidVariantIdError as error:
        raise HTTPException(status_code=400, detail=str(error))


@app.get("/solutions", response_model=list[SolutionReadSchema])
async def get_solutions(user_ip: UserIPDep, service: SolutionServiceDep):
    return await service.get_user_solutions(user_ip)


@app.post("/solutions", response_model=SolutionReadSchema, status_code=201)
async def create_solution(
    data: SolutionCreateSchema,
    user_ip: UserIPDep,
    service: SolutionServiceDep,
):
    normalizers = {
        VariantType.YANDEX: normalize_yandex_variant_id,
        VariantType.KOMPEGE: normalize_kompege_variant_id,
        VariantType.SHKOLKOVO: normalize_shkolkovo_variant_id,
    }
    try:
        variant_id = normalizers[data.variant_type](data.variant_id)
    except InvalidVariantIdError as error:
        raise HTTPException(status_code=400, detail=str(error))

    return await service.create_solution(
        data.model_copy(update={"variant_id": variant_id}),
        user_ip,
    )


@app.delete("/solutions/{solution_id}", status_code=204)
async def delete_solution(
    solution_id: UUID,
    user_ip: UserIPDep,
    service: SolutionServiceDep,
):
    try:
        await service.delete_solution(solution_id, user_ip)
    except SolutionNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error))
    except SolutionOwnershipError as error:
        raise HTTPException(status_code=403, detail=str(error))

    return Response(status_code=204)


@app.get("/solutions/{solution_id}", response_model=SolutionDetailSchema)
async def get_solution(
    solution_id: UUID,
    user_ip: UserIPDep,
    service: SolutionServiceDep,
    yandex_service: YandexServiceDep,
    kompege_service: KompegeServiceDep,
    shkolkovo_service: ShkolkovoServiceDep,
):
    try:
        solution = await service.get_solution(solution_id, user_ip)
    except SolutionNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error))
    except SolutionOwnershipError as error:
        raise HTTPException(status_code=403, detail=str(error))

    solvers = {
        VariantType.YANDEX: yandex_service,
        VariantType.KOMPEGE: kompege_service,
        VariantType.SHKOLKOVO: shkolkovo_service,
    }
    try:
        variant = await solvers[solution.variant_type].solve(solution.variant_id)
    except InvalidVariantIdError as error:
        raise HTTPException(status_code=404, detail=str(error))

    if solution.variant_type == VariantType.KOMPEGE:
        tasks = {
            "description": variant.description,
            "tasks": [
                asdict(task)
                for task in variant.tasks
            ],
        }
    else:
        tasks = {
            "variant_id": variant.variant_id,
            "title": variant.title,
            "tasks": [
                asdict(task)
                for task in variant.tasks
            ],
        }

    return {
        "variant": solution,
        "tasks": tasks,
    }


if __name__ == "__main__":
    uvicorn.run(
        "app:app",
        reload=settings.UVICORN_RELOAD,
        workers=settings.UVICORN_WORKERS_COUNT
    )
