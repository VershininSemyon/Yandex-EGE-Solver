
from pydantic_settings import (
    BaseSettings,
    PydanticBaseSettingsSource,
    SettingsConfigDict,
)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "/app/backend/.env", "/etc/secrets/.env"),
        case_sensitive=True,
        extra='ignore'
    )

    @classmethod
    def settings_customise_sources(
        cls,
        settings_cls: type[BaseSettings],
        init_settings: PydanticBaseSettingsSource,
        env_settings: PydanticBaseSettingsSource,
        dotenv_settings: PydanticBaseSettingsSource,
        file_secret_settings: PydanticBaseSettingsSource,
    ) -> tuple[PydanticBaseSettingsSource, ...]:
        return (
            init_settings,
            env_settings,
            dotenv_settings,
            file_secret_settings,
        )

    UVICORN_RELOAD: bool = False
    UVICORN_WORKERS_COUNT: int = 4
    CORS_ORIGINS: list[str] = ["http://localhost", "http://127.0.0.1"]

    RATE_LIMIT_REQUESTS_LIMIT: int = 4
    RATE_LIMIT_WINDOW_SECONDS: int = 3600
    RATE_LIMIT_SKIP_PASSWORD: str = ""

    REDIS_HOST: str = "localhost"
    REDIS_PASSWORD: str
    REDIS_PORT: int = 6379

    POSTGRES_DB_NAME: str
    POSTGRES_USER: str
    POSTGRES_PASSWORD: str
    POSTGRES_HOST: str = 'postgres'
    POSTGRES_PORT: int = 5432

    @property
    def database_url(self) -> str:
        return f"postgresql+asyncpg://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}@{self.POSTGRES_HOST}:{self.POSTGRES_PORT}/{self.POSTGRES_DB_NAME}"


    @property
    def redis_url(self) -> str:
        return (
            f"redis://:{self.REDIS_PASSWORD}"
            f"@{self.REDIS_HOST}:{self.REDIS_PORT}/0"
        )


settings = Settings()
