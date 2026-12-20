import asyncio
import sys

from core.http import YandexHttpClient
from core.services import YandexVariantSolverService
from core.settings import setup_logging


async def main(variant_id: str) -> None:
    setup_logging()

    service = YandexVariantSolverService(client=YandexHttpClient())
    variant = await service.solve(variant_id)

    print(f"Вариант: {variant.variant_id}")
    print()

    for task in variant.tasks:
        answers = ", ".join(task.answers)

        print(
            f"{task.number}. "
            f"{answers or 'Ответ не найден'}"
        )


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(
            "Использование: uv run solve_variant.py <variant_id>"
        )

    asyncio.run(main(sys.argv[1]))
