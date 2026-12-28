const KOMPEGE_TAB_URL = 'https://kompege.ru/*';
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

const getKompegeTab = async () => {
    const tabs = await chrome.tabs.query({ url: KOMPEGE_TAB_URL });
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
