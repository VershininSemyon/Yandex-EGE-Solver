import { THEMES } from '../../features/theme/themes';

export const ThemeSwitcher = ({ activeTheme, onThemeChange }) => (
    <div className="theme-switcher" role="group" aria-label="Выбор темы">
        <span className="theme-switcher-label">
            {THEMES.find((theme) => theme.id === activeTheme)?.label || 'Тема'}
        </span>
        <div className="theme-switcher-list">
            {THEMES.map((theme) => {
                const isActive = theme.id === activeTheme;

                return (
                    <button
                        key={theme.id}
                        type="button"
                        className={`theme-swatch ${isActive ? 'active' : ''}`}
                        style={{
                            '--swatch-a': theme.colors[0],
                            '--swatch-b': theme.colors[1],
                            '--swatch-c': theme.colors[2],
                        }}
                        title={theme.label}
                        aria-label={`Тема: ${theme.label}`}
                        aria-pressed={isActive}
                        onClick={() => onThemeChange(theme.id)}
                    >
                        <span className="theme-swatch-dot" aria-hidden="true" />
                    </button>
                );
            })}
        </div>
    </div>
);
