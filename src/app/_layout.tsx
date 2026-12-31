import { Stack, ThemeProvider as NavigationThemeProvider, DarkTheme, DefaultTheme } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from '../dashboard/theme/ThemeContext';
import { HistoryProvider } from '../history/HistoryStore';

function RootNavigator() {
  const { isDark, theme } = useTheme();
  const base = isDark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      background: theme.screenBg,
      card: theme.screenBg,
    },
  };

  return (
    <NavigationThemeProvider value={navTheme}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.screenBg },
        }}
      />
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider initialDark={false}>
        <HistoryProvider>
          <RootNavigator />
        </HistoryProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
