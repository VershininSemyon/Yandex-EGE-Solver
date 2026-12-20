
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "/app/backend/.env", "/etc/secrets/.env"),
        case_sensitive=True,
        extra='ignore'
    )

    UVICORN_RELOAD: bool = False
    UVICORN_WORKERS_COUNT: int = 4
    CORS_ORIGINS: list[str] = ["http://localhost", "http://127.0.0.1"]

    RATE_LIMIT_REQUESTS_LIMIT: int = 1
    RATE_LIMIT_WINDOW_SECONDS: int = 3600

    REDIS_HOST: str = "localhost"
    REDIS_PASSWORD: str
    REDIS_PORT: int = 6379

    @property
    def redis_url(self) -> str:
        return (
            f"redis://:{self.REDIS_PASSWORD}"
            f"@{self.REDIS_HOST}:{self.REDIS_PORT}/0"
        )


settings = Settings()
