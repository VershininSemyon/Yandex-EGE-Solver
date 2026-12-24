
import argparse
import asyncio
import re
import sys
from pathlib import Path
from uuid import UUID

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from core.exceptions import InvalidVariantIdError
from core.http import YandexHttpClient
from core.services import YandexVariantSolverService

YANDEX_VARIANT_ID_PATTERN = re.compile(
    r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-"
    r"[0-9a-fA-F]{4}-[0-9a-fA-F]{12}"
)


def normalize_variant_id(value: str) -> str:
    match = YANDEX_VARIANT_ID_PATTERN.search(value)

    if match is None:
        raise InvalidVariantIdError

    return str(UUID(match.group(0)))


async def get_answers(variant_id: str) -> None:
    service = YandexVariantSolverService(client=YandexHttpClient())
    variant = await service.solve(normalize_variant_id(variant_id))

    for task in variant.tasks:
        answers = ", ".join(task.answers) if task.answers else "—"
        print(f"{task.ege_number}: {answers}")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Получить ответы варианта Yandex",
    )
    parser.add_argument(
        "variant_id",
        help="UUID варианта или ссылка на вариант",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()

    try:
        asyncio.run(get_answers(args.variant_id.strip()))
    except InvalidVariantIdError:
        print("Неверный id варианта", file=sys.stderr)
        raise SystemExit(1)


if __name__ == "__main__":
    main()
