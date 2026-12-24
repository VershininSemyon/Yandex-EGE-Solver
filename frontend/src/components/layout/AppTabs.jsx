export const AppTabs = ({ tabs, activeTab, onTabChange }) => (
    <nav className="tabs">
        {tabs.map((tab) => (
            <button
                key={tab.id}
                className={`tab ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => onTabChange(tab.id)}
            >
                {tab.label}
            </button>
        ))}
    </nav>
);
