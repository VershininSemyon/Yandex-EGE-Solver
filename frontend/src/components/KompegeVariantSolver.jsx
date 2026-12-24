import { useState } from 'react';
import RateLimitNotice from './RateLimitNotice';
import UnlimitedAccessControl from './UnlimitedAccessControl';
import { Input, Button, Card } from './ui';
import {
    getRetryAfterSeconds,
    useRateLimit,
} from '../hooks/useRateLimit';
import { useUnlimitedAccess } from '../hooks/useUnlimitedAccess';

const DIFFICULTY_LABELS = {
    0: 'Лёгкое',
    1: 'Среднее',
    2: 'Сложное',
    3: 'Гроб',
};

const getDifficultyLabel = (difficulty) => {
    if (difficulty === null || difficulty === undefined) {
        return '—';
    }

    return DIFFICULTY_LABELS[difficulty] ?? difficulty;
};

const extractHtmlBody = (html) => {
    if (!html) {
        return '';
    }

    const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    return bodyMatch ? bodyMatch[1] : html;
};

const KompegeVariantSolver = ({ isBackendAvailable }) => {
    const [variantId, setVariantId] = useState('25250734');
    const [variantData, setVariantData] = useState(null);
    const [showTaskInfo, setShowTaskInfo] = useState(false);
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

        if (!variantId.trim()) {
            setError('Введите ID варианта');
            return;
        }

        setIsLoading(true);
        try {
            const response = await fetch(
                `/api/kompege/variants/${encodeURIComponent(variantId.trim())}`,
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
            <h2>Решение варианта Kompege</h2>
            <p className="text-muted">
                Введите ID варианта с сайта Kompege, чтобы получить готовые ответы на все задания.
            </p>

            <form onSubmit={handleSubmit} className="form">
                <Input
                    id="kompege-variant-id"
                    label="ID варианта (например: 25250734)"
                    type="text"
                    placeholder="25250734"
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
                    inputId="kompege-unlimited-password"
                    isOpen={isOpen}
                    onToggle={toggle}
                    password={password}
                    onPasswordChange={setPassword}
                />
            </form>

            <label className="task-info-toggle">
                <span className="toggle-switch">
                    <input
                        type="checkbox"
                        role="switch"
                        checked={showTaskInfo}
                        onChange={(e) => setShowTaskInfo(e.target.checked)}
                    />
                    <span className="toggle-slider" aria-hidden="true" />
                </span>
                <span>Показывать информацию о заданиях</span>
            </label>

            <RateLimitNotice
                secondsLeft={rateLimitSeconds}
                message={rateLimitMessage}
            />

            {variantData && (
                <div className="result-container fade-in">
                    <h3 className="variant-title">
                        {variantData.description || 'Вариант Kompege'}
                    </h3>
                    <div
                        className={`tasks-grid ${
                            showTaskInfo ? 'tasks-grid-detailed' : ''
                        }`}
                    >
                        {variantData.tasks.map((task, index) => (
                            <div
                                key={`${task.task_id}-${task.ege_number}-${index}`}
                                className="task-card"
                            >
                                <div className="task-header">
                                    <span className="task-number">
                                        № {task.ege_number}
                                    </span>
                                </div>
                                <div className="task-answers">
                                    {task.key ? (
                                        <span className="answer-badge kompege-badge">
                                            {task.key}
                                        </span>
                                    ) : (
                                        <span className="no-answer">
                                            Ответ не найден
                                        </span>
                                    )}
                                </div>

                                {showTaskInfo && (
                                    <div className="task-info">
                                        <div className="task-info-row">
                                            <span className="task-info-label">
                                                ID задания:
                                            </span>{' '}
                                            {task.task_id}
                                        </div>
                                        <div className="task-info-row">
                                            <span className="task-info-label">
                                                Сложность:
                                            </span>{' '}
                                            {getDifficultyLabel(task.difficulty)}
                                        </div>
                                        {task.comment && (
                                            <div className="task-info-row">
                                                <span className="task-info-label">
                                                    Комментарий:
                                                </span>{' '}
                                                {task.comment}
                                            </div>
                                        )}
                                        {task.text && (
                                            <div className="task-section">
                                                <div className="task-section-title">
                                                    Условие
                                                </div>
                                                <div
                                                    className="task-text"
                                                    dangerouslySetInnerHTML={{
                                                        __html: extractHtmlBody(task.text),
                                                    }}
                                                />
                                            </div>
                                        )}
                                        {task.solve_text && (
                                            <div className="task-section">
                                                <div className="task-section-title">
                                                    Решение
                                                </div>
                                                <div
                                                    className="task-text task-solve-text"
                                                    dangerouslySetInnerHTML={{
                                                        __html: task.solve_text,
                                                    }}
                                                />
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </Card>
    );
};

export default KompegeVariantSolver;
