import { useEffect, useState } from 'react';
import { getApiErrorMessage } from '../../../api/errors';
import { solveKompegeVariant } from '../../../api/variants';
import { Modal } from '../../../components/modal/Modal';
import { Button, Input } from '../../../components/ui';
import {
    getKompegeExtensionErrorMessage,
    getKompegeExtensionStatus,
    sendKompegeResult,
} from '../utils/kompegeExtension';

const STATUS_MESSAGES = {
    NOT_INSTALLED: 'Расширение Kompege Connector не установлено. Установите его из папки extension/kompege-connector и обновите страницу.',
    UNAVAILABLE: 'Расширение установлено, но недоступно. Обновите вкладку Kompege и попробуйте снова.',
    NO_KOMPEGE_TAB: 'Откройте kompege.ru в отдельной вкладке и войдите в аккаунт.',
    NOT_AUTHORIZED: 'Вы не авторизованы в Kompege. Войдите в аккаунт на открытой вкладке kompege.ru.',
    READY: 'Kompege готов к отправке.',
};

export const KompegeSubmission = ({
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

        getKompegeExtensionStatus().then((result) => {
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
        const result = await getKompegeExtensionStatus();
        setExtensionStatus(result.status);
        setExtensionMessage(result.message || '');
    };

    const updateExtensionStatusFromError = (result) => {
        if (result.error === 'NO_KOMPEGE_TAB' || result.error === 'NOT_AUTHORIZED') {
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
                'KOMPEGE_TAB_UNAVAILABLE',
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
            const response = await solveKompegeVariant(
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

        const result = await sendKompegeResult(payload);

        if (result.ok) {
            setFlowState('success');
            return;
        }

        updateExtensionStatusFromError(result);
        setErrorMessage(getKompegeExtensionErrorMessage(result));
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
                            id="kompege-solve-hour"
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
                            id="kompege-solve-minute"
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
                            {variantData.description || 'Вариант Kompege'}
                        </div>
                        <div>
                            <span>ID варианта:</span> {payload.kim}
                        </div>
                        <div>
                            <span>Количество заданий:</span>{' '}
                            {payload.result.length}
                        </div>
                        <div>
                            <span>Время решения:</span> {durationLabel}
                        </div>
                    </div>
                    <p className="kompege-submit-hint">
                        Результат будет отправлен в ваш аккаунт Kompege.
                        Токен авторизации не покидает страницу Kompege.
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
                    <span>Отправляем результат в Kompege…</span>
                </div>
            );
        }

        if (flowState === 'success') {
            return (
                <div className="kompege-success">
                    <div className="kompege-success-icon">✓</div>
                    <div className="kompege-success-title">
                        Вариант решён и отправлен в Kompege
                    </div>
                    {payload && (
                        <div className="kompege-success-text">
                            Вариант {payload.kim}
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
        || 'Проверяем подключение к Kompege…'
    );

    return (
        <div className="kompege-submission">
            <div className="kompege-submission-header">
                Авторешение в Kompege
            </div>
            <div className="kompege-submission-status">
                {extensionStatus === 'checking'
                    ? 'Проверяем подключение к Kompege…'
                    : statusText}
            </div>
            <div className="kompege-submission-actions">
                {extensionStatus === 'ready' && (
                    <Button type="button" onClick={openModal}>
                        Авторешить и отправить
                    </Button>
                )}
                {extensionStatus !== 'ready' && extensionStatus !== 'checking' && (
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
                    title="Авторешение в Kompege"
                    onClose={closeModal}
                >
                    {renderModalContent()}
                </Modal>
            )}
        </div>
    );
};
