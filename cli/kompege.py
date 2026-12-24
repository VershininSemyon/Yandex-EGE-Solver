
import argparse
import asyncio
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from core.exceptions import InvalidVariantIdError
from core.http import KompegeHttpClient
from core.services import KompegeVariantSolverService


async def get_answers(variant_id: str) -> None:
    if not variant_id:
        raise InvalidVariantIdError

    service = KompegeVariantSolverService(client=KompegeHttpClient())
    variant = await service.solve(variant_id)

    for task in variant.tasks:
        print(f"{task.ege_number}: {task.key or '—'}")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Получить ответы варианта Kompege",
    )
    parser.add_argument(
        "variant_id",
        help="ID варианта Kompege",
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
