import { useState } from 'react';
import { SubscriptionOffer } from './SubscriptionOffer';
import { SubscriptionPaymentModal } from './SubscriptionPaymentModal';

export const SubscriptionPayment = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);

    return (
        <>
            <SubscriptionOffer onOpen={() => setIsModalOpen(true)} />
            {isModalOpen && (
                <SubscriptionPaymentModal
                    onClose={() => setIsModalOpen(false)}
                />
            )}
        </>
    );
};
