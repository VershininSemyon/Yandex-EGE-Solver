import { VariantResults } from '../../../components/solver';
import { YandexTaskCard } from './YandexTaskCard';

export const YandexVariantResults = ({ variantData, showTaskInfo }) => (
    <VariantResults
        title={variantData.title || 'Без названия'}
        isDetailed={showTaskInfo}
    >
        {variantData.tasks.map((task, index) => (
            <YandexTaskCard
                key={`${task.task_id}-${task.ege_number}-${index}`}
                task={task}
                showTaskInfo={showTaskInfo}
            />
        ))}
    </VariantResults>
);
