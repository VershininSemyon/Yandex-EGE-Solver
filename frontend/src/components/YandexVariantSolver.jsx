import { useState } from 'react';
import RateLimitNotice from './RateLimitNotice';
import UnlimitedAccessControl from './UnlimitedAccessControl';
import { Input, Button, Card } from './ui';
import {
    getRetryAfterSeconds,
    useRateLimit,
} from '../hooks/useRateLimit';
import { useUnlimitedAccess } from '../hooks/useUnlimitedAccess';

const YandexVariantSolver = ({ isBackendAvailable }) => {
    const [variantId, setVariantId] = useState('');
    const [variantData, setVariantData] = useState(null);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [rateLimitSeconds, setRateLimitSeconds] = useRateLimit();
    const {
        password,
        setPassword,
        isOpen,
        toggle,
        hasPassword,
        getRequestHeaders,
        handleRateLimit,
        handleSuccess,
        rateLimitMessage,
    } = useUnlimitedAccess(rateLimitSeconds);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!isBackendAvailable) {
            return;
        }
        if (rateLimitSeconds > 0 && !hasPassword) {
            return;
        }

        setError('');
        setVariantData(null);

        const trimmedVariantId = variantId.trim();
        if (!trimmedVariantId) {
            setError('Введите UUID или ссылку на вариант');
            return;
        }

        setIsLoading(true);
        try {
            const response = await fetch(
                `/api/yandex/variants/${encodeURIComponent(trimmedVariantId)}`,
                {
                    headers: getRequestHeaders(),
                },
            );
            if (response.status === 429) {
                const errData = await response.json().catch(() => ({}));
                setRateLimitSeconds(getRetryAfterSeconds(response, errData));
                handleRateLimit();
                return;
            }

            setRateLimitSeconds(0);
            handleSuccess();

            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                let errorMsg = 'Не удалось получить вариант';
                if (errData.detail) {
                    errorMsg = Array.isArray(errData.detail)
                        ? errData.detail.map(error => error.msg).join(', ')
                        : errData.detail;
                }
                throw new Error(errorMsg);
            }
            const data = await response.json();
            setVariantData(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Card className="fade-in">
            <h2>Поиск и решение варианта</h2>
            <p className="text-muted">
                Введите UUID варианта или вставьте ссылку с сайта Yandex, чтобы получить готовые ответы на все задания.
            </p>

            <form onSubmit={handleSubmit} className="form">
                <Input
                    id="variant-id"
                    label="UUID варианта или ссылка"
                    type="text"
                    placeholder="https://education.yandex.ru/ege/inf/collections/.../task/1"
                    value={variantId}
                    onChange={(e) => setVariantId(e.target.value)}
                    error={error && !variantData ? error : ''}
                />
                <Button
                    type="submit"
                    isLoading={isLoading}
                    disabled={
                        isLoading
                        || !isBackendAvailable
                        || (rateLimitSeconds > 0 && !hasPassword)
                    }
                >
                    Получить ответы
                </Button>
                <UnlimitedAccessControl
                    inputId="yandex-unlimited-password"
                    isOpen={isOpen}
                    onToggle={toggle}
                    password={password}
                    onPasswordChange={setPassword}
                />
            </form>

            <RateLimitNotice
                secondsLeft={rateLimitSeconds}
                message={rateLimitMessage}
            />

            {variantData && (
                <div className="result-container fade-in">
                    <h3 className="variant-title">{variantData.title || 'Без названия'}</h3>
                    <div className="tasks-grid">
                        {variantData.tasks.map((task) => (
                            <div key={task.number} className="task-card">
                                <div className="task-header">
                                    <span className="task-number">№ {task.number}</span>
                                </div>
                                <div className="task-answers">
                                    {task.answers.length > 0 ? (
                                        task.answers.map((ans, idx) => (
                                            <span key={idx} className="answer-badge">
                                                {ans}
                                            </span>
                                        ))
                                    ) : (
                                        <span className="no-answer">Ответ не найден</span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </Card>
    );
};

export default YandexVariantSolver;
