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
  Sun,
  Moon,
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
const COLOR_THEMES: Record<string, any> = {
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

const TINT_STYLES: Record<string, any> = {
  default: { name: 'Theme Default', dot: null, light: null, dark: null },
  emerald: { name: 'Emerald', dot: '#10B981', light: { bg: 'rgba(209, 250, 229, 0.85)', border: 'rgba(110, 231, 183, 0.9)' }, dark: { bg: 'rgba(6, 78, 59, 0.6)', border: 'rgba(4, 120, 87, 0.7)' } },
  amber: { name: 'Amber', dot: '#F59E0B', light: { bg: 'rgba(254, 243, 199, 0.85)', border: 'rgba(252, 211, 77, 0.9)' }, dark: { bg: 'rgba(120, 53, 15, 0.6)', border: 'rgba(180, 83, 9, 0.7)' } },
  sky: { name: 'Sky', dot: '#0EA5E9', light: { bg: 'rgba(224, 242, 254, 0.85)', border: 'rgba(125, 211, 252, 0.9)' }, dark: { bg: 'rgba(12, 74, 110, 0.6)', border: 'rgba(3, 105, 161, 0.7)' } },
  rose: { name: 'Rose', dot: '#F43F5E', light: { bg: 'rgba(255, 228, 230, 0.85)', border: 'rgba(253, 164, 175, 0.9)' }, dark: { bg: 'rgba(136, 19, 55, 0.6)', border: 'rgba(190, 18, 60, 0.7)' } },
  slate: { name: 'Slate', dot: '#475569', light: { bg: 'rgba(226, 232, 240, 0.85)', border: 'rgba(148, 163, 184, 0.8)' }, dark: { bg: 'rgba(30, 41, 59, 0.85)', border: 'rgba(71, 85, 105, 0.8)' } },
};

const TEXT_COLOR_PRESETS = ['#0F172A', '#059669', '#1D4ED8', '#E11D48', '#D97706', '#7C3AED', '#0891B2', '#64748B'];
const HIGHLIGHT_PRESETS = ['#FEF08A', '#BBF7D0', '#FBCFE8', '#BAE6FD', '#DDD6FE', '#FED7AA', '#FECACA', '#E2E8F0'];

const NOTES_STORAGE_KEY = 'sutradhaar_notes_v1';
const PIN_HASH_STORAGE_KEY = 'sutradhaar_vault_pin_hash_v1';
const TAGS_STORAGE_KEY = 'sutradhaar_custom_tags_v1';
const DEFAULT_TAGS = ['Personal', 'Study', 'Work'];

const QUICK_TEMPLATES = [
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

interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

interface Note {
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
}

function plainTextToHtml(text = '') {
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

function evaluateLinesWithEquals(text: string) {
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

function extractCurrencyAmounts(title: string, body: string) {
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

function formatDueBadge(isoDate: string, fallbackLabel: string) {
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
  const [darkMode, setDarkMode] = useState(false);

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
          setDarkMode={setDarkMode}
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
          setDarkMode={setDarkMode}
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
function ThemePickerButton({ theme, colorThemeKey, setColorThemeKey, darkMode, setDarkMode, triggerToast }: any) {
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
              <TouchableOpacity
                onPress={() => setDarkMode(!darkMode)}
                style={[styles.modeToggle, { backgroundColor: theme.accentSoftBg }]}
              >
                {darkMode ? <Moon size={12} color={theme.accentSoftText} /> : <Sun size={12} color={theme.accentSoftText} />}
                <Text style={{ fontSize: 10, fontWeight: '700', color: theme.accentSoftText }}>{darkMode ? 'Dark' : 'Light'}</Text>
              </TouchableOpacity>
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
function AllNotesScreen({
  theme,
  colorThemeKey,
  setColorThemeKey,
  darkMode,
  setDarkMode,
  notes,
  trashCount,
  filterChips,
  layoutMode,
  setLayoutMode,
  activeFilter,
  setActiveFilter,
  sortBy,
  setSortBy,
  searchOpen,
  setSearchOpen,
  searchQuery,
  setSearchQuery,
  templatesOpen,
  setTemplatesOpen,
  selectMode,
  setSelectMode,
  selectedIds,
  onBulkAction,
  onOpenTagManager,
  onHeaderBack,
  onOpenPinSettings,
  onTapCard,
  onCreateNote,
  onTogglePin,
  onToggleArchive,
  onMoveToTrash,
  onRestoreFromTrash,
  onDeleteForever,
  triggerToast,
}: any) {
  return (
    <View style={styles.flex1}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.headerBg, borderBottomColor: theme.headerBorder }]}>
        <View style={[styles.row, { gap: 6 }]}>
          <TouchableOpacity onPress={onHeaderBack} style={styles.iconCircle}>
            <ArrowLeft size={16} color={theme.textPrimary} />
          </TouchableOpacity>
          <View style={[styles.brandBox, { backgroundColor: theme.accentSoftBg }]}>
            <FileText size={14} color={theme.accentSoftText} />
          </View>
          <Text style={{ fontSize: 16, fontWeight: '700', color: theme.textPrimary }}>Notes</Text>
        </View>
        <View style={[styles.row, { gap: 2 }]}>
          <TouchableOpacity
            onPress={() => setActiveFilter(activeFilter === 'Trash' ? 'All' : 'Trash')}
            style={[styles.iconCircle, activeFilter === 'Trash' && { backgroundColor: 'rgba(244, 63, 94, 0.2)' }]}
          >
            <Trash2 size={16} color={activeFilter === 'Trash' ? '#F43F5E' : theme.textSecondary} />
            {trashCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{trashCount}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setLayoutMode(layoutMode === 'list' ? 'grid' : 'list')} style={styles.iconCircle}>
            {layoutMode === 'list' ? <LayoutGrid size={16} color={theme.textPrimary} /> : <ListIcon size={16} color={theme.textPrimary} />}
          </TouchableOpacity>
          <TouchableOpacity onPress={onOpenPinSettings} style={styles.iconCircle}>
            <KeyRound size={16} color="#F59E0B" />
          </TouchableOpacity>
          <ThemePickerButton theme={theme} colorThemeKey={colorThemeKey} setColorThemeKey={setColorThemeKey} darkMode={darkMode} setDarkMode={setDarkMode} triggerToast={triggerToast} />
          <TouchableOpacity onPress={() => setDarkMode(!darkMode)} style={styles.iconCircle}>
            {darkMode ? <Sun size={16} color={theme.accentText} /> : <Moon size={16} color={theme.accentText} />}
          </TouchableOpacity>
        </View>
      </View>

      {/* Subheader */}
      <View style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 }}>
        <View style={styles.rowBetween}>
          <View style={[styles.row, { gap: 8, flexShrink: 1 }]}>
            <Text numberOfLines={1} style={{ fontSize: 20, fontWeight: '700', color: theme.textPrimary }}>
              {activeFilter === 'All' ? 'All notes' : activeFilter}
            </Text>
            <View style={[styles.countPill, { backgroundColor: theme.accentSoftBg }]}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: theme.accentSoftText }}>{notes.length}</Text>
            </View>
          </View>
          <View style={[styles.row, { gap: 4 }]}>
            <TouchableOpacity
              onPress={() => {
                const order: ('recent' | 'title' | 'due')[] = ['recent', 'title', 'due'];
                const next = order[(order.indexOf(sortBy) + 1) % order.length];
                setSortBy(next);
                triggerToast(`Sorted by ${next === 'recent' ? 'Recent' : next === 'title' ? 'A–Z' : 'Due Date'}`);
              }}
              style={[styles.smallChipBtn, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}
            >
              <ArrowUpDown size={12} color={theme.textPrimary} />
              <Text style={{ fontSize: 11, fontWeight: '600', color: theme.textPrimary }}>
                {sortBy === 'recent' ? 'Recent' : sortBy === 'title' ? 'A–Z' : 'Due'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setSelectMode(!selectMode)}
              style={[
                styles.smallChipBtn,
                selectMode ? { backgroundColor: theme.accentBg, borderColor: 'transparent' } : { backgroundColor: theme.cardBg, borderColor: theme.cardBorder },
              ]}
            >
              <Text style={{ fontSize: 11, fontWeight: '600', color: selectMode ? '#FFFFFF' : theme.textPrimary }}>{selectMode ? 'Done' : 'Select'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setTemplatesOpen(true)} style={[styles.smallCircleBtn, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
              <Sparkles size={14} color={theme.accentText} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => { setSearchOpen(!searchOpen); if (searchOpen) setSearchQuery(''); }}
              style={[styles.smallCircleBtn, searchOpen ? { backgroundColor: theme.accentBg, borderColor: 'transparent' } : { borderColor: 'transparent' }]}
            >
              {searchOpen ? <X size={14} color="#FFFFFF" /> : <Search size={14} color={theme.textPrimary} />}
            </TouchableOpacity>
          </View>
        </View>
        {searchOpen && (
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoFocus
            placeholder="Search unlocked notes..."
            placeholderTextColor={theme.textMuted}
            style={[styles.searchInput, { backgroundColor: theme.inputBg, borderColor: theme.shellBorder, color: theme.textPrimary }]}
          />
        )}
      </View>

      {/* Filter Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 6, gap: 6, alignItems: 'center' }} style={{ flexGrow: 0 }}>
        {filterChips.map((chip: string) => {
          const active = activeFilter === chip;
          return (
            <TouchableOpacity
              key={chip}
              onPress={() => setActiveFilter(chip)}
              style={[
                styles.filterChip,
                active
                  ? { backgroundColor: theme.accentBg, borderColor: 'transparent' }
                  : { backgroundColor: theme.chipInactiveBg, borderColor: theme.chipInactiveBorder },
              ]}
            >
              {chip === 'Locked' && <Lock size={11} color={active ? '#FFFFFF' : theme.chipInactiveText} />}
              {chip === 'Trash' && <Trash2 size={11} color={active ? '#FFFFFF' : theme.chipInactiveText} />}
              <Text style={{ fontSize: 12, fontWeight: '500', color: active ? '#FFFFFF' : theme.chipInactiveText }}>{chip}</Text>
            </TouchableOpacity>
          );
        })}
        <TouchableOpacity onPress={onOpenTagManager} style={[styles.filterChip, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
          <Tag size={11} color={theme.accentText} />
          <Text style={{ fontSize: 12, fontWeight: '600', color: theme.accentText }}>+ Tag</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Notes List / Grid */}
      {notes.length === 0 ? (
        <View style={styles.emptyState}>
          <FileText size={32} color={theme.textMuted} />
          <Text style={{ fontSize: 14, fontWeight: '600', color: theme.textPrimary, marginTop: 8 }}>No notes in {activeFilter}</Text>
        </View>
      ) : (
        <FlatList
          key={layoutMode}
          data={notes}
          numColumns={layoutMode === 'grid' ? 2 : 1}
          keyExtractor={(item: Note) => item.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 96, gap: 10 }}
          columnWrapperStyle={layoutMode === 'grid' ? { gap: 10 } : undefined}
          renderItem={({ item: note }: { item: Note }) => {
            const tint = TINT_STYLES[note.tint] || TINT_STYLES.default;
            const surface = darkMode ? tint.dark : tint.light;
            const bg = surface?.bg || theme.cardBg;
            const border = surface?.border || theme.cardBorder;
            const isSelected = selectedIds.includes(note.id);
            const doneCount = note.checklist.filter((c) => c.done).length;
            return (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => onTapCard(note)}
                style={[
                  styles.noteCard,
                  { backgroundColor: bg, borderColor: isSelected ? '#10B981' : border, borderWidth: isSelected ? 2 : 1 },
                  layoutMode === 'grid' && { flex: 1 },
                ]}
              >
                <View style={styles.rowBetween}>
                  <View style={[styles.row, { gap: 5, flex: 1, marginRight: 6 }]}>
                    {selectMode && (isSelected ? <CheckSquare size={15} color="#10B981" /> : <Square size={15} color={theme.textMuted} />)}
                    {note.pinned && <Pin size={13} color={theme.accentText} />}
                    {note.locked && <Lock size={13} color="#F59E0B" />}
                    <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary, flexShrink: 1 }}>
                      {note.locked ? 'Protected Vault Note' : note.title || 'Untitled Note'}
                    </Text>
                  </View>
                  <View style={[styles.noteTagBadge, { backgroundColor: theme.accentSoftBg }]}>
                    <Text style={{ fontSize: 9, fontWeight: '700', color: theme.accentSoftText, textTransform: 'uppercase' }}>{note.tag}</Text>
                  </View>
                </View>

                {note.locked ? (
                  <View style={styles.lockedBanner}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: darkMode ? '#FCD34D' : '#D97706' }}>PIN Locked — Tap to unlock</Text>
                  </View>
                ) : (
                  <>
                    {Boolean(note.body) && (
                      <Text numberOfLines={2} style={{ fontSize: 12, color: theme.textSecondary, marginTop: 6 }}>{note.body}</Text>
                    )}
                    {Boolean(note.dueLabel) && (
                      <View style={[styles.dueBadge, { backgroundColor: note.dueLabel.startsWith('Overdue') ? 'rgba(244,63,94,0.15)' : theme.accentSoftBg }]}>
                        <Calendar size={11} color={note.dueLabel.startsWith('Overdue') ? '#F43F5E' : theme.accentSoftText} />
                        <Text style={{ fontSize: 10, fontWeight: '600', color: note.dueLabel.startsWith('Overdue') ? '#F43F5E' : theme.accentSoftText }}>{note.dueLabel}</Text>
                      </View>
                    )}
                    {note.checklist.length > 0 && (
                      <View style={[styles.row, { gap: 4, marginTop: 8 }]}>
                        <CheckSquare size={12} color={theme.accentText} />
                        <Text style={{ fontSize: 10, fontWeight: '600', color: theme.textMuted }}>{doneCount}/{note.checklist.length} tasks</Text>
                      </View>
                    )}
                  </>
                )}

                <View style={[styles.cardFooter, { borderTopColor: theme.shellBorder }]}>
                  <Text style={{ fontSize: 11, color: theme.textMuted }}>{note.updatedAt}</Text>
                  {!selectMode && (
                    <View style={[styles.row, { gap: 4 }]}>
                      {!note.trashed ? (
                        <>
                          <TouchableOpacity onPress={() => onTogglePin(note.id)} style={styles.p4}>
                            <Pin size={14} color={note.pinned ? theme.accentText : theme.textMuted} />
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => onToggleArchive(note.id)} style={styles.p4}>
                            <Archive size={14} color={theme.textMuted} />
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => onMoveToTrash(note.id)} style={styles.p4}>
                            <Trash2 size={14} color={theme.textMuted} />
                          </TouchableOpacity>
                        </>
                      ) : (
                        <>
                          <TouchableOpacity onPress={() => onRestoreFromTrash(note.id)} style={[styles.row, { gap: 3, paddingHorizontal: 6, paddingVertical: 2 }]}>
                            <RotateCcw size={12} color={theme.accentText} />
                            <Text style={{ fontSize: 11, fontWeight: '600', color: theme.accentText }}>Restore</Text>
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => onDeleteForever(note.id)} style={styles.p4}>
                            <Trash2 size={14} color="#F43F5E" />
                          </TouchableOpacity>
                        </>
                      )}
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* Bulk Bar or FAB */}
      {selectMode && selectedIds.length > 0 ? (
        <View style={[styles.bulkBar, { backgroundColor: theme.modalBg, borderColor: theme.shellBorder }]}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary, paddingLeft: 8 }}>{selectedIds.length} selected</Text>
          <View style={[styles.row, { gap: 6 }]}>
            <TouchableOpacity onPress={() => onBulkAction('pin')} style={[styles.bulkBtn, { backgroundColor: theme.accentSoftBg }]}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: theme.accentSoftText }}>Pin</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => onBulkAction('archive')} style={[styles.bulkBtn, { backgroundColor: theme.cardBg }]}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: theme.textPrimary }}>Archive</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => onBulkAction('trash')} style={[styles.bulkBtn, { backgroundColor: 'rgba(244,63,94,0.15)' }]}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#F43F5E' }}>Trash</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity onPress={() => onCreateNote(null)} style={[styles.fab, { backgroundColor: theme.accentBg }]}>
          <Plus size={24} color="#FFFFFF" />
        </TouchableOpacity>
      )}

      {/* Quick Templates Modal */}
      <Modal visible={templatesOpen} transparent animationType="slide" onRequestClose={() => setTemplatesOpen(false)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setTemplatesOpen(false)} style={styles.sheetBackdrop}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={[styles.sheetCard, { backgroundColor: theme.modalBg, borderColor: theme.shellBorder }]}>
            <View style={[styles.rowBetween, { marginBottom: 12 }]}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: theme.textPrimary }}>Quick Templates</Text>
              <TouchableOpacity onPress={() => setTemplatesOpen(false)}><X size={18} color={theme.textPrimary} /></TouchableOpacity>
            </View>
            <View style={{ gap: 8 }}>
              {QUICK_TEMPLATES.map((tpl) => (
                <TouchableOpacity
                  key={tpl.id}
                  onPress={() => onCreateNote(tpl)}
                  style={[styles.tplCard, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>{tpl.name}</Text>
                    <Text style={{ fontSize: 11, color: theme.textMuted }}>{tpl.desc}</Text>
                  </View>
                  <View style={[styles.noteTagBadge, { backgroundColor: theme.accentSoftBg }]}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: theme.accentSoftText, textTransform: 'uppercase' }}>{tpl.tag}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

// ============================================================================
// WORD-BY-WORD RICH-TEXT NOTE EDITOR SCREEN (WEBVIEW BRIDGE)
// ============================================================================
function buildEditorHtml(initialHtml: string, textColor: string, accentColor: string, focusMode: boolean) {
  const escaped = JSON.stringify(initialHtml || '<p><br></p>');
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<style>
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  html, body { margin: 0; padding: 0; background: transparent; color: ${textColor}; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size: 15px; line-height: 1.55; }
  #editor { min-height: 220px; padding: 6px 2px 40px 2px; outline: none; word-wrap: break-word; }
  #editor ul { list-style-type: disc; padding-left: 1.4rem; margin: 0.35rem 0; }
  #editor ol { list-style-type: decimal; padding-left: 1.4rem; margin: 0.35rem 0; }
  #editor blockquote { border-left: 3px solid ${accentColor}; padding-left: 0.75rem; opacity: 0.85; margin: 0.5rem 0; }
  #editor hr { border: none; border-top: 1px solid rgba(100,116,139,0.4); margin: 0.75rem 0; }
  #editor table { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: 13px; }
  #editor th, #editor td { border: 1px solid rgba(100,116,139,0.4); padding: 6px; text-align: left; }
  #editor th { background: rgba(16,185,129,0.12); font-weight: 700; }
  #editor img { max-width: 100%; border-radius: 12px; margin: 6px 0; }
  #editor:empty:before { content: "Start writing..."; opacity: 0.45; }
</style>
</head>
<body>
  <div id="editor" contenteditable="${focusMode ? 'false' : 'true'}"></div>
  <script>
    const editor = document.getElementById('editor');
    editor.innerHTML = ${escaped};
    let lastRange = null;
    function saveRange() {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && editor.contains(sel.anchorNode)) {
        lastRange = sel.getRangeAt(0).cloneRange();
      }
    }
    function restoreRange() {
      editor.focus();
      const sel = window.getSelection();
      if (lastRange && sel) { sel.removeAllRanges(); sel.addRange(lastRange); }
    }
    function sendSync() {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'sync',
        html: editor.innerHTML,
        text: editor.innerText || ''
      }));
    }
    function sendState() {
      saveRange();
      const sel = window.getSelection();
      let node = sel ? sel.anchorNode : null;
      let inTable = false;
      while (node && node !== editor) {
        if (node.nodeName === 'TD' || node.nodeName === 'TH') { inTable = true; break; }
        node = node.parentNode;
      }
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'state',
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strike: document.queryCommandState('strikeThrough'),
        ul: document.queryCommandState('insertUnorderedList'),
        ol: document.queryCommandState('insertOrderedList'),
        inTable
      }));
    }
    editor.addEventListener('input', sendSync);
    document.addEventListener('selectionchange', sendState);
    window.__rnExec = function(cmd, val) {
      restoreRange();
      document.execCommand('styleWithCSS', false, true);
      document.execCommand(cmd, false, val);
      sendSync();
      sendState();
    };
    window.__rnSetHtml = function(html) {
      editor.innerHTML = html;
      sendSync();
    };
    window.__rnStepSize = function(delta) {
      restoreRange();
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
      const range = sel.getRangeAt(0);
      const p = sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode;
      const cur = parseFloat(window.getComputedStyle(p).fontSize) || 15;
      const next = Math.max(11, Math.min(30, Math.round(cur + delta)));
      const span = document.createElement('span');
      span.style.fontSize = next + 'px';
      try { span.appendChild(range.extractContents()); range.insertNode(span); } catch(e) {}
      sendSync();
    };
    window.__rnTableAction = function(action) {
      restoreRange();
      const sel = window.getSelection();
      let node = sel ? sel.anchorNode : null;
      let cell = null, row = null, table = null;
      while (node && node !== editor) {
        if (!cell && (node.nodeName === 'TD' || node.nodeName === 'TH')) cell = node;
        if (!row && node.nodeName === 'TR') row = node;
        if (node.nodeName === 'TABLE') { table = node; break; }
        node = node.parentNode;
      }
      if (!table || !row) return;
      if (action === 'addRow') {
        const nr = document.createElement('tr');
        for (let i = 0; i < row.cells.length; i++) {
          const td = document.createElement('td'); td.innerHTML = '&nbsp;'; nr.appendChild(td);
        }
        row.parentNode.insertBefore(nr, row.nextSibling);
      } else if (action === 'delRow') {
        if (table.rows.length <= 1) table.remove(); else row.remove();
      } else if (action === 'addCol') {
        Array.from(table.rows).forEach(r => {
          const c = document.createElement(r.parentNode.nodeName === 'THEAD' ? 'th' : 'td');
          c.innerHTML = r.parentNode.nodeName === 'THEAD' ? 'Col' : '&nbsp;';
          r.appendChild(c);
        });
      } else if (action === 'delCol' && cell) {
        const idx = cell.cellIndex;
        if (row.cells.length <= 1) table.remove();
        else Array.from(table.rows).forEach(r => r.cells[idx] && r.cells[idx].remove());
      } else if (action === 'delTable') {
        table.remove();
      }
      sendSync();
    };
    window.__rnReplaceAll = function(find, repl) {
      if (!find) return;
      const esc = find.replace(/[.*+?^$\{}()|[\\]\\\\]/g, '\\\\$&');
      editor.innerHTML = editor.innerHTML.replace(new RegExp(esc, 'gi'), repl);
      sendSync();
    };
  </script>
