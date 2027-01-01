import { useCallback, useEffect, useRef, useState } from 'react';
import { deleteSolution, fetchSolution, fetchSolutions } from '../../api/solutions';
import { Modal } from '../../components/modal/Modal';
import { TaskInfoToggle, VariantResults } from '../../components/solver';
import { Button, Card } from '../../components/ui';
import { pluralize } from '../../utils/pluralize';
import { KompegeTaskCard } from '../kompege-variant/components/KompegeTaskCard';
import { ShkolkovoTaskCard } from '../shkolkovo-variant/components/ShkolkovoTaskCard';
import { YandexTaskCard } from '../yandex-variant/components/YandexTaskCard';
import './solutions.css';

const PROVIDERS = {
    yandex: { title: 'Yandex', TaskCard: YandexTaskCard },
    kompege: { title: 'Kompege', TaskCard: KompegeTaskCard },
    shkolkovo: { title: 'Школково', TaskCard: ShkolkovoTaskCard },
};

const formatDate = (value) => new Date(value).toLocaleString('ru-RU', {
    day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

export const MySolutions = ({ isBackendAvailable }) => {
    const [solutions, setSolutions] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [openingId, setOpeningId] = useState(null);
    const [details, setDetails] = useState(null);
    const [showTaskInfo, setShowTaskInfo] = useState(false);
    const [pendingDelete, setPendingDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState('');
    const listRequest = useRef(null);
    const detailRequest = useRef(null);
    const deleteRequest = useRef(null);

    const loadSolutions = useCallback(() => {
        listRequest.current?.abort();
        const controller = new AbortController();
        listRequest.current = controller;
        return fetchSolutions(controller.signal).then((data) => {
            if (controller.signal.aborted) return;
            setSolutions([...data].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
            setError('');
        }).catch((failure) => {
            if (!controller.signal.aborted) setError(failure.message);
        }).finally(() => {
            if (!controller.signal.aborted) setIsLoading(false);
        });
    }, []);

    useEffect(() => {
        if (isBackendAvailable) loadSolutions();
        return () => {
            listRequest.current?.abort();
            detailRequest.current?.abort();
            deleteRequest.current?.abort();
        };
    }, [isBackendAvailable, loadSolutions]);

    const openSolution = async (solution) => {
        detailRequest.current?.abort();
        const controller = new AbortController();
        detailRequest.current = controller;
        setOpeningId(solution.id);
        setError('');
        try {
            const data = await fetchSolution(solution.id, controller.signal);
            if (!PROVIDERS[data.variant.variant_type]) throw new Error('Неизвестная платформа решения');
            setDetails(data);
        } catch (failure) {
            if (!controller.signal.aborted) setError(failure.message);
        } finally {
            if (!controller.signal.aborted) setOpeningId(null);
        }
    };

    const confirmDelete = async () => {
        const solution = pendingDelete;
        const controller = new AbortController();
        deleteRequest.current = controller;
        setIsDeleting(true);
        setDeleteError('');
        try {
            try {
                await deleteSolution(solution.id, controller.signal);
            } catch (failure) {
                if (failure.status !== 404) throw failure;
            }
            setSolutions((items) => items.filter((item) => item.id !== solution.id));
            setPendingDelete(null);
        } catch (failure) {
            if (!controller.signal.aborted) setDeleteError(failure.message);
        } finally {
            if (!controller.signal.aborted) setIsDeleting(false);
        }
    };

    if (details) {
        const provider = PROVIDERS[details.variant.variant_type];
        const TaskCard = provider.TaskCard;
        return (
            <Card className="fade-in">
                <button type="button" className="btn btn-secondary" onClick={() => setDetails(null)}>
                    ← К моим решениям
                </button>
                <p className="solutions-meta">
                    {provider.title} · {formatDate(details.variant.created_at)}
                </p>
                <p className="solutions-id">ID варианта: {details.variant.variant_id}</p>
                <TaskInfoToggle checked={showTaskInfo} onChange={setShowTaskInfo} />
                <VariantResults
                    title={details.tasks.title || details.tasks.description || `Вариант ${provider.title}`}
                    isDetailed={showTaskInfo}
                >
                    {details.tasks.tasks.map((task, index) => (
                        <TaskCard
                            key={`${task.task_id}-${task.ege_number}-${index}`}
                            task={task}
                            showTaskInfo={showTaskInfo}
                        />
                    ))}
                </VariantResults>
                {details.tasks.tasks.length === 0 && <p className="solutions-meta">В этом варианте нет заданий.</p>}
            </Card>
        );
    }

    return (
        <Card className="fade-in">
            <div className="solutions-heading">
                <div>
                    <h2 className="instructions-title">Мои решения</h2>
                    <p className="solutions-meta">{solutions.length} {pluralize(solutions.length, 'решение', 'решения', 'решений')}</p>
                </div>
                <button
                    type="button" className="btn btn-secondary"
                    onClick={() => { setIsLoading(true); setError(''); loadSolutions(); }}
                    disabled={!isBackendAvailable || isLoading || openingId !== null || isDeleting}
                >
                    Обновить
                </button>
            </div>
            <p className="instructions-text">
                Варианты сохраняются автоматически после получения ответов.
                Список привязан к текущему IP-адресу и может измениться при смене сети.
            </p>
            {!isBackendAvailable && <p role="status" className="solutions-meta">Ожидаем подключения к серверу…</p>}
            {isBackendAvailable && isLoading && <p role="status" className="solutions-meta">Загружаем решения…</p>}
            {error && <p role="alert" className="error-message">{error}</p>}
            {isBackendAvailable && !isLoading && !error && solutions.length === 0 && (
                <div className="solutions-empty">
                    <h3>Пока нет сохранённых решений</h3>
                    <p>Получите ответы на вариант — он появится здесь автоматически.</p>
                </div>
            )}
            <div className="solutions-list" aria-busy={isLoading}>
                {solutions.map((solution) => (
                    <article className="task-card solution-card" key={solution.id}>
                        <div className="solution-summary">
                            <h3>Вариант {PROVIDERS[solution.variant_type]?.title || solution.variant_type}</h3>
                            <p className="solutions-id">ID: {solution.variant_id}</p>
                            <p className="solutions-meta">
                                {solution.tasks_count} {pluralize(solution.tasks_count, 'задание', 'задания', 'заданий')}
                                {' · '}{formatDate(solution.created_at)}
                            </p>
                        </div>
                        <div className="solution-actions">
                            <Button
                                onClick={() => openSolution(solution)}
                                isLoading={openingId === solution.id}
                                disabled={!isBackendAvailable || isLoading || openingId !== null || isDeleting}
                            >
                                Посмотреть
                            </Button>
                            <button
                                type="button" className="btn btn-secondary solution-delete"
                                disabled={!isBackendAvailable || isLoading || openingId !== null || isDeleting}
                                onClick={() => { setDeleteError(''); setPendingDelete(solution); }}
                                aria-label={`Удалить вариант ${solution.variant_id}`}
                            >
                                Удалить
                            </button>
                        </div>
                    </article>
                ))}
            </div>
            {pendingDelete && (
                <Modal title="Удалить решение?" onClose={() => { if (!isDeleting) setPendingDelete(null); }}>
                    <p className="instructions-text">
                        Вариант {pendingDelete.variant_id} будет удалён из истории решений.
                    </p>
                    {deleteError && <p role="alert" className="error-message">{deleteError}</p>}
                    <div className="solution-actions">
                        <Button onClick={confirmDelete} isLoading={isDeleting}>Удалить решение</Button>
                        <button type="button" className="btn btn-secondary" disabled={isDeleting} onClick={() => setPendingDelete(null)}>
                            Отмена
                        </button>
                    </div>
                </Modal>
            )}
        </Card>
    );
};
