import glob
import os

from api.config import settings


def main() -> None:
    loaders = glob.glob("/opt/redis/ld-musl-*.so.1")
    if not loaders:
        raise RuntimeError("musl loader not found in /opt/redis")

    loader = loaders[0]
    os.execv(
        loader,
        [
            loader,
            "--library-path",
            "/opt/redis",
            "/opt/redis/redis-server",
            "--bind",
            "127.0.0.1",
            "--port",
            str(settings.REDIS_PORT),
            "--requirepass",
            settings.REDIS_PASSWORD,
            "--save",
            "",
            "--appendonly",
            "no",
        ],
    )


if __name__ == "__main__":
    main()
