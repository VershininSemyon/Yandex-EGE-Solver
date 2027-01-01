
from typing import Annotated

from fastapi import Depends

from api.database import async_session_factory
from api.services import SolutionService
from api.unitofwork import UnitOfWork


def get_uow() -> UnitOfWork:
    return UnitOfWork(async_session_factory)

UOWDep = Annotated[UnitOfWork, Depends(get_uow)]


def get_solution_service(uow: UOWDep) -> SolutionService:
    return SolutionService(uow)

SolutionServiceDep = Annotated[SolutionService, Depends(get_solution_service)]
