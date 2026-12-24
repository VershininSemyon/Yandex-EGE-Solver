export const Button = ({ children, isLoading, ...props }) => (
    <button
        className={`btn ${isLoading ? 'btn-loading' : ''}`}
        disabled={isLoading}
        {...props}
    >
        {isLoading ? (
            <>
                <span className="spinner"></span>
                Загрузка...
            </>
        ) : (
            children
        )}
    </button>
);
