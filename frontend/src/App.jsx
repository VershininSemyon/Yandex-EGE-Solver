import { useState } from 'react';
import {
    AppFooter,
    AppHeader,
    AppTabs,
    BackendStatus,
} from './components/layout';
import { KompegeVariantSolver } from './features/kompege-variant';
import { YandexVariantSolver } from './features/yandex-variant';
import { useBackendHealth } from './hooks/useBackendHealth';
import './App.css';

const APP_TABS = [
    { id: 'yandex-variant', label: 'Yandex Вариант' },
    { id: 'kompege-variant', label: 'Kompege Вариант' },
];

function App() {
    const [activeTab, setActiveTab] = useState('yandex-variant');
    const isBackendAvailable = useBackendHealth();

    const renderContent = () => {
        switch (activeTab) {
            case 'yandex-variant':
                return <YandexVariantSolver isBackendAvailable={isBackendAvailable} />;
            case 'kompege-variant':
                return <KompegeVariantSolver isBackendAvailable={isBackendAvailable} />;
            default:
                return null;
        }
    };

    return (
        <div className="app-container">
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
    );
}

export default App;
