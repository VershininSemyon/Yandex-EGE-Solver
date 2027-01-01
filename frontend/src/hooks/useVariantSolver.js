import { useState } from 'react';
import { getApiErrorMessage } from '../api/errors';
import { getRetryAfterSeconds, useRateLimit } from './useRateLimit';
import { useUnlimitedAccess } from './useUnlimitedAccess';

export const useVariantSolver = ({
    isBackendAvailable,
    initialVariantId = '',
    emptyVariantError,
    fetchVariant,
}) => {
    const [variantId, setVariantId] = useState(initialVariantId);
    const [variantData, setVariantData] = useState(null);
    const [loadedVariantId, setLoadedVariantId] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [rateLimitSeconds, setRateLimitSeconds] = useRateLimit();
    const {
        password,
        setPassword,
        isOpen,
        toggle,
        hasPassword,
        getRequestHeaders,
        handleRateLimit,
        handleSuccess,
        rateLimitMessage,
    } = useUnlimitedAccess(rateLimitSeconds);

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!isBackendAvailable) {
            return;
        }
        if (rateLimitSeconds > 0 && !hasPassword) {
            return;
        }

        setError('');
        setVariantData(null);

        const trimmedVariantId = variantId.trim();
        if (!trimmedVariantId) {
            setError(emptyVariantError);
            return;
        }

        setIsLoading(true);
        try {
            const response = await fetchVariant(
                trimmedVariantId,
                getRequestHeaders(),
            );

            if (response.status === 429) {
                const errData = await response.json().catch(() => ({}));
                setRateLimitSeconds(getRetryAfterSeconds(response, errData));
                handleRateLimit();
                return;
            }

            setRateLimitSeconds(0);
            handleSuccess();

            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                throw new Error(getApiErrorMessage(errData));
            }

            const data = await response.json();
            setVariantData(data);
            setLoadedVariantId(trimmedVariantId);
        } catch (err) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    return {
        variantId,
        setVariantId,
        variantData,
        loadedVariantId,
        error,
        isLoading,
        rateLimitSeconds,
        rateLimitMessage,
        handleSubmit,
        getRequestHeaders,
        isSubmitDisabled:
            isLoading
            || !isBackendAvailable
            || (rateLimitSeconds > 0 && !hasPassword),
        unlimitedAccess: {
            isOpen,
            onToggle: toggle,
            password,
            onPasswordChange: setPassword,
        },
    };
};
