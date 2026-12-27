import { TaskInfoRow, TaskSection } from '../../../components/solver';

export const ShkolkovoTaskDetails = ({ task }) => (
    <div className="task-info">
        {task.task_id > 0 && (
            <TaskInfoRow label="ID задания" value={task.task_id} />
        )}
        {task.difficulty && (
            <TaskInfoRow label="Сложность" value={task.difficulty} />
        )}
        {task.max_points > 0 && (
            <TaskInfoRow label="Максимальный балл" value={task.max_points} />
        )}
        {task.sources?.length > 0 && (
            <TaskInfoRow label="Источник" value={task.sources.join(', ')} />
        )}
        {task.solution && (
            <TaskSection
                title="Решение"
                className="task-solve-text task-shkolkovo-text"
                html={task.solution}
            />
        )}
    </div>
);
