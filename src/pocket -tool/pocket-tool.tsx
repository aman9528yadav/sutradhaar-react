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

type CurrencyCode = "INR" | "USD" | "EUR";
type ThemeId = "emerald" | "rose" | "stealth" | "amber" | "royalNavy";
type TabId = "discount" | "emi" | "split";

interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  locale: string;
  loanStep: number;
}

const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: {
    code: "INR",
    symbol: "₹",
    label: "Indian Rupee",
    locale: "en-IN",
    loanStep: 5000,
  },
  USD: {
    code: "USD",
    symbol: "$",
    label: "US Dollar",
    locale: "en-US",
    loanStep: 500,
  },
  EUR: {
    code: "EUR",
    symbol: "€",
    label: "Euro",
    locale: "de-DE",
    loanStep: 500,
  },
};

interface ThemePalette {
  isDark: boolean;
  appBg: string;
  screenBg: string;
  surface: string;
  surfaceMuted: string;
  surfaceInput: string;
  border: string;
  borderSubtle: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  heroStart: string;
  heroMid: string;
  heroEnd: string;
  heroSubtext: string;
  accentText: string;
  accentSoftBg: string;
  accentSoftBorder: string;
  accentSolid: string;
  accentSolidText: string;
  switchActive: string;
  switchInactive: string;
  navBg: string;
  navActiveBg: string;
  navActiveIcon: string;
  navActiveIconText: string;
  pillHighlightBg: string;
  pillHighlightBorder: string;
  pillHighlightText: string;
  barPrimary: string;
  barSecondary: string;
  barPrimaryText: string;
  barSecondaryText: string;
  toastBg: string;
  toastText: string;
  toastBorder: string;
  toastDot: string;
}

interface ColorTheme {
  id: ThemeId;
  name: string;
  shortName: string;
  swatch: string;
  light: ThemePalette;
  dark: ThemePalette;
}

