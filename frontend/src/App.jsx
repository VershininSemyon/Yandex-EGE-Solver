import { useLayoutEffect, useRef, useState } from 'react';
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
import { useBackendHealth } from './hooks/useBackendHealth';
import { useTheme } from './hooks/useTheme';
import './App.css';
import './features/theme/studio.css';
import './components/solver/variant-actions.css';
import './features/theme/identities.css';

const APP_TABS = [
    { id: 'instructions', label: 'О платформе' },
    { id: 'yandex-variant', label: 'Yandex Вариант' },
    { id: 'kompege-variant', label: 'Kompege Вариант' },
    { id: 'shkolkovo-variant', label: 'Shkolkovo Вариант' },
];

function App() {
    const [activeTab, setActiveTab] = useState('instructions');
    const [theme, setTheme] = useTheme();
    const isBackendAvailable = useBackendHealth();
    const scrollPositions = useRef({});

    const changeTab = (tab) => {
        scrollPositions.current[activeTab] = window.scrollY;
        setActiveTab(tab);
    };

    useLayoutEffect(() => {
        window.scrollTo({ top: scrollPositions.current[activeTab] || 0, behavior: 'instant' });
    }, [activeTab]);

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
                    onTabChange={changeTab}
                />
                <BackendStatus isAvailable={isBackendAvailable} />
                <main className="content">
                    <div className="solver-panel" hidden={activeTab !== 'instructions'}>
                        <Instructions />
                    </div>
                    <div className="solver-panel" hidden={activeTab !== 'yandex-variant'}>
                        <YandexVariantSolver isBackendAvailable={isBackendAvailable} />
                    </div>
                    <div className="solver-panel" hidden={activeTab !== 'kompege-variant'}>
                        <KompegeVariantSolver isBackendAvailable={isBackendAvailable} />
                    </div>
                    <div className="solver-panel" hidden={activeTab !== 'shkolkovo-variant'}>
                        <ShkolkovoVariantSolver isBackendAvailable={isBackendAvailable} />
                    </div>
                </main>
                <AppFooter />
            </div>
        </>
    );
}

export default App;
