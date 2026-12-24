import { pluralize } from '../../utils/pluralize';

const RATE_LIMIT_IMAGE =
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS9StR1MjzYUTbE4pMEtYXvWfbEEtIuLmWPOivF5mL0UQ&s=10';

const RateLimitNotice = ({ secondsLeft, message }) => {
    if (secondsLeft <= 0) {
        return null;
    }

    const minutes = Math.floor(secondsLeft / 60);
    const seconds = secondsLeft % 60;

    const minutesLabel = pluralize(minutes, 'минуту', 'минуты', 'минут');
    const secondsLabel = pluralize(seconds, 'секунду', 'секунды', 'секунд');

    return (
        <div className="rate-limit-notice fade-in">
            <img
                className="rate-limit-image"
                src={RATE_LIMIT_IMAGE}
                alt="Лимит запросов"
            />
            <div className="rate-limit-text">
                <p className="rate-limit-title">
                    Можно только 4 запроса в час.
                </p>
                {message && (
                    <p className="rate-limit-message">
                        {message}
                    </p>
                )}
                <p className="rate-limit-countdown">
                    Следующий запрос через {minutes} {minutesLabel}{' '}
                    {seconds} {secondsLabel}
                </p>
            </div>
        </div>
    );
};

export default RateLimitNotice;