const COLOR_THEMES: Record<ThemeId, ColorTheme> = {
  emerald: {
    id: "emerald",
    name: "Emerald Green",
    shortName: "Emerald",
    swatch: "#10b981",
    light: {
      isDark: false,
      appBg: "#d1fae5",
      screenBg: "#e7efe9",
      surface: "#eef5f0",
      surfaceMuted: "#dfe9e2",
      surfaceInput: "#e3ece6",
      border: "rgba(6, 78, 59, 0.16)",
      borderSubtle: "rgba(6, 78, 59, 0.10)",
      textPrimary: "#0f172a",
      textSecondary: "#334155",
      textMuted: "#64748b",
      heroStart: "#022c22",
      heroMid: "#042f2e",
      heroEnd: "#0f172a",
      heroSubtext: "rgba(209, 250, 229, 0.82)",
      accentText: "#065f46",
      accentSoftBg: "rgba(167, 243, 208, 0.65)",
      accentSoftBorder: "rgba(4, 120, 87, 0.24)",
      accentSolid: "#047857",
      accentSolidText: "#ecfdf5",
      switchActive: "#047857",
      switchInactive: "rgba(6, 78, 59, 0.22)",
      navBg: "rgba(232, 240, 235, 0.96)",
      navActiveBg: "rgba(167, 243, 208, 0.72)",
      navActiveIcon: "#047857",
      navActiveIconText: "#ecfdf5",
      pillHighlightBg: "rgba(52, 211, 153, 0.22)",
      pillHighlightBorder: "rgba(110, 231, 183, 0.35)",
      pillHighlightText: "#a7f3d0",
      barPrimary: "#34d399",
      barSecondary: "#5eead4",
      barPrimaryText: "#6ee7b7",
      barSecondaryText: "#99f6e4",
      toastBg: "#022c22",
      toastText: "#ecfdf5",
      toastBorder: "rgba(52, 211, 153, 0.25)",
      toastDot: "#34d399",
    },
    dark: {
      isDark: true,
      appBg: "#020617",
      screenBg: "#07110e",
      surface: "#0d1c17",
      surfaceMuted: "#122620",
      surfaceInput: "#091511",
      border: "rgba(16, 185, 129, 0.18)",
      borderSubtle: "rgba(16, 185, 129, 0.12)",
      textPrimary: "#ecfdf5",
      textSecondary: "rgba(167, 243, 208, 0.78)",
      textMuted: "rgba(110, 231, 183, 0.48)",
      heroStart: "#064e3b",
      heroMid: "#042f2e",
      heroEnd: "#06100d",
      heroSubtext: "rgba(167, 243, 208, 0.78)",
      accentText: "#34d399",
      accentSoftBg: "rgba(6, 78, 59, 0.75)",
      accentSoftBorder: "rgba(16, 185, 129, 0.30)",
      accentSolid: "#10b981",
      accentSolidText: "#020617",
      switchActive: "#10b981",
      switchInactive: "#064e3b",
      navBg: "rgba(11, 24, 20, 0.96)",
      navActiveBg: "rgba(16, 185, 129, 0.18)",
      navActiveIcon: "#10b981",
      navActiveIconText: "#020617",
      pillHighlightBg: "rgba(52, 211, 153, 0.16)",
      pillHighlightBorder: "rgba(110, 231, 183, 0.28)",
      pillHighlightText: "#6ee7b7",
      barPrimary: "#34d399",
      barSecondary: "#fcd34d",
      barPrimaryText: "#6ee7b7",
      barSecondaryText: "#fcd34d",
      toastBg: "#022c22",
      toastText: "#ecfdf5",
      toastBorder: "rgba(52, 211, 153, 0.30)",
      toastDot: "#34d399",
    },
  },
  rose: {
    id: "rose",
    name: "Rose",
    shortName: "Rose",
    swatch: "#f43f5e",
    light: {
      isDark: false,
      appBg: "#ffe4e6",
      screenBg: "#f2e8ec",
      surface: "#f7eef2",
      surfaceMuted: "#eadde3",
      surfaceInput: "#eee3e8",
      border: "rgba(136, 19, 55, 0.16)",
      borderSubtle: "rgba(136, 19, 55, 0.10)",
      textPrimary: "#0f172a",
      textSecondary: "#334155",
      textMuted: "#64748b",
      heroStart: "#4c0519",
      heroMid: "#500724",
      heroEnd: "#0f172a",
      heroSubtext: "rgba(255, 228, 230, 0.82)",
      accentText: "#9f1239",
      accentSoftBg: "rgba(254, 205, 211, 0.65)",
      accentSoftBorder: "rgba(190, 18, 60, 0.24)",
      accentSolid: "#be123c",
      accentSolidText: "#fff1f2",
      switchActive: "#be123c",
      switchInactive: "rgba(136, 19, 55, 0.22)",
      navBg: "rgba(243, 233, 237, 0.96)",
      navActiveBg: "rgba(254, 205, 211, 0.72)",
      navActiveIcon: "#be123c",
      navActiveIconText: "#fff1f2",
      pillHighlightBg: "rgba(251, 113, 133, 0.22)",
      pillHighlightBorder: "rgba(253, 164, 175, 0.35)",
      pillHighlightText: "#fecdd3",
      barPrimary: "#fb7185",
      barSecondary: "#fcd34d",
      barPrimaryText: "#fda4af",
      barSecondaryText: "#fde68a",
      toastBg: "#4c0519",
      toastText: "#fff1f2",
      toastBorder: "rgba(251, 113, 133, 0.25)",
      toastDot: "#fb7185",
    },
    dark: {
      isDark: true,
      appBg: "#020617",
      screenBg: "#12090d",
      surface: "#1c0e14",
      surfaceMuted: "#26131c",
      surfaceInput: "#150a0f",
      border: "rgba(244, 63, 94, 0.18)",
      borderSubtle: "rgba(244, 63, 94, 0.12)",
      textPrimary: "#fff1f2",
      textSecondary: "rgba(254, 205, 211, 0.78)",
      textMuted: "rgba(253, 164, 175, 0.48)",
      heroStart: "#881337",
      heroMid: "#500724",
      heroEnd: "#0e0609",
      heroSubtext: "rgba(254, 205, 211, 0.78)",
      accentText: "#fb7185",
      accentSoftBg: "rgba(136, 19, 55, 0.75)",
      accentSoftBorder: "rgba(244, 63, 94, 0.30)",
      accentSolid: "#f43f5e",
      accentSolidText: "#ffffff",
      switchActive: "#f43f5e",
      switchInactive: "#881337",
      navBg: "rgba(24, 12, 17, 0.96)",
      navActiveBg: "rgba(244, 63, 94, 0.18)",
      navActiveIcon: "#f43f5e",
      navActiveIconText: "#ffffff",
      pillHighlightBg: "rgba(251, 113, 133, 0.16)",
      pillHighlightBorder: "rgba(253, 164, 175, 0.28)",
      pillHighlightText: "#fda4af",
      barPrimary: "#fb7185",
      barSecondary: "#fcd34d",
      barPrimaryText: "#fda4af",
      barSecondaryText: "#fcd34d",
      toastBg: "#4c0519",
      toastText: "#fff1f2",
      toastBorder: "rgba(251, 113, 133, 0.30)",
      toastDot: "#fb7185",
    },
  },
  stealth: {
    id: "stealth",
    name: "Stealth",
    shortName: "Stealth",
    swatch: "#64748b",
    light: {
      isDark: false,
      appBg: "#e2e8f0",
      screenBg: "#e4e6ea",
      surface: "#eceef1",
      surfaceMuted: "#d9dde3",
      surfaceInput: "#e1e4e8",
      border: "rgba(24, 24, 27, 0.16)",
      borderSubtle: "rgba(24, 24, 27, 0.10)",
      textPrimary: "#18181b",
      textSecondary: "#3f3f46",
      textMuted: "#71717a",
      heroStart: "#18181b",
      heroMid: "#0f172a",
      heroEnd: "#27272a",
      heroSubtext: "#d4d4d8",
      accentText: "#27272a",
      accentSoftBg: "rgba(212, 212, 216, 0.75)",
      accentSoftBorder: "rgba(63, 63, 70, 0.24)",
      accentSolid: "#27272a",
      accentSolidText: "#f4f4f5",
      switchActive: "#27272a",
      switchInactive: "rgba(24, 24, 27, 0.22)",
      navBg: "rgba(229, 231, 235, 0.96)",
      navActiveBg: "rgba(212, 212, 216, 0.80)",
      navActiveIcon: "#27272a",
      navActiveIconText: "#f4f4f5",
      pillHighlightBg: "rgba(255, 255, 255, 0.16)",
      pillHighlightBorder: "rgba(255, 255, 255, 0.22)",
      pillHighlightText: "#f4f4f5",
      barPrimary: "#e4e4e7",
      barSecondary: "#94a3b8",
      barPrimaryText: "#e4e4e7",
      barSecondaryText: "#cbd5e1",
      toastBg: "#18181b",
      toastText: "#f4f4f5",
      toastBorder: "rgba(255, 255, 255, 0.16)",
      toastDot: "#d4d4d8",
    },
    dark: {
      isDark: true,
      appBg: "#000000",
      screenBg: "#09090b",
      surface: "#111114",
      surfaceMuted: "#18181d",
      surfaceInput: "#0d0d10",
      border: "rgba(113, 113, 122, 0.35)",
      borderSubtle: "rgba(39, 39, 42, 0.65)",
      textPrimary: "#f4f4f5",
      textSecondary: "#a1a1aa",
      textMuted: "#71717a",
      heroStart: "#27272a",
      heroMid: "#18181b",
      heroEnd: "#000000",
      heroSubtext: "#d4d4d8",
      accentText: "#e4e4e7",
      accentSoftBg: "rgba(39, 39, 42, 0.90)",
      accentSoftBorder: "rgba(113, 113, 122, 0.60)",
      accentSolid: "#f4f4f5",
      accentSolidText: "#09090b",
      switchActive: "#e4e4e7",
      switchInactive: "#27272a",
      navBg: "rgba(14, 14, 17, 0.96)",
      navActiveBg: "#27272a",
      navActiveIcon: "#f4f4f5",
      navActiveIconText: "#09090b",
      pillHighlightBg: "rgba(255, 255, 255, 0.12)",
      pillHighlightBorder: "rgba(255, 255, 255, 0.18)",
      pillHighlightText: "#e4e4e7",
      barPrimary: "#e4e4e7",
      barSecondary: "#71717a",
      barPrimaryText: "#e4e4e7",
      barSecondaryText: "#a1a1aa",
      toastBg: "#18181b",
      toastText: "#f4f4f5",
      toastBorder: "rgba(113, 113, 122, 0.50)",
      toastDot: "#e4e4e7",
    },
  },
  amber: {
    id: "amber",
    name: "Amber",
    shortName: "Amber",
    swatch: "#f59e0b",
    light: {
      isDark: false,
      appBg: "#fef3c7",
      screenBg: "#f3ece0",
      surface: "#f8f2e8",
      surfaceMuted: "#ebe2d3",
      surfaceInput: "#efe7da",
      border: "rgba(120, 53, 15, 0.16)",
      borderSubtle: "rgba(120, 53, 15, 0.10)",
      textPrimary: "#0f172a",
      textSecondary: "#334155",
      textMuted: "#64748b",
      heroStart: "#451a03",
      heroMid: "#1c1917",
      heroEnd: "#0f172a",
      heroSubtext: "rgba(254, 243, 199, 0.82)",
      accentText: "#92400e",
      accentSoftBg: "rgba(253, 230, 138, 0.70)",
      accentSoftBorder: "rgba(180, 83, 9, 0.24)",
      accentSolid: "#b45309",
      accentSolidText: "#fffbeb",
      switchActive: "#b45309",
      switchInactive: "rgba(120, 53, 15, 0.22)",
      navBg: "rgba(244, 237, 225, 0.96)",
      navActiveBg: "rgba(253, 230, 138, 0.75)",
      navActiveIcon: "#b45309",
      navActiveIconText: "#fffbeb",
      pillHighlightBg: "rgba(251, 191, 36, 0.22)",
      pillHighlightBorder: "rgba(252, 211, 77, 0.35)",
      pillHighlightText: "#fde68a",
      barPrimary: "#fbbf24",
      barSecondary: "#fdba74",
      barPrimaryText: "#fcd34d",
      barSecondaryText: "#fed7aa",
      toastBg: "#451a03",
      toastText: "#fffbeb",
      toastBorder: "rgba(251, 191, 36, 0.25)",
      toastDot: "#fbbf24",
    },
    dark: {
      isDark: true,
      appBg: "#020617",
      screenBg: "#120e07",
      surface: "#1c160c",
      surfaceMuted: "#261e11",
      surfaceInput: "#141008",
      border: "rgba(245, 158, 11, 0.18)",
      borderSubtle: "rgba(245, 158, 11, 0.12)",
      textPrimary: "#fffbeb",
      textSecondary: "rgba(253, 230, 138, 0.78)",
      textMuted: "rgba(252, 211, 77, 0.48)",
      heroStart: "#78350f",
      heroMid: "#1c1917",
      heroEnd: "#0d0a05",
      heroSubtext: "rgba(253, 230, 138, 0.78)",
      accentText: "#fbbf24",
      accentSoftBg: "rgba(120, 53, 15, 0.75)",
      accentSoftBorder: "rgba(245, 158, 11, 0.30)",
      accentSolid: "#f59e0b",
      accentSolidText: "#020617",
      switchActive: "#f59e0b",
      switchInactive: "#78350f",
      navBg: "rgba(23, 18, 10, 0.96)",
      navActiveBg: "rgba(245, 158, 11, 0.18)",
      navActiveIcon: "#f59e0b",
      navActiveIconText: "#020617",
      pillHighlightBg: "rgba(251, 191, 36, 0.16)",
      pillHighlightBorder: "rgba(252, 211, 77, 0.28)",
      pillHighlightText: "#fcd34d",
      barPrimary: "#fbbf24",
      barSecondary: "#fdba74",
      barPrimaryText: "#fcd34d",
      barSecondaryText: "#fdba74",
      toastBg: "#451a03",
      toastText: "#fffbeb",
      toastBorder: "rgba(251, 191, 36, 0.30)",
      toastDot: "#fbbf24",
    },
  },
  royalNavy: {
    id: "royalNavy",
    name: "Royal Navy",
    shortName: "Navy",
    swatch: "#2563eb",
    light: {
      isDark: false,
      appBg: "#dbeafe",
      screenBg: "#e7ecf6",
      surface: "#eef2fa",
      surfaceMuted: "#dce3f2",
      surfaceInput: "#e2e8f5",
      border: "rgba(23, 37, 84, 0.16)",
      borderSubtle: "rgba(23, 37, 84, 0.10)",
      textPrimary: "#0f172a",
      textSecondary: "#334155",
      textMuted: "#64748b",
      heroStart: "#172554",
      heroMid: "#1e1b4b",
      heroEnd: "#0f172a",
      heroSubtext: "rgba(219, 234, 254, 0.82)",
      accentText: "#1e40af",
      accentSoftBg: "rgba(191, 219, 254, 0.70)",
      accentSoftBorder: "rgba(29, 78, 216, 0.24)",
      accentSolid: "#1d4ed8",
      accentSolidText: "#eff6ff",
      switchActive: "#1d4ed8",
      switchInactive: "rgba(23, 37, 84, 0.22)",
      navBg: "rgba(232, 237, 247, 0.96)",
      navActiveBg: "rgba(191, 219, 254, 0.75)",
      navActiveIcon: "#1d4ed8",
      navActiveIconText: "#eff6ff",
      pillHighlightBg: "rgba(96, 165, 250, 0.22)",
      pillHighlightBorder: "rgba(147, 197, 253, 0.35)",
      pillHighlightText: "#bfdbfe",
      barPrimary: "#38bdf8",
      barSecondary: "#fcd34d",
      barPrimaryText: "#7dd3fc",
      barSecondaryText: "#fde68a",
      toastBg: "#172554",
      toastText: "#eff6ff",
      toastBorder: "rgba(56, 189, 248, 0.25)",
      toastDot: "#38bdf8",
    },
    dark: {
      isDark: true,
      appBg: "#020617",
      screenBg: "#060b16",
      surface: "#0c1426",
      surfaceMuted: "#121e36",
      surfaceInput: "#080e1c",
      border: "rgba(96, 165, 250, 0.18)",
      borderSubtle: "rgba(96, 165, 250, 0.12)",
      textPrimary: "#eff6ff",
      textSecondary: "rgba(191, 219, 254, 0.78)",
      textMuted: "rgba(147, 197, 253, 0.48)",
      heroStart: "#1e3a8a",
      heroMid: "#1e1b4b",
      heroEnd: "#050912",
      heroSubtext: "rgba(191, 219, 254, 0.78)",
      accentText: "#38bdf8",
      accentSoftBg: "rgba(23, 37, 84, 0.75)",
      accentSoftBorder: "rgba(96, 165, 250, 0.30)",
      accentSolid: "#3b82f6",
      accentSolidText: "#ffffff",
      switchActive: "#3b82f6",
      switchInactive: "#172554",
      navBg: "rgba(9, 16, 31, 0.96)",
      navActiveBg: "rgba(59, 130, 246, 0.18)",
      navActiveIcon: "#3b82f6",
      navActiveIconText: "#ffffff",
      pillHighlightBg: "rgba(56, 189, 248, 0.16)",
      pillHighlightBorder: "rgba(125, 211, 252, 0.28)",
      pillHighlightText: "#7dd3fc",
      barPrimary: "#38bdf8",
      barSecondary: "#fcd34d",
      barPrimaryText: "#7dd3fc",
      barSecondaryText: "#fcd34d",
      toastBg: "#172554",
      toastText: "#eff6ff",
      toastBorder: "rgba(56, 189, 248, 0.30)",
      toastDot: "#38bdf8",
    },
  },
};

