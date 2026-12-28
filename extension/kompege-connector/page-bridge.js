(() => {
    if (window.__egeSolverKompegeBridgeLoaded) {
        return;
    }

    window.__egeSolverKompegeBridgeLoaded = true;

    const REQUEST_SOURCE = 'ege-solver-kompege-bridge';
    const RESPONSE_SOURCE = 'kompege-connector';
    const REQUEST_TYPE = 'KOMPEGE_PAGE_SEND_RESULT';
    const RESPONSE_TYPE = 'KOMPEGE_PAGE_RESULT';
    const RESULT_URL = 'https://kompege.ru/api/v1/result';
    const TOKEN_KEY = 'token';
    const JWT_PATTERN = /\b[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g;

    const sanitizeString = (value) => String(value)
        .replace(JWT_PATTERN, '[REDACTED]')
        .slice(0, 500);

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
                return sanitizeString(candidate);
            }

            if (Array.isArray(candidate)) {
                const messages = candidate
                    .map((item) => (
                        item && typeof item.msg === 'string' ? item.msg : ''
                    ))
                    .filter(Boolean);

                if (messages.length > 0) {
                    return sanitizeString(messages.join(', '));
                }
            }
        }

        if (typeof data === 'string' && data.trim()) {
            return sanitizeString(data);
        }

        if (text.trim()) {
            return sanitizeString(text);
        }

        return '';
    };

    const sanitizeValue = (value, depth = 0) => {
        if (depth > 4) {
            return null;
        }

        if (typeof value === 'string') {
            return sanitizeString(value);
        }

        if (
            value === null
            || typeof value === 'number'
            || typeof value === 'boolean'
        ) {
            return value;
        }

        if (Array.isArray(value)) {
            return value.slice(0, 50).map((item) => sanitizeValue(item, depth + 1));
        }

        if (typeof value === 'object') {
            const result = {};

            for (const [key, item] of Object.entries(value)) {
                if (/token|authorization|jwt/i.test(key)) {
                    continue;
                }

                result[key] = sanitizeValue(item, depth + 1);
            }

            return result;
        }

        return null;
    };

    const readToken = () => {
        try {
            const token = window.localStorage.getItem(TOKEN_KEY);

            if (typeof token !== 'string') {
                return null;
            }

            const trimmed = token.trim();

            if (!trimmed || trimmed.split('.').length !== 3) {
                return null;
            }

            return trimmed;
        } catch (error) {
            return null;
        }
    };

    const buildResponse = (response, text) => {
        const { parsed, value } = parseJson(text);

        if (response.status === 401 || response.status === 403) {
            return {
                ok: false,
                error: 'NOT_AUTHORIZED',
                status: response.status,
                message: 'Требуется авторизация в Kompege',
            };
        }

        if (!response.ok) {
            return {
                ok: false,
                error: 'API_ERROR',
                status: response.status,
                message: (
                    extractErrorMessage(value, text)
                    || `Kompege вернул ошибку ${response.status}`
                ),
            };
        }

        if (text.trim().toUpperCase() === 'OK') {
            return {
                ok: true,
                status: response.status,
                data: text.trim(),
            };
        }

        if (!text.trim() || !parsed || value === null) {
            return {
                ok: false,
                error: 'INVALID_RESPONSE',
                status: response.status,
                message: 'Kompege вернул некорректный ответ',
            };
        }

        if (typeof value === 'object' && !Array.isArray(value)) {
            if (value.success === false || value.ok === false) {
                return {
                    ok: false,
                    error: 'API_ERROR',
                    status: response.status,
                    message: (
                        extractErrorMessage(value, text)
                        || 'Kompege отклонил отправку результата'
                    ),
                };
            }

            if (value.error) {
                return {
                    ok: false,
                    error: 'API_ERROR',
                    status: response.status,
                    message: (
                        extractErrorMessage(value, text)
                        || 'Kompege отклонил отправку результата'
                    ),
                };
            }
        }

        return {
            ok: true,
            status: response.status,
            data: sanitizeValue(value),
        };
    };

    const sendResult = async (payload) => {
        if (window.location.origin !== 'https://kompege.ru') {
            return {
                ok: false,
                error: 'WRONG_PAGE',
                message: 'Откройте страницу kompege.ru',
            };
        }

        const token = readToken();

        if (!token) {
            return {
                ok: false,
                error: 'NOT_AUTHORIZED',
                message: 'Войдите в аккаунт Kompege',
            };
        }

        try {
            const response = await window.fetch(RESULT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                credentials: 'same-origin',
                body: JSON.stringify(payload),
            });
            const text = await response.text();

            return buildResponse(response, text);
        } catch (error) {
            return {
                ok: false,
                error: 'NETWORK_ERROR',
                message: 'Не удалось подключиться к Kompege',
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
        ) {
            return;
        }

        if (typeof data.requestId !== 'string') {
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
