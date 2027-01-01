import { useState } from 'react';
import { useCopyText } from '../../hooks/useCopyText';
import { formatAnswers } from '../../utils/answers';

export const VariantActions = ({ tasks, resultRef }) => {
    const { copy, message } = useCopyText();
    const [isPreparing, setIsPreparing] = useState(false);
    const [printError, setPrintError] = useState('');

    const exportPdf = async () => {
        const result = resultRef.current;
        setIsPreparing(true);
        setPrintError('');
        let timeout;
        try {
            const images = [...result.querySelectorAll('img')];
            images.forEach((image) => { image.loading = 'eager'; });
            await Promise.race([
                Promise.all([
                    document.fonts.ready,
                    ...images.map((image) => image.decode().catch(() => {})),
                ]),
                new Promise((_, reject) => {
                    timeout = setTimeout(() => reject(new Error(
                        'Изображения ещё загружаются. Попробуйте экспортировать повторно.',
                    )), 15000);
                }),
            ]);
            if (result.isConnected && !result.closest('[hidden]')) {
                window.print();
            }
        } catch (error) {
            setPrintError(error.message);
        } finally {
            clearTimeout(timeout);
            setIsPreparing(false);
        }
    };

    return (
        <div className="variant-actions">
            <div className="variant-actions-buttons">
                <button type="button" className="btn btn-secondary" onClick={() => copy(formatAnswers(tasks))}>
                    Скопировать все ответы
                </button>
                <button type="button" className="btn btn-secondary" disabled={isPreparing} onClick={exportPdf}>
                    {isPreparing ? 'Подготовка PDF…' : 'Экспорт в PDF'}
                </button>
            </div>
            <p className="variant-actions-hint">
                Нажмите на ответ, чтобы скопировать его. Для PDF выберите «Сохранить как PDF»
                в окне печати. В файл попадут ответы и включённая информация о заданиях.
            </p>
            <span className="copy-feedback" role="status">{message}</span>
            {printError && <p role="alert">{printError}</p>}
        </div>
    );
};
