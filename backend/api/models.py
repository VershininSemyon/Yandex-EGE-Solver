
import uuid
from datetime import datetime

from sqlalchemy import DateTime, Enum, Text, func, Integer
from sqlalchemy.orm import Mapped, mapped_column

from api.database import Base
from api.enums import VariantType


class SolutionORM(Base):
    __tablename__ = "solutions"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_ip: Mapped[str] = mapped_column(Text, nullable=False)
    variant_id: Mapped[str] = mapped_column(Text, nullable=False)
    variant_type: Mapped[str] = mapped_column(Enum(VariantType), nullable=False)
    tasks_count: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
