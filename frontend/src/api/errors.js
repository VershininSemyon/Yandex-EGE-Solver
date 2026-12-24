export const getApiErrorMessage = (
    errData,
    fallback = 'Не удалось получить вариант',
) => {
    if (!errData?.detail) {
        return fallback;
    }

    if (Array.isArray(errData.detail)) {
        return errData.detail.map((error) => error.msg).join(', ');
    }

    return errData.detail;
};
