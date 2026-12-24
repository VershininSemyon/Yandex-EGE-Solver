export const BackendStatus = ({ isAvailable }) => (
    <div
        className={`backend-status ${
            isAvailable
                ? 'backend-status-available'
                : 'backend-status-unavailable'
        }`}
        role="status"
    >
        {isAvailable
            ? 'Бэкенд доступен, и вы можете делать запросы.'
            : 'Бэкенд пока не запустился. Ожидаем запуск...'}
    </div>
);
