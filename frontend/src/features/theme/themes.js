export const THEMES = [
    {
        id: 'aurora',
        label: 'Обсерватория',
        colors: ['#c2acff', '#6343a6', '#17152c'],
    },
    {
        id: 'ocean',
        label: 'Атлантика',
        colors: ['#7de9e0', '#16758c', '#102e3c'],
    },
    {
        id: 'sunset',
        label: 'Терракота',
        colors: ['#ffc293', '#b96f4a', '#35221e'],
    },
    {
        id: 'emerald',
        label: 'Ботаника',
        colors: ['#c9e4a0', '#84ab49', '#1d3026'],
    },
    {
        id: 'pearl',
        label: 'Жемчуг',
        colors: ['#6754a5', '#a34f8a', '#f9f7fc'],
    },
    {
        id: 'classic',
        label: 'Классика',
        colors: ['#294faa', '#182e59', '#edf1f7'],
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
