import { useEffect, useState } from 'react';

const THEME_STORAGE_KEY = 'claro-theme';
const PRIVACY_STORAGE_KEY = 'claro-mask-amounts';

/** Gestiona preferencias locales persistidas en `localStorage` (tema oscuro y modo privacidad). */
export function usePreferences() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [masked, setMasked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PRIVACY_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignorar si el almacenamiento local está restringido
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(PRIVACY_STORAGE_KEY, masked ? 'true' : 'false');
    } catch {
      // Ignorar si el almacenamiento local está restringido
    }
  }, [masked]);

  return {
    darkMode,
    toggleTheme: () => setDarkMode((prev) => !prev),
    masked,
    toggleMask: () => setMasked((prev) => !prev),
  };
}
