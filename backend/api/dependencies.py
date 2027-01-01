
from typing import Annotated

from fastapi import Depends, Request
from core.http import KompegeHttpClient, ShkolkovoHttpClient, YandexHttpClient
from core.services import (
    KompegeVariantSolverService,
    ShkolkovoService,
    YandexVariantSolverService,
)

from api.database import async_session_factory
from api.services import SolutionService
from api.unitofwork import UnitOfWork


def get_uow() -> UnitOfWork:
    return UnitOfWork(async_session_factory)

UOWDep = Annotated[UnitOfWork, Depends(get_uow)]


def get_solution_service(uow: UOWDep) -> SolutionService:
    return SolutionService(uow)

SolutionServiceDep = Annotated[SolutionService, Depends(get_solution_service)]


def get_user_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


UserIPDep = Annotated[str, Depends(get_user_ip)]


def get_yandex_service() -> YandexVariantSolverService:
    return YandexVariantSolverService(YandexHttpClient())


def get_kompege_service() -> KompegeVariantSolverService:
    return KompegeVariantSolverService(KompegeHttpClient())


def get_shkolkovo_service() -> ShkolkovoService:
    return ShkolkovoService(ShkolkovoHttpClient())


YandexServiceDep = Annotated[YandexVariantSolverService, Depends(get_yandex_service)]
KompegeServiceDep = Annotated[KompegeVariantSolverService, Depends(get_kompege_service)]
ShkolkovoServiceDep = Annotated[ShkolkovoService, Depends(get_shkolkovo_service)]
