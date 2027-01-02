import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  StyleSheet,
  StatusBar,
  AppState,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  FlatList,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WebView } from 'react-native-webview';
import * as ImagePicker from 'expo-image-picker';
import * as Clipboard from 'expo-clipboard';
import * as Crypto from 'expo-crypto';
import { useTheme } from '../dashboard/theme/ThemeContext';
import { styles } from './styles';
import { AllNotesScreen } from './components/AllNotesScreen';
import { NoteEditorScreen } from './components/NoteEditorScreen';
import {
  FileText,
  Lock,
  Unlock,
  Pin,
  Archive,
  Trash2,
  RotateCcw,
  Plus,
  Search,
  LayoutGrid,
  List as ListIcon,
  Sparkles,
  ChevronLeft,
  ArrowLeft,
  Palette,
  Undo2,
  Redo2,
  MoreHorizontal,
  CheckSquare,
  Square,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Heading1,
  Calendar,
  Wallet,
  Link2,
  Eye,
  EyeOff,
  Copy,
  BarChart2,
  X,
  Check,
  KeyRound,
  ShieldCheck,
  Tag,
  Highlighter,
  Type,
  AlignLeft,
  AlignCenter,
  AlignRight,
  ListOrdered,
  Table2,
  Minus,
  Quote,
  RemoveFormatting,
  Image as ImageIcon,
  PenTool,
  Code,
  Superscript,
  Subscript,
  Indent,
  Outdent,
  ArrowUpDown,
  Replace,
} from 'lucide-react-native';

