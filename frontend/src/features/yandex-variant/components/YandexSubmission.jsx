import { useEffect, useState } from 'react';
import { getApiErrorMessage } from '../../../api/errors';
import { solveYandexVariant } from '../../../api/variants';
import { Modal } from '../../../components/modal/Modal';
import { Button, Input } from '../../../components/ui';
import {
    getYandexExtensionErrorMessage,
    getYandexExtensionStatus,
    sendYandexResult,
} from '../utils/yandexExtension';

const STATUS_MESSAGES = {
    NOT_INSTALLED: 'Расширение не установлено. Установите его из папки extension/kompege-connector и обновите страницу.',
    UNAVAILABLE: 'Расширение установлено, но недоступно. Обновите вкладку Yandex и попробуйте снова.',
    NO_YANDEX_TAB: 'Откройте education.yandex.ru в отдельной вкладке и войдите в аккаунт.',
    NOT_AUTHORIZED: 'Вы не авторизованы в Yandex. Войдите в аккаунт на открытой вкладке education.yandex.ru.',
    READY: 'Yandex готов к отправке.',
};

export const YandexSubmission = ({
    variantId,
    variantData,
    getRequestHeaders,
}) => {
    const [extensionStatus, setExtensionStatus] = useState('checking');
    const [extensionMessage, setExtensionMessage] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [flowState, setFlowState] = useState('form');
    const [hour, setHour] = useState('');
    const [minute, setMinute] = useState('');
    const [payload, setPayload] = useState(null);
    const [errorMessage, setErrorMessage] = useState('');

    useEffect(() => {
        let isCancelled = false;

        getYandexExtensionStatus().then((result) => {
            if (isCancelled) {
                return;
            }

            setExtensionStatus(result.status);
            setExtensionMessage(result.message || '');
        });

        return () => {
            isCancelled = true;
        };
    }, [variantId]);

    const recheckExtension = async () => {
        setExtensionStatus('checking');
        setExtensionMessage('');
        const result = await getYandexExtensionStatus();
        setExtensionStatus(result.status);
        setExtensionMessage(result.message || '');
    };

    const updateExtensionStatusFromError = (result) => {
        if (result.error === 'NO_YANDEX_TAB' || result.error === 'NOT_AUTHORIZED') {
            setExtensionStatus(result.error);
            setExtensionMessage(result.message || '');
            return;
        }

        if (
            [
                'EXTENSION_NOT_INSTALLED',
                'EXTENSION_UNAVAILABLE',
                'EXTENSION_TIMEOUT',
                'PAGE_BRIDGE_TIMEOUT',
                'YANDEX_TAB_UNAVAILABLE',
            ].includes(result.error)
        ) {
            setExtensionStatus(
                result.error === 'EXTENSION_NOT_INSTALLED'
                    ? 'NOT_INSTALLED'
                    : 'UNAVAILABLE',
            );
            setExtensionMessage(result.message || '');
        }
    };

    const closeModal = () => {
        if (flowState === 'preparing' || flowState === 'sending') {
            return;
        }

        setIsModalOpen(false);
        setFlowState('form');
        setPayload(null);
        setErrorMessage('');
    };

    const openModal = () => {
        setErrorMessage('');
        setPayload(null);
        setFlowState('form');
        setIsModalOpen(true);
    };

    const handleSolve = async (event) => {
        event.preventDefault();
        setErrorMessage('');
        setFlowState('preparing');

        try {
            const response = await solveYandexVariant(
                variantId,
                Number(hour),
                Number(minute),
                getRequestHeaders(),
            );

            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                throw new Error(
                    getApiErrorMessage(
                        errData,
                        'Не удалось выполнить авторешение',
                    ),
                );
            }

            const data = await response.json();
            setPayload(data);
            setFlowState('confirm');
        } catch (error) {
            setErrorMessage(error.message);
            setFlowState('form');
        }
    };

    const handleConfirm = async () => {
        if (!payload) {
            return;
        }

        setErrorMessage('');
        setFlowState('sending');

        const result = await sendYandexResult(payload);

        if (result.ok) {
            setFlowState('success');
            return;
        }

        updateExtensionStatusFromError(result);
        setErrorMessage(getYandexExtensionErrorMessage(result));
        setFlowState('error');
    };

    const durationLabel = `${Number(hour)} ч ${Number(minute)} мин`;

    const renderModalContent = () => {
        if (flowState === 'form' || flowState === 'preparing') {
            return (
                <form className="kompege-submit-form" onSubmit={handleSolve}>
                    <p className="kompege-submit-text">
                        Укажите, сколько часов и минут решался вариант.
                        Ответы будут подобраны автоматически.
                    </p>
                    <div className="kompege-duration-row">
                        <Input
                            id="yandex-solve-hour"
                            label="Часы"
                            type="number"
                            min="0"
                            step="1"
                            required
                            value={hour}
                            onChange={(event) => setHour(event.target.value)}
                            disabled={flowState === 'preparing'}
                        />
                        <Input
                            id="yandex-solve-minute"
                            label="Минуты"
                            type="number"
                            min="0"
                            max="59"
                            step="1"
                            required
                            value={minute}
                            onChange={(event) => setMinute(event.target.value)}
                            disabled={flowState === 'preparing'}
                        />
                    </div>
                    {errorMessage && (
                        <div className="kompege-submit-error">
                            {errorMessage}
                        </div>
                    )}
                    <div className="kompege-modal-actions">
                        <Button
                            type="submit"
                            isLoading={flowState === 'preparing'}
                            disabled={flowState === 'preparing'}
                        >
                            Авторешить
                        </Button>
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={closeModal}
                            disabled={flowState === 'preparing'}
                        >
                            Отмена
                        </button>
                    </div>
                </form>
            );
        }

        if (flowState === 'confirm' && payload) {
            return (
                <div className="kompege-confirm">
                    <p className="kompege-submit-text">
                        Данные готовы к отправке. Проверьте информацию
                        перед подтверждением.
                    </p>
                    <div className="kompege-confirm-summary">
                        <div>
                            <span>Вариант:</span>{' '}
                            {variantData.title || 'Вариант Yandex'}
                        </div>
                        <div>
                            <span>ID варианта:</span> {payload.variantId}
                        </div>
                        <div>
                            <span>Количество заданий:</span>{' '}
                            {payload.taskAttempts.length}
                        </div>
                        <div>
                            <span>Время решения:</span> {durationLabel}
                        </div>
                    </div>
                    <p className="kompege-submit-hint">
                        Результат будет отправлен в ваш аккаунт Yandex
                        Education. Авторизация выполняется на вкладке
                        education.yandex.ru и не покидает её.
                    </p>
                    <div className="kompege-modal-actions">
                        <Button type="button" onClick={handleConfirm}>
                            Подтвердить отправку
                        </Button>
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => {
                                setErrorMessage('');
                                setPayload(null);
                                setFlowState('form');
                            }}
                        >
                            Назад
                        </button>
                    </div>
                </div>
            );
        }

        if (flowState === 'sending') {
            return (
                <div className="kompege-sending">
                    <span className="spinner"></span>
                    <span>Отправляем результат в Yandex…</span>
                </div>
            );
        }

        if (flowState === 'success') {
            return (
                <div className="kompege-success">
                    <div className="kompege-success-icon">✓</div>
                    <div className="kompege-success-title">
                        Вариант решён и отправлен в Yandex
                    </div>
                    {payload && (
                        <div className="kompege-success-text">
                            Вариант {payload.variantId}
                        </div>
                    )}
                    <Button type="button" onClick={closeModal}>
                        Закрыть
                    </Button>
                </div>
            );
        }

        if (flowState === 'error') {
            return (
                <div className="kompege-error-state">
                    <div className="kompege-submit-error">
                        {errorMessage}
                    </div>
                    <div className="kompege-modal-actions">
                        <Button type="button" onClick={handleConfirm}>
                            Повторить
                        </Button>
                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={closeModal}
                        >
                            Закрыть
                        </button>
                    </div>
                </div>
            );
        }

        return null;
    };

    const statusText = (
        extensionMessage
        || STATUS_MESSAGES[extensionStatus]
        || 'Проверяем подключение к Yandex…'
    );

    return (
        <div className="kompege-submission">
            <div className="kompege-submission-header">
                Авторешение в Yandex
            </div>
            <div className="kompege-submission-status">
                {extensionStatus === 'checking'
                    ? 'Проверяем подключение к Yandex…'
                    : statusText}
            </div>
            <div className="kompege-submission-actions">
                {extensionStatus === 'READY' && (
                    <Button type="button" onClick={openModal}>
                        Авторешить и отправить
                    </Button>
                )}
                {extensionStatus !== 'READY' && extensionStatus !== 'checking' && (
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={recheckExtension}
                    >
                        Проверить снова
                    </button>
                )}
            </div>
            {isModalOpen && (
                <Modal
                    title="Авторешение в Yandex"
                    onClose={closeModal}
                >
                    {renderModalContent()}
                </Modal>
            )}
        </div>
    );
};
