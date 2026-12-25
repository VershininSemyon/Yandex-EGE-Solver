const normalizeAnswer = (answer) =>
    String(answer).replace(/\\n/g, '\n');

export const TaskAnswers = ({
    answers,
    badgeClassName = '',
    emptyText = 'Ответ не найден',
}) => (
    <div className="task-answers">
        {answers.length > 0 ? (
            answers.map((answer, index) => {
                const text = normalizeAnswer(answer);
                const isLong = text.length > 24 || text.includes('\n');

                return (
                    <span
                        key={index}
                        className={[
                            'answer-badge',
                            isLong ? 'answer-badge-long' : '',
                            badgeClassName,
                        ]
                            .filter(Boolean)
                            .join(' ')}
                    >
                        {text}
                    </span>
                );
            })
        ) : (
            <span className="no-answer">{emptyText}</span>
        )}
    </div>
);
