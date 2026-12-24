import logging
import re
from contextlib import asynccontextmanager
from uuid import UUID

import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from api.config import settings
from api.middleware import RateLimitMiddleware
from api.redis_manager import redis_manager
from core.exceptions import InvalidVariantIdError
from core.http import KompegeHttpClient, YandexHttpClient
from core.services import (
    KompegeVariantSolverService,
    YandexVariantSolverService,
)

logger = logging.getLogger(__name__)

YANDEX_VARIANT_ID_PATTERN = re.compile(
    r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-"
    r"[0-9a-fA-F]{4}-[0-9a-fA-F]{12}"
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await redis_manager.connect()
    yield
    await redis_manager.disconnect()

app = FastAPI(lifespan=lifespan)

app.add_middleware(
    RateLimitMiddleware,
    requests_limit=settings.RATE_LIMIT_REQUESTS_LIMIT,
    window_seconds=settings.RATE_LIMIT_WINDOW_SECONDS,
    excluded_routes=[
        "/openapi.json",
        "/docs",
        "/redoc",
        "/health"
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
async def get_yandex_variant(variant_id: str):
    try:
        match = YANDEX_VARIANT_ID_PATTERN.search(variant_id)
        if match is None:
            raise InvalidVariantIdError

        normalized_variant_id = str(UUID(match.group(0)))
        service = YandexVariantSolverService(client=YandexHttpClient())

        variant = await service.solve(normalized_variant_id)

        return {
            "variant_id": variant.variant_id,
            "title": variant.title,
            "tasks": [
                {
                    "number": task.number,
                    "answers": list(task.answers),
                }
                for task in variant.tasks
            ],
        }
    except InvalidVariantIdError:
        raise HTTPException(status_code=400, detail="Неверный id варианта")


@app.get("/kompege/variants/{variant_id}")
async def get_kompege_variant(variant_id: str):
    try:
        service = KompegeVariantSolverService(client=KompegeHttpClient())

        variant = await service.solve(str(variant_id))

        return {
            "description": variant.description,
            "tasks": [
                {
                    "number": i,
                    "answers": task.key,
                }
                for i, task in enumerate(variant.tasks, 1)
            ],
        }
    except InvalidVariantIdError:
        raise HTTPException(status_code=400, detail="Неверный id варианта")


if __name__ == "__main__":
    uvicorn.run(
        "app:app",
        reload=settings.UVICORN_RELOAD,
        workers=settings.UVICORN_WORKERS_COUNT
    )
