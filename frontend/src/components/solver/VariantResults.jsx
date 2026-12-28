export const VariantResults = ({ title, isDetailed, header, children }) => (
    <div className="result-container fade-in">
        <h3 className="variant-title">{title}</h3>
        {header}
        <div
            className={`tasks-grid ${
                isDetailed ? 'tasks-grid-detailed' : ''
            }`}
        >
            {children}
        </div>
    </div>
);
