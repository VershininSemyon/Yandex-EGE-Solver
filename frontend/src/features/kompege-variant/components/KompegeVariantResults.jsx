import { VariantResults } from '../../../components/solver';
import { KompegeTaskCard } from './KompegeTaskCard';

export const KompegeVariantResults = ({ variantData, showTaskInfo }) => (
    <VariantResults
        title={variantData.description || 'Вариант Kompege'}
        isDetailed={showTaskInfo}
    >
        {variantData.tasks.map((task, index) => (
            <KompegeTaskCard
                key={`${task.task_id}-${task.ege_number}-${index}`}
                task={task}
                showTaskInfo={showTaskInfo}
            />
        ))}
    </VariantResults>
);
