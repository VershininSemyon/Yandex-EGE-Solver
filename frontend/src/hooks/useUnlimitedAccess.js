import { useState } from 'react';

const ENTER_PASSWORD_MESSAGE = 'Введите пароль для безлимита';
const WRONG_PASSWORD_MESSAGE = 'Неверный пароль';

export const useUnlimitedAccess = (rateLimitSeconds) => {
    const [password, setPassword] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const [rateLimitHadPassword, setRateLimitHadPassword] = useState(false);

    const normalizedPassword = password.trim();
    const hasPassword = normalizedPassword.length > 0;

    const toggle = () => setIsOpen((open) => !open);

    const getRequestHeaders = () => (
        hasPassword
            ? { 'X-Rate-Limit-Skip-Password': normalizedPassword }
            : {}
    );

    const handleRateLimit = () => {
        setIsOpen(true);
        setRateLimitHadPassword(hasPassword);
    };

    const handleSuccess = () => {
        setIsOpen(false);
        setRateLimitHadPassword(false);
    };

    const rateLimitMessage = rateLimitSeconds > 0
        ? (
            rateLimitHadPassword
                ? WRONG_PASSWORD_MESSAGE
                : ENTER_PASSWORD_MESSAGE
        )
        : '';

    return {
        password,
        setPassword,
        isOpen,
        toggle,
        hasPassword,
        getRequestHeaders,
        handleRateLimit,
        handleSuccess,
        rateLimitMessage,
    };
};
