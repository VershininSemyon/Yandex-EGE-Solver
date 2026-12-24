import { ToggleSwitch } from '../ui';

export const TaskInfoToggle = ({ checked, onChange }) => (
    <label className="task-info-toggle">
        <ToggleSwitch
            checked={checked}
            onChange={(event) => onChange(event.target.checked)}
        />
        <span>Показывать информацию о заданиях</span>
    </label>
);
