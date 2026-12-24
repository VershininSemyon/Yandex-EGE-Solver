export const Input = ({ label, error, id, ...props }) => (
    <div className="input-group">
        {label && <label htmlFor={id} className="input-label">{label}</label>}
        <input
            id={id}
            className={`input-field ${error ? 'input-error' : ''}`}
            {...props}
        />
        {error && <span className="error-message">{error}</span>}
    </div>
);
