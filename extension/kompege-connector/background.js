const KOMPEGE_TAB_URL = 'https://kompege.ru/*';
const YANDEX_TAB_URL = 'https://education.yandex.ru/*';
const PRODUCTION_APP_ORIGIN = 'https://yandex-ege-solver.onrender.com';

const isAllowedAppUrl = (value) => {
    try {
        const url = new URL(value);

        if (url.origin === PRODUCTION_APP_ORIGIN) {
            return true;
        }

        return (
            (url.protocol === 'http:' || url.protocol === 'https:')
            && (url.hostname === 'localhost' || url.hostname === '127.0.0.1')
        );
    } catch (error) {
        return false;
    }
};

const isAllowedPageSender = (sender) => (
    Boolean(sender)
    && sender.id === chrome.runtime.id
    && Boolean(sender.tab)
    && typeof sender.url === 'string'
    && isAllowedAppUrl(sender.url)
);

const isPopupSender = (sender) => (
    Boolean(sender)
    && sender.id === chrome.runtime.id
    && typeof sender.url === 'string'
    && sender.url.startsWith(chrome.runtime.getURL('popup.html'))
);

const isPlainObject = (value) => (
    value !== null && typeof value === 'object' && !Array.isArray(value)
);

const isValidPayload = (payload) => {
    if (!isPlainObject(payload)) {
        return false;
    }

    if (!Number.isInteger(payload.kim) || payload.kim <= 0) {
        return false;
    }

    if (!Number.isInteger(payload.duration) || payload.duration < 0) {
        return false;
    }

    if (typeof payload.hide !== 'boolean') {
        return false;
    }

    if (
        !Number.isInteger(payload.primaryScore)
        || payload.primaryScore < 0
        || !Number.isInteger(payload.secondaryScore)
        || payload.secondaryScore < 0
    ) {
        return false;
    }

    if (
        !Array.isArray(payload.result)
        || payload.result.length === 0
        || payload.result.length > 200
    ) {
        return false;
    }

    const numbers = new Set();
    let primaryScore = 0;

    for (const item of payload.result) {
        if (!isPlainObject(item)) {
            return false;
        }

        if (!Number.isInteger(item.number) || item.number <= 0) {
            return false;
        }

        if (numbers.has(item.number)) {
            return false;
        }

        numbers.add(item.number);

        if (!Number.isInteger(item.taskId) || item.taskId <= 0) {
            return false;
        }

        if (
            typeof item.answer !== 'string'
            || item.answer.length === 0
            || item.answer.length > 10000
        ) {
            return false;
        }

        if (
            typeof item.key !== 'string'
            || item.key.length === 0
            || item.key.length > 10000
        ) {
            return false;
        }

        if (
            !Number.isInteger(item.score)
            || item.score < 0
            || item.score > 2
        ) {
            return false;
        }

        primaryScore += item.score;
    }

    return primaryScore === payload.primaryScore;
};

const isNonEmptyString = (value, maxLength = 1000) => (
    typeof value === 'string'
    && value.length > 0
    && value.length <= maxLength
);

const isValidDateString = (value) => (
    typeof value === 'string' && !Number.isNaN(Date.parse(value))
);

const isValidYandexAnswer = (value, depth = 0) => {
    if (depth > 4) {
        return false;
    }

    if (typeof value === 'string') {
        return value.length > 0 && value.length <= 10000;
    }

    if (typeof value === 'number' || typeof value === 'boolean') {
        return true;
    }

    if (Array.isArray(value)) {
        return (
            value.length <= 100
            && value.every((item) => isValidYandexAnswer(item, depth + 1))
        );
    }

    if (isPlainObject(value)) {
        const entries = Object.entries(value);

        return (
            entries.length <= 100
            && entries.every(([key, item]) => (
                key.length <= 100 && isValidYandexAnswer(item, depth + 1)
            ))
        );
    }

    return false;
};

