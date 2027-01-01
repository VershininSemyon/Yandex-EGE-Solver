import { VariantResults } from '../../../components/solver';
import { YandexSubmission } from './YandexSubmission';
import { YandexTaskCard } from './YandexTaskCard';

export const YandexVariantResults = ({
    variantId,
    variantData,
    showTaskInfo,
    getRequestHeaders,
}) => (
    <VariantResults
        title={variantData.title || 'Без названия'}
        source="Yandex"
        variantId={variantId}
        tasks={variantData.tasks}
        isDetailed={showTaskInfo}
        header={(
            <YandexSubmission
                key={variantId}
                variantId={variantId}
                variantData={variantData}
                getRequestHeaders={getRequestHeaders}
            />
        )}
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