// ============================================================================
// 5 RICH COLOR THEMES (LIGHT & DARK)
// ============================================================================
export const COLOR_THEMES: Record<string, any> = {
  emerald: {
    id: 'emerald',
    name: 'Emerald Green',
    swatch: '#059669',
    light: {
      outerBg: '#D1FAE5',
      shellBg: '#ECFDF5',
      shellBorder: '#A7F3D0',
      headerBg: '#D1FAE5',
      headerBorder: '#A7F3D0',
      cardBg: '#E2FCEF',
      cardBorder: '#A7F3D0',
      subSurface: '#D1FAE5',
      modalBg: '#ECFDF5',
      inputBg: '#D1FAE5',
      textPrimary: '#064E3B',
      textSecondary: '#047857',
      textMuted: 'rgba(5, 150, 105, 0.8)',
      accentBg: '#059669',
      accentText: '#059669',
      accentSoftBg: 'rgba(5, 150, 105, 0.15)',
      accentSoftText: '#065F46',
      chipInactiveBg: '#D1FAE5',
      chipInactiveText: '#065F46',
      chipInactiveBorder: '#A7F3D0',
    },
    dark: {
      outerBg: '#021F1E',
      shellBg: '#042F2E',
      shellBorder: '#065F46',
      headerBg: '#064E3B',
      headerBorder: '#065F46',
      cardBg: 'rgba(6, 78, 59, 0.75)',
      cardBorder: 'rgba(4, 120, 87, 0.7)',
      subSurface: 'rgba(2, 44, 34, 0.85)',
      modalBg: '#053B38',
      inputBg: '#022C22',
      textPrimary: '#ECFDF5',
      textSecondary: '#A7F3D0',
      textMuted: 'rgba(110, 231, 183, 0.8)',
      accentBg: '#10B981',
      accentText: '#34D399',
      accentSoftBg: 'rgba(16, 185, 129, 0.2)',
      accentSoftText: '#6EE7B7',
      chipInactiveBg: 'rgba(6, 78, 59, 0.7)',
      chipInactiveText: '#A7F3D0',
      chipInactiveBorder: 'rgba(4, 120, 87, 0.7)',
    },
  },
  rose: {
    id: 'rose',
    name: 'Rose',
    swatch: '#E11D48',
    light: {
      outerBg: '#FFE4E6',
      shellBg: '#FFF1F2',
      shellBorder: '#FECDD3',
      headerBg: '#FFE4E6',
      headerBorder: '#FECDD3',
      cardBg: '#FFE8EB',
      cardBorder: '#FECDD3',
      subSurface: '#FFE4E6',
      modalBg: '#FFF1F2',
      inputBg: '#FFE4E6',
      textPrimary: '#881337',
      textSecondary: '#BE123C',
      textMuted: 'rgba(225, 29, 72, 0.8)',
      accentBg: '#E11D48',
      accentText: '#E11D48',
      accentSoftBg: 'rgba(225, 29, 72, 0.15)',
      accentSoftText: '#9F1239',
      chipInactiveBg: '#FFE4E6',
      chipInactiveText: '#9F1239',
      chipInactiveBorder: '#FECDD3',
    },
    dark: {
      outerBg: '#1C040C',
      shellBg: '#2A0813',
      shellBorder: '#881337',
      headerBg: '#4C0519',
      headerBorder: '#881337',
      cardBg: 'rgba(76, 5, 25, 0.75)',
      cardBorder: 'rgba(159, 18, 57, 0.7)',
      subSurface: 'rgba(34, 6, 16, 0.85)',
      modalBg: '#3B0717',
      inputBg: '#220610',
      textPrimary: '#FFF1F2',
      textSecondary: '#FECDD3',
      textMuted: 'rgba(253, 164, 175, 0.8)',
      accentBg: '#FB7185',
      accentText: '#FB7185',
      accentSoftBg: 'rgba(251, 113, 133, 0.2)',
      accentSoftText: '#FECDD3',
      chipInactiveBg: 'rgba(76, 5, 25, 0.7)',
      chipInactiveText: '#FECDD3',
      chipInactiveBorder: 'rgba(136, 19, 55, 0.8)',
    },
  },
  royal: {
    id: 'royal',
    name: 'Royal Blue',
    swatch: '#1D4ED8',
    light: {
      outerBg: '#DBEAFE',
      shellBg: '#EFF6FF',
      shellBorder: '#BFDBFE',
      headerBg: '#DBEAFE',
      headerBorder: '#BFDBFE',
      cardBg: '#E3EEFF',
      cardBorder: '#BFDBFE',
      subSurface: '#DBEAFE',
      modalBg: '#EFF6FF',
      inputBg: '#DBEAFE',
      textPrimary: '#1E3A8A',
      textSecondary: '#1D4ED8',
      textMuted: 'rgba(37, 99, 235, 0.8)',
      accentBg: '#1D4ED8',
      accentText: '#1D4ED8',
      accentSoftBg: 'rgba(29, 78, 216, 0.15)',
      accentSoftText: '#1E40AF',
      chipInactiveBg: '#DBEAFE',
      chipInactiveText: '#1E40AF',
      chipInactiveBorder: '#BFDBFE',
    },
    dark: {
      outerBg: '#060E24',
      shellBg: '#0A1633',
      shellBorder: '#1E3A8A',
      headerBg: '#172554',
      headerBorder: '#1E3A8A',
      cardBg: 'rgba(23, 37, 84, 0.8)',
      cardBorder: 'rgba(29, 78, 216, 0.65)',
      subSurface: 'rgba(8, 18, 43, 0.85)',
      modalBg: '#111E47',
      inputBg: '#08122B',
      textPrimary: '#EFF6FF',
      textSecondary: '#BFDBFE',
      textMuted: 'rgba(147, 197, 253, 0.8)',
      accentBg: '#3B82F6',
      accentText: '#60A5FA',
      accentSoftBg: 'rgba(59, 130, 246, 0.2)',
      accentSoftText: '#BFDBFE',
      chipInactiveBg: 'rgba(23, 37, 84, 0.75)',
      chipInactiveText: '#BFDBFE',
      chipInactiveBorder: 'rgba(30, 58, 138, 0.8)',
    },
  },
  stealth: {
    id: 'stealth',
    name: 'Stealth',
    swatch: '#334155',
    light: {
      outerBg: '#CBD5E1',
      shellBg: '#E2E8F0',
      shellBorder: 'rgba(148, 163, 184, 0.7)',
      headerBg: '#CBD5E1',
      headerBorder: 'rgba(148, 163, 184, 0.6)',
      cardBg: '#D8E1EC',
      cardBorder: 'rgba(148, 163, 184, 0.65)',
      subSurface: '#CBD5E1',
      modalBg: '#E2E8F0',
      inputBg: '#CBD5E1',
      textPrimary: '#0F172A',
      textSecondary: '#334155',
      textMuted: '#475569',
      accentBg: '#334155',
      accentText: '#334155',
      accentSoftBg: 'rgba(51, 65, 85, 0.15)',
      accentSoftText: '#1E293B',
      chipInactiveBg: '#CBD5E1',
      chipInactiveText: '#334155',
      chipInactiveBorder: 'rgba(148, 163, 184, 0.6)',
    },
    dark: {
      outerBg: '#090D16',
      shellBg: '#111827',
      shellBorder: '#334155',
      headerBg: '#1F2937',
      headerBorder: '#374151',
      cardBg: 'rgba(31, 41, 55, 0.85)',
      cardBorder: 'rgba(75, 85, 99, 0.7)',
      subSurface: 'rgba(15, 23, 42, 0.9)',
      modalBg: '#1E293B',
      inputBg: '#0F172A',
      textPrimary: '#F1F5F9',
      textSecondary: '#CBD5E1',
      textMuted: '#94A3B8',
      accentBg: '#64748B',
      accentText: '#94A3B8',
      accentSoftBg: 'rgba(100, 116, 139, 0.25)',
      accentSoftText: '#E2E8F0',
      chipInactiveBg: 'rgba(31, 41, 55, 0.8)',
      chipInactiveText: '#CBD5E1',
      chipInactiveBorder: '#374151',
    },
  },
  amber: {
    id: 'amber',
    name: 'Amber',
    swatch: '#D97706',
    light: {
      outerBg: '#FEF3C7',
      shellBg: '#FFFBEB',
      shellBorder: '#FDE68A',
      headerBg: '#FEF3C7',
      headerBorder: '#FDE68A',
      cardBg: '#FEF6D3',
      cardBorder: 'rgba(252, 211, 77, 0.8)',
      subSurface: '#FEF3C7',
      modalBg: '#FFFBEB',
      inputBg: '#FEF3C7',
      textPrimary: '#78350F',
      textSecondary: '#B45309',
      textMuted: 'rgba(217, 119, 6, 0.85)',
      accentBg: '#D97706',
      accentText: '#D97706',
      accentSoftBg: 'rgba(217, 119, 6, 0.15)',
      accentSoftText: '#92400E',
      chipInactiveBg: '#FEF3C7',
      chipInactiveText: '#92400E',
      chipInactiveBorder: '#FDE68A',
    },
    dark: {
      outerBg: '#190E02',
      shellBg: '#271704',
      shellBorder: '#78350F',
      headerBg: '#451A03',
      headerBorder: '#78350F',
      cardBg: 'rgba(69, 26, 3, 0.8)',
      cardBorder: 'rgba(180, 83, 9, 0.7)',
      subSurface: 'rgba(31, 18, 3, 0.85)',
      modalBg: '#381604',
      inputBg: '#1F1203',
      textPrimary: '#FFFBEB',
      textSecondary: '#FDE68A',
      textMuted: 'rgba(252, 211, 77, 0.8)',
      accentBg: '#F59E0B',
      accentText: '#FBBF24',
      accentSoftBg: 'rgba(245, 158, 11, 0.2)',
      accentSoftText: '#FDE68A',
      chipInactiveBg: 'rgba(69, 26, 3, 0.75)',
      chipInactiveText: '#FDE68A',
      chipInactiveBorder: 'rgba(120, 53, 15, 0.8)',
    },
  },
};

