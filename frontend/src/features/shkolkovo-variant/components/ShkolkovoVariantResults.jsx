import { VariantResults } from '../../../components/solver';
import { ShkolkovoTaskCard } from './ShkolkovoTaskCard';

export const ShkolkovoVariantResults = ({ variantData, showTaskInfo }) => (
    <VariantResults
        title={variantData.title || 'Вариант Shkolkovo'}
        isDetailed={showTaskInfo}
    >
        {variantData.tasks.map((task, index) => (
            <ShkolkovoTaskCard
                key={`${task.task_id}-${task.ege_number}-${index}`}
                task={task}
                showTaskInfo={showTaskInfo}
            />
        ))}
    </VariantResults>
);
