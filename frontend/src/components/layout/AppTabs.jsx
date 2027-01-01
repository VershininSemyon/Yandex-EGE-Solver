export const AppTabs = ({ tabs, activeTab, onTabChange }) => (
    <nav className="tabs" aria-label="Выбор источника варианта">
        {tabs.map((tab, index) => (
            <button
                key={tab.id}
                type="button"
                className={`tab ${activeTab === tab.id ? 'active' : ''}`}
                aria-pressed={activeTab === tab.id}
                onClick={() => onTabChange(tab.id)}
            >
                <span className="tab-number" aria-hidden="true">
                    0{index + 1}
                </span>
                <span className="tab-label">{tab.label}</span>
            </button>
        ))}
    </nav>
);
