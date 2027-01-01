import { getApiErrorMessage } from './errors';

const request = async (path = '', options = {}) => {
    const response = await fetch(`/api/solutions${path}`, options).catch((failure) => {
        if (failure.name === 'AbortError') throw failure;
        throw new Error('Не удалось связаться с сервером. Проверьте интернет и повторите попытку.');
    });

    if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        const message = response.status === 403
            ? 'Решение недоступно с текущего IP-адреса. Обновите список.'
            : response.status === 404
                ? path === ''
                    ? 'История решений пока недоступна на сервере. Попробуйте позже.'
                    : 'Решение не найдено или вариант больше недоступен у источника.'
                : getApiErrorMessage(data, 'Не удалось загрузить решения. Попробуйте ещё раз.');
        const error = new Error(message);
        error.status = response.status;
        throw error;
    }

    return response.status === 204 ? null : response.json();
};

export const fetchSolutions = (signal) => request('', { signal });

export const fetchSolution = (id, signal) => request(
    `/${encodeURIComponent(id)}`, { signal },
);

export const deleteSolution = (id, signal) => request(
    `/${encodeURIComponent(id)}`, { method: 'DELETE', signal },
);
