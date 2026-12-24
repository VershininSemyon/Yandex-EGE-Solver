import { useState } from 'react';
import { Button, Checkbox, Input } from '../../../components/ui';
import {
    formatCardNumber,
    formatCvv,
    formatExpiry,
    validatePaymentForm,
} from '../utils/paymentCard';

const INITIAL_FORM = {
    cardNumber: '',
    expiry: '',
    cvv: '',
    cardholder: '',
};

export const PaymentForm = ({ onSuccess }) => {
    const [form, setForm] = useState(INITIAL_FORM);
    const [errors, setErrors] = useState({});
    const [sendReceipt, setSendReceipt] = useState(false);

    const updateField = (field, value) => {
        setForm((current) => ({
            ...current,
            [field]: value,
        }));
        setErrors((current) => ({
            ...current,
            [field]: '',
        }));
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        event.stopPropagation();

        const nextErrors = validatePaymentForm(form);
        setErrors(nextErrors);

        if (Object.keys(nextErrors).length === 0) {
            onSuccess(sendReceipt);
        }
    };

    return (
        <form
            className="form payment-form"
            onSubmit={handleSubmit}
        >
            <div className="payment-summary">
                <div className="payment-summary-info">
                    <div className="payment-summary-title">
                        Безлимитный доступ
                    </div>
                    <div className="payment-summary-subtitle">
                        Подписка на сервис EGE Solver
                    </div>
                </div>
                <div className="payment-price">
                    2027 ₽
                </div>
            </div>

            <Input
                id="payment-card-number"
                label="Номер карты"
                type="text"
                inputMode="numeric"
                autoComplete="cc-number"
                placeholder="0000 0000 0000 0000"
                value={form.cardNumber}
                onChange={(event) => updateField(
                    'cardNumber',
                    formatCardNumber(event.target.value),
                )}
                error={errors.cardNumber}
            />

            <div className="payment-form-row">
                <Input
                    id="payment-card-expiry"
                    label="Срок действия"
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    placeholder="ММ/ГГ"
                    value={form.expiry}
                    onChange={(event) => updateField(
                        'expiry',
                        formatExpiry(event.target.value),
                    )}
                    error={errors.expiry}
                />
                <Input
                    id="payment-card-cvv"
                    label="CVV/CVC"
                    type="password"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    placeholder="123"
                    maxLength={3}
                    value={form.cvv}
                    onChange={(event) => updateField(
                        'cvv',
                        formatCvv(event.target.value),
                    )}
                    error={errors.cvv}
                />
            </div>

            <Input
                id="payment-card-holder"
                label="Имя держателя карты"
                type="text"
                autoComplete="cc-name"
                placeholder="IVAN IVANOV"
                value={form.cardholder}
                onChange={(event) => updateField(
                    'cardholder',
                    event.target.value.toUpperCase(),
                )}
                error={errors.cardholder}
            />

            <Checkbox
                label="Отправить чек"
                checked={sendReceipt}
                onChange={(event) => setSendReceipt(event.target.checked)}
            />

            <Button type="submit">
                Оплатить 2027 ₽
            </Button>

            <p className="payment-disclaimer">
                Это демонстрационная оплата: данные карты никуда не отправляются.
            </p>
        </form>
    );
};