</body>
</html>`;
}

function NoteEditorScreen({
  theme,
  tags,
  colorThemeKey,
  setColorThemeKey,
  darkMode,
  setDarkMode,
  note,
  allNotes,
  hasVaultPin,
  onRequestPinSetup,
  onClose,
  onUpdate,
  onTogglePin,
  onMoveToTrash,
  onOpenLinkedNote,
  triggerToast,
}: any) {
  const webViewRef = useRef<WebView>(null);
  const sketchWebRef = useRef<WebView>(null);
  const insets = useSafeAreaInsets();
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (event) => {
      setKeyboardHeight(event.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardHeight(0));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const [historyMap, setHistoryMap] = useState<Record<string, { undo: string[]; redo: string[] }>>({});
  const currentHistory = historyMap[note.id] || { undo: [], redo: [] };

  const [toolbarTab, setToolbarTab] = useState<'format' | 'insert'>('format');
  const [activeFormats, setActiveFormats] = useState({ bold: false, italic: false, underline: false, strike: false, ul: false, ol: false, inTable: false });

  const [colorSheetMode, setColorSheetMode] = useState<'text' | 'highlight' | null>(null);
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [tableRows, setTableRows] = useState('3');
  const [tableCols, setTableCols] = useState('3');
  const [sketchOpen, setSketchOpen] = useState(false);
  const [dueModalOpen, setDueModalOpen] = useState(false);
  const [dueInput, setDueInput] = useState(note.dueDate || '');

  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');

  const [menuOpen, setMenuOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [statsModalOpen, setStatsModalOpen] = useState(false);
  const [pulseAccount, setPulseAccount] = useState('Bank');

  const exec = (cmd: string, value: string | null = null) => {
    setHistoryMap((prev) => {
      const h = prev[note.id] || { undo: [], redo: [] };
      return { ...prev, [note.id]: { undo: [...h.undo.slice(-20), note.contentHtml || plainTextToHtml(note.body)], redo: [] } };
    });
    webViewRef.current?.injectJavaScript(`window.__rnExec(${JSON.stringify(cmd)}, ${JSON.stringify(value)}); true;`);
  };

  const handleUndo = () => {
    if (currentHistory.undo.length === 0) return;
    const prevHtml = currentHistory.undo[currentHistory.undo.length - 1];
    setHistoryMap((prev) => ({
      ...prev,
      [note.id]: { undo: currentHistory.undo.slice(0, -1), redo: [...currentHistory.redo, note.contentHtml || plainTextToHtml(note.body)] },
    }));
    webViewRef.current?.injectJavaScript(`window.__rnSetHtml(${JSON.stringify(prevHtml)}); true;`);
  };

  const handleRedo = () => {
    if (currentHistory.redo.length === 0) return;
    const nextHtml = currentHistory.redo[currentHistory.redo.length - 1];
    setHistoryMap((prev) => ({
      ...prev,
      [note.id]: { undo: [...currentHistory.undo, note.contentHtml || plainTextToHtml(note.body)], redo: currentHistory.redo.slice(0, -1) },
    }));
    webViewRef.current?.injectJavaScript(`window.__rnSetHtml(${JSON.stringify(nextHtml)}); true;`);
  };

  const handleInsertTable = (rows: number, cols: number) => {
    const header = `<tr>${Array.from({ length: cols }, (_, i) => `<th>Col ${i + 1}</th>`).join('')}</tr>`;
    const body = Array.from({ length: Math.max(1, rows - 1) }, () => `<tr>${Array.from({ length: cols }, () => `<td>Text</td>`).join('')}</tr>`).join('');
    exec('insertHTML', `<table><thead>${header}</thead><tbody>${body}</tbody></table><p><br></p>`);
    setTableModalOpen(false);
    triggerToast(`Inserted ${rows}×${cols} table`);
  };

  const handlePickImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      base64: true,
      quality: 0.7,
    });
    if (!res.canceled && res.assets?.[0]?.base64) {
      const mime = res.assets[0].mimeType || 'image/jpeg';
      exec('insertHTML', `<p><img src="data:${mime};base64,${res.assets[0].base64}" /></p><p><br></p>`);
      triggerToast('Image inserted');
    }
  };

  const handleEvaluateEquals = () => {
    const { text, evaluatedCount } = evaluateLinesWithEquals(note.body);
    if (evaluatedCount > 0) {
      const nextHtml = plainTextToHtml(text);
      webViewRef.current?.injectJavaScript(`window.__rnSetHtml(${JSON.stringify(nextHtml)}); true;`);
      onUpdate({ body: text, contentHtml: nextHtml });
      triggerToast(`Evaluated ${evaluatedCount} expression(s)`);
    } else {
      triggerToast('End a line with "=" (e.g. 180 + 260 =)');
    }
  };

  const backlinks = useMemo(() => [...new Set([...(note.body || '').matchAll(/\[\[([^\]]+)\]\]/g)].map((m) => m[1].trim()))], [note.body]);
  const currencyInfo = useMemo(() => extractCurrencyAmounts(note.title, note.body), [note.title, note.body]);
  const docStats = useMemo(() => {
    const full = `${note.title} ${note.body} ${note.checklist.map((c: ChecklistItem) => c.text).join(' ')}`.trim();
    const words = full ? full.split(/\s+/).filter(Boolean).length : 0;
    return { words, chars: full.length, readMin: Math.max(1, Math.ceil(words / 200)) };
  }, [note.title, note.body, note.checklist]);

  const handleCopyMarkdown = async () => {
    await Clipboard.setStringAsync(`# ${note.title || 'Untitled'}\n\n${note.body}`);
    setMenuOpen(false);
    triggerToast('Copied as Markdown');
  };

  const editorHtml = useMemo(
    () => buildEditorHtml(note.contentHtml || plainTextToHtml(note.body), theme.textPrimary, theme.accentBg, focusMode),
    [note.id, focusMode, theme.textPrimary]
  );

  return (
    <KeyboardAvoidingView
      style={[styles.flex1, { paddingBottom: keyboardHeight > 0 ? keyboardHeight : insets.bottom }]}
      behavior={Platform.OS === 'ios' ? 'position' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      {/* Editor Header */}
      {!focusMode ? (
        <View style={[styles.header, { backgroundColor: theme.headerBg, borderBottomColor: theme.headerBorder }]}>
          <View style={[styles.row, { gap: 2 }]}>
            <TouchableOpacity onPress={onClose} style={[styles.row, { paddingHorizontal: 4, paddingVertical: 6 }]}>
              <ChevronLeft size={18} color={theme.accentText} />
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.accentText }}>Notes</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleUndo} disabled={currentHistory.undo.length === 0} style={[styles.iconCircle, currentHistory.undo.length === 0 && { opacity: 0.3 }]}>
              <Undo2 size={15} color={theme.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleRedo} disabled={currentHistory.redo.length === 0} style={[styles.iconCircle, currentHistory.redo.length === 0 && { opacity: 0.3 }]}>
              <Redo2 size={15} color={theme.textPrimary} />
            </TouchableOpacity>
          </View>
          <View style={[styles.row, { gap: 4 }]}>
            <TouchableOpacity onPress={handleEvaluateEquals} style={[styles.eqBtn, { backgroundColor: theme.accentSoftBg }]}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: theme.accentSoftText }}>=</Text>
            </TouchableOpacity>
            <ThemePickerButton theme={theme} colorThemeKey={colorThemeKey} setColorThemeKey={setColorThemeKey} darkMode={darkMode} setDarkMode={setDarkMode} triggerToast={triggerToast} />
            <TouchableOpacity onPress={onClose} style={[styles.doneBtn, { backgroundColor: theme.accentBg }]}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#FFFFFF' }}>Done</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setMenuOpen(true)} style={styles.iconCircle}>
              <MoreHorizontal size={16} color={theme.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={[styles.header, { backgroundColor: theme.headerBg, borderBottomColor: theme.headerBorder, paddingHorizontal: 16 }]}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: theme.accentText }}>Focus Reading Mode</Text>
          <TouchableOpacity onPress={() => setFocusMode(false)} style={[styles.doneBtn, { backgroundColor: theme.accentBg, flexDirection: 'row', gap: 4, alignItems: 'center' }]}>
            <EyeOff size={13} color="#FFFFFF" />
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#FFFFFF' }}>Exit</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Find & Replace */}
      {findOpen && !focusMode && (
        <View style={[styles.findBar, { backgroundColor: theme.subSurface, borderBottomColor: theme.headerBorder }]}>
          <TextInput value={findQuery} onChangeText={setFindQuery} placeholder="Find..." placeholderTextColor={theme.textMuted} style={[styles.findInput, { backgroundColor: theme.inputBg, borderColor: theme.shellBorder, color: theme.textPrimary }]} />
          <TextInput value={replaceQuery} onChangeText={setReplaceQuery} placeholder="Replace..." placeholderTextColor={theme.textMuted} style={[styles.findInput, { backgroundColor: theme.inputBg, borderColor: theme.shellBorder, color: theme.textPrimary }]} />
          <TouchableOpacity
            onPress={() => {
              webViewRef.current?.injectJavaScript(`window.__rnReplaceAll(${JSON.stringify(findQuery)}, ${JSON.stringify(replaceQuery)}); true;`);
              triggerToast(`Replaced "${findQuery}"`);
            }}
            style={[styles.findBtn, { backgroundColor: theme.accentBg }]}
          >
            <Text style={{ fontSize: 11, fontWeight: '600', color: '#FFFFFF' }}>All</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setFindOpen(false)}><X size={15} color={theme.textPrimary} /></TouchableOpacity>
        </View>
      )}

      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={[styles.flex1, { backgroundColor: theme.shellBg }]}
        contentContainerStyle={{ padding: 16, paddingBottom: keyboardHeight > 0 ? keyboardHeight + 70 : 80 }}
      >
        <TextInput
          value={note.title}
          onChangeText={(t) => onUpdate({ title: t })}
          placeholder="Note title"
          placeholderTextColor={theme.textMuted}
          style={{ fontSize: 22, fontWeight: '700', color: theme.textPrimary }}
        />

        {/* Meta Row */}
        <View style={{ marginTop: 8, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: theme.shellBorder, gap: 8 }}>
          <View style={styles.rowBetween}>
            <View style={[styles.row, { gap: 6 }]}>
              <TouchableOpacity onPress={() => { setDueInput(note.dueDate || ''); setDueModalOpen(true); }} style={[styles.metaPill, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
                <Calendar size={11} color={theme.textPrimary} />
                <Text style={{ fontSize: 10, fontWeight: '600', color: theme.textPrimary }}>{note.dueLabel || 'Set Due'}</Text>
              </TouchableOpacity>
              {note.locked && (
                <View style={[styles.metaPill, { backgroundColor: 'rgba(245, 158, 11, 0.15)', borderColor: 'transparent' }]}>
                  <Lock size={10} color="#F59E0B" />
                  <Text style={{ fontSize: 10, fontWeight: '600', color: '#F59E0B' }}>Locked</Text>
                </View>
              )}
            </View>
            <TouchableOpacity
              onPress={() => onUpdate({ tag: tags[(tags.indexOf(note.tag) + 1) % tags.length] })}
              style={[styles.metaPill, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}
            >
              <Tag size={11} color={theme.accentText} />
              <Text style={{ fontSize: 10, fontWeight: '600', color: theme.accentText }}>{note.tag}</Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.row, { gap: 8 }]}>
            {Object.entries(TINT_STYLES).map(([key, item]: any) => {
              const bg = key === 'default' ? (COLOR_THEMES[colorThemeKey] || COLOR_THEMES.emerald).swatch : item.dot;
              const selected = note.tint === key;
              return (
                <TouchableOpacity
                  key={key}
                  onPress={() => onUpdate({ tint: key })}
                  style={[styles.tintDot, { backgroundColor: bg, opacity: selected ? 1 : 0.7, borderWidth: selected ? 2 : 0, borderColor: theme.textPrimary }]}
                >
                  {selected && <Check size={10} color="#FFFFFF" strokeWidth={3} />}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Spending Pulse Card */}
        {currencyInfo.total > 0 && !focusMode && (
          <View style={[styles.pulseCard, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
            <View style={[styles.row, { gap: 8, flex: 1 }]}>
              <View style={[styles.pulseIcon, { backgroundColor: theme.accentBg }]}>
                <Wallet size={16} color="#FFFFFF" />
              </View>
              <View>
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>₹{currencyInfo.total.toLocaleString('en-IN')} detected</Text>
                <View style={[styles.row, { gap: 4, marginTop: 2 }]}>
                  {['Bank', 'Cash'].map((acc) => (
                    <TouchableOpacity key={acc} onPress={() => setPulseAccount(acc)} style={[styles.accBtn, { backgroundColor: pulseAccount === acc ? theme.accentBg : theme.subSurface }]}>
                      <Text style={{ fontSize: 9, fontWeight: '700', color: pulseAccount === acc ? '#FFFFFF' : theme.textPrimary }}>{acc}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
            <TouchableOpacity onPress={() => triggerToast(`Logged ₹${currencyInfo.total.toLocaleString('en-IN')} (${pulseAccount})`)} style={[styles.logBtn, { backgroundColor: theme.accentBg }]}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#FFFFFF' }}>Log</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Rich Text Editor WebView */}
        <View style={{ height: 280, marginTop: 12 }}>
        {/* @ts-ignore — react-native-webview v11 types produce 'never' for all props; runtime OK */}
        <WebView
            ref={webViewRef}
            originWhitelist={['*']}
            source={{ html: editorHtml }}
            style={{ backgroundColor: 'transparent', flex: 1 }}
            scrollEnabled={true}
            onMessage={(e: any) => {
              try {
                const msg = JSON.parse(e.nativeEvent?.data);
                if (msg?.type === 'sync') onUpdate({ contentHtml: msg.html, body: msg.text.trim() });
                if (msg?.type === 'state') setActiveFormats(msg);
              } catch {}
            }}
          />
          </View>

        {/* Checklist */}
        {note.checklist.length > 0 && (
          <View style={[styles.checklistCard, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
            <View style={[styles.rowBetween, { marginBottom: 8 }]}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.accentText, textTransform: 'uppercase' }}>
                Checklist ({note.checklist.filter((c: ChecklistItem) => c.done).length}/{note.checklist.length})
              </Text>
              {!focusMode && (
                <TouchableOpacity onPress={() => onUpdate({ checklist: [...note.checklist, { id: `chk-${Date.now()}`, text: '', done: false }] })} style={[styles.row, { gap: 2 }]}>
                  <Plus size={12} color={theme.accentText} />
                  <Text style={{ fontSize: 11, fontWeight: '600', color: theme.accentText }}>Add</Text>
                </TouchableOpacity>
              )}
            </View>
            {note.checklist.map((item: ChecklistItem) => (
              <View key={item.id} style={[styles.row, { gap: 8, paddingVertical: 3 }]}>
                <TouchableOpacity onPress={() => onUpdate({ checklist: note.checklist.map((c: ChecklistItem) => (c.id === item.id ? { ...c, done: !c.done } : c)) })}>
                  {item.done ? <CheckSquare size={16} color={theme.accentText} /> : <Square size={16} color={theme.textMuted} />}
                </TouchableOpacity>
                <TextInput
                  value={item.text}
                  onChangeText={(t) => onUpdate({ checklist: note.checklist.map((c: ChecklistItem) => (c.id === item.id ? { ...c, text: t } : c)) })}
                  placeholder="Task item..."
                  placeholderTextColor={theme.textMuted}
                  style={{ flex: 1, fontSize: 13, color: item.done ? theme.textMuted : theme.textPrimary, textDecorationLine: item.done ? 'line-through' : 'none' }}
                />
                {!focusMode && (
                  <TouchableOpacity onPress={() => onUpdate({ checklist: note.checklist.filter((c: ChecklistItem) => c.id !== item.id) })}>
                    <X size={13} color={theme.textMuted} />
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Linked Notes */}
        {backlinks.length > 0 && (
          <View style={{ marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: theme.shellBorder }}>
            <View style={[styles.row, { gap: 4, marginBottom: 6 }]}>
              <Link2 size={12} color={theme.textMuted} />
              <Text style={{ fontSize: 10, fontWeight: '700', color: theme.textMuted, textTransform: 'uppercase' }}>Linked Notes</Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {backlinks.map((title) => (
                <TouchableOpacity key={title} onPress={() => onOpenLinkedNote(title)} style={[styles.linkPill, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
                  <FileText size={12} color={theme.accentText} />
                  <Text style={{ fontSize: 12, fontWeight: '600', color: theme.accentText }}>{title}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Contextual Table Bar */}
      {activeFormats.inTable && !focusMode && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 6, gap: 6, alignItems: 'center' }} style={{ backgroundColor: theme.subSurface, borderTopWidth: 1, borderTopColor: theme.headerBorder, flexGrow: 0 }}>
          <Text style={{ fontSize: 10, fontWeight: '700', color: theme.accentText, textTransform: 'uppercase' }}>Table:</Text>
          {[['addRow', '+ Row'], ['addCol', '+ Col'], ['delRow', '− Row'], ['delCol', '− Col'], ['delTable', 'Delete']].map(([act, lbl]) => (
            <TouchableOpacity
              key={act}
              onPress={() => webViewRef.current?.injectJavaScript(`window.__rnTableAction('${act}'); true;`)}
              style={[styles.tableActionBtn, { backgroundColor: theme.cardBg, borderColor: act === 'delTable' ? 'rgba(244,63,94,0.4)' : theme.cardBorder }]}
            >
              <Text style={{ fontSize: 11, fontWeight: '600', color: act === 'delTable' ? '#F43F5E' : theme.textPrimary }}>{lbl}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Rich Toolbar */}
      {!focusMode && (
        <View style={{ backgroundColor: theme.headerBg, borderTopWidth: 1, borderTopColor: theme.headerBorder }}>
          <View style={[styles.rowBetween, { paddingHorizontal: 12, paddingTop: 6, paddingBottom: 4, borderBottomWidth: 1, borderBottomColor: theme.shellBorder }]}>
            <View style={[styles.row, { gap: 4 }]}>
              {(['format', 'insert'] as const).map((tab) => (
                <TouchableOpacity
                  key={tab}
                  onPress={() => setToolbarTab(tab)}
                  style={[styles.tabPill, toolbarTab === tab && { backgroundColor: theme.accentBg }]}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', textTransform: 'capitalize', color: toolbarTab === tab ? '#FFFFFF' : theme.textSecondary }}>{tab}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              onPress={() => {
                if (!note.locked && !hasVaultPin) { onRequestPinSetup(); return; }
                onUpdate({ locked: !note.locked });
                triggerToast(!note.locked ? 'Vault lock enabled' : 'Vault lock removed');
              }}
              style={styles.p6}
            >
              {note.locked ? <Lock size={16} color="#F59E0B" /> : <Unlock size={16} color={theme.textMuted} />}
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 8, gap: 6, alignItems: 'center' }}>
            {toolbarTab === 'format' ? (
              <>
                <ToolBtn active={activeFormats.bold} theme={theme} onPress={() => exec('bold')}><Bold size={16} color={activeFormats.bold ? '#FFF' : theme.textSecondary} /></ToolBtn>
                <ToolBtn active={activeFormats.italic} theme={theme} onPress={() => exec('italic')}><Italic size={16} color={activeFormats.italic ? '#FFF' : theme.textSecondary} /></ToolBtn>
                <ToolBtn active={activeFormats.underline} theme={theme} onPress={() => exec('underline')}><Underline size={16} color={activeFormats.underline ? '#FFF' : theme.textSecondary} /></ToolBtn>
                <ToolBtn active={activeFormats.strike} theme={theme} onPress={() => exec('strikeThrough')}><Strikethrough size={16} color={activeFormats.strike ? '#FFF' : theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => exec('insertHTML', '<code style="padding:1px 4px;border-radius:4px;background:rgba(100,116,139,0.2);font-family:monospace;">code</code>')}><Code size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => exec('superscript')}><Superscript size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => exec('subscript')}><Subscript size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => setColorSheetMode('text')}><Type size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => setColorSheetMode('highlight')}><Highlighter size={16} color={theme.textSecondary} /></ToolBtn>
                <TouchableOpacity onPress={() => webViewRef.current?.injectJavaScript('window.__rnStepSize(-2); true;')} style={[styles.sizeBtn, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>A-</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => webViewRef.current?.injectJavaScript('window.__rnStepSize(2); true;')} style={[styles.sizeBtn, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>A+</Text>
                </TouchableOpacity>
                <ToolBtn active={false} theme={theme} onPress={() => exec('removeFormat')}><RemoveFormatting size={16} color={theme.textSecondary} /></ToolBtn>
              </>
            ) : (
              <>
                <ToolBtn active={false} theme={theme} onPress={() => exec('formatBlock', 'H1')}><Heading1 size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={activeFormats.ul} theme={theme} onPress={() => exec('insertUnorderedList')}><ListIcon size={16} color={activeFormats.ul ? '#FFF' : theme.textSecondary} /></ToolBtn>
                <ToolBtn active={activeFormats.ol} theme={theme} onPress={() => exec('insertOrderedList')}><ListOrdered size={16} color={activeFormats.ol ? '#FFF' : theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => exec('indent')}><Indent size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => exec('outdent')}><Outdent size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => exec('justifyLeft')}><AlignLeft size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => exec('justifyCenter')}><AlignCenter size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => exec('justifyRight')}><AlignRight size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => exec('formatBlock', 'BLOCKQUOTE')}><Quote size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => exec('insertHorizontalRule')}><Minus size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => setTableModalOpen(true)}><Table2 size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={handlePickImage}><ImageIcon size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => setSketchOpen(true)}><PenTool size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={note.checklist.length > 0} theme={theme} onPress={() => onUpdate({ checklist: [...note.checklist, { id: `chk-${Date.now()}`, text: '', done: false }] })}><CheckSquare size={16} color={note.checklist.length > 0 ? '#FFF' : theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => { const other = allNotes.find((n: Note) => n.id !== note.id && !n.trashed); exec('insertText', ` [[${other ? other.title : 'Note'}]] `); }}><Link2 size={16} color={theme.textSecondary} /></ToolBtn>
              </>
            )}
          </ScrollView>
        </View>
      )}

      {/* Overflow Menu Modal */}
      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setMenuOpen(false)} style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxWidth: 260, backgroundColor: theme.modalBg, borderColor: theme.shellBorder, paddingVertical: 8 }]}>
            {[
              { icon: Pin, label: note.pinned ? 'Unpin Note' : 'Pin Note', onPress: () => { onTogglePin(); setMenuOpen(false); } },
              {
                icon: note.locked ? Unlock : Lock,
                color: '#F59E0B',
                label: note.locked ? 'Unlock Note' : 'Lock with Vault PIN',
                onPress: () => {
                  setMenuOpen(false);
                  if (!note.locked && !hasVaultPin) { onRequestPinSetup(); return; }
                  onUpdate({ locked: !note.locked });
                  triggerToast(!note.locked ? 'Locked with Vault PIN' : 'Unlocked');
                },
              },
              { icon: Replace, label: 'Find & Replace', onPress: () => { setFindOpen(!findOpen); setMenuOpen(false); } },
              { icon: Eye, label: 'Focus Reading Mode', onPress: () => { setFocusMode(true); setMenuOpen(false); } },
              { icon: BarChart2, label: 'Word Count & Stats', onPress: () => { setStatsModalOpen(true); setMenuOpen(false); } },
              { icon: Copy, label: 'Copy Markdown', onPress: handleCopyMarkdown },
              { icon: Trash2, color: '#F43F5E', label: 'Move to Trash', onPress: () => { setMenuOpen(false); onMoveToTrash(); } },
            ].map((item: any, idx) => (
              <TouchableOpacity key={idx} onPress={item.onPress} style={[styles.row, { gap: 10, paddingHorizontal: 14, paddingVertical: 10 }]}>
                <item.icon size={15} color={item.color || theme.textPrimary} />
                <Text style={{ fontSize: 13, fontWeight: '500', color: item.color === '#F43F5E' ? '#F43F5E' : theme.textPrimary }}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Color Sheet */}
      <Modal visible={Boolean(colorSheetMode)} transparent animationType="slide" onRequestClose={() => setColorSheetMode(null)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setColorSheetMode(null)} style={styles.sheetBackdrop}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={[styles.sheetCard, { backgroundColor: theme.modalBg, borderColor: theme.shellBorder }]}>
            <View style={[styles.rowBetween, { marginBottom: 12 }]}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>{colorSheetMode === 'text' ? 'Text Color' : 'Highlight'}</Text>
              <TouchableOpacity onPress={() => setColorSheetMode(null)}><X size={16} color={theme.textPrimary} /></TouchableOpacity>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
              {(colorSheetMode === 'text' ? TEXT_COLOR_PRESETS : HIGHLIGHT_PRESETS).map((hex) => (
                <TouchableOpacity key={hex} onPress={() => { exec(colorSheetMode === 'text' ? 'foreColor' : 'hiliteColor', hex); setColorSheetMode(null); }} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: hex, borderWidth: 1, borderColor: 'rgba(0,0,0,0.15)' }} />
              ))}
            </View>
            <TouchableOpacity onPress={() => { exec(colorSheetMode === 'text' ? 'foreColor' : 'hiliteColor', colorSheetMode === 'text' ? 'inherit' : 'transparent'); setColorSheetMode(null); }} style={[styles.modalBtn, { borderWidth: 1, borderColor: theme.shellBorder }]}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: theme.textPrimary }}>Reset</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Insert Table Modal */}
      <Modal visible={tableModalOpen} transparent animationType="fade" onRequestClose={() => setTableModalOpen(false)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setTableModalOpen(false)} style={styles.modalBackdrop}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={[styles.modalCard, { backgroundColor: theme.modalBg, borderColor: theme.shellBorder }]}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary, marginBottom: 12 }}>Insert Table</Text>
            <View style={[styles.row, { gap: 8, marginBottom: 12 }]}>
              {[[2, 2], [3, 3], [4, 3]].map(([r, c]) => (
                <TouchableOpacity key={`${r}x${c}`} onPress={() => handleInsertTable(r, c)} style={[styles.modalBtn, { backgroundColor: theme.cardBg, borderWidth: 1, borderColor: theme.cardBorder }]}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>{r} × {c}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={[styles.row, { gap: 8, marginBottom: 12 }]}>
              <TextInput value={tableRows} onChangeText={setTableRows} keyboardType="number-pad" style={[styles.textInputSm, { flex: 1, textAlign: 'center', backgroundColor: theme.inputBg, borderColor: theme.shellBorder, color: theme.textPrimary }]} />
              <Text style={{ color: theme.textPrimary }}>×</Text>
              <TextInput value={tableCols} onChangeText={setTableCols} keyboardType="number-pad" style={[styles.textInputSm, { flex: 1, textAlign: 'center', backgroundColor: theme.inputBg, borderColor: theme.shellBorder, color: theme.textPrimary }]} />
            </View>
            <TouchableOpacity onPress={() => handleInsertTable(Number(tableRows) || 2, Number(tableCols) || 2)} style={[styles.modalBtn, { backgroundColor: theme.accentBg }]}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#FFFFFF' }}>Insert Custom Table</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Due Date Modal */}
      <Modal visible={dueModalOpen} transparent animationType="fade" onRequestClose={() => setDueModalOpen(false)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setDueModalOpen(false)} style={styles.modalBackdrop}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={[styles.modalCard, { backgroundColor: theme.modalBg, borderColor: theme.shellBorder }]}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary, marginBottom: 8 }}>Set Due Date (YYYY-MM-DD)</Text>
            <TextInput value={dueInput} onChangeText={setDueInput} placeholder="2026-12-31" placeholderTextColor={theme.textMuted} style={[styles.textInputSm, { backgroundColor: theme.inputBg, borderColor: theme.shellBorder, color: theme.textPrimary, marginBottom: 12 }]} />
            <View style={[styles.row, { gap: 8 }]}>
              <TouchableOpacity onPress={() => { onUpdate({ dueDate: '', dueLabel: '' }); setDueModalOpen(false); }} style={[styles.modalBtn, { borderWidth: 1, borderColor: theme.shellBorder }]}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: theme.textPrimary }}>Clear</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { onUpdate({ dueDate: dueInput, dueLabel: formatDueBadge(dueInput, '') }); setDueModalOpen(false); }} style={[styles.modalBtn, { backgroundColor: theme.accentBg }]}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#FFFFFF' }}>Save</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Quick Sketch Modal */}
      <Modal visible={sketchOpen} transparent animationType="fade" onRequestClose={() => setSketchOpen(false)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setSketchOpen(false)} style={styles.modalBackdrop}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={[styles.modalCard, { backgroundColor: theme.modalBg, borderColor: theme.shellBorder }]}>
            <View style={[styles.rowBetween, { marginBottom: 8 }]}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>Quick Sketch</Text>
              <TouchableOpacity onPress={() => setSketchOpen(false)}><X size={16} color={theme.textPrimary} /></TouchableOpacity>
            </View>
            <View style={{ height: 200, borderRadius: 16, overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
              {/* @ts-ignore — react-native-webview v11 types produce 'never' for all props; runtime OK */}
              <WebView
                ref={sketchWebRef}
                originWhitelist={['*']}
                source={{
                  html: `<!DOCTYPE html><html><body style="margin:0;overflow:hidden;touch-action:none;"><canvas id="c" width="320" height="200"></canvas><script>
                    const c=document.getElementById('c'),x=c.getContext('2d');let d=false;x.lineWidth=2.5;x.lineCap='round';x.strokeStyle='#059669';
                    c.addEventListener('pointerdown',e=>{d=true;x.beginPath();x.moveTo(e.offsetX,e.offsetY);});
                    c.addEventListener('pointermove',e=>{if(!d)return;x.lineTo(e.offsetX,e.offsetY);x.stroke();});
                    c.addEventListener('pointerup',()=>d=false);
                    window.__clear=()=>x.clearRect(0,0,c.width,c.height);
                    window.__export=()=>window.ReactNativeWebView.postMessage(c.toDataURL('image/png'));
                  </script></body></html>`,
                }}
                onMessage={(e: any) => {
                  exec('insertHTML', `<p><img src="${e.nativeEvent?.data}" /></p><p><br></p>`);
                  setSketchOpen(false);
                  triggerToast('Sketch inserted');
                }}
              />
            </View>
            <View style={[styles.rowBetween, { marginTop: 10 }]}>
              <TouchableOpacity onPress={() => sketchWebRef.current?.injectJavaScript('window.__clear(); true;')} style={[styles.smallChipBtn, { borderColor: theme.shellBorder }]}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: theme.textPrimary }}>Clear</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => sketchWebRef.current?.injectJavaScript('window.__export(); true;')} style={[styles.doneBtn, { backgroundColor: theme.accentBg }]}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#FFFFFF' }}>Insert</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Stats Modal */}
      <Modal visible={statsModalOpen} transparent animationType="fade" onRequestClose={() => setStatsModalOpen(false)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setStatsModalOpen(false)} style={styles.modalBackdrop}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={[styles.modalCard, { backgroundColor: theme.modalBg, borderColor: theme.shellBorder }]}>
            <View style={[styles.rowBetween, { marginBottom: 12 }]}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>Document Statistics</Text>
              <TouchableOpacity onPress={() => setStatsModalOpen(false)}><X size={16} color={theme.textPrimary} /></TouchableOpacity>
            </View>
            <View style={[styles.row, { gap: 8 }]}>
              <View style={[styles.statBox, { backgroundColor: theme.accentSoftBg }]}>
                <Text style={{ fontSize: 18, fontWeight: '700', color: theme.textPrimary }}>{docStats.words}</Text>
                <Text style={{ fontSize: 10, color: theme.textMuted }}>Words</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: theme.cardBg }]}>
                <Text style={{ fontSize: 18, fontWeight: '700', color: theme.textPrimary }}>{docStats.chars}</Text>
                <Text style={{ fontSize: 10, color: theme.textMuted }}>Chars</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: theme.accentSoftBg }]}>
                <Text style={{ fontSize: 18, fontWeight: '700', color: theme.textPrimary }}>{docStats.readMin}m</Text>
                <Text style={{ fontSize: 10, color: theme.textMuted }}>Read</Text>
              </View>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </KeyboardAvoidingView>
  );
}

