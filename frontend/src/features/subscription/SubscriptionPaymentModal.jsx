import { useState } from 'react';
import { Modal } from '../../components/modal/Modal';
import { PaymentForm } from './components/PaymentForm';
import { PaymentSuccess } from './components/PaymentSuccess';

export const SubscriptionPaymentModal = ({ onClose }) => {
    const [isPaid, setIsPaid] = useState(false);
    const [receiptRequested, setReceiptRequested] = useState(false);

    const handleSuccess = (withReceipt) => {
        setReceiptRequested(withReceipt);
        setIsPaid(true);
    };

    return (
        <Modal
            title="Оформление подписки"
            onClose={onClose}
        >
            {isPaid ? (
                <PaymentSuccess
                    receiptRequested={receiptRequested}
                    onClose={onClose}
                />
            ) : (
                <PaymentForm onSuccess={handleSuccess} />
            )}
        </Modal>
    );
};
