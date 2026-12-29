(() => {
    const ALLOWED_HOSTS = new Set([
        'localhost',
        '127.0.0.1',
        'yandex-ege-solver.onrender.com',
    ]);
    const PAGE_SOURCE = 'ege-solver';
    const EXTENSION_SOURCE = 'kompege-connector';
    const REQUEST_TYPE = 'KOMPEGE_EXTENSION_REQUEST';
    const RESPONSE_TYPE = 'KOMPEGE_EXTENSION_RESPONSE';
    const ACTIONS = new Set([
        'PING',
        'GET_STATUS',
        'SEND_RESULT',
        'YANDEX_GET_STATUS',
        'YANDEX_SEND_RESULT',
    ]);

    const { protocol, hostname, origin } = window.location;

    if (
        !(protocol === 'http:' || protocol === 'https:')
        || !ALLOWED_HOSTS.has(hostname)
    ) {
        return;
    }

    const respond = (requestId, response) => {
        window.postMessage(
            {
                source: EXTENSION_SOURCE,
                type: RESPONSE_TYPE,
                requestId,
                response,
            },
            origin,
        );
    };

    const handleRequest = (requestId, action, payload) => {
        if (action === 'PING') {
            respond(requestId, { ok: true });
            return;
        }

        const message = action === 'GET_STATUS'
            ? { type: 'GET_STATUS' }
            : action === 'YANDEX_GET_STATUS'
                ? { type: 'YANDEX_GET_STATUS' }
                : action === 'YANDEX_SEND_RESULT'
                    ? { type: 'YANDEX_SEND_RESULT', payload }
                    : { type: 'SEND_RESULT', payload };

        try {
            chrome.runtime.sendMessage(message, (response) => {
                if (chrome.runtime.lastError) {
                    respond(requestId, {
                        ok: false,
                        error: 'EXTENSION_UNAVAILABLE',
                        message: 'Расширение недоступно',
                    });
                    return;
                }

                respond(
                    requestId,
                    response || {
                        ok: false,
                        error: 'EXTENSION_UNAVAILABLE',
                        message: 'Расширение не ответило',
                    },
                );
            });
        } catch (error) {
            respond(requestId, {
                ok: false,
                error: 'EXTENSION_UNAVAILABLE',
                message: 'Расширение недоступно',
            });
        }
    };

    window.addEventListener('message', (event) => {
        if (event.source !== window || event.origin !== origin) {
            return;
        }

        const data = event.data;

        if (
            !data
            || data.source !== PAGE_SOURCE
            || data.type !== REQUEST_TYPE
        ) {
            return;
        }

        const { requestId, action, payload } = data;

        if (typeof requestId !== 'string' || !ACTIONS.has(action)) {
            return;
        }

        handleRequest(requestId, action, payload);
    });
})();
