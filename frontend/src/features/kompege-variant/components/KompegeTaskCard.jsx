import { TaskCard } from '../../../components/solver';
import { KompegeTaskDetails } from './KompegeTaskDetails';

export const KompegeTaskCard = ({ task, showTaskInfo }) => (
    <TaskCard
        egeNumber={task.ege_number}
        answers={task.key ? [task.key] : []}
        badgeClassName="kompege-badge"
        showTaskInfo={showTaskInfo}
        details={<KompegeTaskDetails task={task} />}
    />
);
