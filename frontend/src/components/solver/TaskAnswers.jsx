export const TaskAnswers = ({
    answers,
    badgeClassName = '',
    emptyText = 'Ответ не найден',
}) => (
    <div className="task-answers">
        {answers.length > 0 ? (
            answers.map((answer, index) => (
                <span
                    key={index}
                    className={['answer-badge', badgeClassName]
                        .filter(Boolean)
                        .join(' ')}
                >
                    {answer}
                </span>
            ))
        ) : (
            <span className="no-answer">{emptyText}</span>
        )}
    </div>
);
