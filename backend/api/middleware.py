import hmac
import logging

from fastapi import Request, status
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from api.redis_cache_backend import RedisCacheBackend

logger = logging.getLogger(__name__)


class RateLimitMiddleware(BaseHTTPMiddleware):
    def __init__(
        self,
        app,
        requests_limit: int,
        window_seconds: int,
        excluded_routes: list[str] | None = None,
        skip_password: str = "",
    ):
        super().__init__(app)
        self.cache = RedisCacheBackend()
        self.requests_limit = requests_limit
        self.window_seconds = window_seconds
        self.excluded_routes = excluded_routes or []
        self.skip_password = skip_password.strip()

    async def dispatch(self, request: Request, call_next):
        if any(
            request.url.path.startswith(route)
            for route in self.excluded_routes
        ):
            return await call_next(request)

        if self.skip_password:
            provided_password = request.headers.get(
                "X-Rate-Limit-Skip-Password"
            )
            if provided_password is not None and hmac.compare_digest(
                provided_password.encode("utf-8"),
                self.skip_password.encode("utf-8"),
            ):
                return await call_next(request)

        client_ip = request.headers.get("X-Real-IP", "").strip()
        if not client_ip:
            forwarded_for = request.headers.get("X-Forwarded-For", "")
            client_ip = forwarded_for.split(",")[0].strip()
        if not client_ip:
            client_ip = request.client.host if request.client else "unknown"

        redis_key = f"rate_limit:{client_ip}"

        current_requests = await self.cache.get_value(redis_key)

        if (
            current_requests is not None
            and int(current_requests) >= self.requests_limit
        ):
            seconds_rest = await self.cache.ttl(redis_key)

            return JSONResponse(
                content={
                    "detail": "Слишком много запросов. Попробуйте позже.",
                    "retry_after_seconds": seconds_rest,
                },
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                headers={"Retry-After": str(max(seconds_rest, 0))},
            )

        if current_requests is None:
            await self.cache.set_value(
                redis_key,
                1,
                ttl=self.window_seconds,
            )
        else:
            await self.cache.increment(redis_key)

        response = await call_next(request)
        return response
