"""Initialize the embedded Postgres once, then run it under Supervisor."""

import glob
import os
import subprocess
import tempfile
from pathlib import Path

from api.config import settings


def main() -> None:
    if settings.POSTGRES_HOST not in {"localhost", "127.0.0.1"}:
        raise RuntimeError("Embedded Postgres requires POSTGRES_HOST=127.0.0.1")
    pg_bin = Path(max(glob.glob("/usr/lib/postgresql/*/bin/postgres"))).parent
    pg_data = Path(os.environ.get("PGDATA", "/var/lib/postgresql/data"))
    pg_data.mkdir(parents=True, exist_ok=True)
    subprocess.run(["chown", "postgres:postgres", str(pg_data)], check=True)
    pg_data.chmod(0o700)
    if not (pg_data / "PG_VERSION").exists():
        with tempfile.NamedTemporaryFile(
            mode="w", prefix="ege-pg-password-"
        ) as password_file:
            password_file.write(settings.POSTGRES_PASSWORD)
            password_file.flush()
            subprocess.run(
                ["chown", "postgres:postgres", password_file.name], check=True
            )
            subprocess.run(
                [
                    "runuser",
                    "-u",
                    "postgres",
                    "--",
                    str(pg_bin / "initdb"),
                    "-D",
                    str(pg_data),
                    "--username",
                    settings.POSTGRES_USER,
                    "--pwfile",
                    password_file.name,
                    "--auth",
                    "scram-sha-256",
                    "--encoding=UTF8",
                    "--locale=C.UTF-8",
                ],
                check=True,
            )
    os.execvp(
        "runuser",
        [
            "runuser",
            "-u",
            "postgres",
            "--",
            str(pg_bin / "postgres"),
            "-D",
            str(pg_data),
            "-h",
            "127.0.0.1",
            "-p",
            str(settings.POSTGRES_PORT),
            "-c",
            "unix_socket_directories=/tmp",
        ],
    )


if __name__ == "__main__":
    main()
