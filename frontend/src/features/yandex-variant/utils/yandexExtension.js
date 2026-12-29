const PAGE_SOURCE = 'ege-solver';
const EXTENSION_SOURCE = 'kompege-connector';
const REQUEST_TYPE = 'KOMPEGE_EXTENSION_REQUEST';
const RESPONSE_TYPE = 'KOMPEGE_EXTENSION_RESPONSE';

const pendingRequests = new Map();
let isListenerInstalled = false;

const handleMessage = (event) => {
    if (event.source !== window || event.origin !== window.location.origin) {
        return;
    }

    const data = event.data;

    if (
        !data
        || data.source !== EXTENSION_SOURCE
        || data.type !== RESPONSE_TYPE
    ) {
        return;
    }

    const pending = pendingRequests.get(data.requestId);

    if (!pending) {
        return;
    }

    pendingRequests.delete(data.requestId);
    window.clearTimeout(pending.timeoutId);
    pending.resolve(data.response);
};

const ensureListener = () => {
    if (isListenerInstalled) {
        return;
    }

    isListenerInstalled = true;
    window.addEventListener('message', handleMessage);
};

const createRequestId = () => (
    typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`
);

const sendRequest = (action, payload, timeoutMs) => new Promise((resolve) => {
    ensureListener();

    const requestId = createRequestId();
    const timeoutId = window.setTimeout(() => {
        pendingRequests.delete(requestId);
        resolve({
            ok: false,
            error: action === 'PING'
                ? 'EXTENSION_NOT_INSTALLED'
                : 'EXTENSION_TIMEOUT',
            message: 'Расширение не ответило',
        });
    }, timeoutMs);

    pendingRequests.set(requestId, { resolve, timeoutId });

    const message = {
        source: PAGE_SOURCE,
        type: REQUEST_TYPE,
        requestId,
        action,
    };

    if (payload !== undefined) {
        message.payload = payload;
    }

    window.postMessage(message, window.location.origin);
});

export const getYandexExtensionStatus = async () => {
    const ping = await sendRequest('PING', undefined, 2000);

    if (!ping?.ok) {
        return { status: 'NOT_INSTALLED' };
    }

    const response = await sendRequest('YANDEX_GET_STATUS', undefined, 10000);

    if (!response?.ok) {
        if (response?.error === 'NO_YANDEX_TAB') {
            return { status: 'NO_YANDEX_TAB', message: response.message };
        }

        if (response?.error === 'NOT_AUTHORIZED') {
            return { status: 'NOT_AUTHORIZED', message: response.message };
        }

        return {
            status: 'UNAVAILABLE',
            message: response?.message || 'Расширение недоступно',
        };
    }

    if (['READY', 'NO_YANDEX_TAB', 'NOT_AUTHORIZED'].includes(response.status)) {
        return { status: response.status, message: response.message };
    }

    return {
        status: 'UNAVAILABLE',
        message: 'Расширение вернуло неизвестный статус',
    };
};

export const sendYandexResult = async (payload) => {
    const ping = await sendRequest('PING', undefined, 2000);

    if (!ping?.ok) {
        return {
            ok: false,
            error: 'EXTENSION_NOT_INSTALLED',
            message: 'Расширение не установлено',
        };
    }

    const response = await sendRequest(
        'YANDEX_SEND_RESULT',
        payload,
        30000,
    );

    return response || {
        ok: false,
        error: 'EXTENSION_TIMEOUT',
        message: 'Расширение не ответило',
    };
};

export const getYandexExtensionErrorMessage = (result) => {
    if (!result) {
        return 'Не удалось отправить ответы';
    }

    if (result.message) {
        return result.message;
    }

    switch (result.error) {
        case 'EXTENSION_NOT_INSTALLED':
            return 'Расширение не установлено';
        case 'EXTENSION_UNAVAILABLE':
        case 'EXTENSION_TIMEOUT':
            return 'Расширение установлено, но недоступно';
        case 'NO_YANDEX_TAB':
            return 'Откройте education.yandex.ru в отдельной вкладке';
        case 'NOT_AUTHORIZED':
            return 'Войдите в аккаунт Yandex в открытой вкладке';
        case 'NETWORK_ERROR':
            return 'Не удалось подключиться к Yandex';
        case 'INVALID_RESPONSE':
            return 'Yandex вернул некорректный ответ';
        case 'API_ERROR':
            return result.status
                ? `Yandex отклонил запрос (${result.status})`
                : 'Yandex отклонил запрос';
        default:
            return 'Не удалось отправить ответы';
    }
};
