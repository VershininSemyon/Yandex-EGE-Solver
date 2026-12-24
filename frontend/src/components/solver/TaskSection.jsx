export const TaskSection = ({
    title,
    className = '',
    html,
    children,
}) => {
    const contentClassName = ['task-text', className]
        .filter(Boolean)
        .join(' ');

    return (
        <div className="task-section">
            <div className="task-section-title">
                {title}
            </div>
            {html !== undefined ? (
                <div
                    className={contentClassName}
                    dangerouslySetInnerHTML={{ __html: html }}
                />
            ) : (
                <div className={contentClassName}>{children}</div>
            )}
        </div>
    );
};