const isValidYandexPayload = (payload) => {
    if (!isPlainObject(payload)) {
        return false;
    }

    if (payload.type !== 'make_variant_attempt_request') {
        return false;
    }

    if (!isNonEmptyString(payload.subject_id, 100)) {
        return false;
    }

    if (!isNonEmptyString(payload.variantId, 100)) {
        return false;
    }

    if (
        !isValidDateString(payload.dateStarted)
        || !isValidDateString(payload.dateFinished)
    ) {
        return false;
    }

    if (
        Date.parse(payload.dateStarted) >= Date.parse(payload.dateFinished)
    ) {
        return false;
    }

    if (
        !Array.isArray(payload.taskAttempts)
        || payload.taskAttempts.length === 0
        || payload.taskAttempts.length > 200
    ) {
        return false;
    }

    return payload.taskAttempts.every((item) => (
        isPlainObject(item)
        && isNonEmptyString(item.taskId, 100)
        && isValidYandexAnswer(item.userAttempt)
        && typeof item.solution === 'string'
        && item.solution.length <= 10000
    ));
};

const createYandexRequestPayload = (payload) => ({
    type: payload.type,
    subject_id: payload.subject_id,
    variantId: payload.variantId,
    dateStarted: payload.dateStarted,
    dateFinished: payload.dateFinished,
    taskAttempts: payload.taskAttempts.map((item) => ({
        taskId: item.taskId,
        userAttempt: item.userAttempt,
        solution: item.solution,
    })),
});

const getKompegeTab = async () => {
    const tabs = await chrome.tabs.query({ url: KOMPEGE_TAB_URL });
    const validTabs = tabs.filter((tab) => Number.isInteger(tab.id));

    return validTabs.find((tab) => tab.active) || validTabs[0] || null;
};

const getYandexTab = async () => {
    const tabs = await chrome.tabs.query({ url: YANDEX_TAB_URL });
    const validTabs = tabs.filter((tab) => Number.isInteger(tab.id));

    return validTabs.find((tab) => tab.active) || validTabs[0] || null;
};

const getStatus = async () => {
    try {
        const tab = await getKompegeTab();

        if (!tab) {
            return { ok: true, status: 'NO_KOMPEGE_TAB' };
        }

        const [{ result }] = await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            world: 'MAIN',
            func: () => {
                try {
                    const token = window.localStorage.getItem('token');

                    return (
                        typeof token === 'string'
                        && token.trim().split('.').length === 3
                    );
                } catch (error) {
                    return false;
                }
            },
        });

        return {
            ok: true,
            status: result ? 'READY' : 'NOT_AUTHORIZED',
        };
    } catch (error) {
        return {
            ok: false,
            error: 'EXTENSION_UNAVAILABLE',
            message: 'Не удалось проверить вкладку Kompege',
        };
    }
};

const getYandexStatus = async () => {
    try {
        const tab = await getYandexTab();

        if (!tab) {
            return { ok: true, status: 'NO_YANDEX_TAB' };
        }

        const [{ result }] = await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            world: 'MAIN',
            func: async () => {
                try {
                    const csrfResponse = await fetch(
                        '/api/v5/get-csrf-token',
                        {
                            method: 'GET',
                            headers: { Accept: 'application/json' },
                            credentials: 'same-origin',
                        },
                    );

                    if (
                        csrfResponse.status === 401
                        || csrfResponse.status === 403
                    ) {
                        return 'NOT_AUTHORIZED';
                    }

                    if (!csrfResponse.ok) {
                        return 'UNAVAILABLE';
                    }

                    const csrfData = await csrfResponse.json();
                    const csrf = csrfData?.sk;

                    if (typeof csrf !== 'string' || !csrf.trim()) {
                        return 'UNAVAILABLE';
                    }

                    const response = await fetch('/api/v5/gpttr', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'x-csrf-token': csrf,
                        },
                        credentials: 'same-origin',
                        body: JSON.stringify([{ type: 'get_me' }]),
                    });

                    if (response.status === 401 || response.status === 403) {
                        return 'NOT_AUTHORIZED';
                    }

                    if (!response.ok) {
                        return 'UNAVAILABLE';
                    }

                    const data = await response.json();

                    if (
                        data
                        && data.type === 'get_me_response_item'
                        && typeof data.login === 'string'
                        && data.login.trim()
                    ) {
                        return 'READY';
                    }

                    return 'NOT_AUTHORIZED';
                } catch (error) {
                    return 'UNAVAILABLE';
                }
            },
        });

        if (result === 'READY') {
            return { ok: true, status: 'READY' };
        }

        if (result === 'NOT_AUTHORIZED') {
            return { ok: true, status: 'NOT_AUTHORIZED' };
        }

        return {
            ok: false,
            error: 'EXTENSION_UNAVAILABLE',
            message: 'Не удалось проверить авторизацию в Yandex',
        };
    } catch (error) {
        return {
            ok: false,
            error: 'EXTENSION_UNAVAILABLE',
            message: 'Не удалось проверить вкладку Yandex',
        };
    }
};

