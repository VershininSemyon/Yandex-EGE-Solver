import { TaskCard } from '../../../components/solver';
import { YandexTaskDetails } from './YandexTaskDetails';

export const YandexTaskCard = ({ task, showTaskInfo }) => (
    <TaskCard
        egeNumber={task.ege_number}
        answers={task.answers}
        showTaskInfo={showTaskInfo}
        details={<YandexTaskDetails task={task} />}
    />
);
