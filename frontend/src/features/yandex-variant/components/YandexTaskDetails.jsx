import FormattedText from '../../../components/markdown/FormattedText';
import { TaskInfoRow, TaskSection } from '../../../components/solver';

export const YandexTaskDetails = ({ task }) => (
    <div className="task-info">
        {task.task_id && (
            <TaskInfoRow label="ID задания" value={task.task_id} />
        )}
        {task.comment && (
            <TaskInfoRow label="Комментарий" value={task.comment} />
        )}
        {task.text && (
            <TaskSection title="Условие" className="task-yandex-text">
                <FormattedText text={task.text} />
            </TaskSection>
        )}
        {task.solution && (
            <TaskSection
                title="Решение"
                className="task-solve-text task-yandex-text"
            >
                <FormattedText text={task.solution} />
            </TaskSection>
        )}
    </div>
);
