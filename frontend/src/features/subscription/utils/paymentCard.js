export const formatCardNumber = (value) => value
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(.{4})/g, '$1 ')
    .trim();

export const formatExpiry = (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 4);

    if (digits.length <= 2) {
        return digits;
    }

    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
};

export const formatCvv = (value) => value.replace(/\D/g, '').slice(0, 3);

export const validatePaymentForm = ({
    cardNumber,
    expiry,
    cvv,
    cardholder,
}) => {
    const errors = {};
    const cardDigits = cardNumber.replace(/\D/g, '');

    if (cardDigits.length !== 16) {
        errors.cardNumber = 'Введите 16 цифр номера карты';
    }

    const expiryMatch = expiry.match(/^(\d{2})\/(\d{2})$/);

    if (!expiryMatch) {
        errors.expiry = 'Введите срок действия в формате ММ/ГГ';
    } else {
        const month = Number(expiryMatch[1]);

        if (month < 1 || month > 12) {
            errors.expiry = 'Укажите корректный месяц';
        }
    }

    if (!/^\d{3}$/.test(cvv)) {
        errors.cvv = 'Введите 3 цифры с обратной стороны карты';
    }

    if (cardholder.trim().length < 2) {
        errors.cardholder = 'Введите имя держателя карты';
    }

    return errors;
};
