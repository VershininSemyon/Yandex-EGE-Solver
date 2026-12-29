import { useState } from 'react';
import { fetchYandexVariant } from '../../api/variants';
import RateLimitNotice from '../../components/feedback/RateLimitNotice';
import {
    SolverIntro,
    TaskInfoToggle,
    VariantSearchForm,
} from '../../components/solver';
import { Card } from '../../components/ui';
import { useVariantSolver } from '../../hooks/useVariantSolver';
import { YandexVariantResults } from './components/YandexVariantResults';

export const YandexVariantSolver = ({ isBackendAvailable }) => {
    const [showTaskInfo, setShowTaskInfo] = useState(false);
    const solver = useVariantSolver({
        isBackendAvailable,
        initialVariantId: '',
        emptyVariantError: 'Введите UUID или ссылку на вариант',
        fetchVariant: fetchYandexVariant,
    });

    return (
        <Card className="fade-in">
            <SolverIntro
                title="Поиск и решение варианта"
                description="Введите UUID варианта или вставьте ссылку с сайта Yandex, чтобы получить готовые ответы на все задания."
            />
            <VariantSearchForm
                onSubmit={solver.handleSubmit}
                inputId="variant-id"
                inputLabel="UUID варианта или ссылка"
                inputPlaceholder="Введите id"
                variantId={solver.variantId}
                onVariantIdChange={solver.setVariantId}
                error={solver.error && !solver.variantData ? solver.error : ''}
                isLoading={solver.isLoading}
                disabled={solver.isSubmitDisabled}
                unlimitedAccess={{
                    inputId: 'yandex-unlimited-password',
                    ...solver.unlimitedAccess,
                }}
            />
            <TaskInfoToggle
                checked={showTaskInfo}
                onChange={setShowTaskInfo}
            />
            <RateLimitNotice
                secondsLeft={solver.rateLimitSeconds}
                message={solver.rateLimitMessage}
            />
            {solver.variantData && (
                <YandexVariantResults
                    variantId={solver.variantId.trim()}
                    variantData={solver.variantData}
                    showTaskInfo={showTaskInfo}
                    getRequestHeaders={solver.getRequestHeaders}
                />
            )}
        </Card>
    );
};
