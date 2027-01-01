import { Platform, StatusBar as RNStatusBar, View } from 'react-native';
import { Stack, ThemeProvider as NavigationThemeProvider, DarkTheme, DefaultTheme } from 'expo-router';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ThemeProvider, useTheme } from '../dashboard/theme/ThemeContext';
import { HistoryProvider } from '../history/HistoryStore';
import { ErrorBoundary } from '../components/ErrorBoundary';

// Global error handler: catches unhandled JS errors so they are at least logged.
// `ErrorUtils` is NOT a named export of `react-native` (the import would be
// `undefined` at runtime); it lives on the global object. Guard + chain to the
// previous handler so we don't break React Native's own error overlays/reports.
type GlobalErrorHandler = (error: unknown, isFatal?: boolean) => void;
const errorUtils = (
  globalThis as unknown as {
    ErrorUtils?: {
      setGlobalHandler?: (fn: GlobalErrorHandler) => void;
      getGlobalHandler?: () => GlobalErrorHandler;
    };
  }
).ErrorUtils;

if (errorUtils?.setGlobalHandler) {
  const previousHandler = errorUtils.getGlobalHandler?.();
  errorUtils.setGlobalHandler((error, isFatal) => {
    console.error('[Global Error Handler]', error, { isFatal });
    previousHandler?.(error, isFatal);
  });
}

function RootNavigator() {
  const { isDark, theme } = useTheme();
  const insets = useSafeAreaInsets();
  // Edge-to-edge Android often reports a 0 top inset. Fall back to the status-bar height
  // so every screen starts below the clock and notification icons.
  const statusFallback = Platform.OS === 'android' ? RNStatusBar.currentHeight ?? 0 : 0;
  const topPad = insets.top > 0 ? 0 : statusFallback;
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
      <View style={{ flex: 1, paddingTop: topPad, backgroundColor: theme.screenBg }}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: theme.screenBg },
            animation: 'fade',
          }}
        />
      </View>
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider initialDark={false}>
          <HistoryProvider>
            <ErrorBoundary onError={(error, errorInfo) => {
              console.error('[Root ErrorBoundary]', error, errorInfo);
            }}>
              <RootNavigator />
            </ErrorBoundary>
          </HistoryProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
