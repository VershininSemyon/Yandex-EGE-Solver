
import logging
from abc import ABC, abstractmethod
from typing import Any

import aiohttp

from core.exceptions import InvalidVariantIdError

logger = logging.getLogger(__name__)


class BaseHttpClient(ABC):
    @abstractmethod
    async def _get(
        self,
        url: str,
        headers: dict[str, str],
        query_params: dict[str, Any],
    ) -> dict:
        raise NotImplementedError

    @abstractmethod
    async def _post(
        self,
        url: str,
        headers: dict[str, str],
        query_params: dict[str, Any],
        payload: dict[str, Any] | list[dict[str, Any]],
    ) -> dict:
        raise NotImplementedError


class AiohttpClient(BaseHttpClient):
    async def _get(
        self,
        url: str,
        headers: dict[str, str],
        query_params: dict[str, Any],
    ) -> dict:
        async with aiohttp.ClientSession() as session, session.get(
            url=url,
            headers=headers,
            params=query_params,
        ) as response:
            if response.status == 404:
                raise InvalidVariantIdError
            else:
                response.raise_for_status()

            return await response.json()

    async def _post(
        self,
        url: str,
        headers: dict[str, str],
        query_params: dict[str, Any],
        payload: dict[str, Any] | list[dict[str, Any]],
    ) -> dict:
        async with aiohttp.ClientSession() as session, session.post(
            url=url,
            headers=headers,
            params=query_params,
            json=payload,
        ) as response:
            response.raise_for_status()
            return await response.json()


class YandexHttpClient(AiohttpClient):
    _BASE_URL = "https://education.yandex.ru"
    _CSRF_PATH = "/api/v5/get-csrf-token"
    _GPTTR_PATH = "/api/v5/gpttr"
    _TYPE_GET_VARIANT = "public_get_variant_request_item"
    _USER_AGENT = (
        "Mozilla/5.0 (X11; Ubuntu; Linux x86_64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/152.0.0.0 Safari/537.36"
    )
    _REFERER = "https://education.yandex.ru/ege/inf/tasks"

    def __init__(self) -> None:
        self._csrf: str | None = None

    def _headers(self) -> dict[str, str]:
        return {
            "user-agent": self._USER_AGENT,
            "referer": self._REFERER,
            "origin": self._BASE_URL,
        }

    async def _fetch_csrf(self) -> str:
        data = await self._get(
            url=f"{self._BASE_URL}{self._CSRF_PATH}",
            headers=self._headers(),
            query_params={},
        )
        logger.info("Получен CSRF-токен")
        return data["sk"]

    async def get_variant(self, variant_id: str) -> dict:
        if self._csrf is None:
            self._csrf = await self._fetch_csrf()

        headers = {
            **self._headers(),
            "x-csrf-token": self._csrf,
            "content-type": "application/json",
        }
        payload = [
            {
                "type": self._TYPE_GET_VARIANT,
                "variant_id": variant_id,
            }
        ]

        return await self._post(
            url=f"{self._BASE_URL}{self._GPTTR_PATH}",
            headers=headers,
            query_params={},
            payload=payload,
        )


class KompegeHttpClient(AiohttpClient):
    _BASE_URL = "https://kompege.ru/api/v1/variant/kim"

    async def get_variant(self, variant_id: str) -> dict:
        return await self._get(
            url=f"{self._BASE_URL}/{variant_id}",
            headers={},
            query_params={},
        )
