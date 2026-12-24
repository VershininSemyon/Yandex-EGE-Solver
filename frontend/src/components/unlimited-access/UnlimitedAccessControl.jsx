import { SubscriptionPayment } from '../../features/subscription';
import { Input } from '../ui';

const UnlimitedAccessControl = ({
    inputId,
    isOpen,
    onToggle,
    password,
    onPasswordChange,
}) => (
    <div className="unlimited-access">
        <button
            type="button"
            className="btn btn-secondary"
            onClick={onToggle}
        >
            Безлимитный доступ
        </button>

        {isOpen && (
            <>
                <Input
                    id={inputId}
                    label="Пароль для безлимитного доступа"
                    type="password"
                    placeholder="Введите пароль"
                    value={password}
                    onChange={(event) => onPasswordChange(event.target.value)}
                    autoComplete="off"
                />
                <SubscriptionPayment />
            </>
        )}
    </div>
);

export default UnlimitedAccessControl;
