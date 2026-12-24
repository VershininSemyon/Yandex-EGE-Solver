export const ToggleSwitch = ({ checked, onChange }) => (
    <span className="toggle-switch">
        <input
            type="checkbox"
            role="switch"
            checked={checked}
            onChange={onChange}
        />
        <span className="toggle-slider" aria-hidden="true" />
    </span>
);
