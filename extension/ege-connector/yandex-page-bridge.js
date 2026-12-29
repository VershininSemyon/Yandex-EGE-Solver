(() => {
    if (window.__egeSolverYandexBridgeLoaded) {
        return;
    }

    window.__egeSolverYandexBridgeLoaded = true;

    const REQUEST_SOURCE = 'ege-solver-yandex-bridge';
    const RESPONSE_SOURCE = 'yandex-connector';
    const REQUEST_TYPE = 'YANDEX_PAGE_SEND_RESULT';
    const RESPONSE_TYPE = 'YANDEX_PAGE_RESULT';
    const CSRF_URL = 'https://education.yandex.ru/api/v5/get-csrf-token';
    const GPTTR_URL = 'https://education.yandex.ru/api/v5/gpttr';

    const parseJson = (text) => {
        if (!text.trim()) {
            return { parsed: false, value: null };
        }

        try {
            return { parsed: true, value: JSON.parse(text) };
        } catch (error) {
            return { parsed: false, value: null };
        }
    };

    const extractErrorMessage = (data, text) => {
        if (data && typeof data === 'object' && !Array.isArray(data)) {
            const candidate = data.detail ?? data.message ?? data.error;

            if (typeof candidate === 'string' && candidate.trim()) {
                return candidate.slice(0, 500);
            }

            if (Array.isArray(candidate)) {
                const messages = candidate
                    .map((item) => (
                        item && typeof item.msg === 'string' ? item.msg : ''
                    ))
                    .filter(Boolean);

                if (messages.length > 0) {
                    return messages.join(', ').slice(0, 500);
                }
            }
        }

        if (typeof data === 'string' && data.trim()) {
            return data.slice(0, 500);
        }

        if (text.trim()) {
            return text.slice(0, 500);
        }

        return '';
    };

    const buildResponse = (response, text) => {
        const { parsed, value } = parseJson(text);

        if (response.status === 401 || response.status === 403) {
            return {
                ok: false,
                error: 'NOT_AUTHORIZED',
                status: response.status,
                message: 'Требуется авторизация в Yandex',
            };
        }

        if (!response.ok) {
            return {
                ok: false,
                error: 'API_ERROR',
                status: response.status,
                message: (
                    extractErrorMessage(value, text)
                    || `Yandex вернул ошибку ${response.status}`
                ),
            };
        }

        if (!parsed || value === null) {
            return {
                ok: false,
                error: 'INVALID_RESPONSE',
                status: response.status,
                message: 'Yandex вернул некорректный ответ',
            };
        }

        if (typeof value === 'object' && !Array.isArray(value)) {
            if (value.success === false || value.ok === false || value.error) {
                return {
                    ok: false,
                    error: 'API_ERROR',
                    status: response.status,
                    message: (
                        extractErrorMessage(value, text)
                        || 'Yandex отклонил отправку результата'
                    ),
                };
            }
        }

        return {
            ok: true,
            status: response.status,
            data: {
                type: (
                    typeof value === 'object'
                    && !Array.isArray(value)
                    && typeof value.type === 'string'
                )
                    ? value.type
                    : null,
            },
        };
    };

    const sendResult = async (payload) => {
        if (window.location.origin !== 'https://education.yandex.ru') {
            return {
                ok: false,
                error: 'WRONG_PAGE',
                message: 'Откройте страницу education.yandex.ru',
            };
        }

        let csrfResponse;

        try {
            csrfResponse = await window.fetch(CSRF_URL, {
                method: 'GET',
                headers: {
                    Accept: 'application/json',
                },
                credentials: 'same-origin',
            });
        } catch (error) {
            return {
                ok: false,
                error: 'NETWORK_ERROR',
                message: 'Не удалось подключиться к Yandex',
            };
        }

        if (csrfResponse.status === 401 || csrfResponse.status === 403) {
            return {
                ok: false,
                error: 'NOT_AUTHORIZED',
                status: csrfResponse.status,
                message: 'Войдите в аккаунт Yandex',
            };
        }

        if (!csrfResponse.ok) {
            let csrfText = '';

            try {
                csrfText = await csrfResponse.text();
            } catch (error) {
                csrfText = '';
            }

            const csrfData = parseJson(csrfText).value;

            return {
                ok: false,
                error: 'API_ERROR',
                status: csrfResponse.status,
                message: (
                    extractErrorMessage(csrfData, csrfText)
                    || `Yandex вернул ошибку ${csrfResponse.status}`
                ),
            };
        }

        let csrfData;

        try {
            csrfData = await csrfResponse.json();
        } catch (error) {
            return {
                ok: false,
                error: 'INVALID_RESPONSE',
                message: 'Yandex вернул некорректный CSRF-токен',
            };
        }

        const csrfToken = csrfData?.sk;

        if (typeof csrfToken !== 'string' || !csrfToken.trim()) {
            return {
                ok: false,
                error: 'INVALID_RESPONSE',
                message: 'Yandex вернул некорректный CSRF-токен',
            };
        }

        try {
            const response = await window.fetch(GPTTR_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-csrf-token': csrfToken,
                },
                credentials: 'same-origin',
                body: JSON.stringify([payload]),
            });
            const text = await response.text();

            return buildResponse(response, text);
        } catch (error) {
            return {
                ok: false,
                error: 'NETWORK_ERROR',
                message: 'Не удалось подключиться к Yandex',
            };
        }
    };

    window.addEventListener('message', async (event) => {
        if (event.source !== window || event.origin !== window.location.origin) {
            return;
        }

        const data = event.data;

        if (
            !data
            || data.source !== REQUEST_SOURCE
            || data.type !== REQUEST_TYPE
            || typeof data.requestId !== 'string'
        ) {
            return;
        }

        const response = await sendResult(data.payload);

        window.postMessage(
            {
                source: RESPONSE_SOURCE,
                type: RESPONSE_TYPE,
                requestId: data.requestId,
                response,
            },
            window.location.origin,
        );
    });
})();
