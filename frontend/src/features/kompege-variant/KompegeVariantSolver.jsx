import { useState } from 'react';
import { fetchKompegeVariant } from '../../api/variants';
import RateLimitNotice from '../../components/feedback/RateLimitNotice';
import {
    SolverIntro,
    TaskInfoToggle,
    VariantSearchForm,
} from '../../components/solver';
import { Card } from '../../components/ui';
import { useVariantSolver } from '../../hooks/useVariantSolver';
import { KompegeVariantResults } from './components/KompegeVariantResults';

export const KompegeVariantSolver = ({ isBackendAvailable }) => {
    const [showTaskInfo, setShowTaskInfo] = useState(false);
    const solver = useVariantSolver({
        isBackendAvailable,
        initialVariantId: '25250734',
        emptyVariantError: 'Введите ID варианта',
        fetchVariant: fetchKompegeVariant,
    });

    return (
        <Card className="fade-in">
            <SolverIntro
                title="Решение варианта Kompege"
                description="Введите ID варианта с сайта Kompege, чтобы получить готовые ответы на все задания."
            />
            <VariantSearchForm
                onSubmit={solver.handleSubmit}
                inputId="kompege-variant-id"
                inputLabel="ID варианта (например: 25250734)"
                inputPlaceholder="25250734"
                variantId={solver.variantId}
                onVariantIdChange={solver.setVariantId}
                error={solver.error && !solver.variantData ? solver.error : ''}
                isLoading={solver.isLoading}
                disabled={solver.isSubmitDisabled}
                unlimitedAccess={{
                    inputId: 'kompege-unlimited-password',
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
                <KompegeVariantResults
                    variantId={solver.variantId.trim()}
                    variantData={solver.variantData}
                    showTaskInfo={showTaskInfo}
                    getRequestHeaders={solver.getRequestHeaders}
                />
            )}
        </Card>
    );
};
