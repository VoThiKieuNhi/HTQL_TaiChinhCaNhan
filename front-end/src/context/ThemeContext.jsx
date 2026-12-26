import { useCallback, useEffect, useMemo, useState } from 'react';
import { THEME_KEY } from '../utils/constants';

import { ThemeContext } from './contexts';

const getInitialTheme = () => {
  const stored = localStorage.getItem(THEME_KEY);
  return ['dark', 'light', 'system'].includes(stored) ? stored : 'light';
};

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme);

  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const update = event => setSystemDark(event.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const isDark = theme === 'dark' || (theme === 'system' && systemDark);

  const applyTheme = useCallback((nextTheme) => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(nextTheme === 'system' ? (isDark ? 'dark' : 'light') : nextTheme);
    localStorage.setItem(THEME_KEY, nextTheme);
  }, [isDark]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme, applyTheme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setLightTheme = useCallback(() => setTheme('light'), []);
  const setDarkTheme = useCallback(() => setTheme('dark'), []);

  const value = useMemo(
    () => ({
      theme,
      setTheme,
      isDark,
      toggleTheme,
      setLightTheme,
      setDarkTheme,
    }),
    [theme, isDark, toggleTheme, setLightTheme, setDarkTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

