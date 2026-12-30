import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DARK_THEME, LIGHT_THEME, ThemePalette } from './tokens';

const THEME_STORAGE_KEY = 'sutradhaar_theme_is_dark';

interface ThemeContextValue {
  theme: ThemePalette;
  isDark: boolean;
  setIsDark: React.Dispatch<React.SetStateAction<boolean>>;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider: React.FC<{
  children: React.ReactNode;
  initialDark?: boolean;
}> = ({ children, initialDark = false }) => {
  const [isDark, setIsDark] = useState(initialDark);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (raw !== null) {
          setIsDark(raw === 'true');
        }
      } catch {
        // Ignore storage read errors
      }
    })();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(THEME_STORAGE_KEY, String(isDark)).catch(() => {});
  }, [isDark]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: isDark ? DARK_THEME : LIGHT_THEME,
      isDark,
      setIsDark,
      toggleTheme: () => setIsDark((prev) => !prev),
    }),
    [isDark]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextValue => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside <ThemeProvider>');
  }
  return ctx;
};
