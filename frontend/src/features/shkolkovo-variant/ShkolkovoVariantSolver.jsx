import { useState } from 'react';
import { fetchShkolkovoVariant } from '../../api/variants';
import RateLimitNotice from '../../components/feedback/RateLimitNotice';
import {
    SolverIntro,
    TaskInfoToggle,
    VariantSearchForm,
} from '../../components/solver';
import { Card } from '../../components/ui';
import { useVariantSolver } from '../../hooks/useVariantSolver';
import { ShkolkovoVariantResults } from './components/ShkolkovoVariantResults';

export const ShkolkovoVariantSolver = ({ isBackendAvailable }) => {
    const [showTaskInfo, setShowTaskInfo] = useState(false);
    const solver = useVariantSolver({
        isBackendAvailable,
        initialVariantId: '',
        emptyVariantError: 'Введите хеш варианта или ссылку',
        fetchVariant: fetchShkolkovoVariant,
    });

    return (
        <Card className="fade-in">
            <SolverIntro
                title="Решение варианта Shkolkovo"
                description="Введите хеш варианта или вставьте ссылку с сайта Shkolkovo, чтобы получить готовые ответы на все задания."
            />
            <VariantSearchForm
                onSubmit={solver.handleSubmit}
                inputId="shkolkovo-variant-id"
                inputLabel="Хеш варианта или ссылка"
                inputPlaceholder="Введите id"
                variantId={solver.variantId}
                onVariantIdChange={solver.setVariantId}
                error={solver.error && !solver.variantData ? solver.error : ''}
                isLoading={solver.isLoading}
                disabled={solver.isSubmitDisabled}
                unlimitedAccess={{
                    inputId: 'shkolkovo-unlimited-password',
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
                <ShkolkovoVariantResults
                    variantId={solver.loadedVariantId}
                    variantData={solver.variantData}
                    showTaskInfo={showTaskInfo}
                />
            )}
        </Card>
    );
};
