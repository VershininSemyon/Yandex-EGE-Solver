import { useCallback, useEffect, useState } from 'react';
import {
    applyTheme,
    getStoredTheme,
    saveTheme,
} from '../features/theme/themes';

export const useTheme = () => {
    const [theme, setTheme] = useState(getStoredTheme);

    useEffect(() => {
        applyTheme(theme);
        saveTheme(theme);
    }, [theme]);

    const changeTheme = useCallback((nextTheme) => {
        const applied = applyTheme(nextTheme);
        saveTheme(applied);
        setTheme(applied);
    }, []);

    return [theme, changeTheme];
};
