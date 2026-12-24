
import { useState } from 'react';
import YandexVariantSolver from './components/YandexVariantSolver';
import KompegeVariantSolver from './components/KompegeVariantSolver';
import { useBackendHealth } from './hooks/useBackendHealth';
import './App.css';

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
            <header className="app-header">
                <h1 className="app-title">
                    EGE Solver
                </h1>
                <p className="app-subtitle">
                    Авторешение вариантов из Yandex и Kompege
                </p>
            </header>

            <nav className="tabs">
                <button
                    className={`tab ${activeTab === 'yandex-variant' ? 'active' : ''}`}
                    onClick={() => setActiveTab('yandex-variant')}
                >
                    Yandex Вариант
                </button>

                <button
                    className={`tab ${activeTab === 'kompege-variant' ? 'active' : ''}`}
                    onClick={() => setActiveTab('kompege-variant')}
                >
                    Kompege Вариант
                </button>
            </nav>

            <div
                className={`backend-status ${
                    isBackendAvailable
                        ? 'backend-status-available'
                        : 'backend-status-unavailable'
                }`}
                role="status"
            >
                {isBackendAvailable
                    ? 'Бэкенд доступен, и вы можете делать запросы.'
                    : 'Бэкенд пока не запустился. Ожидаем запуск...'}
            </div>

            <main className="content">
                {renderContent()}
            </main>

            <footer className="app-footer">
                <p>© {new Date().getFullYear()} EGE Solver By SV_Vershina. Все права защищены.</p>
            </footer>
        </div>
    );
}

export default App;
