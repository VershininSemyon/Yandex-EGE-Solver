import logging
from datetime import datetime, timedelta, timezone
from typing import Any

from core.exceptions import KompegeSolveError, YandexSolveError
from core.http import (
    KompegeHttpClient,
    ShkolkovoHttpClient,
    YandexHttpClient,
)
from core.models import (
    KompegeVariant,
    ShkolkovoVariant,
    YandexVariant,
)

logger = logging.getLogger(__name__)


class YandexVariantSolverService:
    _SUPPORTED_ANSWER_TYPES = (
        "text_match",
        "one_of_match",
        "ege_two_inputs_match",
        "table_match",
        "ege_four_inputs_match",
        "truth_table",
        "self_test_result",
    )

    def __init__(self, client: YandexHttpClient) -> None:
        self._client = client

    async def solve(self, variant_id: str) -> YandexVariant:
        raw = await self._client.get_variant(variant_id)
        variant = YandexVariant.from_raw(raw, variant_id)

        logger.info(
            f"Получен вариант {variant_id}: "
            f"{len(variant.tasks)} заданий"
        )

        return variant

    async def auto_solve(
        self,
        variant_id: str,
        subject_id: str,
        duration_ms: int,
    ) -> dict[str, Any]:
        raw = await self._client.get_variant(variant_id)

        return self._build_result_payload(
            raw=raw,
            variant_id=variant_id,
            subject_id=subject_id,
            duration_ms=duration_ms,
        )

    @classmethod
    def _extract_user_attempt(cls, raw_task: dict) -> Any | None:
        markup = raw_task.get("markup") or {}
        answer_controls = markup.get("answer_control_layout") or []

        if not answer_controls:
            return None

        content = answer_controls[0].get("content") or {}
        answer_type = content.get("type")

        if answer_type not in cls._SUPPORTED_ANSWER_TYPES:
            return None

        correct_answers = content.get("correct_answers")

        if correct_answers is None:
            return None

        if answer_type == "ege_two_inputs_match" and isinstance(
            correct_answers,
            list,
        ):
            return correct_answers[0] if correct_answers else None

        return correct_answers

    @staticmethod
    def _format_datetime(value: datetime) -> str:
        return value.astimezone(timezone.utc).isoformat(
            timespec="milliseconds",
        ).replace("+00:00", "Z")

    @classmethod
    def _build_date_range(cls, duration_ms: int) -> tuple[str, str]:
        date_finished = datetime.now(timezone.utc)
        date_started = date_finished - timedelta(milliseconds=duration_ms)

        return (
            cls._format_datetime(date_started),
            cls._format_datetime(date_finished),
        )

    @classmethod
    def _build_result_payload(
        cls,
        raw: dict,
        variant_id: str,
        subject_id: str,
        duration_ms: int,
    ) -> dict[str, Any]:
        task_attempts = []

        for raw_task in raw.get("tasks") or []:
            if not isinstance(raw_task, dict):
                continue

            task_id = raw_task.get("task_id")

            if not task_id:
                continue

            user_attempt = cls._extract_user_attempt(raw_task)

            if user_attempt is None:
                continue

            task_attempts.append({
                "taskId": str(task_id),
                "userAttempt": user_attempt,
                "solution": "",
            })

        if not task_attempts:
            raise YandexSolveError(
                "В варианте отсутствуют правильные ответы"
            )

        date_started, date_finished = cls._build_date_range(duration_ms)

        return {
            "type": "make_variant_attempt_request",
            "subject_id": subject_id,
            "variantId": str(raw.get("id") or variant_id),
            "dateStarted": date_started,
            "dateFinished": date_finished,
            "taskAttempts": task_attempts,
        }


