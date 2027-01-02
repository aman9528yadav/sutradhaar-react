import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, StatusBar as RNStatusBar, StyleSheet, Text, View } from 'react-native';
import { Stack, ThemeProvider as NavigationThemeProvider, DarkTheme, DefaultTheme } from 'expo-router';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as SplashScreen from 'expo-splash-screen';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  JetBrainsMono_500Medium,
  JetBrainsMono_600SemiBold,
  JetBrainsMono_700Bold,
  JetBrainsMono_800ExtraBold,
} from '@expo-google-fonts/jetbrains-mono';
import { ThemeProvider, useTheme } from '../dashboard/theme/ThemeContext';
import { HistoryProvider } from '../history/HistoryStore';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { AppLockGate } from '../components/AppLockGate';
import {
  DEFAULT_SECURITY_CONFIG,
  SecurityConfig,
  loadSecurityConfig,
} from '../settings/securityStore';

SplashScreen.preventAutoHideAsync().catch(() => {});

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
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    JetBrainsMono_500Medium,
    JetBrainsMono_600SemiBold,
    JetBrainsMono_700Bold,
    JetBrainsMono_800ExtraBold,
  });

  const [secConfig, setSecConfig] = useState<SecurityConfig>(DEFAULT_SECURITY_CONFIG);
  const [masterLocked, setMasterLocked] = useState(false);
  const [shieldActive, setShieldActive] = useState(false);
  const [secReady, setSecReady] = useState(false);
  const bgTimeRef = useRef<number | null>(null);
  const secConfigRef = useRef<SecurityConfig>(DEFAULT_SECURITY_CONFIG);

  useEffect(() => {
    loadSecurityConfig()
      .then((cfg) => {
        setSecConfig(cfg);
        secConfigRef.current = cfg;
        if (cfg.masterLockEnabled && cfg.pinHash) {
          setMasterLocked(true);
        }
      })
      .finally(() => setSecReady(true));
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', async (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') {
        bgTimeRef.current = Date.now();
        if (secConfigRef.current.shieldEnabled) {
          setShieldActive(true);
        }
      } else if (nextState === 'active') {
        setShieldActive(false);
        const cfg = await loadSecurityConfig();
        setSecConfig(cfg);
        secConfigRef.current = cfg;
        if (!cfg.masterLockEnabled || !cfg.pinHash) return;
        if (cfg.autoLockTimeoutSec < 0) return;
        if (bgTimeRef.current !== null) {
          const elapsedSec = (Date.now() - bgTimeRef.current) / 1000;
          if (elapsedSec >= cfg.autoLockTimeoutSec) {
            setMasterLocked(true);
          }
        }
        bgTimeRef.current = null;
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if ((fontsLoaded || fontError) && secReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError, secReady]);

  if ((!fontsLoaded && !fontError) || !secReady) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider initialDark={false}>
          <HistoryProvider>
            <ErrorBoundary onError={(error, errorInfo) => {
              console.error('[Root ErrorBoundary]', error, errorInfo);
            }}>
              <RootNavigator />
              {masterLocked && secConfig.pinHash && (
                <AppLockGate
                  visible
                  toolName="Sutradhaar"
                  pinHash={secConfig.pinHash}
                  biometricEnabled={secConfig.biometricEnabled}
                  onCancel={() => {}}
                  onSuccess={() => setMasterLocked(false)}
                />
              )}
              {shieldActive && (
                <View
                  style={[
                    StyleSheet.absoluteFillObject,
                    {
                      backgroundColor: '#000000',
                      alignItems: 'center',
                      justifyContent: 'center',
                      zIndex: 9999,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: '#A3E635',
                      fontSize: 16,
                      fontWeight: '800',
                      letterSpacing: 1.5,
                    }}
                  >
                    SUTRADHAAR SHIELD
                  </Text>
                </View>
              )}
            </ErrorBoundary>
          </HistoryProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
