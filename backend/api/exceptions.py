
class AppError(Exception):
    pass


class SolutionNotFoundError(AppError):
    pass


class SolutionOwnershipError(AppError):
    pass
