import logging

from core.http import (
    KompegeHttpClient,
    ShkolkovoHttpClient,
    YandexHttpClient,
)
from core.models import (
    KompegeVariant,
    ShkolkovoVariant,
    YandexVariant,
)

logger = logging.getLogger(__name__)


class YandexVariantSolverService:
    def __init__(self, client: YandexHttpClient) -> None:
        self._client = client

    async def solve(self, variant_id: str) -> YandexVariant:
        raw = await self._client.get_variant(variant_id)
        variant = YandexVariant.from_raw(raw, variant_id)

        logger.info(
            f"Получен вариант {variant_id}: "
            f"{len(variant.tasks)} заданий"
        )

        return variant


class KompegeVariantSolverService:
    def __init__(self, client: KompegeHttpClient) -> None:
        self._client = client

    async def solve(self, variant_id: str) -> KompegeVariant:
        raw = await self._client.get_variant(variant_id)
        variant = KompegeVariant.from_raw(raw)

        logger.info(
            f"Получен вариант {variant_id}: "
            f"{len(variant.tasks)} заданий"
        )

        return variant


class ShkolkovoService:
    def __init__(self, client: ShkolkovoHttpClient) -> None:
        self._client = client

    async def solve(self, variant_id: str) -> ShkolkovoVariant:
        raw = await self._client.get_variant(variant_id)
        variant = ShkolkovoVariant.from_raw(raw)

        logger.info(
            f"Получен вариант Shkolkovo {variant_id}: "
            f"{len(variant.tasks)} заданий"
        )

        return variant
