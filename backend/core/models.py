
from __future__ import annotations

import re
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
    kim: int = 0
    hide_answer: bool = False

    @classmethod
    def from_raw(cls, raw: dict) -> KompegeVariant:
        tasks = []
        seen_tasks = set()

        for task in raw.get("tasks", []):
            if task.get("id") is None:
                continue

            candidates = [
                task,
                *[
                    {
                        **subtask,
                        "comment": task.get("comment"),
                        "difficulty": task.get("difficulty"),
                    }
                    for subtask in task.get("subTask") or []
                ],
            ]

            for candidate in candidates:
                task_key = (
                    candidate.get("number"),
                    candidate.get("taskId"),
                )
                if task_key in seen_tasks:
                    continue
                seen_tasks.add(task_key)
                tasks.append(KompegeTask.from_raw(candidate))

        return cls(
            description=raw.get("description", ""),
            tasks=tasks,
            kim=int(raw.get("kim") or 0),
            hide_answer=bool(raw.get("hideAnswer")),
        )


SHKOLKOVO_BASE_URL = "https://3.shkolkovo.online"
SHKOLKOVO_IMAGE_SRC_PATTERN = re.compile(
    r'(<img\b[^>]*?\bsrc=")([^"]+)(")',
    re.IGNORECASE,
)


def _resolve_shkolkovo_solution_assets(
    html: str,
    session_id: object,
) -> str:
    if not html:
        return ""

    def replace_src(match: re.Match[str]) -> str:
        prefix, src, suffix = match.groups()

        if src.startswith(("http://", "https://", "data:", "//")):
            return match.group(0)

        if src.startswith("/"):
            return f"{prefix}{SHKOLKOVO_BASE_URL}{src}{suffix}"

        if session_id:
            return (
                f"{prefix}{SHKOLKOVO_BASE_URL}/api/latex-service/v1/"
                f"GetSession/{session_id}/{src}{suffix}"
            )

        return match.group(0)

    return SHKOLKOVO_IMAGE_SRC_PATTERN.sub(replace_src, html)


@dataclass
class ShkolkovoTask:
    ege_number: int
    task_id: int
    answers: tuple[str]
    solution: str
    difficulty: str
    sources: tuple[str]
    max_points: int
    is_second_part: bool

    @classmethod
    def from_raw(cls, raw: dict, ege_number: int) -> ShkolkovoTask:
        answer_info = raw.get("AnswerInfo") or {}
        answer_text = answer_info.get("Text")
        answers = (
            (str(answer_text),)
            if answer_text is not None and str(answer_text) != ""
            else ()
        )

        solution_session = answer_info.get("SolutionTexSession") or {}
        solution_html = solution_session.get("Html") or ""
        solution = _resolve_shkolkovo_solution_assets(
            solution_html,
            solution_session.get("Id"),
        )

        return cls(
            ege_number=ege_number,
            task_id=raw.get("Id") or 0,
            answers=answers,
            solution=solution,
            difficulty=raw.get("Difficulty") or "",
            sources=tuple(
                str(source)
                for source in (raw.get("Sources") or [])
            ),
            max_points=raw.get("MaxPoints") or 0,
            is_second_part=bool(raw.get("IsSecondPart")),
        )


@dataclass
class ShkolkovoVariant:
    variant_id: str
    title: str
    tasks: list[ShkolkovoTask]

    @classmethod
    def from_raw(cls, raw: dict) -> ShkolkovoVariant:
        tasks = [
            ShkolkovoTask.from_raw(question, ege_number)
            for ege_number, question in enumerate(
                raw.get("Questions") or [],
                start=1,
            )
        ]
        subject = raw.get("Subject") or {}
        title = (
            raw.get("Name")
            or raw.get("Description")
            or subject.get("Name")
            or ""
        )

        return cls(
            variant_id=str(raw.get("Hash") or ""),
            title=str(title),
            tasks=tasks,
        )
