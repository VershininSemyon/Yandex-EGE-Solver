
import argparse
import asyncio
import re
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import aiohttp

from core.exceptions import InvalidVariantIdError
from core.http import ShkolkovoHttpClient
from core.services import ShkolkovoService

SHKOLKOVO_VARIANT_HASH_PATTERN = re.compile(r"[A-Za-z0-9_-]{10,64}")
SHKOLKOVO_SOLVE_VARIANT_PATH_PATTERN = re.compile(
    r"/solve-variant/([A-Za-z0-9_-]+)"
)


def normalize_variant_id(value: str) -> str:
    value = value.strip()
    match = SHKOLKOVO_SOLVE_VARIANT_PATH_PATTERN.search(value)
    candidate = match.group(1) if match else value

    if not SHKOLKOVO_VARIANT_HASH_PATTERN.fullmatch(candidate):
        raise InvalidVariantIdError

    return candidate


async def get_answers(variant_id: str) -> None:
    service = ShkolkovoService(client=ShkolkovoHttpClient())
    variant = await service.solve(normalize_variant_id(variant_id))

    for task in variant.tasks:
        answers = ", ".join(task.answers) if task.answers else "—"
        print(f"{task.ege_number}: {answers}")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Получить ответы варианта Школково",
    )
    parser.add_argument(
        "variant_id",
        help="Хеш варианта или ссылка на вариант Школково",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()

    try:
        asyncio.run(get_answers(args.variant_id.strip()))
    except InvalidVariantIdError:
        print("Неверный id варианта", file=sys.stderr)
        raise SystemExit(1)
    except (aiohttp.ClientError, TimeoutError) as error:
        print(f"Не удалось получить ответы: {error}", file=sys.stderr)
        raise SystemExit(1)


if __name__ == "__main__":
    main()
