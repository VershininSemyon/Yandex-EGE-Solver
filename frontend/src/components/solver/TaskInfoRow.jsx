export const TaskInfoRow = ({ label, value }) => (
    <div className="task-info-row">
        <span className="task-info-label">{label}:</span>{' '}
        {value}
    </div>
);
