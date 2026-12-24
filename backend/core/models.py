
from __future__ import annotations

from dataclasses import dataclass
from enum import Enum


@dataclass
class YandexVariantTask:
    ege_number: int
    task_id: str
    comment: str
    text: str
    answers: tuple[str]
    solution: str

    @classmethod
    def from_raw(cls, raw: dict) -> YandexVariantTask:
        markup = raw.get("markup", {})
        layout = markup.get("answer_control_layout", [])

        answers = []

        for block in layout:
            if block.get("kind") != "marker":
                continue

            value = block.get("content", {}).get("correct_answers")

            if value is None:
                continue

            if isinstance(value, list):
                answers.extend(str(v) for v in value)
            else:
                answers.append(str(value))

        task_text_parts = []

        for block in markup.get("layout", []):
            if block.get("kind") != "text":
                continue

            value = block.get("content", {}).get("text")

            if value:
                task_text_parts.append(str(value))

        return cls(
            ege_number=raw.get("number"),
            task_id=raw.get("task_id", ""),
            comment=raw.get("category_title") or raw.get("tested_skill") or "",
            text="\n\n".join(task_text_parts),
            answers=tuple(answers),
            solution=markup.get("solution") or "",
        )


@dataclass
class YandexVariant:
    variant_id: str
    title: str
    tasks: list[YandexVariantTask]

    @classmethod
    def from_raw(cls, raw: dict, variant_id: str) -> YandexVariant:
        tasks = [
            YandexVariantTask.from_raw(task)
            for task in raw.get("tasks", [])
        ]

        return cls(
            variant_id=variant_id,
            title=raw.get("title", ""),
            tasks=tasks,
        )


class KompegeDifficultyLevelEnum(Enum):
    EASY = 0
    MEDIUM = 1
    HARD = 2
    GROB = 3



@dataclass
class KompegeTask:
    system_uuid: str
    ege_number: int
    task_id: int
    comment: str
    text: str
    key: str
    difficulty: KompegeDifficultyLevelEnum
    solve_text: str

    @classmethod
    def from_raw(cls, raw: dict) -> KompegeTask:
        text = raw.get("text")

        return cls(
            system_uuid=raw.get("id"),
            ege_number=raw.get("number"),
            task_id=raw.get("taskId"),
            comment=raw.get("comment"),
            text=f"""
                <!DOCTYPE html>
                <html lang="en">
                    <head>
                        <meta charset="UTF-8">
                        <meta name="viewport" content="width=device-width, initial-scale=1.0">
                        <title>Document</title>
                    </head>
                    <body>
                        {text}
                    </body>
                </html>
            """,
            key=raw.get("key"),
            difficulty=KompegeDifficultyLevelEnum(raw.get("difficulty")),
            solve_text=raw.get("solve_text")
        )


@dataclass
class KompegeVariant:
    description: str
    tasks: list[KompegeTask]

    @classmethod
    def from_raw(cls, raw: dict) -> KompegeVariant:
        tasks = []

        for task in raw.get("tasks", []):
            if task.get("id") is None:
                continue

            tasks.append(KompegeTask.from_raw(task))

            for subtask in task.get("subTask"):
                tasks.append(KompegeTask.from_raw({
                    **subtask,
                    "system_uuid": task.get("id"),
                    "comment": task.get("comment"),
                    "difficulty": task.get("difficulty")
                }))

        return cls(
            description=raw.get("description", ""),
            tasks=tasks,
        )
