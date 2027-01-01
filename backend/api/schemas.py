
import uuid
from datetime import datetime
from typing import Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

from api.enums import VariantType


class SolveRequest(BaseModel):
    hour: int = Field(ge=0)
    minute: int = Field(ge=0, le=59)

    @model_validator(mode="after")
    def validate_duration(self) -> Self:
        if self.hour == 0 and self.minute == 0:
            raise ValueError("Время решения должно быть больше нуля")
        return self

    @property
    def duration_ms(self) -> int:
        return (self.hour * 60 + self.minute) * 60 * 1000


class KompegeSolveRequest(SolveRequest):
    pass


class YandexSolveRequest(SolveRequest):
    pass


class SolutionReadSchema(BaseModel):
    id: uuid.UUID
    user_ip: str
    variant_id: str
    variant_type: VariantType
    tasks_count: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SolutionCreateSchema(BaseModel):
    variant_id: str
    variant_type: VariantType
    tasks_count: int


class SolutionDetailSchema(BaseModel):
    variant: SolutionReadSchema
    tasks: dict
