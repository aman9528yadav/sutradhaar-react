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


export type CurrencyCode = "INR" | "USD" | "EUR";
export type ThemeId = "emerald" | "rose" | "stealth" | "amber" | "royalNavy";
export type TabId = "discount" | "emi" | "split";

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  locale: string;
  loanStep: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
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

export interface ThemePalette {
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

export interface ColorTheme {
  id: ThemeId;
  name: string;
  shortName: string;
  swatch: string;
  light: ThemePalette;
  dark: ThemePalette;
}

export const COLOR_THEMES: Record<ThemeId, ColorTheme> = {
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

export function getThemeMode(themeId: ThemeId, isDark: boolean): ThemePalette {
  const base = COLOR_THEMES[themeId] || COLOR_THEMES.emerald;
  return isDark ? base.dark : base.light;
}

export function formatMoney(amount: number, currencyObj: CurrencyConfig, decimals = 2): string {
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

export function formatCompactMoney(amount: number, currencyObj: CurrencyConfig): string {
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

export class CalculatorErrorBoundary extends React.Component<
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

