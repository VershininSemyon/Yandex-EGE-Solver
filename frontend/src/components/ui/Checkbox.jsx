export const Checkbox = ({ label, checked, onChange }) => (
    <label className="checkbox-field">
        <input
            type="checkbox"
            checked={checked}
            onChange={onChange}
        />
        <span>{label}</span>
    </label>
);
