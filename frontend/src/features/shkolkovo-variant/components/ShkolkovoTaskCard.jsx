import { TaskCard } from '../../../components/solver';
import { ShkolkovoTaskDetails } from './ShkolkovoTaskDetails';

export const ShkolkovoTaskCard = ({ task, showTaskInfo }) => (
    <TaskCard
        egeNumber={task.ege_number}
        answers={task.answers}
        badgeClassName="shkolkovo-badge"
        showTaskInfo={showTaskInfo}
        details={<ShkolkovoTaskDetails task={task} />}
    />
);
