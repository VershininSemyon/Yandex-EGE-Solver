import { Button, Input } from '../ui';
import UnlimitedAccessControl from '../unlimited-access/UnlimitedAccessControl';

export const VariantSearchForm = ({
    onSubmit,
    inputId,
    inputLabel,
    inputPlaceholder,
    variantId,
    onVariantIdChange,
    error,
    isLoading,
    disabled,
    unlimitedAccess,
}) => (
    <form onSubmit={onSubmit} className="form">
        <Input
            id={inputId}
            label={inputLabel}
            type="text"
            placeholder={inputPlaceholder}
            value={variantId}
            onChange={(event) => onVariantIdChange(event.target.value)}
            error={error}
        />
        <Button
            type="submit"
            isLoading={isLoading}
            disabled={disabled}
        >
            Получить ответы
        </Button>
        <UnlimitedAccessControl
            inputId={unlimitedAccess.inputId}
            isOpen={unlimitedAccess.isOpen}
            onToggle={unlimitedAccess.onToggle}
            password={unlimitedAccess.password}
            onPasswordChange={unlimitedAccess.onPasswordChange}
        />
    </form>
);