export const TINT_STYLES: Record<string, any> = {
  default: { name: 'Theme Default', dot: null, light: null, dark: null },
  emerald: { name: 'Emerald', dot: '#10B981', light: { bg: 'rgba(209, 250, 229, 0.85)', border: 'rgba(110, 231, 183, 0.9)' }, dark: { bg: 'rgba(6, 78, 59, 0.6)', border: 'rgba(4, 120, 87, 0.7)' } },
  amber: { name: 'Amber', dot: '#F59E0B', light: { bg: 'rgba(254, 243, 199, 0.85)', border: 'rgba(252, 211, 77, 0.9)' }, dark: { bg: 'rgba(120, 53, 15, 0.6)', border: 'rgba(180, 83, 9, 0.7)' } },
  sky: { name: 'Sky', dot: '#0EA5E9', light: { bg: 'rgba(224, 242, 254, 0.85)', border: 'rgba(125, 211, 252, 0.9)' }, dark: { bg: 'rgba(12, 74, 110, 0.6)', border: 'rgba(3, 105, 161, 0.7)' } },
  rose: { name: 'Rose', dot: '#F43F5E', light: { bg: 'rgba(255, 228, 230, 0.85)', border: 'rgba(253, 164, 175, 0.9)' }, dark: { bg: 'rgba(136, 19, 55, 0.6)', border: 'rgba(190, 18, 60, 0.7)' } },
  slate: { name: 'Slate', dot: '#475569', light: { bg: 'rgba(226, 232, 240, 0.85)', border: 'rgba(148, 163, 184, 0.8)' }, dark: { bg: 'rgba(30, 41, 59, 0.85)', border: 'rgba(71, 85, 105, 0.8)' } },
};

export const TEXT_COLOR_PRESETS = ['#0F172A', '#059669', '#1D4ED8', '#E11D48', '#D97706', '#7C3AED', '#0891B2', '#64748B'];
export const HIGHLIGHT_PRESETS = ['#FEF08A', '#BBF7D0', '#FBCFE8', '#BAE6FD', '#DDD6FE', '#FED7AA', '#FECACA', '#E2E8F0'];

const NOTES_STORAGE_KEY = 'sutradhaar_notes_v1';
const PIN_HASH_STORAGE_KEY = 'sutradhaar_vault_pin_hash_v1';
const TAGS_STORAGE_KEY = 'sutradhaar_custom_tags_v1';
const DEFAULT_TAGS = ['Personal', 'Study', 'Work'];

export const QUICK_TEMPLATES = [
  {
    id: 'tpl-study',
    name: 'Study Formula Sheet',
    desc: 'Equations, unit conversions & revision tasks',
    tag: 'Study',
    tint: 'sky',
    title: '',
    body: '# Core Principle\n\n\n• Unit check: ',
    checklist: [],
  },
  {
    id: 'tpl-expense',
    name: 'Expense & Budget Split',
    desc: 'Itemized ₹ list ready for Spending Pulse',
    tag: 'Personal',
    tint: 'emerald',
    title: '',
    body: 'Itemized expenses:\n• Item 1 — ₹\n',
    checklist: [],
  },
];

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface NoteAttachment {
  id: string;
  uri: string;
  name: string;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  contentHtml: string;
  tag: string;
  tint: string;
  pinned: boolean;
  locked: boolean;
  archived: boolean;
  trashed: boolean;
  dueDate: string;
  dueLabel: string;
  updatedAt: string;
  updatedMs: number;
  checklist: ChecklistItem[];
  attachments?: NoteAttachment[];
}

export function plainTextToHtml(text = '') {
  if (!text) return '<p><br></p>';
  return text
    .split('\n')
    .map((line) => {
      const safe = line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      if (safe.startsWith('# ')) return `<h1 style="font-size:1.35em;font-weight:700;margin:0.35em 0;">${safe.slice(2)}</h1>`;
      if (!safe.trim()) return '<p><br></p>';
      return `<p>${safe}</p>`;
    })
    .join('');
}

async function hashVaultPin(pin: string) {
  const salted = `sutradhaar_v1::${pin}`;
  try {
    return await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, salted);
  } catch {
    let h = 2166136261;
    for (let i = 0; i < salted.length; i += 1) {
      h ^= salted.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return `f_${(h >>> 0).toString(16)}`;
  }
}

export function evaluateLinesWithEquals(text: string) {
  let evaluatedCount = 0;
  const updatedLines = text.split('\n').map((line) => {
    const trimmed = line.trim();
    if (!trimmed.endsWith('=')) return line;
    const expr = trimmed.slice(0, -1).trim();
    if (!expr) return line;

    const unitMatch = expr.match(
      /^(-?\d+(?:\.\d+)?)\s*(km|miles|mi|kg|lbs|lb|c|f|cm|in|m|ft)\s+(?:in|to)\s+(km|miles|mi|kg|lbs|lb|c|f|cm|in|m|ft)$/i
    );
    if (unitMatch) {
      const val = parseFloat(unitMatch[1]);
      const norm = (u: string) => {
        const l = u.toLowerCase();
        if (l === 'mi') return 'miles';
        if (l === 'lb') return 'lbs';
        return l;
      };
      const f = norm(unitMatch[2]);
      const t = norm(unitMatch[3]);
      let res: string | null = null;
      if (f === 'km' && t === 'miles') res = `${(val * 0.621371).toFixed(2)} miles`;
      else if (f === 'miles' && t === 'km') res = `${(val * 1.60934).toFixed(2)} km`;
      else if (f === 'kg' && t === 'lbs') res = `${(val * 2.20462).toFixed(2)} lbs`;
      else if (f === 'lbs' && t === 'kg') res = `${(val * 0.453592).toFixed(2)} kg`;
      else if (f === 'c' && t === 'f') res = `${((val * 9) / 5 + 32).toFixed(1)} °F`;
      else if (f === 'f' && t === 'c') res = `${(((val - 32) * 5) / 9).toFixed(1)} °C`;
      if (res) {
        evaluatedCount += 1;
        return `${line.replace(/\s*$/, '')} ${res}`;
      }
    }

    const sanitized = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/₹/g, '');
    if (/^[0-9+\-*/().%\s]+$/.test(sanitized) && /[0-9]/.test(sanitized)) {
      try {
        const withPct = sanitized.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
        // eslint-disable-next-line no-new-func
        const val = Function(`"use strict"; return (${withPct})`)();
        if (typeof val === 'number' && Number.isFinite(val)) {
          evaluatedCount += 1;
          const formatted = Number.isInteger(val) ? String(val) : String(Number(val.toFixed(4)));
          return `${line.replace(/\s*$/, '')} ${formatted}`;
        }
      } catch {
        return line;
      }
    }
    return line;
  });
  return { text: updatedLines.join('\n'), evaluatedCount };
}

