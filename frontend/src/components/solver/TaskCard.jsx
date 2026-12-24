import { TaskAnswers } from './TaskAnswers';

export const TaskCard = ({
    egeNumber,
    answers,
    badgeClassName,
    showTaskInfo,
    details,
}) => (
    <div className="task-card">
        <div className="task-header">
            <span className="task-number">№ {egeNumber}</span>
        </div>
        <TaskAnswers
            answers={answers}
            badgeClassName={badgeClassName}
        />
        {showTaskInfo && details}
    </div>
);
