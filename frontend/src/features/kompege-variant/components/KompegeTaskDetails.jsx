import { TaskInfoRow, TaskSection } from '../../../components/solver';
import { KompegeTaskText } from './KompegeTaskText';
import {
    extractHtmlBody,
    getDifficultyLabel,
} from '../utils/kompegeTask';

export const KompegeTaskDetails = ({ task }) => (
    <div className="task-info">
        <TaskInfoRow label="ID задания" value={task.task_id} />
        <TaskInfoRow
            label="Сложность"
            value={getDifficultyLabel(task.difficulty)}
        />
        {task.comment && (
            <TaskInfoRow label="Комментарий" value={task.comment} />
        )}
        {task.text && (
            <TaskSection title="Условие">
                <KompegeTaskText html={extractHtmlBody(task.text)} />
            </TaskSection>
        )}
        {task.solve_text && (
            <TaskSection
                title="Решение"
                className="task-solve-text"
            >
                <KompegeTaskText html={task.solve_text} />
            </TaskSection>
        )}
    </div>
);
