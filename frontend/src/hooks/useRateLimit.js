import { useEffect, useState } from 'react';

const DEFAULT_RETRY_AFTER_SECONDS = 3600;

export const getRetryAfterSeconds = (response, data) => {
    const candidates = [
        data?.retry_after_seconds,
        response.headers.get('Retry-After'),
    ];

    for (const value of candidates) {
        const seconds = Number(value);

        if (Number.isFinite(seconds) && seconds > 0) {
            return Math.ceil(seconds);
        }
    }

    return DEFAULT_RETRY_AFTER_SECONDS;
};

export const useRateLimit = () => {
    const [secondsLeft, setSecondsLeft] = useState(0);

    useEffect(() => {
        if (secondsLeft <= 0) {
            return undefined;
        }

        const timerId = window.setTimeout(() => {
            setSecondsLeft((seconds) => Math.max(seconds - 1, 0));
        }, 1000);

        return () => window.clearTimeout(timerId);
    }, [secondsLeft]);

    return [secondsLeft, setSecondsLeft];
};
