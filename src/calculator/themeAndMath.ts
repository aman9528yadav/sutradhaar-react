// src/themeAndMath.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

// ============================================================================
// Constants
// ============================================================================
export const DEFAULT_CATEGORIES = [
  'Groceries',
  'Travel',
  'Food',
  'Bills',
  'Shopping',
  'Study',
  'Income',
  'General',
];

export const DEFAULT_ACCOUNTS = ['Cash', 'UPI', 'Bank'];
export const REPEAT_OPTIONS = ['None', 'Daily', 'Weekly', 'Monthly'];
export const GST_RATES = [5, 12, 18, 28];
export const SPLIT_WAYS = [2, 3, 4, 5];

export const STORAGE_KEYS = {
  PREFS: 'sutradhaar_calc_prefs_v6',
  HISTORY: 'sutradhaar_calc_history_v6',
  BUDGET: 'sutradhaar_calc_budget_v6',
} as const;

export type AccentId = 'emerald' | 'indigo' | 'amber' | 'rose' | 'slate';
export type CalcMode = 'standard' | 'scientific' | 'programmer';
export type KeyShape = 'squircle' | 'pill' | 'sharp';
export type KeyDensity = 'compact' | 'spacious';
export type NumberGrouping = 'indian' | 'international';
export type ProgBase = 'HEX' | 'DEC' | 'OCT' | 'BIN';

export interface ThemeTokens {
  outerBg: string;
  frameBg: string;
  frameBorder: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  pillBg: string;
  pillBorder: string;
  digitBg: string;
  opBg: string;
  opBorder: string;
  opText: string;
  primaryBtnBg: string;
  primaryBtnText: string;
  accentText: string;
  accentSoftBg: string;
  accentSoftBorder: string;
  accentSoftText: string;
  inputBg: string;
  inputBorder: string;
  placeholder: string;
  menuBg: string;
  menuBorder: string;
  menuItemActiveBg: string;
  menuItemActiveText: string;
  menuItemActiveBorder: string;
  menuItemIdleText: string;
  // Derived semantic tokens
  accentHex: string;
  expenseActiveBg: string;
  expenseActiveText: string;
  expenseSoftBg: string;
  expenseSoftBorder: string;
  expenseAmountText: string;
  incomeSoftBg: string;
  incomeSoftBorder: string;
}

export interface AccentPalette {
  id: AccentId;
  label: string;
  swatch: string;
  light: Omit<
    ThemeTokens,
    | 'accentHex'
    | 'expenseActiveBg'
    | 'expenseActiveText'
    | 'expenseSoftBg'
    | 'expenseSoftBorder'
    | 'expenseAmountText'
    | 'incomeSoftBg'
    | 'incomeSoftBorder'
  >;
  dark: Omit<
    ThemeTokens,
    | 'accentHex'
    | 'expenseActiveBg'
    | 'expenseActiveText'
    | 'expenseSoftBg'
    | 'expenseSoftBorder'
    | 'expenseAmountText'
    | 'incomeSoftBg'
    | 'incomeSoftBorder'
  >;
}