export function extractCurrencyAmounts(title: string, body: string) {
  const combined = `${title || ''}\n${body || ''}`;
  const regex = /(?:₹|Rs\.?|INR)\s*(\d+(?:,\d+)*(?:\.\d+)?)/gi;
  const amounts: number[] = [];
  let match;
  while ((match = regex.exec(combined)) !== null) {
    const num = parseFloat(match[1].replace(/,/g, ''));
    if (num > 0) amounts.push(num);
  }
  return { count: amounts.length, total: amounts.reduce((sum, a) => sum + a, 0) };
}

export function formatDueBadge(isoDate: string, fallbackLabel: string) {
  if (!isoDate) return fallbackLabel || '';
  const target = new Date(`${isoDate}T00:00:00`);
  if (isNaN(target.getTime())) return fallbackLabel || '';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return `Overdue ${Math.abs(diffDays)}d`;
  if (diffDays === 0) return 'Due Today';
  if (diffDays === 1) return 'Due Tomorrow';
  return `Due ${target.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}`;
}

// ============================================================================
// MAIN APP COMPONENT
// ============================================================================
export default function NotesApp() {
  const [colorThemeKey, setColorThemeKey] = useState('emerald');
  // Dark mode follows the app-wide global theme (no per-tool toggle).
  const { isDark: darkMode } = useTheme();

  const activeThemeSpec = COLOR_THEMES[colorThemeKey] || COLOR_THEMES.emerald;
  const theme = darkMode ? activeThemeSpec.dark : activeThemeSpec.light;

  const [notes, setNotes] = useState<Note[]>([]);
  const [tags, setTags] = useState<string[]>(DEFAULT_TAGS);
  const [vaultPinHash, setVaultPinHash] = useState<string | null>(null);

  // Load persisted data
  useEffect(() => {
    (async () => {
      try {
        const [savedNotes, savedTags, savedPin] = await Promise.all([
          AsyncStorage.getItem(NOTES_STORAGE_KEY),
          AsyncStorage.getItem(TAGS_STORAGE_KEY),
          AsyncStorage.getItem(PIN_HASH_STORAGE_KEY),
        ]);
        if (savedNotes) setNotes(JSON.parse(savedNotes));
        if (savedTags) {
          const parsed = JSON.parse(savedTags);
          if (Array.isArray(parsed) && parsed.length > 0) setTags(parsed);
        }
        if (savedPin) setVaultPinHash(savedPin);
      } catch {}
    })();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes)).catch(() => {});
  }, [notes]);

  useEffect(() => {
    AsyncStorage.setItem(TAGS_STORAGE_KEY, JSON.stringify(tags)).catch(() => {});
  }, [tags]);

  // Unlock modal state
  const [unlockModalNoteId, setUnlockModalNoteId] = useState<string | null>(null);
  const [unlockAction, setUnlockAction] = useState<'open' | 'trash' | 'deleteForever'>('open');
  const [unlockPinInput, setUnlockPinInput] = useState('');
  const [unlockPinError, setUnlockPinError] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState(0);

  // Create / Change Vault PIN modal state
  const [pinSettingsOpen, setPinSettingsOpen] = useState(false);
  const [pinSetupPendingNoteId, setPinSetupPendingNoteId] = useState<string | null>(null);
  const [oldPinInput, setOldPinInput] = useState('');
  const [newVaultPinInput, setNewVaultPinInput] = useState('');
  const [confirmVaultPinInput, setConfirmVaultPinInput] = useState('');
  const [pinSettingsError, setPinSettingsError] = useState('');

  // Navigation & list UI state
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [layoutMode, setLayoutMode] = useState<'list' | 'grid'>('list');
  const [activeFilter, setActiveFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'recent' | 'title' | 'due'>('recent');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [tagManagerOpen, setTagManagerOpen] = useState(false);
  const [newTagName, setNewTagName] = useState('');

  // Multi-select
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Toast
  const [toastMsg, setToastMsg] = useState('');
  const toastTimer = useRef<any>(null);

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(''), 2600);
  };

  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);

  const activeNote = useMemo(() => notes.find((n) => n.id === activeNoteId) || null, [notes, activeNoteId]);

  // Auto-lock when app goes to background
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active' && activeNote?.locked) {
        setActiveNoteId(null);
        triggerToast('Vault note auto-locked');
      }
    });
    return () => sub.remove();
  }, [activeNote]);

  const updateNote = (id: string, patch: Partial<Note>) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: 'Just now', updatedMs: Date.now() } : n))
    );
  };

  const openPinSetupModal = (pendingNoteId: string | null = null) => {
    setPinSetupPendingNoteId(pendingNoteId);
    setOldPinInput('');
    setNewVaultPinInput('');
    setConfirmVaultPinInput('');
    setPinSettingsError('');
    setPinSettingsOpen(true);
  };

  const handleCardTap = (note: Note) => {
    if (selectMode) {
      setSelectedIds((prev) => (prev.includes(note.id) ? prev.filter((id) => id !== note.id) : [...prev, note.id]));
      return;
    }
    if (note.locked) {
      if (!vaultPinHash) {
        openPinSetupModal(note.id);
        return;
      }
      setUnlockAction('open');
      setUnlockPinInput('');
      setUnlockPinError('');
      setUnlockModalNoteId(note.id);
      return;
    }
    setActiveNoteId(note.id);
  };

  const handleConfirmUnlock = async () => {
    const now = Date.now();
    if (lockoutUntil > now) {
      const secs = Math.ceil((lockoutUntil - now) / 1000);
      setUnlockPinError(`Too many wrong attempts. Try again in ${secs}s.`);
      return;
    }
    const candidateHash = await hashVaultPin(unlockPinInput.trim());
    if (candidateHash === vaultPinHash) {
      const targetId = unlockModalNoteId!;
      const action = unlockAction;
      setUnlockModalNoteId(null);
      setUnlockAction('open');
      setUnlockPinInput('');
      setUnlockPinError('');
      setFailedAttempts(0);

      if (action === 'trash') {
        updateNote(targetId, { trashed: true, pinned: false, archived: false });
        if (activeNoteId === targetId) setActiveNoteId(null);
        triggerToast('Locked note moved to Trash');
      } else if (action === 'deleteForever') {
        setNotes((prev) => prev.filter((n) => n.id !== targetId));
        triggerToast('Locked note deleted permanently');
      } else {
        setActiveNoteId(targetId);
        triggerToast('Vault note unlocked');
      }
    } else {
      const nextAttempts = failedAttempts + 1;
      setFailedAttempts(nextAttempts);
      setUnlockPinInput('');
      if (nextAttempts >= 5) {
        setLockoutUntil(Date.now() + 30000);
        setFailedAttempts(0);
        setUnlockPinError('5 wrong attempts. Locked for 30 seconds.');
      } else {
        setUnlockPinError(`Incorrect PIN (${5 - nextAttempts} attempts left).`);
      }
    }
  };

  const handleSaveVaultPin = async () => {
    if (vaultPinHash) {
      const oldClean = oldPinInput.replace(/\D/g, '');
      if (oldClean.length !== 4) {
        setPinSettingsError('Enter your current 4-digit Old PIN.');
        return;
      }
      const oldHash = await hashVaultPin(oldClean);
      if (oldHash !== vaultPinHash) {
        setPinSettingsError('Old PIN is incorrect.');
        return;
      }
    }
    const newClean = newVaultPinInput.replace(/\D/g, '');
    const confirmClean = confirmVaultPinInput.replace(/\D/g, '');
    if (newClean.length !== 4) {
      setPinSettingsError('New PIN must be exactly 4 digits.');
      return;
    }
    if (newClean !== confirmClean) {
      setPinSettingsError('New PIN and Confirm PIN do not match.');
      return;
    }
    const newHash = await hashVaultPin(newClean);
    setVaultPinHash(newHash);
    await AsyncStorage.setItem(PIN_HASH_STORAGE_KEY, newHash).catch(() => {});
    const isCreate = !vaultPinHash;
    setPinSettingsOpen(false);
    setOldPinInput('');
    setNewVaultPinInput('');
    setConfirmVaultPinInput('');
    setPinSettingsError('');
    if (pinSetupPendingNoteId) {
      const targetId = pinSetupPendingNoteId;
      setPinSetupPendingNoteId(null);
      updateNote(targetId, { locked: true });
      triggerToast('Vault PIN created & note locked');
    } else {
      triggerToast(isCreate ? 'Vault PIN created' : 'Vault PIN changed');
    }
  };

  const handleCloseEditor = () => {
    if (activeNote) {
      const isEmpty = !activeNote.title.trim() && !activeNote.body.trim() && activeNote.checklist.length === 0;
      if (isEmpty) setNotes((prev) => prev.filter((n) => n.id !== activeNote.id));
      else if (activeNote.locked) triggerToast('Note re-locked in Vault');
    }
    setActiveNoteId(null);
  };

  const handleCreateNote = (template: any = null) => {
    const body = template ? template.body : '';
    const newNote: Note = {
      id: `note-${Date.now()}`,
      title: template ? template.title : '',
      body,
      contentHtml: plainTextToHtml(body),
      tag: template ? template.tag : tags[0] || 'Personal',
      tint: template ? template.tint : 'default',
      pinned: false,
      locked: false,
      archived: false,
      trashed: false,
      dueDate: '',
      dueLabel: '',
      updatedAt: 'Just now',
      updatedMs: Date.now(),
      checklist: template ? template.checklist.map((c: any, i: number) => ({ ...c, id: `chk-${Date.now()}-${i}` })) : [],
    };
    setNotes((prev) => [newNote, ...prev]);
    setTemplatesOpen(false);
    setActiveNoteId(newNote.id);
  };

  const handleTogglePin = (id: string) => {
    const t = notes.find((n) => n.id === id);
    if (!t) return;
    updateNote(id, { pinned: !t.pinned, archived: false });
    triggerToast(!t.pinned ? 'Pinned to top' : 'Unpinned');
  };

  const handleToggleArchive = (id: string) => {
    const t = notes.find((n) => n.id === id);
    if (!t) return;
    updateNote(id, { archived: !t.archived, pinned: false });
    triggerToast(!t.archived ? 'Archived note' : 'Unarchived note');
  };

  const handleMoveToTrash = (id: string) => {
    const target = notes.find((n) => n.id === id);
    if (!target) return;
    if (target.locked) {
      if (!vaultPinHash) {
        openPinSetupModal(id);
        triggerToast('Create a Vault PIN first');
        return;
      }
      setUnlockAction('trash');
      setUnlockPinInput('');
      setUnlockPinError('');
      setUnlockModalNoteId(id);
      return;
    }
    updateNote(id, { trashed: true, pinned: false, archived: false });
    if (activeNoteId === id) setActiveNoteId(null);
    triggerToast('Moved to Trash');
  };

  const handleRestoreFromTrash = (id: string) => {
    updateNote(id, { trashed: false });
    triggerToast('Restored note');
  };

  const handleDeleteForever = (id: string) => {
    const target = notes.find((n) => n.id === id);
    if (!target) return;
    if (target.locked) {
      if (!vaultPinHash) {
        openPinSetupModal(id);
        triggerToast('Create a Vault PIN first');
        return;
      }
      setUnlockAction('deleteForever');
      setUnlockPinInput('');
      setUnlockPinError('');
      setUnlockModalNoteId(id);
      return;
    }
    setNotes((prev) => prev.filter((n) => n.id !== id));
    triggerToast('Deleted permanently');
  };

  const handleBulkAction = (action: 'pin' | 'archive' | 'trash') => {
    if (selectedIds.length === 0) return;
    if (action === 'trash' && notes.some((n) => selectedIds.includes(n.id) && n.locked)) {
      triggerToast('Locked notes require PIN to delete individually');
      return;
    }
    setNotes((prev) =>
      prev.map((n) => {
        if (!selectedIds.includes(n.id)) return n;
        if (action === 'pin') return { ...n, pinned: true, archived: false };
        if (action === 'archive') return { ...n, archived: true, pinned: false };
        if (action === 'trash') return { ...n, trashed: true, pinned: false, archived: false };
        return n;
      })
    );
    triggerToast(`Updated ${selectedIds.length} note(s)`);
    setSelectedIds([]);
    setSelectMode(false);
  };

  const filterChips = useMemo(() => ['All', 'Pinned', 'Locked', 'Checklists', ...tags, 'Archive', 'Trash'], [tags]);

  const visibleNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes
      .filter((note) => {
        if (activeFilter === 'Trash') return note.trashed;
        if (note.trashed) return false;
        if (activeFilter === 'Archive') return note.archived;
        if (note.archived) return false;
        if (activeFilter === 'Pinned') return note.pinned;
        if (activeFilter === 'Locked') return note.locked;
        if (activeFilter === 'Checklists') return note.checklist.length > 0;
        if (tags.includes(activeFilter)) return note.tag === activeFilter;
        return true;
      })
      .filter((note) => {
        if (!q) return true;
        if (note.locked) return false;
        return (
          note.title.toLowerCase().includes(q) ||
          note.tag.toLowerCase().includes(q) ||
          note.body.toLowerCase().includes(q) ||
          note.checklist.some((c) => c.text.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return Number(b.pinned) - Number(a.pinned);
        if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '');
        if (sortBy === 'due') {
          if (!a.dueDate && !b.dueDate) return 0;
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return a.dueDate.localeCompare(b.dueDate);
        }
        return (b.updatedMs || 0) - (a.updatedMs || 0);
      });
  }, [notes, activeFilter, searchQuery, tags, sortBy]);

  const unlockTargetNote = useMemo(() => notes.find((n) => n.id === unlockModalNoteId) || null, [notes, unlockModalNoteId]);
  const trashCount = useMemo(() => notes.filter((n) => n.trashed).length, [notes]);

  return (
    <SafeAreaView style={[styles.flex1, { backgroundColor: theme.shellBg }]}>
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} />

      {!activeNote ? (
        <AllNotesScreen
          theme={theme}
          colorThemeKey={colorThemeKey}
          setColorThemeKey={setColorThemeKey}
          darkMode={darkMode}
          notes={visibleNotes}
          trashCount={trashCount}
          filterChips={filterChips}
          layoutMode={layoutMode}
          setLayoutMode={setLayoutMode}
          activeFilter={activeFilter}
          setActiveFilter={setActiveFilter}
          sortBy={sortBy}
          setSortBy={setSortBy}
          searchOpen={searchOpen}
          setSearchOpen={setSearchOpen}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          templatesOpen={templatesOpen}
          setTemplatesOpen={setTemplatesOpen}
          selectMode={selectMode}
          setSelectMode={(v: boolean) => {
            setSelectMode(v);
            if (!v) setSelectedIds([]);
          }}
          selectedIds={selectedIds}
          onBulkAction={handleBulkAction}
          onOpenTagManager={() => setTagManagerOpen(true)}
          onHeaderBack={() => {
            if (selectMode) {
              setSelectMode(false);
              setSelectedIds([]);
            } else if (searchOpen || searchQuery) {
              setSearchQuery('');
              setSearchOpen(false);
            } else if (activeFilter !== 'All') {
              setActiveFilter('All');
            } else {
              triggerToast('Returned to Home');
            }
          }}
          onOpenPinSettings={() => openPinSetupModal(null)}
          onTapCard={handleCardTap}
          onCreateNote={handleCreateNote}
          onTogglePin={handleTogglePin}
          onToggleArchive={handleToggleArchive}
          onMoveToTrash={handleMoveToTrash}
          onRestoreFromTrash={handleRestoreFromTrash}
          onDeleteForever={handleDeleteForever}
          triggerToast={triggerToast}
        />
      ) : (
        <NoteEditorScreen
          theme={theme}
          tags={tags}
          colorThemeKey={colorThemeKey}
          setColorThemeKey={setColorThemeKey}
          darkMode={darkMode}
          note={activeNote}
          allNotes={notes}
          hasVaultPin={Boolean(vaultPinHash)}
          onRequestPinSetup={() => openPinSetupModal(activeNote.id)}
          onClose={handleCloseEditor}
          onUpdate={(patch: Partial<Note>) => updateNote(activeNote.id, patch)}
          onTogglePin={() => handleTogglePin(activeNote.id)}
          onMoveToTrash={() => handleMoveToTrash(activeNote.id)}
          onOpenLinkedNote={(title: string) => {
            const target = notes.find((n) => n.title.toLowerCase() === title.toLowerCase() && !n.trashed);
            if (target) {
              if (target.locked) {
                setActiveNoteId(null);
                setUnlockAction('open');
                setUnlockPinInput('');
                setUnlockPinError('');
                setUnlockModalNoteId(target.id);
              } else {
                setActiveNoteId(target.id);
              }
            } else {
              handleCreateNote({
                title,
                body: `Linked from [[${activeNote.title || 'Previous Note'}]]\n`,
                tag: activeNote.tag || tags[0] || 'Study',
                tint: 'default',
                checklist: [],
              });
            }
          }}
          triggerToast={triggerToast}
        />
      )}

      {/* Toast */}
      {Boolean(toastMsg) && (
        <View style={styles.toastWrap} pointerEvents="none">
          <View style={styles.toast}>
            <Check size={14} color="#34D399" />
            <Text style={styles.toastText}>{toastMsg}</Text>
          </View>
        </View>
      )}

      {/* Unlock / Delete Confirmation Modal */}
      <Modal visible={Boolean(unlockModalNoteId)} transparent animationType="fade" onRequestClose={() => setUnlockModalNoteId(null)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setUnlockModalNoteId(null)} style={styles.modalBackdrop}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={[styles.modalCard, { backgroundColor: theme.modalBg, borderColor: theme.shellBorder }]}>
            <View style={styles.rowBetween}>
              <View style={[styles.iconBox, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
                <Lock size={20} color="#F59E0B" />
              </View>
              <TouchableOpacity onPress={() => setUnlockModalNoteId(null)} style={styles.p6}>
                <X size={16} color={theme.textMuted} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
              {unlockAction === 'trash'
                ? 'PIN Required to Move to Trash'
                : unlockAction === 'deleteForever'
                ? 'PIN Required to Delete Forever'
                : 'Unlock Vault Note'}
            </Text>
            <Text numberOfLines={1} style={[styles.modalSub, { color: theme.textMuted }]}>
              {unlockTargetNote?.title || 'Protected Vault Note'}
            </Text>
            <TextInput
              value={unlockPinInput}
              onChangeText={(t) => {
                setUnlockPinError('');
                setUnlockPinInput(t.replace(/\D/g, '').slice(0, 4));
              }}
              secureTextEntry
              keyboardType="number-pad"
              maxLength={4}
              placeholder="••••"
              placeholderTextColor={theme.textMuted}
              style={[styles.pinDisplay, { backgroundColor: theme.inputBg, borderColor: theme.shellBorder, color: theme.textPrimary }]}
            />
            <View style={styles.keypad}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', '⌫'].map((key) => (
                <TouchableOpacity
                  key={key}
                  onPress={() => {
                    setUnlockPinError('');
                    if (key === 'Clear') setUnlockPinInput('');
                    else if (key === '⌫') setUnlockPinInput((p) => p.slice(0, -1));
                    else if (unlockPinInput.length < 4) setUnlockPinInput((p) => p + key);
                  }}
                  style={[styles.keyBtn, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}
                >
                  <Text style={[styles.keyText, { color: theme.textPrimary }]}>{key}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {Boolean(unlockPinError) && <Text style={styles.errorText}>{unlockPinError}</Text>}
            <View style={[styles.row, { gap: 8, marginTop: 14 }]}>
              <TouchableOpacity onPress={() => setUnlockModalNoteId(null)} style={[styles.modalBtn, { borderColor: theme.shellBorder, borderWidth: 1 }]}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: theme.textPrimary }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleConfirmUnlock}
                style={[styles.modalBtn, { backgroundColor: unlockAction === 'open' ? theme.accentBg : '#E11D48' }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#FFFFFF' }}>
                  {unlockAction === 'trash' ? 'Move to Trash' : unlockAction === 'deleteForever' ? 'Delete' : 'Unlock'}
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Create / Change Vault PIN Modal */}
      <Modal visible={pinSettingsOpen} transparent animationType="fade" onRequestClose={() => setPinSettingsOpen(false)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setPinSettingsOpen(false)} style={styles.modalBackdrop}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={[styles.modalCard, { backgroundColor: theme.modalBg, borderColor: theme.shellBorder }]}>
            <View style={styles.rowBetween}>
              <View style={[styles.iconBox, { backgroundColor: theme.accentSoftBg }]}>
                <ShieldCheck size={20} color={theme.accentText} />
              </View>
              <TouchableOpacity onPress={() => setPinSettingsOpen(false)} style={styles.p6}>
                <X size={16} color={theme.textMuted} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>{vaultPinHash ? 'Change Vault PIN' : 'Create Vault PIN'}</Text>
            <Text style={[styles.modalSub, { color: theme.textMuted }]}>
              {vaultPinHash ? 'Vault PIN is active. Enter your old PIN to set a new 4-digit PIN.' : 'Create and confirm a 4-digit PIN to protect locked notes.'}
            </Text>
            {vaultPinHash && (
              <View style={{ marginTop: 10 }}>
                <Text style={[styles.inputLabel, { color: theme.textMuted }]}>OLD 4-DIGIT PIN</Text>
                <TextInput
                  value={oldPinInput}
                  onChangeText={(t) => { setPinSettingsError(''); setOldPinInput(t.replace(/\D/g, '').slice(0, 4)); }}
                  secureTextEntry
                  keyboardType="number-pad"
                  maxLength={4}
                  placeholder="••••"
                  placeholderTextColor={theme.textMuted}
                  style={[styles.pinInput, { backgroundColor: theme.inputBg, borderColor: theme.shellBorder, color: theme.textPrimary }]}
                />
              </View>
            )}
            <View style={{ marginTop: 10 }}>
              <Text style={[styles.inputLabel, { color: theme.textMuted }]}>NEW 4-DIGIT PIN</Text>
              <TextInput
                value={newVaultPinInput}
                onChangeText={(t) => { setPinSettingsError(''); setNewVaultPinInput(t.replace(/\D/g, '').slice(0, 4)); }}
                secureTextEntry
                keyboardType="number-pad"
                maxLength={4}
                placeholder="••••"
                placeholderTextColor={theme.textMuted}
                style={[styles.pinInput, { backgroundColor: theme.inputBg, borderColor: theme.shellBorder, color: theme.textPrimary }]}
              />
            </View>
            <View style={{ marginTop: 10 }}>
              <Text style={[styles.inputLabel, { color: theme.textMuted }]}>CONFIRM NEW PIN</Text>
              <TextInput
                value={confirmVaultPinInput}
                onChangeText={(t) => { setPinSettingsError(''); setConfirmVaultPinInput(t.replace(/\D/g, '').slice(0, 4)); }}
                secureTextEntry
                keyboardType="number-pad"
                maxLength={4}
                placeholder="••••"
                placeholderTextColor={theme.textMuted}
                style={[styles.pinInput, { backgroundColor: theme.inputBg, borderColor: theme.shellBorder, color: theme.textPrimary }]}
              />
            </View>
            {Boolean(pinSettingsError) && <Text style={styles.errorText}>{pinSettingsError}</Text>}
            <View style={[styles.row, { gap: 8, marginTop: 14 }]}>
              <TouchableOpacity onPress={() => setPinSettingsOpen(false)} style={[styles.modalBtn, { borderColor: theme.shellBorder, borderWidth: 1 }]}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: theme.textPrimary }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleSaveVaultPin} style={[styles.modalBtn, { backgroundColor: theme.accentBg }]}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#FFFFFF' }}>{vaultPinHash ? 'Update PIN' : 'Create PIN'}</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Custom Tags Manager Modal */}
      <Modal visible={tagManagerOpen} transparent animationType="fade" onRequestClose={() => setTagManagerOpen(false)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setTagManagerOpen(false)} style={styles.modalBackdrop}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={[styles.modalCard, { backgroundColor: theme.modalBg, borderColor: theme.shellBorder }]}>
            <View style={[styles.rowBetween, { marginBottom: 12 }]}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>Manage Tags</Text>
              <TouchableOpacity onPress={() => setTagManagerOpen(false)}>
                <X size={16} color={theme.textMuted} />
              </TouchableOpacity>
            </View>
            <View style={[styles.row, { gap: 6, marginBottom: 12 }]}>
              <TextInput
                value={newTagName}
                onChangeText={setNewTagName}
                placeholder="New tag name..."
                placeholderTextColor={theme.textMuted}
                style={[styles.textInputSm, { flex: 1, backgroundColor: theme.inputBg, borderColor: theme.shellBorder, color: theme.textPrimary }]}
              />
              <TouchableOpacity
                onPress={() => {
                  const clean = newTagName.trim();
                  if (!clean || tags.includes(clean)) return;
                  setTags((prev) => [...prev, clean]);
                  setNewTagName('');
                  triggerToast(`Added tag "${clean}"`);
                }}
                style={[styles.addTagBtn, { backgroundColor: theme.accentBg }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#FFFFFF' }}>Add</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {tags.map((t) => (
                <View key={t} style={[styles.tagPill, { backgroundColor: theme.accentSoftBg }]}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: theme.accentSoftText }}>{t}</Text>
                  {tags.length > 1 && (
                    <TouchableOpacity
                      onPress={() => {
                        setTags((prev) => prev.filter((x) => x !== t));
                        if (activeFilter === t) setActiveFilter('All');
                      }}
                    >
                      <X size={12} color={theme.accentSoftText} />
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

// ============================================================================
// THEME PICKER MODAL
// ============================================================================
export function ThemePickerButton({ theme, colorThemeKey, setColorThemeKey, darkMode, triggerToast }: any) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <TouchableOpacity
        onPress={() => setOpen(true)}
        style={[styles.themeBtn, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}
      >
        <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: (COLOR_THEMES[colorThemeKey] || COLOR_THEMES.emerald).swatch }} />
        <Palette size={13} color={theme.accentText} />
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setOpen(false)} style={styles.modalBackdrop}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={[styles.modalCard, { maxWidth: 260, backgroundColor: theme.modalBg, borderColor: theme.shellBorder }]}>
            <View style={[styles.rowBetween, { marginBottom: 10 }]}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted, textTransform: 'uppercase' }}>Theme</Text>
              <Text style={{ fontSize: 10, fontWeight: '700', color: theme.textMuted }}>{darkMode ? 'Dark' : 'Light'}</Text>
            </View>
            {Object.values(COLOR_THEMES).map((item: any) => (
              <TouchableOpacity
                key={item.id}
                onPress={() => {
                  setColorThemeKey(item.id);
                  setOpen(false);
                  if (triggerToast) triggerToast(`${item.name} (${darkMode ? 'Dark' : 'Light'})`);
                }}
                style={[
                  styles.themeItem,
                  colorThemeKey === item.id && { backgroundColor: theme.accentSoftBg },
                ]}
              >
                <View style={[styles.row, { gap: 8 }]}>
                  <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: item.swatch }} />
                  <Text style={{ fontSize: 12, fontWeight: '600', color: colorThemeKey === item.id ? theme.accentSoftText : theme.textPrimary }}>{item.name}</Text>
                </View>
                {colorThemeKey === item.id && <Check size={14} color={theme.accentSoftText} />}
              </TouchableOpacity>
            ))}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

// ============================================================================
// ALL NOTES LIST SCREEN
// ============================================================================
