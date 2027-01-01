import { VariantResults } from '../../../components/solver';
import { KompegeSubmission } from './KompegeSubmission';
import { KompegeTaskCard } from './KompegeTaskCard';

export const KompegeVariantResults = ({
    variantId,
    variantData,
    showTaskInfo,
    getRequestHeaders,
}) => (
    <VariantResults
        title={variantData.description || 'Вариант Kompege'}
        source="Kompege"
        variantId={variantId}
        tasks={variantData.tasks}
        isDetailed={showTaskInfo}
        header={(
            <KompegeSubmission
                key={variantId}
                variantId={variantId}
                variantData={variantData}
                getRequestHeaders={getRequestHeaders}
            />
        )}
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