// ============================================================================
// Theme Palettes (5 Curated High-Contrast Light & Dark Themes)
// ============================================================================
export const ACCENT_PALETTES: Record<AccentId, AccentPalette> = {
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    swatch: '#10b981',
    light: {
      outerBg: '#f2fbf7',
      frameBg: '#ffffff',
      frameBorder: '#a7f3d0',
      textPrimary: '#06281e',
      textSecondary: '#3f6a5b',
      textMuted: '#5b8577',
      pillBg: '#eaf7f1',
      pillBorder: '#cde9dc',
      digitBg: '#f6fcfa',
      opBg: '#ecfdf5',
      opBorder: '#a7f3d0',
      opText: '#047857',
      primaryBtnBg: '#059669',
      primaryBtnText: '#ffffff',
      accentText: '#059669',
      accentSoftBg: 'rgba(16, 185, 129, 0.15)',
      accentSoftBorder: 'rgba(16, 185, 129, 0.40)',
      accentSoftText: '#064e3b',
      inputBg: '#f4fbf7',
      inputBorder: '#cde9dc',
      placeholder: '#6d9487',
      menuBg: '#ffffff',
      menuBorder: '#cde9dc',
      menuItemActiveBg: '#ecfdf5',
      menuItemActiveText: '#022c22',
      menuItemActiveBorder: '#a7f3d0',
      menuItemIdleText: '#1f4739',
    },
    dark: {
      outerBg: '#041712',
      frameBg: '#08221a',
      frameBorder: '#154738',
      textPrimary: '#ecfdf5',
      textSecondary: 'rgba(167, 243, 208, 0.75)',
      textMuted: 'rgba(110, 231, 183, 0.60)',
      pillBg: '#0d2f25',
      pillBorder: '#154738',
      digitBg: '#0a281f',
      opBg: '#022c22',
      opBorder: 'rgba(4, 120, 87, 0.60)',
      opText: '#6ee7b7',
      primaryBtnBg: '#10b981',
      primaryBtnText: '#022c22',
      accentText: '#34d399',
      accentSoftBg: 'rgba(16, 185, 129, 0.20)',
      accentSoftBorder: 'rgba(16, 185, 129, 0.45)',
      accentSoftText: '#a7f3d0',
      inputBg: '#0d2f25',
      inputBorder: '#154738',
      placeholder: 'rgba(167, 243, 208, 0.40)',
      menuBg: '#0b2a20',
      menuBorder: '#154738',
      menuItemActiveBg: 'rgba(6, 78, 59, 0.70)',
      menuItemActiveText: '#d1fae5',
      menuItemActiveBorder: 'rgba(5, 150, 105, 0.60)',
      menuItemIdleText: 'rgba(209, 250, 229, 0.85)',
    },
  },
  indigo: {
    id: 'indigo',
    label: 'Royal Indigo',
    swatch: '#6366f1',
    light: {
      outerBg: '#f3f5ff',
      frameBg: '#ffffff',
      frameBorder: '#c7d2fe',
      textPrimary: '#12163a',
      textSecondary: '#48507d',
      textMuted: '#6a739e',
      pillBg: '#ecefff',
      pillBorder: '#cfd6ff',
      digitBg: '#f7f8ff',
      opBg: '#eef2ff',
      opBorder: '#c7d2fe',
      opText: '#4338ca',
      primaryBtnBg: '#4f46e5',
      primaryBtnText: '#ffffff',
      accentText: '#4f46e5',
      accentSoftBg: 'rgba(99, 102, 241, 0.15)',
      accentSoftBorder: 'rgba(99, 102, 241, 0.40)',
      accentSoftText: '#312e81',
      inputBg: '#f4f6ff',
      inputBorder: '#cfd6ff',
      placeholder: '#7880ab',
      menuBg: '#ffffff',
      menuBorder: '#cfd6ff',
      menuItemActiveBg: '#eef2ff',
      menuItemActiveText: '#1e1b4b',
      menuItemActiveBorder: '#c7d2fe',
      menuItemIdleText: '#28305e',
    },
    dark: {
      outerBg: '#090c1f',
      frameBg: '#0f1430',
      frameBorder: '#242e63',
      textPrimary: '#eef2ff',
      textSecondary: 'rgba(199, 210, 254, 0.75)',
      textMuted: 'rgba(165, 180, 252, 0.60)',
      pillBg: '#161e45',
      pillBorder: '#242e63',
      digitBg: '#121838',
      opBg: '#1e1b4b',
      opBorder: 'rgba(67, 56, 202, 0.60)',
      opText: '#a5b4fc',
      primaryBtnBg: '#6366f1',
      primaryBtnText: '#ffffff',
      accentText: '#818cf8',
      accentSoftBg: 'rgba(99, 102, 241, 0.20)',
      accentSoftBorder: 'rgba(99, 102, 241, 0.45)',
      accentSoftText: '#c7d2fe',
      inputBg: '#161e45',
      inputBorder: '#242e63',
      placeholder: 'rgba(199, 210, 254, 0.40)',
      menuBg: '#131a3d',
      menuBorder: '#242e63',
      menuItemActiveBg: 'rgba(49, 46, 129, 0.70)',
      menuItemActiveText: '#e0e7ff',
      menuItemActiveBorder: 'rgba(79, 70, 229, 0.60)',
      menuItemIdleText: 'rgba(224, 231, 255, 0.85)',
    },
  },
  amber: {
    id: 'amber',
    label: 'Amber Gold',
    swatch: '#d97706',
    light: {
      outerBg: '#fdf8ef',
      frameBg: '#ffffff',
      frameBorder: '#fde68a',
      textPrimary: '#2b1a04',
      textSecondary: '#6e522b',
      textMuted: '#8c6e45',
      pillBg: '#faf1e1',
      pillBorder: '#ead3ab',
      digitBg: '#fefbf5',
      opBg: '#fffbeb',
      opBorder: '#fde68a',
      opText: '#92400e',
      primaryBtnBg: '#d97706',
      primaryBtnText: '#ffffff',
      accentText: '#d97706',
      accentSoftBg: 'rgba(245, 158, 11, 0.15)',
      accentSoftBorder: 'rgba(245, 158, 11, 0.40)',
      accentSoftText: '#78350f',
      inputBg: '#fcf7ed',
      inputBorder: '#ead3ab',
      placeholder: '#9c7e54',
      menuBg: '#ffffff',
      menuBorder: '#ead3ab',
      menuItemActiveBg: '#fffbeb',
      menuItemActiveText: '#451a03',
      menuItemActiveBorder: '#fde68a',
      menuItemIdleText: '#4d3719',
    },
    dark: {
      outerBg: '#171005',
      frameBg: '#221808',
      frameBorder: '#4a3512',
      textPrimary: '#fffbeb',
      textSecondary: 'rgba(253, 230, 138, 0.75)',
      textMuted: 'rgba(252, 211, 77, 0.60)',
      pillBg: '#2e210c',
      pillBorder: '#4a3512',
      digitBg: '#271b0a',
      opBg: '#451a03',
      opBorder: 'rgba(180, 83, 9, 0.60)',
      opText: '#fcd34d',
      primaryBtnBg: '#f59e0b',
      primaryBtnText: '#451a03',
      accentText: '#fbbf24',
      accentSoftBg: 'rgba(245, 158, 11, 0.20)',
      accentSoftBorder: 'rgba(245, 158, 11, 0.45)',
      accentSoftText: '#fde68a',
      inputBg: '#2e210c',
      inputBorder: '#4a3512',
      placeholder: 'rgba(253, 230, 138, 0.40)',
      menuBg: '#291d0a',
      menuBorder: '#4a3512',
      menuItemActiveBg: 'rgba(120, 53, 15, 0.70)',
      menuItemActiveText: '#fef3c7',
      menuItemActiveBorder: 'rgba(217, 119, 6, 0.60)',
      menuItemIdleText: 'rgba(254, 243, 199, 0.85)',
    },
  },
  rose: {
    id: 'rose',
    label: 'Rose Quartz',
    swatch: '#e11d48',
    light: {
      outerBg: '#fff3f6',
      frameBg: '#ffffff',
      frameBorder: '#fecdd3',
      textPrimary: '#2e0914',
      textSecondary: '#754352',
      textMuted: '#946070',
      pillBg: '#fce9ee',
      pillBorder: '#f2c2cf',
      digitBg: '#fff8fa',
      opBg: '#fff1f2',
      opBorder: '#fecdd3',
      opText: '#be123c',
      primaryBtnBg: '#e11d48',
      primaryBtnText: '#ffffff',
      accentText: '#e11d48',
      accentSoftBg: 'rgba(244, 63, 94, 0.15)',
      accentSoftBorder: 'rgba(244, 63, 94, 0.40)',
      accentSoftText: '#881337',
      inputBg: '#fff5f8',
      inputBorder: '#f2c2cf',
      placeholder: '#a36f7f',
      menuBg: '#ffffff',
      menuBorder: '#f2c2cf',
      menuItemActiveBg: '#fff1f2',
      menuItemActiveText: '#4c0519',
      menuItemActiveBorder: '#fecdd3',
      menuItemIdleText: '#542936',
    },
    dark: {
      outerBg: '#19070d',
      frameBg: '#240b14',
      frameBorder: '#521a2d',
      textPrimary: '#fff1f2',
      textSecondary: 'rgba(254, 205, 211, 0.75)',
      textMuted: 'rgba(253, 164, 175, 0.60)',
      pillBg: '#300f1b',
      pillBorder: '#521a2d',
      digitBg: '#290d17',
      opBg: '#4c0519',
      opBorder: 'rgba(190, 18, 60, 0.60)',
      opText: '#fda4af',
      primaryBtnBg: '#f43f5e',
      primaryBtnText: '#ffffff',
      accentText: '#fb7185',
      accentSoftBg: 'rgba(244, 63, 94, 0.20)',
      accentSoftBorder: 'rgba(244, 63, 94, 0.45)',
      accentSoftText: '#fecdd3',
      inputBg: '#300f1b',
      inputBorder: '#521a2d',
      placeholder: 'rgba(254, 205, 211, 0.40)',
      menuBg: '#2b0e18',
      menuBorder: '#521a2d',
      menuItemActiveBg: 'rgba(136, 19, 55, 0.70)',
      menuItemActiveText: '#ffe4e6',
      menuItemActiveBorder: 'rgba(225, 29, 72, 0.60)',
      menuItemIdleText: 'rgba(255, 228, 230, 0.85)',
    },
  },
  slate: {
    id: 'slate',
    label: 'Slate Mono',
    swatch: '#475569',
    light: {
      outerBg: '#f4f6f8',
      frameBg: '#ffffff',
      frameBorder: '#e2e8f0',
      textPrimary: '#0f172a',
      textSecondary: '#475569',
      textMuted: '#64748b',
      pillBg: '#eef1f5',
      pillBorder: '#cbd5e1',
      digitBg: '#f8fafc',
      opBg: '#f1f5f9',
      opBorder: '#cbd5e1',
      opText: '#1e293b',
      primaryBtnBg: '#1e293b',
      primaryBtnText: '#ffffff',
      accentText: '#334155',
      accentSoftBg: 'rgba(100, 116, 139, 0.15)',
      accentSoftBorder: 'rgba(100, 116, 139, 0.40)',
      accentSoftText: '#0f172a',
      inputBg: '#f6f8fa',
      inputBorder: '#cbd5e1',
      placeholder: '#738296',
      menuBg: '#ffffff',
      menuBorder: '#cbd5e1',
      menuItemActiveBg: '#f1f5f9',
      menuItemActiveText: '#020617',
      menuItemActiveBorder: '#cbd5e1',
      menuItemIdleText: '#334155',
    },
    dark: {
      outerBg: '#090d14',
      frameBg: '#101622',
      frameBorder: '#263247',
      textPrimary: '#f8fafc',
      textSecondary: 'rgba(203, 213, 225, 0.75)',
      textMuted: 'rgba(148, 163, 184, 0.65)',
      pillBg: '#182133',
      pillBorder: '#263247',
      digitBg: '#131b29',
      opBg: '#1e293b',
      opBorder: 'rgba(71, 85, 105, 0.60)',
      opText: '#e2e8f0',
      primaryBtnBg: '#e2e8f0',
      primaryBtnText: '#020617',
      accentText: '#cbd5e1',
      accentSoftBg: 'rgba(100, 116, 139, 0.20)',
      accentSoftBorder: 'rgba(148, 163, 184, 0.45)',
      accentSoftText: '#e2e8f0',
      inputBg: '#182133',
      inputBorder: '#263247',
      placeholder: 'rgba(203, 213, 225, 0.40)',
      menuBg: '#151d2e',
      menuBorder: '#263247',
      menuItemActiveBg: 'rgba(51, 65, 85, 0.70)',
      menuItemActiveText: '#ffffff',
      menuItemActiveBorder: 'rgba(100, 116, 139, 0.60)',
      menuItemIdleText: 'rgba(226, 232, 240, 0.85)',
    },
  },
};