const executeOnYandexTab = async (tabId, payload) => {
    await chrome.scripting.executeScript({
        target: { tabId },
        world: 'MAIN',
        files: ['yandex-page-bridge.js'],
    });

    const [{ result }] = await chrome.scripting.executeScript({
        target: { tabId },
        func: (requestPayload) => new Promise((resolve) => {
            const requestSource = 'ege-solver-yandex-bridge';
            const responseSource = 'yandex-connector';
            const requestType = 'YANDEX_PAGE_SEND_RESULT';
            const responseType = 'YANDEX_PAGE_RESULT';
            const requestId = crypto.randomUUID();
            let finished = false;
            let timeoutId;

            const finish = (value) => {
                if (finished) {
                    return;
                }

                finished = true;
                clearTimeout(timeoutId);
                window.removeEventListener('message', handleMessage);
                resolve(value);
            };

            const handleMessage = (event) => {
                if (
                    event.source !== window
                    || event.origin !== window.location.origin
                ) {
                    return;
                }

                const data = event.data;

                if (
                    !data
                    || data.source !== responseSource
                    || data.type !== responseType
                    || data.requestId !== requestId
                ) {
                    return;
                }

                finish(
                    data.response || {
                        ok: false,
                        error: 'EXTENSION_UNAVAILABLE',
                        message: 'Страница Yandex не ответила',
                    },
                );
            };

            timeoutId = setTimeout(() => {
                finish({
                    ok: false,
                    error: 'PAGE_BRIDGE_TIMEOUT',
                    message: 'Страница Yandex не ответила',
                });
            }, 20000);

            window.addEventListener('message', handleMessage);
            window.postMessage(
                {
                    source: requestSource,
                    type: requestType,
                    requestId,
                    payload: requestPayload,
                },
                window.location.origin,
            );
        }),
        args: [payload],
    });

    if (!result) {
        return {
            ok: false,
            error: 'YANDEX_TAB_UNAVAILABLE',
            message: 'Не удалось получить ответ от вкладки Yandex',
        };
    }

    return result;
};

const executeOnKompegeTab = async (tabId, payload) => {
    await chrome.scripting.executeScript({
        target: { tabId },
        world: 'MAIN',
        files: ['page-bridge.js'],
    });

    const [{ result }] = await chrome.scripting.executeScript({
        target: { tabId },
        func: (requestPayload) => new Promise((resolve) => {
            const requestSource = 'ege-solver-kompege-bridge';
            const responseSource = 'kompege-connector';
            const requestType = 'KOMPEGE_PAGE_SEND_RESULT';
            const responseType = 'KOMPEGE_PAGE_RESULT';
            const requestId = crypto.randomUUID();
            let finished = false;
            let timeoutId;

            const finish = (value) => {
                if (finished) {
                    return;
                }

                finished = true;
                clearTimeout(timeoutId);
                window.removeEventListener('message', handleMessage);
                resolve(value);
            };

            const handleMessage = (event) => {
                if (
                    event.source !== window
                    || event.origin !== window.location.origin
                ) {
                    return;
                }

                const data = event.data;

                if (
                    !data
                    || data.source !== responseSource
                    || data.type !== responseType
                    || data.requestId !== requestId
                ) {
                    return;
                }

                finish(
                    data.response || {
                        ok: false,
                        error: 'EXTENSION_UNAVAILABLE',
                        message: 'Страница Kompege не ответила',
                    },
                );
            };

            timeoutId = setTimeout(() => {
                finish({
                    ok: false,
                    error: 'PAGE_BRIDGE_TIMEOUT',
                    message: 'Страница Kompege не ответила',
                });
            }, 20000);

            window.addEventListener('message', handleMessage);
            window.postMessage(
                {
                    source: requestSource,
                    type: requestType,
                    requestId,
                    payload: requestPayload,
                },
                window.location.origin,
            );
        }),
        args: [payload],
    });

    if (!result) {
        return {
            ok: false,
            error: 'KOMPEGE_TAB_UNAVAILABLE',
            message: 'Не удалось получить ответ от вкладки Kompege',
        };
    }

    return result;
};

