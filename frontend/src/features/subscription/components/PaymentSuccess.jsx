export const PaymentSuccess = ({ receiptRequested, onClose }) => (
    <div className="payment-success">
        <div className="payment-success-icon" aria-hidden="true">
            ✓
        </div>
        <h4 className="payment-success-title">
            Деньги успешно списаны
        </h4>
        <p className="payment-success-text">
            Подписка на безлимитный доступ оформлена. Сумма оплаты: 2027 ₽.
        </p>
        {receiptRequested && (
            <p className="payment-success-receipt">
                Чек отправлен.
            </p>
        )}
        <button
            type="button"
            className="btn"
            onClick={onClose}
        >
            Готово
        </button>
    </div>
);
