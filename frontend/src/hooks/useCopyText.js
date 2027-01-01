import { useEffect, useRef, useState } from 'react';

const copyText = async (text) => {
    try {
        await navigator.clipboard.writeText(text);
        return;
    } catch {
        // Fallback for browsers without clipboard access.
    }

    const focusedElement = document.activeElement;
    const field = document.createElement('textarea');
    field.value = text;
    field.style.cssText = 'position:fixed;top:0;left:-9999px;';
    document.body.append(field);
    try {
        field.select();
        if (!document.execCommand('copy')) {
            throw new Error('Не удалось скопировать. Выделите ответ и скопируйте вручную.');
        }
    } finally {
        field.remove();
        focusedElement?.focus({ preventScroll: true });
    }
};

export const useCopyText = () => {
    const [message, setMessage] = useState('');
    const timer = useRef();
    const mounted = useRef(false);

    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            clearTimeout(timer.current);
        };
    }, []);

    const copy = async (text) => {
        let result;
        try {
            await copyText(text);
            result = 'Скопировано';
        } catch {
            result = 'Не удалось скопировать. Выделите текст и скопируйте вручную.';
        }
        if (mounted.current) {
            setMessage(result);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setMessage(''), 3000);
        }
    };

    return { copy, message };
};
