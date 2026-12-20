from uuid import UUID

import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from api.config import settings
from core.http import KompegeHttpClient, YandexHttpClient
from core.services import (
    KompegeVariantSolverService,
    YandexVariantSolverService,
)

app = FastAPI()

if settings.CORS_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )


@app.get("/yandex/variants/{variant_id}")
async def get_yandex_variant(variant_id: UUID):
    try:
        service = YandexVariantSolverService(client=YandexHttpClient())

        variant = await service.solve(str(variant_id))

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
    except Exception:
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
    except Exception:
        raise HTTPException(status_code=400, detail="Неверный id варианта")


if __name__ == "__main__":
    uvicorn.run(
        "app:app",
        reload=settings.UVICORN_RELOAD,
        workers=settings.UVICORN_WORKERS_COUNT
    )
