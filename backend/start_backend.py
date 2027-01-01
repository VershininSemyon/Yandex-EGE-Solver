"""Wait for Postgres, create the database and migrate before serving API."""

import asyncio
import os
import subprocess
import sys
from pathlib import Path

import asyncpg
from api.config import settings


async def prepare_database() -> None:
    for attempt in range(60):
        try:
            connection = await asyncpg.connect(
                user=settings.POSTGRES_USER,
                password=settings.POSTGRES_PASSWORD,
                host=settings.POSTGRES_HOST,
                port=settings.POSTGRES_PORT,
                database="postgres",
                timeout=3,
            )
            break
        except (OSError, asyncpg.PostgresError):
            if attempt == 59:
                raise
            await asyncio.sleep(1)
    try:
        exists = await connection.fetchval(
            "SELECT 1 FROM pg_database WHERE datname = $1",
            settings.POSTGRES_DB_NAME,
        )
        if not exists:
            name = settings.POSTGRES_DB_NAME.replace('"', '""')
            await connection.execute(f'CREATE DATABASE "{name}"')
    finally:
        await connection.close()


def main() -> None:
    asyncio.run(prepare_database())
    subprocess.run(
        [
            sys.executable,
            "-m",
            "alembic",
            "-c",
            str(Path(__file__).with_name("alembic.ini")),
            "upgrade",
            "head",
        ],
        check=True,
    )
    os.environ.pop("UVICORN_RELOAD", None)
    os.execv(
        sys.executable,
        [
            sys.executable,
            "-m",
            "uvicorn",
            "api.app:app",
            "--host",
            "127.0.0.1",
            "--port",
            "8000",
            "--proxy-headers",
            "--forwarded-allow-ips",
            "127.0.0.1",
        ],
    )


if __name__ == "__main__":
    main()