class KompegeVariantSolverService:
    _SECONDARY_SCORES = (
        0,
        7,
        14,
        20,
        27,
        34,
        40,
        43,
        46,
        48,
        51,
        54,
        56,
        59,
        62,
        64,
        67,
        70,
        72,
        75,
        78,
        80,
        83,
        85,
        88,
        90,
        93,
        95,
        98,
        100,
    )

    def __init__(self, client: KompegeHttpClient) -> None:
        self._client = client

    async def solve(self, variant_id: str) -> KompegeVariant:
        raw = await self._client.get_variant(variant_id)
        variant = KompegeVariant.from_raw(raw)

        logger.info(
            f"Получен вариант {variant_id}: "
            f"{len(variant.tasks)} заданий"
        )

        return variant

    async def auto_solve(
        self,
        variant_id: str,
        duration_ms: int,
    ) -> dict:
        variant = await self.solve(variant_id)
        if variant.kim <= 0 and variant_id.isdigit():
            variant.kim = int(variant_id)
        return self._build_result_payload(
            variant=variant,
            duration_ms=duration_ms,
        )

    @staticmethod
    def _split_answer_parts(value: str) -> list[str]:
        parts = value.split(" ")

        if len(parts) == 1:
            parts.append("")

        return parts

    @classmethod
    def _calculate_task_score(
        cls,
        number: int,
        answer: str,
        key: str,
    ) -> int:
        if number % 100 <= 25:
            return int(answer.lower() == key.lower())

        if number == 26:
            if answer == key:
                return 2

            answer_parts = cls._split_answer_parts(answer)
            key_parts = cls._split_answer_parts(key)

            if len(answer_parts) != 2 or len(key_parts) < 2:
                return 0

            if (
                answer_parts[0] == key_parts[1]
                and answer_parts[1] == key_parts[0]
            ):
                return 1

            if (
                answer_parts[0] == key_parts[0]
                or answer_parts[1] == key_parts[1]
            ):
                return 1

            return 0

        if number in (27, 127):
            if "\n" in answer:
                try:
                    answer_lines = answer.split("\n")
                    if len(answer_lines) == 1:
                        answer_lines.append(" ")
                    first_parts = cls._split_answer_parts(answer_lines[0])
                    second_parts = answer_lines[1].split(" ")
                    key_lines = key.split("\n")
                    key_first = key_lines[0].split(" ")
                    key_second = key_lines[1].split(" ")
                except (AttributeError, IndexError):
                    return 0

                if answer == key:
                    return 2

                matches = (
                    int(first_parts[0] == key_first[0])
                    + int(first_parts[1] == key_first[1])
                    + int(second_parts[0] == key_second[0])
                    + int(second_parts[1] == key_second[1])
                )
                return int(matches >= 2)

            if answer == key:
                return 2

            answer_parts = cls._split_answer_parts(answer)
            key_parts = cls._split_answer_parts(key)

            if len(answer_parts) != 2 or len(key_parts) < 2:
                return 0

            if (
                answer_parts[0] == key_parts[1]
                and answer_parts[1] == key_parts[0]
            ):
                return 1

            if (
                answer_parts[0] == key_parts[0]
                or answer_parts[1] == key_parts[1]
            ):
                return 1

            return 0

        return 0

    @classmethod
    def _build_result_payload(
        cls,
        variant: KompegeVariant,
        duration_ms: int,
    ) -> dict:
        if variant.kim <= 0:
            raise KompegeSolveError(
                "Не удалось определить идентификатор варианта"
            )

        if not variant.tasks:
            raise KompegeSolveError("В варианте нет заданий")

        missing_keys = sorted(
            task.ege_number
            for task in variant.tasks
            if task.key is None or not str(task.key).strip()
        )
        if missing_keys:
            raise KompegeSolveError(
                "В варианте отсутствуют правильные ответы для заданий: "
                + ", ".join(str(number) for number in missing_keys)
            )

        result = []
        primary_score = 0
        for task in variant.tasks:
            answer = str(task.key)
            score = cls._calculate_task_score(
                task.ege_number,
                answer,
                answer,
            )
            primary_score += score
            result.append({
                "number": task.ege_number,
                "answer": answer,
                "key": answer,
                "taskId": task.task_id,
                "score": score,
            })

        secondary_score = (
            cls._SECONDARY_SCORES[primary_score]
            if 0 <= primary_score < len(cls._SECONDARY_SCORES)
            else 0
        )

        return {
            "kim": variant.kim,
            "result": result,
            "duration": duration_ms,
            "hide": variant.hide_answer,
            "primaryScore": primary_score,
            "secondaryScore": secondary_score,
        }


class ShkolkovoService:
    def __init__(self, client: ShkolkovoHttpClient) -> None:
        self._client = client

    async def solve(self, variant_id: str) -> ShkolkovoVariant:
        raw = await self._client.get_variant(variant_id)
        variant = ShkolkovoVariant.from_raw(raw)

        logger.info(
            f"Получен вариант Shkolkovo {variant_id}: "
            f"{len(variant.tasks)} заданий"
        )

        return variant
