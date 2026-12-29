const KOMPEGE_MESSAGES = {
    READY: 'Kompege открыт, вы авторизованы.',
    NO_KOMPEGE_TAB: 'Вкладка kompege.ru не найдена. Откройте сайт Kompege.',
    NOT_AUTHORIZED: 'Войдите в аккаунт Kompege на открытой вкладке.',
};

const YANDEX_MESSAGES = {
    READY: 'Yandex открыт, вы авторизованы.',
    NO_YANDEX_TAB: 'Вкладка education.yandex.ru не найдена. Откройте сайт Yandex.',
    NOT_AUTHORIZED: 'Войдите в аккаунт Yandex на открытой вкладке.',
};

const statusElement = document.getElementById('status');
const yandexStatusElement = document.getElementById('yandex-status');
const refreshButton = document.getElementById('refresh');

const setElementStatus = (element, text, state = '') => {
    element.textContent = text;
    element.dataset.state = state;
};

const checkProviderStatus = async ({
    element,
    messageType,
    messages,
    fallback,
}) => {
    try {
        const response = await chrome.runtime.sendMessage({ type: messageType });

        if (!response?.ok) {
            setElementStatus(
                element,
                response?.message || fallback,
                'error',
            );
            return;
        }

        if (response.status === 'READY') {
            setElementStatus(element, messages.READY, 'ready');
            return;
        }

        setElementStatus(
            element,
            messages[response.status] || fallback,
        );
    } catch (error) {
        setElementStatus(
            element,
            'Расширение недоступно. Попробуйте перезагрузить вкладку.',
            'error',
        );
    }
};

const checkStatus = async () => {
    refreshButton.disabled = true;
    setElementStatus(statusElement, 'Проверяем подключение…');
    setElementStatus(yandexStatusElement, 'Проверяем подключение…');

    await Promise.all([
        checkProviderStatus({
            element: statusElement,
            messageType: 'GET_STATUS',
            messages: KOMPEGE_MESSAGES,
            fallback: 'Откройте kompege.ru и войдите в аккаунт.',
        }),
        checkProviderStatus({
            element: yandexStatusElement,
            messageType: 'YANDEX_GET_STATUS',
            messages: YANDEX_MESSAGES,
            fallback: 'Откройте education.yandex.ru и войдите в аккаунт.',
        }),
    ]);

    refreshButton.disabled = false;
};

refreshButton.addEventListener('click', checkStatus);
checkStatus();