export function getThemeTokens(accentId: AccentId, isDarkTheme: boolean): ThemeTokens {
  const palette = ACCENT_PALETTES[accentId] || ACCENT_PALETTES.emerald;
  const base = isDarkTheme ? palette.dark : palette.light;
  return {
    ...base,
    accentHex: palette.swatch,
    expenseActiveBg: isDarkTheme ? '#ef4444' : '#dc2626',
    expenseActiveText: '#ffffff',
    expenseSoftBg: isDarkTheme ? 'rgba(69, 10, 10, 0.50)' : 'rgba(254, 242, 242, 0.90)',
    expenseSoftBorder: isDarkTheme ? 'rgba(153, 27, 27, 0.70)' : '#fecaca',
    expenseAmountText: isDarkTheme ? '#f87171' : '#dc2626',
    incomeSoftBg: isDarkTheme ? 'rgba(2, 44, 34, 0.50)' : 'rgba(236, 253, 245, 0.90)',
    incomeSoftBorder: isDarkTheme ? 'rgba(4, 120, 87, 0.70)' : '#a7f3d0',
  };
}

// ============================================================================
// AsyncStorage Helpers (Replaces localStorage)
// ============================================================================
export async function safeReadStorage<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function safeWriteStorage<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or OS restrictions
  }
}