function getThemeMode(themeId: ThemeId, isDark: boolean): ThemePalette {
  const base = COLOR_THEMES[themeId] || COLOR_THEMES.emerald;
  return isDark ? base.dark : base.light;
}

function formatMoney(amount: number, currencyObj: CurrencyConfig, decimals = 2): string {
  const safeVal = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat(currencyObj.locale, {
      style: "currency",
      currency: currencyObj.code,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(safeVal);
  } catch {
    return `${currencyObj.symbol}${safeVal.toFixed(decimals)}`;
  }
}

function formatCompactMoney(amount: number, currencyObj: CurrencyConfig): string {
  const safeVal = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat(currencyObj.locale, {
      style: "currency",
      currency: currencyObj.code,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(safeVal);
  } catch {
    const abs = Math.abs(safeVal);
    if (abs >= 1e7) return `${currencyObj.symbol}${(safeVal / 1e7).toFixed(1)}Cr`;
    if (abs >= 1e5) return `${currencyObj.symbol}${(safeVal / 1e5).toFixed(1)}L`;
    if (abs >= 1e3) return `${currencyObj.symbol}${(safeVal / 1e3).toFixed(1)}K`;
    return `${currencyObj.symbol}${safeVal.toFixed(0)}`;
  }
}

class CalculatorErrorBoundary extends React.Component<
  { theme: ThemePalette; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { theme: ThemePalette; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown, info: unknown) {
    console.error("PocketCalc error:", error, info);
  }

  render() {
    const t = this.props.theme;
    if (this.state.hasError) {
      return (
        <View
          style={[
            styles.card,
            { backgroundColor: t.surface, borderColor: "rgba(244,63,94,0.35)", alignItems: "center" },
          ]}
        >
          <Text style={[styles.errorTitle, { color: t.textPrimary }]}>Something went wrong</Text>
          <Text style={[styles.errorSub, { color: t.textSecondary }]}>
            Reset the calculator view to continue.
          </Text>
          <TouchableOpacity
            onPress={() => this.setState({ hasError: false })}
            style={[styles.primaryBtn, { backgroundColor: t.accentSolid }]}
          >
            <Text style={[styles.primaryBtnText, { color: t.accentSolidText }]}>
              Reload Calculator
            </Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

function ToggleSwitch({
  value,
  onToggle,
  theme,
  thumbColor,
}: {
  value: boolean;
  onToggle: () => void;
  theme: ThemePalette;
  thumbColor?: string;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onToggle}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      style={[
        styles.switchTrack,
        {
          backgroundColor: value ? theme.switchActive : theme.switchInactive,
          justifyContent: value ? "flex-end" : "flex-start",
        },
      ]}
    >
      <View
        style={[
          styles.switchThumb,
          { backgroundColor: thumbColor ?? (theme.isDark ? "#ffffff" : "#f8fafc") },
        ]}
      />
    </TouchableOpacity>
  );
}

function HeroGradientBox({
  theme,
  children,
  style,
}: {
  theme: ThemePalette;
  children: React.ReactNode;
  style?: object;
}) {
  return (
    <View
      style={[
        styles.heroCard,
        { backgroundColor: theme.heroStart, borderColor: "rgba(255,255,255,0.08)" },
        style,
      ]}
    >
      <View
        pointerEvents="none"
        style={[styles.heroOrbTop, { backgroundColor: theme.heroMid }]}
      />
      <View
        pointerEvents="none"
        style={[styles.heroOrbBottom, { backgroundColor: theme.heroEnd }]}
      />
      {children}
    </View>
  );
}

function TabHeaderStrip({
  label,
  isPreview,
  onClear,
  theme,
}: {
  label: string;
  isPreview: boolean;
  onClear: () => void;
  theme: ThemePalette;
}) {
  return (
    <View style={styles.tabStrip}>
      <View style={styles.rowGap}>
        <View
          style={[
            styles.badge,
            { backgroundColor: theme.accentSoftBg, borderColor: theme.accentSoftBorder },
          ]}
        >
          <Text style={[styles.badgeText, { color: theme.accentText }]}>{label}</Text>
        </View>
        {isPreview && (
          <View style={[styles.samplePill, { backgroundColor: theme.surfaceMuted }]}>
            <Text style={[styles.samplePillText, { color: theme.textMuted }]}>Sample</Text>
          </View>
        )}
      </View>
      <TouchableOpacity
        onPress={onClear}
        style={[styles.clearBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
      >
        <RotateCcw size={13} color={theme.textSecondary} />
        <Text style={[styles.clearBtnText, { color: theme.textSecondary }]}>Clear</Text>
      </TouchableOpacity>
    </View>
  );
}

/**
 * 1. DISCOUNT CALCULATOR TAB
 */
function DiscountTab({
  currencyObj,
  toastMessage,
  theme,
}: {
  currencyObj: CurrencyConfig;
  toastMessage: (msg: string) => void;
  theme: ThemePalette;
}) {
  const [originalPrice, setOriginalPrice] = useState("");
  const [discountPct, setDiscountPct] = useState("");
  const [hasExtraDiscount, setHasExtraDiscount] = useState(false);
  const [extraDiscountPct, setExtraDiscountPct] = useState("");
  const [hasTax, setHasTax] = useState(false);
  const [taxPct, setTaxPct] = useState("");

  const hasAnyInput =
    originalPrice.trim() !== "" ||
    discountPct.trim() !== "" ||
    (hasExtraDiscount && extraDiscountPct.trim() !== "") ||
    (hasTax && taxPct.trim() !== "");

  const calc = useMemo(() => {
    const isPreview = !hasAnyInput;
    const base = isPreview ? 2500 : Math.max(0, Number(originalPrice) || 0);
    const d1 = isPreview ? 20 : Math.min(100, Math.max(0, Number(discountPct) || 0));
    const firstDiscountAmt = (base * d1) / 100;
    const afterFirst = base - firstDiscountAmt;

    const d2 = isPreview
      ? 5
      : hasExtraDiscount
      ? Math.min(100, Math.max(0, Number(extraDiscountPct) || 0))
      : 0;
    const extraDiscountAmt = (afterFirst * d2) / 100;
    const discountedSubtotal = afterFirst - extraDiscountAmt;

    const totalDiscountAmt = firstDiscountAmt + extraDiscountAmt;
    const taxRate = isPreview
      ? 18
      : hasTax
      ? Math.max(0, Math.min(100, Number(taxPct) || 0))
      : 0;
    const taxAmt = (discountedSubtotal * taxRate) / 100;
    const finalPayable = discountedSubtotal + taxAmt;

    const netSavings = Math.max(0, base - finalPayable);
    const effectiveOffPct =
      base > 0 ? Math.min(100, Math.max(0, (netSavings / base) * 100)) : 0;

    return {
      isPreview,
      base,
      d1,
      d2,
      taxRate,
      totalDiscountAmt,
      taxAmt,
      finalPayable,
      netSavings,
      effectiveOffPct,
    };
  }, [
    hasAnyInput,
    originalPrice,
    discountPct,
    hasExtraDiscount,
    extraDiscountPct,
    hasTax,
    taxPct,
  ]);

  const handleClear = () => {
    setOriginalPrice("");
    setDiscountPct("");
    setHasExtraDiscount(false);
    setExtraDiscountPct("");
    setHasTax(false);
    setTaxPct("");
    toastMessage("Discount inputs cleared");
  };

  const showExtraRow = calc.isPreview || hasExtraDiscount;
  const showTaxRow = calc.isPreview || hasTax;

  return (
    <View style={styles.tabContent}>
      <TabHeaderStrip
        label="Discount Calculator"
        isPreview={calc.isPreview}
        onClear={handleClear}
        theme={theme}
      />

      <HeroGradientBox theme={theme}>
        <View style={styles.heroTopRow}>
          <Text style={[styles.heroLabel, { color: theme.heroSubtext }]}>
            Final Payable Price
          </Text>
          <View
            style={[
              styles.heroPill,
              {
                backgroundColor: theme.pillHighlightBg,
                borderColor: theme.pillHighlightBorder,
              },
            ]}
          >
            <Sparkles size={12} color={theme.pillHighlightText} />
            <Text style={[styles.heroPillText, { color: theme.pillHighlightText }]}>
              Saved{" "}
              {formatMoney(calc.netSavings, currencyObj, calc.netSavings % 1 === 0 ? 0 : 2)}
            </Text>
          </View>
        </View>

        <Text style={styles.heroAmount}>
          {formatMoney(calc.finalPayable, currencyObj, calc.finalPayable % 1 === 0 ? 0 : 2)}
        </Text>

        <View style={styles.heroBreakdown}>
          <View style={styles.breakdownRow}>
            <Text style={[styles.breakdownLabel, { color: theme.heroSubtext }]}>
              Original Price
            </Text>
            <Text style={styles.breakdownValueWhite}>
              {formatMoney(calc.base, currencyObj, calc.base % 1 === 0 ? 0 : 2)}
            </Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={[styles.breakdownLabel, { color: theme.barPrimaryText }]}>
              Discount ({calc.d1}%{showExtraRow ? ` + ${calc.d2}% extra` : ""})
            </Text>
            <Text style={[styles.breakdownValueBold, { color: theme.barPrimaryText }]}>
              -
              {formatMoney(
                calc.totalDiscountAmt,
                currencyObj,
                calc.totalDiscountAmt % 1 === 0 ? 0 : 2
              )}
            </Text>
          </View>
          {showTaxRow && (
            <View style={styles.breakdownRow}>
              <Text style={[styles.breakdownLabel, { color: theme.barSecondaryText }]}>
                Tax / GST ({calc.taxRate}%)
              </Text>
              <Text style={[styles.breakdownValueWhite, { color: theme.barSecondaryText }]}>
                +{formatMoney(calc.taxAmt, currencyObj, calc.taxAmt % 1 === 0 ? 0 : 2)}
              </Text>
            </View>
          )}
          <View style={[styles.breakdownRow, { marginTop: 2 }]}>
            <Text style={[styles.breakdownLabel, { color: theme.heroSubtext }]}>
              Effective Savings
            </Text>
            <View style={styles.savingsTag}>
              <Text style={styles.savingsTagText}>{`${calc.effectiveOffPct.toFixed(1)}% OFF`}</Text>
            </View>
          </View>
        </View>
      </HeroGradientBox>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Original Price</Text>
        <View
          style={[
            styles.inputWrap,
            { backgroundColor: theme.surfaceInput, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.prefixSymbol, { color: theme.textMuted }]}>
            {currencyObj.symbol}
          </Text>
          <TextInput
            keyboardType="decimal-pad"
            placeholder="2500"
            placeholderTextColor={theme.textMuted}
            value={originalPrice}
            onChangeText={setOriginalPrice}
            style={[styles.inputField, styles.inputWithPrefix, { color: theme.textPrimary }]}
          />
        </View>

        <Text style={[styles.fieldLabel, { color: theme.textSecondary, marginTop: 16 }]}>
          Discount Percentage (%)
        </Text>
        <View
          style={[
            styles.inputWrap,
            { backgroundColor: theme.surfaceInput, borderColor: theme.border },
          ]}
        >
          <TextInput
            keyboardType="decimal-pad"
            placeholder="20"
            placeholderTextColor={theme.textMuted}
            value={discountPct}
            onChangeText={setDiscountPct}
            style={[styles.inputField, styles.inputWithSuffix, { color: theme.textPrimary }]}
          />
          <Text style={[styles.suffixSymbol, { color: theme.textMuted }]}>%</Text>
        </View>

        <View style={[styles.dividerSection, { borderTopColor: theme.borderSubtle }]}>
          <View style={styles.toggleRow}>
            <View style={styles.flex1}>
              <Text style={[styles.toggleTitle, { color: theme.textPrimary }]}>
                Extra Coupon / Card Discount
              </Text>
              <Text style={[styles.toggleSub, { color: theme.textMuted }]}>
                Applied sequentially after main discount
              </Text>
            </View>
            <ToggleSwitch
              value={hasExtraDiscount}
              onToggle={() => setHasExtraDiscount((prev) => !prev)}
              theme={theme}
              thumbColor="#ffffff"
            />
          </View>

          {hasExtraDiscount && (
            <View
              style={[
                styles.inlineBox,
                { backgroundColor: theme.surfaceMuted, borderColor: theme.borderSubtle },
              ]}
            >
              <Text style={[styles.inlineLabel, { color: theme.textSecondary }]}>
                Extra Discount (%)
              </Text>
              <View
                style={[
                  styles.smallInputWrap,
                  { backgroundColor: theme.surfaceInput, borderColor: theme.border },
                ]}
              >
                <TextInput
                  keyboardType="decimal-pad"
                  placeholder="5"
                  placeholderTextColor={theme.textMuted}
                  value={extraDiscountPct}
                  onChangeText={setExtraDiscountPct}
                  style={[styles.smallInput, { color: theme.textPrimary }]}
                />
                <Text style={[styles.smallSuffix, { color: theme.textMuted }]}>%</Text>
              </View>
            </View>
          )}
        </View>

        <View style={[styles.dividerSection, { borderTopColor: theme.borderSubtle }]}>
          <View style={styles.toggleRow}>
            <View style={styles.flex1}>
              <Text style={[styles.toggleTitle, { color: theme.textPrimary }]}>Add Tax / GST</Text>
              <Text style={[styles.toggleSub, { color: theme.textMuted }]}>
                Calculated on discounted subtotal
              </Text>
            </View>
            <ToggleSwitch
              value={hasTax}
              onToggle={() => setHasTax((prev) => !prev)}
              theme={theme}
            />
          </View>

          {hasTax && (
            <View
              style={[
                styles.inlineBox,
                { backgroundColor: theme.surfaceMuted, borderColor: theme.borderSubtle },
              ]}
            >
              <Text style={[styles.inlineLabel, { color: theme.textSecondary }]}>Tax Rate (%)</Text>
              <View
                style={[
                  styles.smallInputWrap,
                  { backgroundColor: theme.surfaceInput, borderColor: theme.border },
                ]}
              >
                <TextInput
                  keyboardType="decimal-pad"
                  placeholder="18"
                  placeholderTextColor={theme.textMuted}
                  value={taxPct}
                  onChangeText={setTaxPct}
                  style={[styles.smallInput, { color: theme.textPrimary }]}
                />
                <Text style={[styles.smallSuffix, { color: theme.textMuted }]}>%</Text>
              </View>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

/**
 * 2. LOAN EMI CALCULATOR TAB
 */
function LoanEmiTab({
  currencyObj,
  toastMessage,
  theme,
}: {
  currencyObj: CurrencyConfig;
  toastMessage: (msg: string) => void;
  theme: ThemePalette;
}) {
  const [loanAmount, setLoanAmount] = useState("");
  const [interestRate, setInterestRate] = useState("");
  const [tenureUnit, setTenureUnit] = useState<"years" | "months">("months");
  const [tenureValue, setTenureValue] = useState("");
  const [showSchedule, setShowSchedule] = useState(false);

  const hasAnyInput =
    loanAmount.trim() !== "" || interestRate.trim() !== "" || tenureValue.trim() !== "";

  const emiData = useMemo(() => {
    const isPreview = !hasAnyInput;
    const P = isPreview ? 500000 : Math.max(0, Number(loanAmount) || 0);
    const annualRate = isPreview ? 8.5 : Math.max(0, Number(interestRate) || 0);
    const rawTenure = isPreview ? 36 : Math.max(0, Number(tenureValue) || 0);
    const n = isPreview
      ? 36
      : tenureUnit === "years"
      ? Math.max(0, Math.round(rawTenure * 12))
      : Math.max(0, Math.round(rawTenure));

    const r = annualRate / 12 / 100;
    let emi = 0;
    if (P > 0 && n > 0) {
      if (r === 0) {
        emi = P / n;
      } else {
        const factor = Math.pow(1 + r, n);
        emi = (P * r * factor) / (factor - 1);
      }
    }

    const totalPayment = emi * n;
    const totalInterest = Math.max(0, totalPayment - P);
    const principalSharePct = totalPayment > 0 ? (P / totalPayment) * 100 : 0;
    const interestSharePct = totalPayment > 0 ? Math.max(0, 100 - principalSharePct) : 0;

    let balance = P;
    const firstThreeMonths: Array<{
      month: number;
      principal: number;
      interest: number;
      balance: number;
    }> = [];
    let year1Principal = 0;
    let year1Interest = 0;
    const previewMonths = Math.min(n, 12);

    if (P > 0 && n > 0) {
      for (let month = 1; month <= previewMonths; month++) {
        const interestForMonth = r === 0 ? 0 : balance * r;
        const principalForMonth = Math.min(balance, Math.max(0, emi - interestForMonth));
        balance = Math.max(0, balance - principalForMonth);
        year1Principal += principalForMonth;
        year1Interest += interestForMonth;
        if (month <= 3) {
          firstThreeMonths.push({
            month,
            principal: principalForMonth,
            interest: interestForMonth,
            balance,
          });
        }
      }
    }

    return {
      isPreview,
      P,
      n,
      emi,
      totalPayment,
      totalInterest,
      principalSharePct,
      interestSharePct,
      firstThreeMonths,
      year1Principal,
      year1Interest,
      year1MonthsCount: previewMonths,
    };
  }, [hasAnyInput, loanAmount, interestRate, tenureUnit, tenureValue]);

  const handleClear = () => {
    setLoanAmount("");
    setInterestRate("");
    setTenureValue("");
    setShowSchedule(false);
    toastMessage("Loan EMI inputs cleared");
  };

  return (
    <View style={styles.tabContent}>
      <TabHeaderStrip
        label="Loan EMI Calculator"
        isPreview={emiData.isPreview}
        onClear={handleClear}
        theme={theme}
      />

      <HeroGradientBox theme={theme}>
        <View style={styles.heroTopRow}>
          <Text style={[styles.heroLabel, { color: theme.heroSubtext }]}>Monthly EMI</Text>
          <View style={styles.heroBadgeDark}>
            <Text style={styles.heroBadgeDarkText}>
              {emiData.n} {emiData.n === 1 ? "month" : "months"}
            </Text>
          </View>
        </View>

        <View style={styles.rowBaseline}>
          <Text style={styles.heroAmount}>
            {formatMoney(emiData.emi, currencyObj, emiData.emi % 1 === 0 ? 0 : 2)}
          </Text>
          <Text style={styles.perMonth}>/mo</Text>
        </View>

        <View style={styles.barSection}>
          <View style={styles.barLabels}>
            <View style={styles.rowGapSmall}>
              <View style={[styles.dot, { backgroundColor: theme.barPrimary }]} />
              <Text style={[styles.barLabelText, { color: theme.barPrimaryText }]}>
                Principal {emiData.principalSharePct.toFixed(1)}%
              </Text>
            </View>
            <View style={styles.rowGapSmall}>
              <View style={[styles.dot, { backgroundColor: theme.barSecondary }]} />
              <Text style={[styles.barLabelText, { color: theme.barSecondaryText }]}>
                Interest {emiData.interestSharePct.toFixed(1)}%
              </Text>
            </View>
          </View>
          <View style={styles.barTrack}>
            <View
              style={{
                flex: Math.max(0.01, emiData.principalSharePct),
                backgroundColor: theme.barPrimary,
              }}
            />
            <View
              style={{
                flex: Math.max(0.01, emiData.interestSharePct),
                backgroundColor: theme.barSecondary,
              }}
            />
          </View>
        </View>

        <View style={styles.metricsGrid}>
          <View style={styles.metricTile}>
            <Text style={styles.metricCaption}>Principal</Text>
            <Text style={styles.metricValue} numberOfLines={1}>
              {formatCompactMoney(emiData.P, currencyObj)}
            </Text>
          </View>
          <View style={styles.metricTile}>
            <Text style={styles.metricCaption}>Total Interest</Text>
            <Text style={[styles.metricValue, { color: theme.barSecondaryText }]} numberOfLines={1}>
              {formatCompactMoney(emiData.totalInterest, currencyObj)}
            </Text>
          </View>
          <View style={styles.metricTile}>
            <Text style={styles.metricCaption}>Total Payable</Text>
            <Text style={[styles.metricValue, { color: theme.barPrimaryText }]} numberOfLines={1}>
              {formatCompactMoney(emiData.totalPayment, currencyObj)}
            </Text>
          </View>
        </View>

        {emiData.firstThreeMonths.length > 0 && (
          <View style={styles.scheduleWrap}>
            <TouchableOpacity
              onPress={() => setShowSchedule((prev) => !prev)}
              style={styles.scheduleToggle}
            >
              <Text style={styles.scheduleToggleText}>
                {showSchedule ? "Hide Schedule Snippet" : "Preview First 3 Months & Year 1"}
              </Text>
              {showSchedule ? (
                <ChevronUp size={15} color="#ffffff" />
              ) : (
                <ChevronDown size={15} color="#ffffff" />
              )}
            </TouchableOpacity>

            {showSchedule && (
              <View style={styles.scheduleBox}>
                <Text style={styles.scheduleSummary}>
                  First {emiData.year1MonthsCount}{" "}
                  {emiData.year1MonthsCount === 1 ? "Mo" : "Mos"} Total: Prin{" "}
                  <Text style={{ color: theme.barPrimaryText, fontWeight: "700" }}>
                    {formatCompactMoney(emiData.year1Principal, currencyObj)}
                  </Text>{" "}
                  • Int{" "}
                  <Text style={{ color: theme.barSecondaryText, fontWeight: "700" }}>
                    {formatCompactMoney(emiData.year1Interest, currencyObj)}
                  </Text>
                </Text>
                {emiData.firstThreeMonths.map((row) => (
                  <View key={row.month} style={styles.scheduleRow}>
                    <Text style={styles.scheduleMonth}>Mo {row.month}</Text>
                    <Text style={[styles.scheduleCell, { color: theme.barPrimaryText }]}>
                      P: {formatCompactMoney(row.principal, currencyObj)}
                    </Text>
                    <Text style={[styles.scheduleCell, { color: theme.barSecondaryText }]}>
                      I: {formatCompactMoney(row.interest, currencyObj)}
                    </Text>
                    <Text style={styles.scheduleBal}>
                      Bal: {formatCompactMoney(row.balance, currencyObj)}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </HeroGradientBox>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Loan Amount</Text>
        <View
          style={[
            styles.inputWrap,
            { backgroundColor: theme.surfaceInput, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.prefixSymbol, { color: theme.textMuted }]}>
            {currencyObj.symbol}
          </Text>
          <TextInput
            keyboardType="decimal-pad"
            placeholder="500000"
            placeholderTextColor={theme.textMuted}
            value={loanAmount}
            onChangeText={setLoanAmount}
            style={[styles.inputField, styles.inputWithPrefix, { color: theme.textPrimary }]}
          />
        </View>

        <View style={[styles.dividerSection, { borderTopColor: theme.borderSubtle }]}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            Annual Interest Rate (%)
          </Text>
          <View
            style={[
              styles.inputWrap,
              { backgroundColor: theme.surfaceInput, borderColor: theme.border },
            ]}
          >
            <TextInput
              keyboardType="decimal-pad"
              placeholder="8.5"
              placeholderTextColor={theme.textMuted}
              value={interestRate}
              onChangeText={setInterestRate}
              style={[styles.inputField, styles.inputWithSuffix, { color: theme.textPrimary }]}
            />
            <Text style={[styles.suffixSymbol, { color: theme.textMuted }]}>%</Text>
          </View>
        </View>

        <View style={[styles.dividerSection, { borderTopColor: theme.borderSubtle }]}>
          <View style={styles.tenureHeader}>
            <Text style={[styles.fieldLabel, { color: theme.textSecondary, marginBottom: 0 }]}>
              Loan Tenure
            </Text>
            <View
              style={[
                styles.segmentRow,
                { backgroundColor: theme.surfaceMuted, borderColor: theme.borderSubtle },
              ]}
            >
              {(["months", "years"] as const).map((unit) => {
                const active = tenureUnit === unit;
                return (
                  <TouchableOpacity
                    key={unit}
                    onPress={() => setTenureUnit(unit)}
                    style={[
                      styles.segmentBtn,
                      active && { backgroundColor: theme.surface },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        { color: active ? theme.textPrimary : theme.textMuted },
                      ]}
                    >
                      {unit === "months" ? "Months" : "Years"}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View
            style={[
              styles.inputWrap,
              { backgroundColor: theme.surfaceInput, borderColor: theme.border },
            ]}
          >
            <TextInput
              keyboardType="decimal-pad"
              placeholder={tenureUnit === "years" ? "3" : "36"}
              placeholderTextColor={theme.textMuted}
              value={tenureValue}
              onChangeText={setTenureValue}
              style={[styles.inputField, styles.inputWithUnit, { color: theme.textPrimary }]}
            />
            <Text style={[styles.unitLabel, { color: theme.textMuted }]}>
              {tenureUnit === "years" ? "Years" : "Months"}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

/**
 * 3. SPLIT BILL CALCULATOR TAB
 */
interface SplitPerson {
  id: number;
  name: string;
  weight: number;
  excluded: boolean;
  settled: boolean;
}

function SplitBillTab({
  currencyObj,
  toastMessage,
  theme,
}: {
  currencyObj: CurrencyConfig;
  toastMessage: (msg: string) => void;
  theme: ThemePalette;
}) {
  const [billAmount, setBillAmount] = useState("");
  const [tipPct, setTipPct] = useState("");
  const [taxPct, setTaxPct] = useState("");
  const [peopleCountInput, setPeopleCountInput] = useState("");
  const [splitMode, setSplitMode] = useState<"equal" | "custom">("equal");
  const [people, setPeople] = useState<SplitPerson[]>([]);

  const hasAnyInput =
    billAmount.trim() !== "" ||
    tipPct.trim() !== "" ||
    taxPct.trim() !== "" ||
    peopleCountInput.trim() !== "" ||
    people.length > 0;

  const addPerson = () => {
    setPeople((prev) => [
      ...prev,
      {
        id: Date.now() + Math.random(),
        name: "",
        weight: 1,
        excluded: false,
        settled: false,
      },
    ]);
  };

  const removePerson = (id: number) => {
    setPeople((prev) => prev.filter((p) => p.id !== id));
  };

  const updatePerson = (id: number, patch: Partial<SplitPerson>) => {
    setPeople((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const splitSummary = useMemo(() => {
    const isPreview = !hasAnyInput;
    const subtotal = isPreview ? 3600 : Math.max(0, Number(billAmount) || 0);
    const tipRate = isPreview ? 10 : Math.max(0, Number(tipPct) || 0);
    const taxRate = isPreview ? 5 : Math.max(0, Number(taxPct) || 0);
    const tipAmount = (subtotal * tipRate) / 100;
    const taxAmount = (subtotal * taxRate) / 100;
    const grandTotal = subtotal + tipAmount + taxAmount;

    const activeParticipants = people.filter((p) => !p.excluded);
    const typedPeopleCount = Math.max(0, Math.floor(Number(peopleCountInput) || 0));

    let perPersonShares = people.map((p) => ({ ...p, share: 0 }));

    if (activeParticipants.length > 0 && grandTotal > 0) {
      if (splitMode === "equal") {
        const equalShare = grandTotal / activeParticipants.length;
        perPersonShares = people.map((p) => ({
          ...p,
          share: p.excluded ? 0 : equalShare,
        }));
      } else {
        const totalWeight = activeParticipants.reduce(
          (sum, p) => sum + Math.max(0, Number(p.weight) || 0),
          0
        );
        if (totalWeight > 0) {
          perPersonShares = people.map((p) => {
            if (p.excluded) return { ...p, share: 0 };
            const w = Math.max(0, Number(p.weight) || 0);
            return { ...p, share: (grandTotal * w) / totalWeight };
          });
        } else {
          const fallbackShare = grandTotal / activeParticipants.length;
          perPersonShares = people.map((p) => ({
            ...p,
            share: p.excluded ? 0 : fallbackShare,
          }));
        }
      }
    }

    const settledAmount = perPersonShares
      .filter((p) => p.settled && !p.excluded)
      .reduce((acc, p) => acc + p.share, 0);

    const remainingToCollect = Math.max(0, grandTotal - settledAmount);

    let effectivePeopleCount = activeParticipants.length;
    let representativeShare = 0;

    if (isPreview) {
      effectivePeopleCount = 4;
      representativeShare = grandTotal / 4;
    } else if (activeParticipants.length > 0) {
      effectivePeopleCount = activeParticipants.length;
      representativeShare = perPersonShares.find((p) => !p.excluded)?.share || 0;
    } else if (typedPeopleCount > 0) {
      effectivePeopleCount = typedPeopleCount;
      representativeShare = grandTotal / typedPeopleCount;
    }

    return {
      isPreview,
      subtotal,
      tipRate,
      tipAmount,
      taxRate,
      taxAmount,
      grandTotal,
      activeCount: effectivePeopleCount,
      perPersonShares,
      settledAmount,
      remainingToCollect,
      representativeShare,
    };
  }, [hasAnyInput, billAmount, tipPct, taxPct, peopleCountInput, people, splitMode]);

  const handleClear = () => {
    setBillAmount("");
    setTipPct("");
    setTaxPct("");
    setPeopleCountInput("");
    setSplitMode("equal");
    setPeople([]);
    toastMessage("Split Bill inputs cleared");
  };

  return (
    <View style={styles.tabContent}>
      <TabHeaderStrip
        label="Split Bill Calculator"
        isPreview={splitSummary.isPreview}
        onClear={handleClear}
        theme={theme}
      />

      <HeroGradientBox theme={theme}>
        <View style={styles.heroTopRow}>
          <Text style={[styles.heroLabel, { color: theme.heroSubtext }]}>
            {splitMode === "equal" ? "Per-Person Share" : "Base Share (1x)"}
          </Text>
          <View
            style={[
              styles.heroPill,
              {
                backgroundColor: theme.pillHighlightBg,
                borderColor: theme.pillHighlightBorder,
              },
            ]}
          >
            <Text style={[styles.heroPillText, { color: theme.pillHighlightText }]}>
              {splitSummary.activeCount} {splitSummary.activeCount === 1 ? "person" : "people"}
            </Text>
          </View>
        </View>

        <Text style={styles.heroAmount}>
          {formatMoney(
            splitSummary.representativeShare,
            currencyObj,
            splitSummary.representativeShare % 1 === 0 ? 0 : 2
          )}
        </Text>

        <View style={styles.heroBreakdown}>
          <View style={styles.breakdownRow}>
            <Text style={[styles.breakdownLabel, { color: theme.heroSubtext }]}>Bill Subtotal</Text>
            <Text style={styles.breakdownValueWhite}>
              {formatMoney(
                splitSummary.subtotal,
                currencyObj,
                splitSummary.subtotal % 1 === 0 ? 0 : 2
              )}
            </Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={[styles.breakdownLabel, { color: theme.barPrimaryText }]}>
              Tip ({splitSummary.tipRate}%)
            </Text>
            <Text style={[styles.breakdownValueBold, { color: theme.barPrimaryText }]}>
              +
              {formatMoney(
                splitSummary.tipAmount,
                currencyObj,
                splitSummary.tipAmount % 1 === 0 ? 0 : 2
              )}
            </Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={[styles.breakdownLabel, { color: theme.barSecondaryText }]}>
              Tax ({splitSummary.taxRate}%)
            </Text>
            <Text style={[styles.breakdownValueBold, { color: theme.barSecondaryText }]}>
              +
              {formatMoney(
                splitSummary.taxAmount,
                currencyObj,
                splitSummary.taxAmount % 1 === 0 ? 0 : 2
              )}
            </Text>
          </View>
          <View style={[styles.breakdownRow, styles.grandTotalRow]}>
            <Text style={styles.grandTotalText}>Grand Total</Text>
            <Text style={styles.grandTotalText}>
              {formatMoney(
                splitSummary.grandTotal,
                currencyObj,
                splitSummary.grandTotal % 1 === 0 ? 0 : 2
              )}
            </Text>
          </View>
        </View>

        <View style={styles.settlementRow}>
          <Text style={[styles.settlementText, { color: theme.heroSubtext }]}>
            Collected:{" "}
            <Text style={{ color: theme.barPrimaryText, fontWeight: "700" }}>
              {formatMoney(
                splitSummary.settledAmount,
                currencyObj,
                splitSummary.settledAmount % 1 === 0 ? 0 : 2
              )}
            </Text>
          </Text>
          <Text style={[styles.settlementText, { color: theme.heroSubtext }]}>
            Pending:{" "}
            <Text style={{ color: theme.barSecondaryText, fontWeight: "700" }}>
              {formatMoney(
                splitSummary.remainingToCollect,
                currencyObj,
                splitSummary.remainingToCollect % 1 === 0 ? 0 : 2
              )}
            </Text>
          </Text>
        </View>
      </HeroGradientBox>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Bill Subtotal</Text>
        <View
          style={[
            styles.inputWrap,
            { backgroundColor: theme.surfaceInput, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.prefixSymbol, { color: theme.textMuted }]}>
            {currencyObj.symbol}
          </Text>
          <TextInput
            keyboardType="decimal-pad"
            placeholder="3600"
            placeholderTextColor={theme.textMuted}
            value={billAmount}
            onChangeText={setBillAmount}
            style={[styles.inputField, styles.inputWithPrefix, { color: theme.textPrimary }]}
          />
        </View>

        <View style={[styles.twoCol, styles.dividerSection, { borderTopColor: theme.borderSubtle }]}>
          <View style={styles.flex1}>
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Tip (%)</Text>
            <View
              style={[
                styles.inputWrap,
                { backgroundColor: theme.surfaceInput, borderColor: theme.border },
              ]}
            >
              <TextInput
                keyboardType="decimal-pad"
                placeholder="10"
                placeholderTextColor={theme.textMuted}
                value={tipPct}
                onChangeText={setTipPct}
                style={[styles.inputField, styles.inputWithSuffix, { color: theme.textPrimary }]}
              />
              <Text style={[styles.suffixSymbol, { color: theme.textMuted }]}>%</Text>
            </View>
          </View>
          <View style={styles.flex1}>
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Tax (%)</Text>
            <View
              style={[
                styles.inputWrap,
                { backgroundColor: theme.surfaceInput, borderColor: theme.border },
              ]}
            >
              <TextInput
                keyboardType="decimal-pad"
                placeholder="5"
                placeholderTextColor={theme.textMuted}
                value={taxPct}
                onChangeText={setTaxPct}
                style={[styles.inputField, styles.inputWithSuffix, { color: theme.textPrimary }]}
              />
              <Text style={[styles.suffixSymbol, { color: theme.textMuted }]}>%</Text>
            </View>
          </View>
        </View>

        <View style={[styles.twoCol, styles.dividerSection, { borderTopColor: theme.borderSubtle }]}>
          <View style={styles.flex1}>
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              Number of People
            </Text>
            <TextInput
              keyboardType="number-pad"
              placeholder="4"
              placeholderTextColor={theme.textMuted}
              value={peopleCountInput}
              onChangeText={setPeopleCountInput}
              style={[
                styles.plainInput,
                {
                  backgroundColor: theme.surfaceInput,
                  borderColor: theme.border,
                  color: theme.textPrimary,
                },
              ]}
            />
          </View>
          <TouchableOpacity
            onPress={addPerson}
            style={[styles.addBtn, { backgroundColor: theme.accentSolid }]}
          >
            <Plus size={14} color={theme.accentSolidText} />
            <Text style={[styles.addBtnText, { color: theme.accentSolidText }]}>Add Person</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.dividerSection, { borderTopColor: theme.borderSubtle }]}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Split Mode</Text>
          <View style={[styles.modeGrid, { backgroundColor: theme.surfaceMuted }]}>
            {(["equal", "custom"] as const).map((mode) => {
              const active = splitMode === mode;
              return (
                <TouchableOpacity
                  key={mode}
                  onPress={() => setSplitMode(mode)}
                  style={[styles.modeBtn, active && { backgroundColor: theme.surface }]}
                >
                  <Text
                    style={[
                      styles.modeBtnText,
                      { color: active ? theme.textPrimary : theme.textMuted },
                    ]}
                  >
                    {mode === "equal" ? "Equal Split" : "Custom / Weights"}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.sectionHeadingRow}>
          <Text style={[styles.sectionHeading, { color: theme.textMuted }]}>
            PER-PERSON BREAKDOWN
          </Text>
          <Text style={[styles.sectionCount, { color: theme.textMuted }]}>
            {people.length} total
          </Text>
        </View>

        {people.length === 0 ? (
          <View
            style={[
              styles.emptyBox,
              { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.emptyTitle, { color: theme.textSecondary }]}>
              No people added yet
            </Text>
            <Text style={[styles.emptySub, { color: theme.textMuted }]}>
              Use &ldquo;Add Person&rdquo; above to split the bill.
            </Text>
          </View>
        ) : (
          <View style={styles.peopleList}>
            {splitSummary.perPersonShares.map((person, index) => (
              <View
                key={person.id}
                style={[
                  styles.personCard,
                  {
                    backgroundColor: person.settled ? theme.accentSoftBg : theme.surfaceMuted,
                    borderColor: person.settled ? theme.accentSoftBorder : theme.borderSubtle,
                    opacity: person.excluded ? 0.75 : 1,
                  },
                ]}
              >
                <View style={styles.personTop}>
                  <View style={styles.personLeft}>
                    <View
                      style={[
                        styles.avatar,
                        {
                          backgroundColor: person.settled
                            ? theme.accentSolid
                            : theme.accentSoftBg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.avatarText,
                          {
                            color: person.settled ? theme.accentSolidText : theme.accentText,
                          },
                        ]}
                      >
                        {index + 1}
                      </Text>
                    </View>
                    <TextInput
                      value={person.name}
                      placeholder={`Person ${index + 1}`}
                      placeholderTextColor={theme.textMuted}
                      onChangeText={(name) => updatePerson(person.id, { name })}
                      style={[styles.personNameInput, { color: theme.textPrimary }]}
                    />
                  </View>

                  <View style={styles.personRight}>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text style={[styles.personShare, { color: theme.textPrimary }]}>
                        {person.excluded
                          ? formatMoney(0, currencyObj, 0)
                          : formatMoney(
                              person.share,
                              currencyObj,
                              person.share % 1 === 0 ? 0 : 2
                            )}
                      </Text>
                      {person.excluded && (
                        <Text style={styles.excludedLabel}>Excluded</Text>
                      )}
                    </View>
                    <TouchableOpacity
                      onPress={() => removePerson(person.id)}
                      style={[
                        styles.removeBtn,
                        { backgroundColor: theme.surfaceInput, borderColor: theme.border },
                      ]}
                    >
                      <Minus size={13} color={theme.textMuted} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={[styles.personBottom, { borderTopColor: theme.borderSubtle }]}>
                  <View style={styles.rowGapSmall}>
                    {splitMode === "custom" && (
                      <>
                        <Text style={[styles.weightLabel, { color: theme.textMuted }]}>
                          Weight:
                        </Text>
                        <TextInput
                          keyboardType="decimal-pad"
                          editable={!person.excluded}
                          value={String(person.weight)}
                          onChangeText={(txt) =>
                            updatePerson(person.id, {
                              weight: Math.max(0, Number(txt) || 0),
                            })
                          }
                          style={[
                            styles.weightInput,
                            {
                              backgroundColor: theme.surfaceInput,
                              borderColor: theme.border,
                              color: theme.textPrimary,
                            },
                          ]}
                        />
                      </>
                    )}
                    <TouchableOpacity
                      onPress={() =>
                        updatePerson(person.id, {
                          excluded: !person.excluded,
                          settled: !person.excluded ? false : person.settled,
                        })
                      }
                      style={[
                        styles.excludeBtn,
                        person.excluded
                          ? styles.excludeBtnActive
                          : {
                              backgroundColor: theme.surfaceInput,
                              borderColor: theme.border,
                            },
                      ]}
                    >
                      <Text
                        style={[
                          styles.excludeBtnText,
                          { color: person.excluded ? "#b45309" : theme.textSecondary },
                        ]}
                      >
                        {person.excluded ? "Include" : "Exclude"}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {!person.excluded && (
                    <TouchableOpacity
                      onPress={() => updatePerson(person.id, { settled: !person.settled })}
                      style={[
                        styles.paidBtn,
                        person.settled
                          ? { backgroundColor: theme.accentSolid }
                          : {
                              backgroundColor: theme.surfaceInput,
                              borderColor: theme.border,
                              borderWidth: 1,
                            },
                      ]}
                    >
                      {person.settled && <Check size={12} color={theme.accentSolidText} />}
                      <Text
                        style={[
                          styles.paidBtnText,
                          {
                            color: person.settled ? theme.accentSolidText : theme.textSecondary,
                          },
                        ]}
                      >
                        {person.settled ? "Settled" : "Mark Paid"}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

/**
 * Main PocketCalc Native App
 */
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

const styles = StyleSheet.create({
  safeRoot: { flex: 1 },
  flex1: { flex: 1 },
  rowGap: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowGapSmall: { flexDirection: "row", alignItems: "center", gap: 6 },
  rowBaseline: { flexDirection: "row", alignItems: "baseline" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  logoBox: {
    width: 32,
    height: 32,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  appTitle: { fontSize: 14, fontWeight: "700" },
  appSubtitle: { fontSize: 10 },
  currencyGroup: {
    flexDirection: "row",
    padding: 2,
    borderRadius: 14,
    borderWidth: 1,
  },
  currencyBtn: { paddingHorizontal: 7, paddingVertical: 4, borderRadius: 10 },
  currencyText: { fontSize: 10, fontWeight: "700" },
  toastWrap: {
    position: "absolute",
    top: 72,
    alignSelf: "center",
    zIndex: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    maxWidth: "88%",
  },
  toastDot: { width: 7, height: 7, borderRadius: 4 },
  toastText: { fontSize: 12, fontWeight: "500" },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 110 },
  tabContent: { gap: 14 },
  tabStrip: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1 },
  badgeText: { fontSize: 11, fontWeight: "700", textTransform: "uppercase" },
  samplePill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  samplePillText: { fontSize: 10, fontWeight: "700", textTransform: "uppercase" },
  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  clearBtnText: { fontSize: 12, fontWeight: "500" },
  heroCard: {
    borderRadius: 26,
    padding: 20,
    borderWidth: 1,
    overflow: "hidden",
  },
  heroOrbTop: {
    position: "absolute",
    right: -24,
    top: -24,
    width: 120,
    height: 120,
    borderRadius: 60,
    opacity: 0.55,
  },
  heroOrbBottom: {
    position: "absolute",
    left: -30,
    bottom: -30,
    width: 110,
    height: 110,
    borderRadius: 55,
    opacity: 0.45,
  },
  heroTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  heroLabel: { fontSize: 12, fontWeight: "500" },
  heroPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  heroPillText: { fontSize: 11, fontWeight: "600" },
  heroAmount: { fontSize: 32, fontWeight: "700", color: "#ffffff", marginTop: 4 },
  perMonth: { fontSize: 13, color: "rgba(255,255,255,0.65)", marginLeft: 4 },
  heroBadgeDark: {
    backgroundColor: "rgba(255,255,255,0.12)",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  heroBadgeDarkText: { fontSize: 11, fontWeight: "600", color: "#ffffff" },
  heroBreakdown: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.12)",
    gap: 7,
  },
  breakdownRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  breakdownLabel: { fontSize: 12 },
  breakdownValueWhite: { fontSize: 12, fontWeight: "600", color: "#ffffff" },
  breakdownValueBold: { fontSize: 12, fontWeight: "700" },
  savingsTag: {
    backgroundColor: "rgba(255,255,255,0.14)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  savingsTagText: { fontSize: 11, fontWeight: "700", color: "#ffffff" },
  grandTotalRow: {
    marginTop: 4,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.12)",
  },
  grandTotalText: { fontSize: 14, fontWeight: "700", color: "#ffffff" },
  settlementRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.12)",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  settlementText: { fontSize: 11 },
  barSection: { marginTop: 14 },
  barLabels: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  barLabelText: { fontSize: 11, fontWeight: "600" },
  barTrack: {
    height: 10,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.14)",
    overflow: "hidden",
    flexDirection: "row",
  },
  metricsGrid: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.12)",
  },
  metricTile: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 16,
    padding: 10,
  },
  metricCaption: { fontSize: 10, color: "rgba(255,255,255,0.65)" },
  metricValue: { fontSize: 13, fontWeight: "700", color: "#ffffff", marginTop: 2 },
  scheduleWrap: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.12)",
  },
  scheduleToggle: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  scheduleToggleText: { fontSize: 12, fontWeight: "600", color: "rgba(255,255,255,0.9)" },
  scheduleBox: {
    marginTop: 10,
    backgroundColor: "rgba(0,0,0,0.32)",
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    gap: 6,
  },
  scheduleSummary: { fontSize: 11, color: "#ffffff", paddingBottom: 6 },
  scheduleRow: { flexDirection: "row", justifyContent: "space-between" },
  scheduleMonth: { fontSize: 11, fontWeight: "700", color: "#ffffff", width: 46 },
  scheduleCell: { fontSize: 11, fontWeight: "600" },
  scheduleBal: { fontSize: 11, color: "rgba(255,255,255,0.65)" },
  card: { borderRadius: 26, padding: 18, borderWidth: 1 },
  fieldLabel: { fontSize: 12, fontWeight: "600", marginBottom: 8 },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  prefixSymbol: { fontSize: 14, fontWeight: "700", marginRight: 6 },
  suffixSymbol: { fontSize: 14, fontWeight: "700", marginLeft: 6 },
  unitLabel: { fontSize: 12, fontWeight: "700", marginLeft: 6 },
  inputField: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    paddingVertical: Platform.OS === "ios" ? 12 : 10,
  },
  inputWithPrefix: { paddingLeft: 0 },
  inputWithSuffix: { paddingRight: 0 },
  inputWithUnit: { paddingRight: 0 },
  plainInput: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 12 : 10,
    fontSize: 16,
    fontWeight: "600",
  },
  dividerSection: { marginTop: 14, paddingTop: 14, borderTopWidth: 1 },
  toggleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  toggleTitle: { fontSize: 12, fontWeight: "600" },
  toggleSub: { fontSize: 11, marginTop: 2 },
  switchTrack: { width: 44, height: 24, borderRadius: 999, padding: 2, justifyContent: "center" },
  switchThumb: { width: 20, height: 20, borderRadius: 10 },
  inlineBox: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  inlineLabel: { fontSize: 12, fontWeight: "500" },
  smallInputWrap: {
    flexDirection: "row",
    alignItems: "center",
    width: 96,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 8,
  },
  smallInput: { flex: 1, fontSize: 12, fontWeight: "700", paddingVertical: 6 },
  smallSuffix: { fontSize: 12, fontWeight: "700" },
  tenureHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  segmentRow: { flexDirection: "row", borderRadius: 12, padding: 2, borderWidth: 1 },
  segmentBtn: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9 },
  segmentText: { fontSize: 11, fontWeight: "600" },
  twoCol: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 18,
  },
  addBtnText: { fontSize: 12, fontWeight: "600" },
  modeGrid: { flexDirection: "row", gap: 6, padding: 4, borderRadius: 16 },
  modeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    borderRadius: 12,
  },
  modeBtnText: { fontSize: 12, fontWeight: "600" },
  sectionHeadingRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 10 },
  sectionHeading: { fontSize: 11, fontWeight: "700", letterSpacing: 0.6 },
  sectionCount: { fontSize: 11 },
  emptyBox: {
    paddingVertical: 24,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
  },
  emptyTitle: { fontSize: 12, fontWeight: "600" },
  emptySub: { fontSize: 11, marginTop: 4 },
  peopleList: { gap: 10 },
  personCard: { borderRadius: 18, padding: 12, borderWidth: 1 },
  personTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  personLeft: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  avatar: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 12, fontWeight: "700" },
  personNameInput: { flex: 1, fontSize: 13, fontWeight: "600", paddingVertical: 2 },
  personRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  personShare: { fontSize: 13, fontWeight: "700" },
  excludedLabel: { fontSize: 10, fontWeight: "700", color: "#d97706" },
  removeBtn: {
    width: 28,
    height: 28,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  personBottom: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  weightLabel: { fontSize: 11 },
  weightInput: {
    width: 58,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 12,
    fontWeight: "700",
  },
  excludeBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 9, borderWidth: 1 },
  excludeBtnActive: {
    backgroundColor: "rgba(245,158,11,0.18)",
    borderColor: "rgba(245,158,11,0.35)",
  },
  excludeBtnText: { fontSize: 11, fontWeight: "600" },
  paidBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  paidBtnText: { fontSize: 11, fontWeight: "600" },
  floatingThemeWrap: { position: "absolute", right: 14, bottom: 84, alignItems: "flex-end", zIndex: 30 },
  themePopover: { width: 256, borderRadius: 24, padding: 14, borderWidth: 1, marginBottom: 8, gap: 10 },
  popoverHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  popoverTitle: { fontSize: 11, fontWeight: "700" },
  swatchRow: { flexDirection: "row", gap: 4 },
  swatchTile: { flex: 1, alignItems: "center", gap: 4, paddingVertical: 6, borderRadius: 14, borderWidth: 1 },
  swatchCircle: { width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  swatchLabel: { fontSize: 9, fontWeight: "600" },
  floatingPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  pillSwatch: { width: 12, height: 12, borderRadius: 6 },
  floatingPillText: { fontSize: 11, fontWeight: "600" },
  bottomNav: { flexDirection: "row", paddingHorizontal: 8, paddingTop: 8, paddingBottom: 6, borderTopWidth: 1 },
  navItem: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 6, borderRadius: 16 },
  navIconWrap: { padding: 4, borderRadius: 12 },
  navLabel: { fontSize: 11, marginTop: 3 },
  errorTitle: { fontSize: 14, fontWeight: "700" },
  errorSub: { fontSize: 12, marginTop: 4, marginBottom: 12 },
  primaryBtn: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 12 },
  primaryBtnText: { fontSize: 12, fontWeight: "600" },
});