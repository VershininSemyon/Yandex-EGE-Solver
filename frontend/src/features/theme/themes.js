export const THEMES = [
    {
        id: 'aurora',
        label: 'Обсерватория',
        colors: ['#8b5cf6', '#22d3ee', '#f472b6'],
    },
    {
        id: 'ocean',
        label: 'Атлантика',
        colors: ['#0ea5e9', '#14b8a6', '#60a5fa'],
    },
    {
        id: 'sunset',
        label: 'Терракота',
        colors: ['#db2777', '#f97316', '#fbbf24'],
    },
    {
        id: 'emerald',
        label: 'Ботаника',
        colors: ['#10b981', '#14b8a6', '#84cc16'],
    },
    {
        id: 'pearl',
        label: 'Жемчуг',
        colors: ['#6366f1', '#ec4899', '#38bdf8'],
    },
    {
        id: 'classic',
        label: 'Классика',
        colors: ['#6366f1', '#8b5cf6', '#f3f4f6'],
    },
];

export const DEFAULT_THEME = 'classic';
export const THEME_STORAGE_KEY = 'ege-solver-theme';

const FALLBACK_THEME =
    THEMES.find((theme) => theme.id === DEFAULT_THEME) || THEMES[0];

export const getThemeById = (id) =>
    THEMES.find((theme) => theme.id === id) || FALLBACK_THEME;

export const getStoredTheme = () => {
    try {
        const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
        return getThemeById(stored).id;
    } catch {
        return DEFAULT_THEME;
    }
};

export const applyTheme = (id) => {
    const theme = getThemeById(id);
    document.documentElement.dataset.theme = theme.id;
    return theme.id;
};

export const saveTheme = (id) => {
    try {
        window.localStorage.setItem(THEME_STORAGE_KEY, id);
    } catch {
        // localStorage may be unavailable in private mode
    }
};
