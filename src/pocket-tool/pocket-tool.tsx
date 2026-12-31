import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Animated,
  Platform,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../dashboard/theme/ThemeContext";
import {
  Percent,
  Landmark,
  Users,
  RotateCcw,
  Sparkles,
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  Minus,
  Calculator,
  Palette,
  X,
  ArrowLeft,
} from "lucide-react-native";
import { styles } from './styles';

import { CURRENCIES, COLOR_THEMES, getThemeMode, formatMoney, formatCompactMoney, CalculatorErrorBoundary, type CurrencyCode, type CurrencyConfig, type ThemeId, type ThemePalette, type TabId } from './constants';
import { ToggleSwitch, HeroGradientBox, TabHeaderStrip, DiscountTab, LoanEmiTab, SplitBillTab } from './components/PocketTabs';

function PocketCalcShell({
  initialTab = "discount",
  hideNav = false,
  onBack,
}: {
  initialTab?: TabId;
  hideNav?: boolean;
  onBack?: () => void;
}) {
  const { isDark } = useTheme();
  const [activeTab, setActiveTab] = useState<TabId>(initialTab);
  const [tabHistory, setTabHistory] = useState<TabId[]>([initialTab]);
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>("INR");
  const [themeId, setThemeId] = useState<ThemeId>("emerald");
  const [themeSheetOpen, setThemeSheetOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastOpacity = useRef(new Animated.Value(0)).current;

  const currencyObj = CURRENCIES[currencyCode] || CURRENCIES.INR;
  const activeColorScheme = COLOR_THEMES[themeId] || COLOR_THEMES.emerald;
  const theme = getThemeMode(themeId, isDark);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    Animated.timing(toastOpacity, {
      toValue: 1,
      duration: 180,
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(() => {
      Animated.timing(toastOpacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }).start(() => setToast(null));
    }, 2200);
    return () => clearTimeout(timer);
  }, [toast, toastOpacity]);

  const handleSelectTab = (nextTab: TabId) => {
    setThemeSheetOpen(false);
    if (nextTab === activeTab) return;
    setActiveTab(nextTab);
    setTabHistory((prev) => [...prev, nextTab]);
  };

  const handleHeaderBack = () => {
    if (themeSheetOpen) {
      setThemeSheetOpen(false);
      return;
    }

    if (onBack) {
      onBack();
      return;
    }

    if (tabHistory.length > 1) {
      const nextHistory = tabHistory.slice(0, -1);
      const previousTab = nextHistory[nextHistory.length - 1];
      setTabHistory(nextHistory);
      setActiveTab(previousTab);
      const label =
        previousTab === "discount" ? "Discount" : previousTab === "emi" ? "EMI" : "Split Bill";
      showToast(`Back to ${label}`);
      return;
    }

    const order: TabId[] = ["discount", "emi", "split"];
    const currentIndex = order.indexOf(activeTab);
    const fallbackTab = order[(currentIndex - 1 + order.length) % order.length];
    setActiveTab(fallbackTab);
    setTabHistory([fallbackTab]);
    const label =
      fallbackTab === "discount" ? "Discount" : fallbackTab === "emi" ? "EMI" : "Split Bill";
    showToast(`Switched to ${label}`);
  };

  const handleSelectTheme = (nextId: ThemeId) => {
    setThemeId(nextId);
    showToast(`${COLOR_THEMES[nextId].name} ${isDark ? "Dark" : "Light"}`);
  };

  const navItems: Array<{ id: TabId; label: string; Icon: typeof Percent }> = [
    { id: "discount", label: "Discount", Icon: Percent },
    { id: "emi", label: "EMI", Icon: Landmark },
    { id: "split", label: "Split Bill", Icon: Users },
  ];

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      style={[styles.safeRoot, { backgroundColor: theme.screenBg }]}
    >
      {/* Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: theme.navBg, borderBottomColor: theme.border },
        ]}
      >
        <View style={styles.headerLeft}>
          <TouchableOpacity
            onPress={handleHeaderBack}
            style={[
              styles.iconBtn,
              { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
            ]}
          >
            <ArrowLeft size={16} color={theme.textPrimary} />
          </TouchableOpacity>
          <View style={[styles.logoBox, { backgroundColor: theme.accentSolid }]}>
            <Calculator size={16} color={theme.accentSolidText} />
          </View>
          <View>
            <Text style={[styles.appTitle, { color: theme.textPrimary }]}>PocketCalc</Text>
            <Text style={[styles.appSubtitle, { color: theme.textMuted }]}>
              {activeColorScheme.name} • {isDark ? "Dark" : "Light"}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.currencyGroup,
            { backgroundColor: theme.surfaceMuted, borderColor: theme.borderSubtle },
          ]}
        >
          {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => {
            const cur = CURRENCIES[code];
            const active = currencyCode === code;
            return (
              <TouchableOpacity
                key={code}
                onPress={() => {
                  setCurrencyCode(code);
                  showToast(`Switched currency to ${cur.label}`);
                }}
                style={[styles.currencyBtn, active && { backgroundColor: theme.surface }]}
              >
                <Text
                  style={[
                    styles.currencyText,
                    { color: active ? theme.textPrimary : theme.textMuted },
                  ]}
                >
                  {cur.symbol}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Toast */}
      {toast && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.toastWrap,
            {
              opacity: toastOpacity,
              backgroundColor: theme.toastBg,
              borderColor: theme.toastBorder,
            },
          ]}
        >
          <View style={[styles.toastDot, { backgroundColor: theme.toastDot }]} />
          <Text style={[styles.toastText, { color: theme.toastText }]} numberOfLines={1}>
            {toast}
          </Text>
        </Animated.View>
      )}

      {/* Main Scrollable Content */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <CalculatorErrorBoundary theme={theme}>
          {activeTab === "discount" && (
            <DiscountTab currencyObj={currencyObj} toastMessage={showToast} theme={theme} />
          )}
          {activeTab === "emi" && (
            <LoanEmiTab currencyObj={currencyObj} toastMessage={showToast} theme={theme} />
          )}
          {activeTab === "split" && (
            <SplitBillTab currencyObj={currencyObj} toastMessage={showToast} theme={theme} />
          )}
        </CalculatorErrorBoundary>
      </ScrollView>

      {/* Floating Theme Switcher */}
      <View style={styles.floatingThemeWrap}>
        {themeSheetOpen && (
          <View
            style={[
              styles.themePopover,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View style={styles.popoverHeader}>
              <View style={styles.rowGapSmall}>
                <Palette size={14} color={theme.accentText} />
                <Text style={[styles.popoverTitle, { color: theme.textSecondary }]}>
                  THEME
                </Text>
              </View>
              <TouchableOpacity onPress={() => setThemeSheetOpen(false)}>
                <X size={14} color={theme.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.swatchRow}>
              {(Object.keys(COLOR_THEMES) as ThemeId[]).map((id) => {
                const scheme = COLOR_THEMES[id];
                const selected = id === themeId;
                return (
                  <TouchableOpacity
                    key={id}
                    onPress={() => handleSelectTheme(id)}
                    style={[
                      styles.swatchTile,
                      {
                        backgroundColor: selected ? theme.accentSoftBg : theme.surfaceMuted,
                        borderColor: selected ? theme.accentSoftBorder : theme.borderSubtle,
                      },
                    ]}
                  >
                    <View style={[styles.swatchCircle, { backgroundColor: scheme.swatch }]}>
                      {selected && <Check size={11} color="#ffffff" strokeWidth={3} />}
                    </View>
                    <Text
                      style={[
                        styles.swatchLabel,
                        { color: selected ? theme.accentText : theme.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {scheme.shortName}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        <TouchableOpacity
          onPress={() => setThemeSheetOpen((prev) => !prev)}
          style={[
            styles.floatingPill,
            {
              backgroundColor: themeSheetOpen ? theme.accentSolid : theme.surfaceMuted,
              borderColor: themeSheetOpen ? "transparent" : theme.border,
            },
          ]}
        >
          <View style={[styles.pillSwatch, { backgroundColor: activeColorScheme.swatch }]} />
          <Palette size={13} color={themeSheetOpen ? theme.accentSolidText : theme.textPrimary} />
          <Text
            style={[
              styles.floatingPillText,
              { color: themeSheetOpen ? theme.accentSolidText : theme.textPrimary },
            ]}
          >
            {activeColorScheme.shortName}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Bottom Navigation */}
      {!hideNav && (
      <View
        style={[
          styles.bottomNav,
          { backgroundColor: theme.navBg, borderTopColor: theme.border },
        ]}
      >
        {navItems.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <TouchableOpacity
              key={id}
              onPress={() => handleSelectTab(id)}
              style={[
                styles.navItem,
                isActive && { backgroundColor: theme.navActiveBg },
              ]}
            >
              <View
                style={[
                  styles.navIconWrap,
                  isActive && { backgroundColor: theme.navActiveIcon },
                ]}
              >
                <Icon
                  size={16}
                  color={isActive ? theme.navActiveIconText : theme.textMuted}
                />
              </View>
              <Text
                style={[
                  styles.navLabel,
                  {
                    color: isActive ? theme.textPrimary : theme.textMuted,
                    fontWeight: isActive ? "600" : "500",
                  },
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      )}
    </SafeAreaView>
  );
}

export default function App(props: {
  initialTab?: TabId;
  hideNav?: boolean;
  onBack?: () => void;
}) {
  return (
    <SafeAreaProvider>
      <PocketCalcShell {...props} />
    </SafeAreaProvider>
  );
}


