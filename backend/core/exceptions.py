
class AppError(Exception):
    pass



class InvalidVariantIdError(AppError):
    pass


class KompegeSolveError(AppError):
    pass


class YandexSolveError(AppError):
    pass

