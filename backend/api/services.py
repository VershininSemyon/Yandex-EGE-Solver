
from api.exceptions import SolutionNotFoundError, SolutionOwnershipError
from api.schemas import SolutionCreateSchema, SolutionReadSchema
from api.unitofwork import UnitOfWork


class SolutionService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def create_solution(self, data: SolutionCreateSchema, user_ip: str) -> SolutionReadSchema:
        async with self.uow:
            solution = await self.uow.solution_repo.create_solution({
                **data.model_dump(),
                "user_ip": user_ip,
            })
            await self.uow.commit()

            return SolutionReadSchema.model_validate(solution)

    async def get_user_solutions(self, user_ip: str) -> list[SolutionReadSchema]:
        async with self.uow:
            solutions = await self.uow.solution_repo.get_solutions_by_user_ip(user_ip)
            return [SolutionReadSchema.model_validate(solution) for solution in solutions]

    async def get_solution(self, solution_id: str, user_ip: str) -> SolutionReadSchema:
        async with self.uow:
            solution = await self.uow.solution_repo.get_solution_by_id(solution_id)

            if not solution:
                raise SolutionNotFoundError(f"Решение с id {solution_id} не найдено")
            
            if solution.user_ip != user_ip:
                raise SolutionOwnershipError(f"Пользователь с ip {user_ip} не является владельцем решения с id {solution_id}")

            return SolutionReadSchema.model_validate(solution)

    async def delete_solution(self, solution_id: str, user_ip: str) -> None:
        async with self.uow:
            solution = await self.uow.solution_repo.get_solution_by_id(solution_id)

            if not solution:
                raise SolutionNotFoundError(f"Решение с id {solution_id} не найдено")
            
            if solution.user_ip != user_ip:
                raise SolutionOwnershipError(f"Пользователь с ip {user_ip} не является владельцем решения с id {solution_id}")

            await self.uow.solution_repo.delete_solution(solution_id)
            await self.uow.commit()
