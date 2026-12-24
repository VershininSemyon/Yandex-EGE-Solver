export const VariantResults = ({ title, isDetailed, children }) => (
    <div className="result-container fade-in">
        <h3 className="variant-title">{title}</h3>
        <div
            className={`tasks-grid ${
                isDetailed ? 'tasks-grid-detailed' : ''
            }`}
        >
            {children}
        </div>
    </div>
);
