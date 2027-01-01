import { useCopyText } from '../../hooks/useCopyText';
import { normalizeAnswer } from '../../utils/answers';

export const TaskAnswers = ({
    answers,
    badgeClassName = '',
    emptyText = 'Ответ не найден',
}) => {
    const { copy, message } = useCopyText();

    return (
        <div className="task-answers">
            {answers.length > 0 ? (
                answers.map((answer, index) => {
                    const text = normalizeAnswer(answer);
                    const isLong = text.length > 24 || text.includes('\n');

                    return (
                        <button
                            key={index}
                            type="button"
                            title="Скопировать ответ"
                            aria-label={`Скопировать ответ: ${text}`}
                            onClick={() => copy(text)}
                            className={[
                                'answer-badge',
                                'answer-copy',
                                isLong ? 'answer-badge-long' : '',
                                badgeClassName,
                            ]
                                .filter(Boolean)
                                .join(' ')}
                        >
                            {text}
                        </button>
                    );
                })
            ) : (
                <span className="no-answer">{emptyText}</span>
            )}
            <span className="copy-feedback" role="status">{message}</span>
        </div>
    );
};
