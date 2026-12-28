const STATUS_MESSAGES = {
    READY: 'Kompege открыт, вы авторизованы.',
    NO_KOMPEGE_TAB: 'Вкладка kompege.ru не найдена. Откройте сайт Kompege.',
    NOT_AUTHORIZED: 'Войдите в аккаунт Kompege на открытой вкладке.',
};

const statusElement = document.getElementById('status');
const refreshButton = document.getElementById('refresh');

const setStatus = (text, state = '') => {
    statusElement.textContent = text;
    statusElement.dataset.state = state;
};

const checkStatus = async () => {
    refreshButton.disabled = true;
    setStatus('Проверяем подключение…');

    try {
        const response = await chrome.runtime.sendMessage({ type: 'GET_STATUS' });

        if (!response?.ok) {
            setStatus(
                response?.message || 'Не удалось проверить состояние Kompege.',
                'error',
            );
            return;
        }

        if (response.status === 'READY') {
            setStatus(STATUS_MESSAGES.READY, 'ready');
            return;
        }

        setStatus(
            STATUS_MESSAGES[response.status]
                || 'Откройте kompege.ru и войдите в аккаунт.',
        );
    } catch (error) {
        setStatus('Расширение недоступно. Попробуйте перезагрузить вкладку.', 'error');
    } finally {
        refreshButton.disabled = false;
    }
};

refreshButton.addEventListener('click', checkStatus);
checkStatus();
