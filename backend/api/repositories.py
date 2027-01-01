
from sqlalchemy import delete, insert, select
from sqlalchemy.ext.asyncio import AsyncSession

from api.models import SolutionORM


class SolutionRepository:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def create_solution(self, data: dict) -> SolutionORM:
        stmt = insert(SolutionORM).values(**data).returning(SolutionORM)
        result = await self.session.execute(stmt)
        return result.scalar_one_or_none()

    async def get_solution_by_id(self, solution_id: str) -> SolutionORM:
        stmt = select(SolutionORM).where(SolutionORM.id == solution_id)
        result = await self.session.execute(stmt)
        return result.scalar_one_or_none()

    async def delete_solution(self, solution_id: str) -> None:
        stmt = delete(SolutionORM).where(SolutionORM.id == solution_id)
        await self.session.execute(stmt)

    async def get_solutions_by_user_ip(self, user_ip: str) -> list[SolutionORM]:
        stmt = select(SolutionORM).where(SolutionORM.user_ip == user_ip)
        result = await self.session.execute(stmt)
        return result.scalars().all()