const sendResult = async (payload) => {
    let tab;

    try {
        tab = await getKompegeTab();
    } catch (error) {
        return {
            ok: false,
            error: 'KOMPEGE_TAB_UNAVAILABLE',
            message: 'Не удалось найти вкладку Kompege',
        };
    }

    if (!tab) {
        return {
            ok: false,
            error: 'NO_KOMPEGE_TAB',
            message: 'Откройте kompege.ru в отдельной вкладке',
        };
    }

    try {
        return await executeOnKompegeTab(tab.id, payload);
    } catch (error) {
        return {
            ok: false,
            error: 'KOMPEGE_TAB_UNAVAILABLE',
            message: 'Не удалось выполнить запрос на вкладке Kompege',
        };
    }
};

const sendYandexResult = async (payload) => {
    let tab;

    try {
        tab = await getYandexTab();
    } catch (error) {
        return {
            ok: false,
            error: 'YANDEX_TAB_UNAVAILABLE',
            message: 'Не удалось найти вкладку Yandex',
        };
    }

    if (!tab) {
        return {
            ok: false,
            error: 'NO_YANDEX_TAB',
            message: 'Откройте education.yandex.ru в отдельной вкладке',
        };
    }

    try {
        return await executeOnYandexTab(
            tab.id,
            createYandexRequestPayload(payload),
        );
    } catch (error) {
        return {
            ok: false,
            error: 'YANDEX_TAB_UNAVAILABLE',
            message: 'Не удалось выполнить запрос на вкладке Yandex',
        };
    }
};

const handleMessage = (message, sender) => {
    if (!isAllowedPageSender(sender) && !isPopupSender(sender)) {
        return {
            ok: false,
            error: 'FORBIDDEN',
            message: 'Источник запроса не разрешён',
        };
    }

    if (!isPlainObject(message) || typeof message.type !== 'string') {
        return {
            ok: false,
            error: 'INVALID_MESSAGE',
            message: 'Некорректное сообщение',
        };
    }

    if (message.type === 'GET_STATUS') {
        return getStatus();
    }

    if (message.type === 'YANDEX_GET_STATUS') {
        return getYandexStatus();
    }

    if (message.type === 'YANDEX_SEND_RESULT') {
        if (!isAllowedPageSender(sender)) {
            return {
                ok: false,
                error: 'FORBIDDEN',
                message: 'Источник запроса не разрешён',
            };
        }

        if (!isValidYandexPayload(message.payload)) {
            return {
                ok: false,
                error: 'INVALID_PAYLOAD',
                message: 'Некорректные данные для отправки',
            };
        }

        return sendYandexResult(message.payload);
    }

    if (message.type === 'SEND_RESULT') {
        if (!isAllowedPageSender(sender)) {
            return {
                ok: false,
                error: 'FORBIDDEN',
                message: 'Источник запроса не разрешён',
            };
        }

        if (!isValidPayload(message.payload)) {
            return {
                ok: false,
                error: 'INVALID_PAYLOAD',
                message: 'Некорректные данные для отправки',
            };
        }

        return sendResult(message.payload);
    }

    return {
        ok: false,
        error: 'INVALID_MESSAGE',
        message: 'Неизвестный тип сообщения',
    };
};

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    Promise.resolve(handleMessage(message, sender))
        .then(sendResponse)
        .catch(() => {
            sendResponse({
                ok: false,
                error: 'EXTENSION_UNAVAILABLE',
                message: 'Внутренняя ошибка расширения',
            });
        });

    return true;
});