// ============================================================================
// Pure Math & Formatting Helpers
// ============================================================================
export interface BudgetTransaction {
  id: string;
  type: 'expense' | 'income';
  amount: number;
  description: string;
  category: string;
  account: string;
  date: string;
  repeat: string;
  tag: string;
  balanceAfter: number;
}

export interface HistoryItem {
  id: string;
  expression: string;
  result: string;
  tag?: string;
  pinned?: boolean;
  timestamp: string;
}

export function formatNumberRaw(num: number, precision: string = 'auto'): string {
  if (!Number.isFinite(num)) return 'Error';
  if (Math.abs(num) > 1e13) return num.toExponential(4);
  if (precision !== 'auto') {
    const places = Number(precision);
    if (Number.isInteger(places) && places >= 0 && places <= 8) {
      return String(Number(num.toFixed(places)));
    }
  }
  const rounded = Math.round((num + Number.EPSILON) * 1e8) / 1e8;
  return String(rounded);
}

export function formatGroupedNumber(rawStr: string, grouping: NumberGrouping = 'indian'): string {
  if (!rawStr || rawStr === 'Error' || rawStr.includes('e') || rawStr.includes('E')) {
    return rawStr;
  }
  const isNeg = rawStr.startsWith('-');
  const unsigned = isNeg ? rawStr.slice(1) : rawStr;
  const parts = unsigned.split('.');
  const intPart = parts[0];
  const decPart = parts.length > 1 ? `.${parts[1]}` : '';

  if (!/^\d+$/.test(intPart)) return rawStr;
  const numInt = Number(intPart);
  if (!Number.isSafeInteger(numInt)) return rawStr;

  const locale = grouping === 'indian' ? 'en-IN' : 'en-US';
  return `${isNeg ? '-' : ''}${numInt.toLocaleString(locale)}${decPart}`;
}