function ToolBtn({ active, theme, onPress, children }: any) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.toolBtn, { backgroundColor: active ? theme.accentBg : theme.cardBg }]}
    >
      {children}
    </TouchableOpacity>
  );
}

// ============================================================================
// STYLES
// ============================================================================
const styles = StyleSheet.create({
  flex1: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  p4: { padding: 4 },
  p6: { padding: 6 },
  header: {
    height: 54,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -1,
    right: -1,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: '#F43F5E',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '700' },
  themeBtn: {
    height: 30,
    paddingHorizontal: 8,
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  countPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  smallChipBtn: {
    height: 28,
    paddingHorizontal: 8,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  smallCircleBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchInput: {
    marginTop: 10,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 12,
  },
  filterChip: {
    height: 28,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 48 },
  noteCard: { borderRadius: 16, padding: 14 },
  noteTagBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  lockedBanner: {
    marginTop: 8,
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderColor: 'rgba(245, 158, 11, 0.25)',
  },
  dueBadge: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardFooter: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 54,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  bulkBar: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    padding: 8,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 8,
  },
  bulkBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  toastWrap: { position: 'absolute', bottom: 84, left: 0, right: 0, alignItems: 'center' },
  toast: {
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  toastText: { color: '#FFFFFF', fontSize: 12, fontWeight: '500' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: { width: '100%', maxWidth: 330, borderRadius: 24, padding: 20, borderWidth: 1 },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(2, 6, 23, 0.55)', justifyContent: 'flex-end' },
  sheetCard: { width: '100%', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, borderTopWidth: 1 },
  iconBox: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  modalTitle: { fontSize: 16, fontWeight: '700', marginTop: 10 },
  modalSub: { fontSize: 12, marginTop: 2 },
  pinDisplay: {
    marginTop: 14,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 12,
  },
  keypad: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12, justifyContent: 'space-between' },
  keyBtn: { width: '31%', height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  keyText: { fontSize: 14, fontWeight: '600' },
  errorText: { fontSize: 12, fontWeight: '500', color: '#F43F5E', textAlign: 'center', marginTop: 8 },
  modalBtn: { flex: 1, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  inputLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
  pinInput: {
    marginTop: 4,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 10,
  },
  textInputSm: { height: 36, paddingHorizontal: 10, borderRadius: 12, borderWidth: 1, fontSize: 12 },
  addTagBtn: { height: 36, paddingHorizontal: 14, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tagPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 5 },
  modeToggle: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 4 },
  themeItem: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tplCard: { padding: 12, borderRadius: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  eqBtn: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  doneBtn: { height: 30, paddingHorizontal: 12, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  findBar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1 },
  findInput: { flex: 1, height: 30, paddingHorizontal: 8, borderRadius: 8, borderWidth: 1, fontSize: 12 },
  findBtn: { height: 30, paddingHorizontal: 10, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  metaPill: { height: 24, paddingHorizontal: 8, borderRadius: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
  tintDot: { width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  pulseCard: { marginTop: 12, padding: 10, borderRadius: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pulseIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  accBtn: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  logBtn: { height: 28, paddingHorizontal: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  checklistCard: { marginTop: 12, padding: 12, borderRadius: 16, borderWidth: 1 },
  linkPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 5 },
  tableActionBtn: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  tabPill: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  toolBtn: { width: 34, height: 34, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  sizeBtn: { height: 34, paddingHorizontal: 8, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  statBox: { flex: 1, padding: 10, borderRadius: 16, alignItems: 'center' },
});