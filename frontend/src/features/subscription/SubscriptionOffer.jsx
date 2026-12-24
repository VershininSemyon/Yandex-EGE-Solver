export const SubscriptionOffer = ({ onOpen }) => (
    <div className="subscription-offer">
        <span>Нет пароля?</span>
        <button
            type="button"
            className="subscription-offer-link"
            onClick={onOpen}
        >
            Оформить подписку
        </button>
    </div>
);
