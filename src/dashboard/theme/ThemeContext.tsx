import React, { createContext, useContext, useMemo, useState } from 'react';
import { DARK_THEME, LIGHT_THEME, ThemePalette } from './tokens';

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