export function formatSignedCurrency(amount: number, grouping: NumberGrouping = 'indian'): string {
  const safeVal = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  const isNeg = safeVal < -0.004;
  const absFixed = Math.abs(safeVal).toFixed(2);
  const grouped = formatGroupedNumber(absFixed, grouping);
  return isNeg ? `−₹${grouped}` : `₹${grouped}`;
}

export function recomputeRunningBalances(txList: BudgetTransaction[]): BudgetTransaction[] {
  const chronological = [...txList].reverse();
  let running = 0;
  const updatedChronological = chronological.map((tx) => {
    const delta = tx.type === 'income' ? Number(tx.amount) : -Number(tx.amount);
    running = Math.round((running + delta + Number.EPSILON) * 100) / 100;
    return {
      ...tx,
      balanceAfter: running,
    };
  });
  return updatedChronological.reverse();
}

export function computeFactorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) return NaN;
  if (n > 170) return Infinity;
  let res = 1;
  for (let i = 2; i <= n; i += 1) {
    res *= i;
  }
  return res;
}

export function resolvePercentTokens(rawExpr: string, precision: string = 'auto'): string {
  let expr = rawExpr;
  let prevExpr = '';
  let guard = 0;

  while (expr !== prevExpr && guard < 20) {
    prevExpr = expr;
    guard += 1;
    expr = expr.replace(
      /([+\-×÷*/−]\s*)?(\d+(?:\.\d+)?)%/,
      (match, opPart: string | undefined, numStr: string, offset: number) => {
        const pctNum = parseFloat(numStr);
        if (!Number.isFinite(pctNum)) return match;

        if (!opPart) {
          return `(${pctNum} / 100)`;
        }

        const cleanOp = opPart.trim();
        const beforeOp = expr.slice(0, offset).trim();

        if (cleanOp === '+' || cleanOp === '-' || cleanOp === '−') {
          const baseVal = evaluateStandardExpression(beforeOp, true, precision);
          if (baseVal !== 'Error') {
            const baseNum = parseFloat(baseVal);
            if (Number.isFinite(baseNum)) {
              const delta = (Math.abs(baseNum) * pctNum) / 100;
              return `${cleanOp === '+' ? '+' : '-'} ${delta}`;
            }
          }
        }

        return `${cleanOp === '−' ? '-' : cleanOp} (${pctNum} / 100)`;
      }
    );
  }

  return expr;
}

export function evaluateStandardExpression(
  expr: string,
  skipPercent: boolean = false,
  precision: string = 'auto'
): string {
  if (!expr || !expr.trim()) return '0';
  const prepared = skipPercent ? expr : resolvePercentTokens(expr, precision);

  let sanitized = prepared
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/\^/g, '**');

  sanitized = sanitized
    .replace(/(\d|\))\s*\(/g, '$1*(')
    .replace(/\)\s*(\d)/g, ')*$1');

  sanitized = sanitized.replace(/[+\-*/.]+$/g, '');

  const openCount = (sanitized.match(/\(/g) || []).length;
  const closeCount = (sanitized.match(/\)/g) || []).length;
  if (openCount > closeCount) {
    sanitized += ')'.repeat(openCount - closeCount);
  }

  if (!sanitized) return '0';

  if (!/^[0-9+\-*/().\s]+$/.test(sanitized)) {
    return 'Error';
  }

  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function(`"use strict"; return (${sanitized});`);
    const val = fn();
    if (typeof val !== 'number' || !Number.isFinite(val)) return 'Error';
    return formatNumberRaw(val, precision);
  } catch {
    return 'Error';
  }
}