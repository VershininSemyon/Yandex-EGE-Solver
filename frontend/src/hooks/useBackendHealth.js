import { useEffect, useState } from 'react';

const HEALTH_CHECK_INTERVAL_MS = 2000;

export const useBackendHealth = () => {
    const [isBackendAvailable, setIsBackendAvailable] = useState(false);

    useEffect(() => {
        let cancelled = false;
        let timerId;

        const checkHealth = async () => {
            try {
                const response = await fetch('/api/health', {
                    cache: 'no-store',
                });

                if (cancelled) {
                    return;
                }

                if (response.ok) {
                    setIsBackendAvailable(true);
                    return;
                }

                setIsBackendAvailable(false);
            } catch {
                if (cancelled) {
                    return;
                }

                setIsBackendAvailable(false);
            }

            if (!cancelled) {
                timerId = window.setTimeout(
                    checkHealth,
                    HEALTH_CHECK_INTERVAL_MS,
                );
            }
        };

        checkHealth();

        return () => {
            cancelled = true;
            window.clearTimeout(timerId);
        };
    }, []);

    return isBackendAvailable;
};
