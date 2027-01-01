import { useState } from 'react';
import {
    AppFooter,
    AppHeader,
    AppTabs,
    BackendStatus,
    ThemeSwitcher,
} from './components/layout';
import { Instructions } from './features/instructions';
import { KompegeVariantSolver } from './features/kompege-variant';
import { ShkolkovoVariantSolver } from './features/shkolkovo-variant';
import { YandexVariantSolver } from './features/yandex-variant';
import { MySolutions } from './features/solutions/MySolutions';
import { useBackendHealth } from './hooks/useBackendHealth';
import { useTheme } from './hooks/useTheme';
import './App.css';
import './features/theme/studio.css';

const APP_TABS = [
    { id: 'instructions', label: 'О приложении' },
    { id: 'yandex-variant', label: 'Yandex Вариант' },
    { id: 'kompege-variant', label: 'Kompege Вариант' },
    { id: 'shkolkovo-variant', label: 'Shkolkovo Вариант' },
    { id: 'solutions', label: 'Мои решения' },
];

function App() {
    const [activeTab, setActiveTab] = useState('instructions');
    const [theme, setTheme] = useTheme();
    const isBackendAvailable = useBackendHealth();

    const renderContent = () => {
        switch (activeTab) {
            case 'yandex-variant':
                return <YandexVariantSolver isBackendAvailable={isBackendAvailable} />;
            case 'kompege-variant':
                return <KompegeVariantSolver isBackendAvailable={isBackendAvailable} />;
            case 'shkolkovo-variant':
                return <ShkolkovoVariantSolver isBackendAvailable={isBackendAvailable} />;
            case 'instructions':
                return <Instructions />;
            case 'solutions':
                return <MySolutions isBackendAvailable={isBackendAvailable} />;
            default:
                return null;
        }
    };

    return (
        <>
            <div className="app-bg" aria-hidden="true">
                <span className="bg-grid" />
                <span className="bg-orb bg-orb-1" />
                <span className="bg-orb bg-orb-2" />
                <span className="bg-orb bg-orb-3" />
            </div>
            <div className="app-container">
                <div className="app-topbar">
                    <ThemeSwitcher
                        activeTheme={theme}
                        onThemeChange={setTheme}
                    />
                </div>
                <AppHeader />
                <AppTabs
                    tabs={APP_TABS}
                    activeTab={activeTab}
                    onTabChange={setActiveTab}
                />
                <BackendStatus isAvailable={isBackendAvailable} />
                <main className="content">
                    {renderContent()}
                </main>
                <AppFooter />
            </div>
        </>
    );
}

export default App;
