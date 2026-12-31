import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Vibration,
  Alert,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import Svg, { Circle, Path, Line, Rect } from 'react-native-svg';
import {
  Check,
  Plus,
  Flame,
  Calendar as CalendarIcon,
  BarChart3,
  ListChecks,
  BookOpen,
  Sparkles,
  Play,
  Pause,
  RotateCcw,
  Trash2,
  Edit3,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  Palette,
  Sliders,
  ArrowLeft,
  Bell,
  AlarmClock,
  X,
  Search,
  Layers,
  CheckCircle2,
  TrendingUp,
  Droplets,
  Footprints,
  BookMarked,
  Dumbbell,
  Brain,
  Coffee,
  MoonStar,
  HeartPulse,
  Briefcase,
  Wallet,
  Sprout,
  Target,
  Undo2,
  Copy,
  Archive,
  Sunrise,
  Sunset,
  Smile,
  Zap,
  ShieldCheck,
  Music,
  Laptop,
  Award,
} from 'lucide-react-native';

// ---------------------------------------------------------------------------
// Storage & Date Helpers
// ---------------------------------------------------------------------------

const STORAGE_KEY = 'habit_hub_mobile_state_v3';

function toDateKey(dateObj: Date = new Date()): string {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function addDaysToKey(key: string, deltaDays: number): string {
  const dt = parseDateKey(key);
  dt.setDate(dt.getDate() + deltaDays);
  return toDateKey(dt);
}

function getCurrentTime24(dateObj: Date = new Date()): string {
  const hh = String(dateObj.getHours()).padStart(2, '0');
  const mm = String(dateObj.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatTimeDisplay(time24: string, use24h = false): string {
  if (!time24) return '';
  const [rawH, rawM] = time24.split(':').map(Number);
  if (Number.isNaN(rawH) || Number.isNaN(rawM)) return time24;
  if (use24h) {
    return `${String(rawH).padStart(2, '0')}:${String(rawM).padStart(2, '0')}`;
  }
  const period = rawH >= 12 ? 'PM' : 'AM';
  const hour12 = rawH % 12 === 0 ? 12 : rawH % 12;
  return `${String(hour12).padStart(2, '0')}:${String(rawM).padStart(2, '0')} ${period}`;
}

function formatRelativeTime(dateKey: string, time24: string, todayKey: string): string {
  if (!time24) return '';
  const [h, m] = time24.split(':').map(Number);
  const entryDate = parseDateKey(dateKey);
  entryDate.setHours(h || 0, m || 0, 0, 0);
  const diffSec = Math.floor((Date.now() - entryDate.getTime()) / 1000);

  if (dateKey === todayKey) {
    if (diffSec < 0) {
      const minsAhead = Math.max(1, Math.ceil(Math.abs(diffSec) / 60));
      if (minsAhead < 60) return `in ${minsAhead}m`;
      return `in ${Math.floor(minsAhead / 60)}h`;
    }
    if (diffSec < 45) return 'just now';
    const minsAgo = Math.floor(diffSec / 60);
    if (minsAgo < 1) return `${diffSec}s ago`;
    if (minsAgo < 60) return `${minsAgo}m ago`;
    const hrsAgo = Math.floor(minsAgo / 60);
    return `${hrsAgo}h ago`;
  }
  return dateKey;
}

function formatSecondsCompact(totalSeconds: number): string {
  const sec = Math.max(0, Math.round(Number(totalSeconds) || 0));
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  const remSec = sec % 60;
  if (remSec === 0) return `${mins}m`;
  return `${mins}m ${remSec}s`;
}

function formatHabitValue(habit: any, amount: number): string {
  const num = Number(amount) || 0;
  if (habit.trackingType === 'timer') {
    if (num > 0 && num < 1) {
      return formatSecondsCompact(num * 60);
    }
    const wholeMins = Math.floor(num);
    const remSec = Math.round((num - wholeMins) * 60);
    if (remSec > 0 && wholeMins < 120) {
      return wholeMins > 0 ? `${wholeMins}m ${remSec}s` : `${remSec}s`;
    }
    return `${Number(num.toFixed(1))}m`;
  }
  const formattedNum = Number.isInteger(num) ? num.toLocaleString() : Number(num.toFixed(2));
  return habit.unit ? `${formattedNum} ${habit.unit}` : `${formattedNum}`;
}

function formatTimerClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// ---------------------------------------------------------------------------
// Haptics Helper (React Native Vibration)
// ---------------------------------------------------------------------------

function triggerFeedback(settings: any, kind: 'tap' | 'complete' | 'alarm' = 'tap') {
  try {
    if (settings?.hapticsEnabled) {
      if (kind === 'complete') Vibration.vibrate([0, 25, 40, 25]);
      else if (kind === 'alarm') Vibration.vibrate([0, 120, 80, 120, 80, 140]);
      else Vibration.vibrate(12);
    }
  } catch {
    // Ignore vibration restrictions
  }
}

// ---------------------------------------------------------------------------
// Themes (Exact Same Color-Tinted Dark & Light Palette)
// ---------------------------------------------------------------------------

const THEME_ORDER = ['emerald', 'rose', 'indigo', 'amber', 'slate'] as const;

const THEMES: Record<string, any> = {
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    primary: '#10b981',
    darkShellBg: '#061a14',
    darkCardBg: '#0b261e',
    darkCardBorder: '#153b30',
    darkSubTileBg: '#0e3127',
    lightShellBg: '#f3fbf7',
    lightCardBg: '#ffffff',
    lightCardBorder: '#cdeadd',
    lightSubTileBg: '#e8f7f0',
  },
  rose: {
    id: 'rose',
    label: 'Rose',
    primary: '#f43f5e',
    darkShellBg: '#1c070d',
    darkCardBg: '#2b0b15',
    darkCardBorder: '#471323',
    darkSubTileBg: '#370e1b',
    lightShellBg: '#fdf5f7',
    lightCardBg: '#ffffff',
    lightCardBorder: '#f7d2dc',
    lightSubTileBg: '#fbe8ee',
  },
  indigo: {
    id: 'indigo',
    label: 'Indigo',
    primary: '#6366f1',
    darkShellBg: '#090b1e',
    darkCardBg: '#101433',
    darkCardBorder: '#1d2459',
    darkSubTileBg: '#151a42',
    lightShellBg: '#f5f6fe',
    lightCardBg: '#ffffff',
    lightCardBorder: '#d7dbfb',
    lightSubTileBg: '#e9ecfc',
  },
  amber: {
    id: 'amber',
    label: 'Amber',
    primary: '#f59e0b',
    darkShellBg: '#1b1105',
    darkCardBg: '#291a08',
    darkCardBorder: '#452c0e',
    darkSubTileBg: '#36220a',
    lightShellBg: '#fef9f0',
    lightCardBg: '#ffffff',
    lightCardBorder: '#f8e2b8',
    lightSubTileBg: '#fdf0d5',
  },
  slate: {
    id: 'slate',
    label: 'Slate',
    primary: '#0ea5e9',
    darkShellBg: '#07131d',
    darkCardBg: '#0d2030',
    darkCardBorder: '#18364f',
    darkSubTileBg: '#11293e',
    lightShellBg: '#f2f8fc',
    lightCardBg: '#ffffff',
    lightCardBorder: '#cce4f6',
    lightSubTileBg: '#e3f1fb',
  },
};

// ---------------------------------------------------------------------------
// Icons, Categories & Routine Packs
// ---------------------------------------------------------------------------

const ICON_MAP: Record<string, any> = {
  droplets: Droplets,
  footprints: Footprints,
  yoga: Sprout,
  book: BookMarked,
  dumbbell: Dumbbell,
  brain: Brain,
  coffee: Coffee,
  moon: MoonStar,
  heart: HeartPulse,
  briefcase: Briefcase,
  wallet: Wallet,
  target: Target,
  check: CheckCircle2,
  sunrise: Sunrise,
  sunset: Sunset,
  smile: Smile,
  zap: Zap,
  shield: ShieldCheck,
  music: Music,
  laptop: Laptop,
  award: Award,
};

function HabitIcon({ iconKey = 'target', size = 16, color = '#18181b' }: any) {
  const Comp = ICON_MAP[iconKey] || Target;
  return <Comp size={size} color={color} strokeWidth={2.2} />;
}

const CATEGORIES = [
  'Health',
  'Fitness',
  'Mindfulness',
  'Study',
  'Productivity',
  'Personal Growth',
  'Finance',
  'Lifestyle',
];

const ROUTINE_PACKS = [
  {
    id: 'morning-reset',
    title: 'Morning Reset',
    subtitle: 'Hydrate, stretch & focus early',
    habits: [
      {
        title: 'Drink Water',
        category: 'Health',
        routine: 'morning',
        icon: 'droplets',
        trackingType: 'counter',
        targetValue: 10,
        unit: 'glasses',
        quickIncrements: [1, 2],
        reminderMode: 'off',
        reminderTimes: [],
      },
      {
        title: 'Morning Yoga',
        category: 'Mindfulness',
        routine: 'morning',
        icon: 'yoga',
        trackingType: 'timer',
        targetValue: 10,
        unit: 'mins',
        quickIncrements: [5, 10],
        reminderMode: 'off',
        reminderTimes: [],
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Initial Offline Data Seed
// ---------------------------------------------------------------------------

function createInitialData(todayKey: string) {
  const starterHabits = ROUTINE_PACKS[0].habits.map((item, idx) => ({
    ...item,
    id: `starter-morning-${idx + 1}`,
    isStarterPackHabit: true,
    scheduleType: 'daily',
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    intervalDays: 1,
    startDate: todayKey,
    status: 'active',
    notes: ROUTINE_PACKS[0].subtitle,
    subSteps: [] as string[],
  }));

  return {
    habits: starterHabits,
    logs: {} as Record<string, Record<string, any[]>>,
    restDays: {} as Record<string, Record<string, boolean>>,
    checkedSubSteps: {} as Record<string, Record<string, number[]>>,
    journals: {} as Record<string, { mood: string; reflection: string; updatedAt: string }>,
    settings: {
      darkMode: false,
      themeId: 'emerald',
      notificationsEnabled: true,
      soundEnabled: true,
      hapticsEnabled: true,
      use24h: false,
    },
  };
}

// ---------------------------------------------------------------------------
// Habit Calculation Helpers
// ---------------------------------------------------------------------------

function isHabitScheduledOnDate(habit: any, dateKey: string): boolean {
  if (!habit || habit.status === 'archived') return false;
  if (habit.startDate && dateKey < habit.startDate) return false;

  const dt = parseDateKey(dateKey);
  const dayOfWeek = dt.getDay();

  if (habit.scheduleType === 'weekdays') {
    return Array.isArray(habit.weekdays) && habit.weekdays.includes(dayOfWeek);
  }
  if (habit.scheduleType === 'interval') {
    const step = Math.max(1, Number(habit.intervalDays) || 2);
    const startDt = parseDateKey(habit.startDate || dateKey);
    const diffDays = Math.floor((dt.getTime() - startDt.getTime()) / 86400000);
    return diffDays >= 0 && diffDays % step === 0;
  }
  return true;
}

function getHabitDayAmount(logs: any, dateKey: string, habitId: string): number {
  const entries = logs?.[dateKey]?.[habitId] || [];
  return entries.reduce((sum: number, item: any) => sum + (Number(item.amount) || 0), 0);
}

function getHabitDayCompletionRatio(habit: any, logs: any, dateKey: string): number {
  const target = Math.max(0.01, Number(habit.targetValue) || 1);
  if (habit.trackingType === 'checkmark') {
    const amt = getHabitDayAmount(logs, dateKey, habit.id);
    return amt >= 1 ? 1 : 0;
  }
  const amt = getHabitDayAmount(logs, dateKey, habit.id);
  return Math.min(1, amt / target);
}

function computeHabitStreak(habit: any, logs: any, restDays: any, todayKey: string) {
  let longestStreak = 0;
  let running = 0;

  for (let offset = -90; offset <= 0; offset += 1) {
    const k = addDaysToKey(todayKey, offset);
    if (!isHabitScheduledOnDate(habit, k)) continue;
    const ratio = getHabitDayCompletionRatio(habit, logs, k);
    const isRest = Boolean(restDays?.[k]?.[habit.id]);

    if (ratio >= 1) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else if (isRest) {
      // Rest day freezes streak
    } else {
      running = 0;
    }
  }

  let streak = 0;
  for (let offset = 0; offset >= -90; offset -= 1) {
    const k = addDaysToKey(todayKey, offset);
    if (!isHabitScheduledOnDate(habit, k)) continue;
    const ratio = getHabitDayCompletionRatio(habit, logs, k);
    const isRest = Boolean(restDays?.[k]?.[habit.id]);

    if (ratio >= 1) {
      streak += 1;
    } else if (isRest || offset === 0) {
      continue;
    } else {
      break;
    }
  }

  const currentStreak = streak;
  if (currentStreak > longestStreak) longestStreak = currentStreak;
  return { currentStreak, longestStreak };
}

// ---------------------------------------------------------------------------
// Main App Component (React Native)
// ---------------------------------------------------------------------------

export default function App() {
  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const [, setClockTick] = useState(0);
  const [hydrated, setHydrated] = useState(false);

  const [appData, setAppData] = useState(() => createInitialData(todayKey));

  // Hydrate from AsyncStorage
  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && Array.isArray(parsed.habits)) {
            const fresh = createInitialData(todayKey);
            setAppData({
              ...fresh,
              ...parsed,
              settings: { ...fresh.settings, ...(parsed.settings || {}) },
            });
          }
        }
      } catch {
        // Fallback to seed data
      } finally {
        setHydrated(true);
      }
    })();
  }, [todayKey]);

  // Persist to AsyncStorage
  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(appData)).catch(() => {});
  }, [appData, hydrated]);

  // Refresh relative timestamps every 30s
  useEffect(() => {
    const timer = setInterval(() => setClockTick((t) => t + 1), 30000);
    return () => clearInterval(timer);
  }, []);

  // Navigation & Modals
  const [activeTab, setActiveTab] = useState<'today' | 'habits' | 'calendar' | 'insights'>('today');
  const [subScreen, setSubScreen] = useState<null | 'journal' | 'packs' | 'settings' | 'details'>(null);
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(null);
  const [habitFormState, setHabitFormState] = useState<{ open: boolean; editingHabit: any }>({
    open: false,
    editingHabit: null,
  });
  const [customLogModal, setCustomLogModal] = useState<{
    open: boolean;
    habitId: string | null;
    editingEntry: any;
  }>({
    open: false,
    habitId: null,
    editingEntry: null,
  });
  const [timerModalHabitId, setTimerModalHabitId] = useState<string | null>(null);
  const [undoSnapshot, setUndoSnapshot] = useState<{ label: string; prevLogs: any } | null>(null);
  const [toastMsg, setToastMsg] = useState('');
  const [activeAlarm, setActiveAlarm] = useState<any>(null);
  const firedAlertKeysRef = useRef<Set<string>>(new Set());

  const showToast = (msg: string) => setToastMsg(msg);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(''), 2600);
    return () => clearTimeout(t);
  }, [toastMsg]);

  // On-time Notification / Alarm watcher
  useEffect(() => {
    if (!appData.settings?.notificationsEnabled) return;
    const checkAlerts = () => {
      const nowTime = getCurrentTime24(new Date());
      const activeHabits = appData.habits.filter(
        (h: any) => h.status === 'active' && isHabitScheduledOnDate(h, todayKey)
      );
      for (const h of activeHabits) {
        if (!h.reminderMode || h.reminderMode === 'off') continue;
        for (const rt of h.reminderTimes || []) {
          const alertKey = `${todayKey}:${h.id}:${rt}`;
          if (rt === nowTime && !firedAlertKeysRef.current.has(alertKey)) {
            firedAlertKeysRef.current.add(alertKey);
            triggerFeedback(appData.settings, h.reminderMode === 'alarm' ? 'alarm' : 'complete');
            if (h.reminderMode === 'alarm') {
              setActiveAlarm({ habit: h, time24: rt, mode: 'alarm' });
            } else {
              showToast(`On time: ${h.title}`);
            }
          }
        }
      }
    };
    checkAlerts();
    const interval = setInterval(checkAlerts, 15000);
    return () => clearInterval(interval);
  }, [appData.habits, appData.settings, todayKey]);

  const accent = THEMES[appData.settings?.themeId] || THEMES.emerald;
  const isDark = Boolean(appData.settings?.darkMode);

  const colors = {
    shellBg: isDark ? accent.darkShellBg : accent.lightShellBg,
    cardBg: isDark ? accent.darkCardBg : accent.lightCardBg,
    cardBorder: isDark ? accent.darkCardBorder : accent.lightCardBorder,
    subTileBg: isDark ? accent.darkSubTileBg : accent.lightSubTileBg,
    text: isDark ? '#f4f4f5' : '#18181b',
    muted: isDark ? 'rgba(244,244,245,0.65)' : 'rgba(24,24,27,0.65)',
    primary: accent.primary,
    borderSubtle: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
  };

  const updateSettings = (patch: any) => {
    triggerFeedback(appData.settings, 'tap');
    setAppData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const cycleTheme = () => {
    const idx = THEME_ORDER.indexOf(accent.id);
    const nextId = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    updateSettings({ themeId: nextId });
    showToast(`Theme: ${THEMES[nextId].label}`);
  };

  // Today-only log mutations
  const addHabitLogEntry = (habit: any, amount: number, time24 = getCurrentTime24(), note = '') => {
    const num = Number(amount);
    if (!habit || Number.isNaN(num) || num <= 0) return;
    const safeTime = time24 || getCurrentTime24();
    const prevLogs = appData.logs;

    setAppData((prev) => {
      const dayMap = prev.logs[todayKey] || {};
      const existing = dayMap[habit.id] || [];
      const newEntry = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        amount: num,
        time: safeTime,
        note: (note || '').trim(),
      };
      return {
        ...prev,
        logs: {
          ...prev.logs,
          [todayKey]: {
            ...dayMap,
            [habit.id]: [...existing, newEntry],
          },
        },
      };
    });

    setUndoSnapshot({
      label: `${habit.title} (+${formatHabitValue(habit, num)})`,
      prevLogs,
    });
    triggerFeedback(appData.settings, 'complete');
    showToast(`Logged +${formatHabitValue(habit, num)}`);
  };

  const updateHabitLogEntry = (
    habitId: string,
    entryId: string,
    amount: number,
    time24: string,
    note: string
  ) => {
    const num = Number(amount);
    if (!habitId || !entryId || Number.isNaN(num) || num <= 0) return;
    setAppData((prev) => {
      const dayMap = prev.logs[todayKey] || {};
      const existing = dayMap[habitId] || [];
      return {
        ...prev,
        logs: {
          ...prev.logs,
          [todayKey]: {
            ...dayMap,
            [habitId]: existing.map((item: any) =>
              item.id === entryId
                ? { ...item, amount: num, time: time24 || item.time, note: (note || '').trim() }
                : item
            ),
          },
        },
      };
    });
    triggerFeedback(appData.settings, 'tap');
    showToast('Updated entry');
  };

  const deleteHabitLogEntry = (habitId: string, entryId: string) => {
    setAppData((prev) => {
      const dayMap = prev.logs[todayKey] || {};
      const existing = dayMap[habitId] || [];
      return {
        ...prev,
        logs: {
          ...prev.logs,
          [todayKey]: {
            ...dayMap,
            [habitId]: existing.filter((item: any) => item.id !== entryId),
          },
        },
      };
    });
    triggerFeedback(appData.settings, 'tap');
    showToast('Removed entry');
  };

  const handleUndoLastLog = () => {
    if (!undoSnapshot) return;
    setAppData((prev) => ({ ...prev, logs: undoSnapshot.prevLogs }));
    setUndoSnapshot(null);
    triggerFeedback(appData.settings, 'tap');
    showToast('Undid last log');
  };

  const handleToggleCheckmark = (habit: any) => {
    const currentAmt = getHabitDayAmount(appData.logs, todayKey, habit.id);
    if (currentAmt >= 1) {
      setAppData((prev) => {
        const dayMap = { ...(prev.logs[todayKey] || {}) };
        delete dayMap[habit.id];
        return { ...prev, logs: { ...prev.logs, [todayKey]: dayMap } };
      });
      triggerFeedback(appData.settings, 'tap');
      showToast(`Unchecked ${habit.title}`);
    } else {
      addHabitLogEntry(habit, 1, getCurrentTime24(), '');
    }
  };

  const handleSaveHabit = (formPayload: any, editingId: string | null = null) => {
    if (editingId) {
      setAppData((prev) => ({
        ...prev,
        habits: prev.habits.map((h: any) => (h.id === editingId ? { ...h, ...formPayload } : h)),
      }));
      showToast('Habit updated');
    } else {
      const newHabit = {
        ...formPayload,
        id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        startDate: todayKey,
        status: 'active',
        subSteps: [],
        notes: '',
      };
      setAppData((prev) => {
        const remainingHabits = prev.habits.filter((h: any) => !h.isStarterPackHabit);
        return { ...prev, habits: [newHabit, ...remainingHabits] };
      });
      showToast('Habit added');
    }
    setHabitFormState({ open: false, editingHabit: null });
    triggerFeedback(appData.settings, 'complete');
  };

  const handleAddPackHabits = (pack: any) => {
    const created = pack.habits.map((item: any, idx: number) => ({
      ...item,
      id: `h-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      scheduleType: 'daily',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      intervalDays: 1,
      startDate: todayKey,
      status: 'active',
      notes: pack.subtitle,
      subSteps: [],
    }));
    setAppData((prev) => ({ ...prev, habits: [...created, ...prev.habits] }));
    triggerFeedback(appData.settings, 'complete');
    showToast(`Added ${pack.title}`);
    setSubScreen(null);
    setActiveTab('today');
  };

  const handleDeleteHabit = (habitId: string) => {
    setAppData((prev) => ({
      ...prev,
      habits: prev.habits.filter((h: any) => h.id !== habitId),
    }));
    if (selectedHabitId === habitId) {
      setSelectedHabitId(null);
      setSubScreen(null);
    }
    triggerFeedback(appData.settings, 'tap');
    showToast('Habit deleted');
  };

  const handleDuplicateHabit = (habit: any) => {
    const copy = {
      ...habit,
      id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: `${habit.title} (Copy)`,
      startDate: todayKey,
      status: 'active',
    };
    setAppData((prev) => ({ ...prev, habits: [copy, ...prev.habits] }));
    triggerFeedback(appData.settings, 'tap');
    showToast('Habit duplicated');
  };

  const handleToggleHabitStatus = (habitId: string, nextStatus: string) => {
    setAppData((prev) => ({
      ...prev,
      habits: prev.habits.map((h: any) => (h.id === habitId ? { ...h, status: nextStatus } : h)),
    }));
    triggerFeedback(appData.settings, 'tap');
    showToast(
      nextStatus === 'paused'
        ? 'Habit paused'
        : nextStatus === 'archived'
        ? 'Habit archived'
        : 'Habit active'
    );
  };

  const handleToggleRestDayToday = (habitId: string) => {
    setAppData((prev) => {
      const dayRest = { ...(prev.restDays[todayKey] || {}) };
      if (dayRest[habitId]) delete dayRest[habitId];
      else dayRest[habitId] = true;
      return { ...prev, restDays: { ...prev.restDays, [todayKey]: dayRest } };
    });
    triggerFeedback(appData.settings, 'tap');
    showToast('Updated today rest day');
  };

  const handleToggleSubStep = (habitId: string, stepIdx: number) => {
    setAppData((prev) => {
      const daySteps = { ...(prev.checkedSubSteps[todayKey] || {}) };
      const currentList = daySteps[habitId] || [];
      const exists = currentList.includes(stepIdx);
      daySteps[habitId] = exists
        ? currentList.filter((i: number) => i !== stepIdx)
        : [...currentList, stepIdx];
      return { ...prev, checkedSubSteps: { ...prev.checkedSubSteps, [todayKey]: daySteps } };
    });
    triggerFeedback(appData.settings, 'tap');
  };

  const handleAddSubStep = (habitId: string, text: string) => {
    const clean = (text || '').trim();
    if (!clean) return;
    setAppData((prev) => ({
      ...prev,
      habits: prev.habits.map((h: any) =>
        h.id === habitId ? { ...h, subSteps: [...(h.subSteps || []), clean] } : h
      ),
    }));
    showToast('Added sub-step');
  };

  const handleSnoozeAlarm = (mins: number) => {
    if (!activeAlarm) return;
    const snoozeDt = new Date(Date.now() + mins * 60000);
    const snoozeTime = getCurrentTime24(snoozeDt);
    const targetHabitId = activeAlarm.habit.id;
    setAppData((prev) => ({
      ...prev,
      habits: prev.habits.map((h: any) => {
        if (h.id !== targetHabitId) return h;
        const existing = h.reminderTimes || [];
        return {
          ...h,
          reminderTimes: existing.includes(snoozeTime) ? existing : [...existing, snoozeTime],
        };
      }),
    }));
    setActiveAlarm(null);
    showToast(`Snoozed for ${mins}m (${formatTimeDisplay(snoozeTime, appData.settings.use24h)})`);
  };

  const handleResetAll = () => {
    const fresh = createInitialData(todayKey);
    setAppData(fresh);
    setSubScreen(null);
    setActiveTab('today');
    showToast('Cleared all data');
  };

  const openHabitDetails = (habitId: string) => {
    setSelectedHabitId(habitId);
    setSubScreen('details');
  };

  const handleTopBack = () => {
    if (subScreen) setSubScreen(null);
    else if (activeTab !== 'today') setActiveTab('today');
    else if (router.canGoBack()) router.back();
  };

  const selectedHabit = useMemo(
    () => appData.habits.find((h: any) => h.id === selectedHabitId) || null,
    [appData.habits, selectedHabitId]
  );

  const timerHabit = useMemo(
    () => appData.habits.find((h: any) => h.id === timerModalHabitId) || null,
    [appData.habits, timerModalHabitId]
  );

  const customLogHabit = useMemo(
    () => appData.habits.find((h: any) => h.id === customLogModal.habitId) || null,
    [appData.habits, customLogModal.habitId]
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.shellBg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Unified Header ("Habit Hub") */}
      <View
        style={[
          styles.header,
          {
            borderBottomColor: colors.cardBorder,
            backgroundColor: isDark ? 'rgba(6, 26, 20, 0.92)' : 'rgba(255, 255, 255, 0.92)',
          },
        ]}
      >
        <TouchableOpacity
          onPress={handleTopBack}
          style={[styles.headerIconBtn, { backgroundColor: colors.subTileBg, borderColor: colors.borderSubtle }]}
          activeOpacity={0.75}
        >
          <ArrowLeft size={16} color={colors.text} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            setSubScreen(null);
            setActiveTab('today');
          }}
          style={styles.brandRow}
          activeOpacity={0.8}
        >
          <View style={[styles.brandDot, { backgroundColor: colors.primary }]} />
          <Text style={[styles.brandTitle, { color: colors.text }]}>Habit Hub</Text>
        </TouchableOpacity>

        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={() => updateSettings({ soundEnabled: !appData.settings.soundEnabled })}
            style={[styles.headerSmallBtn, { backgroundColor: colors.subTileBg, borderColor: colors.borderSubtle }]}
            activeOpacity={0.75}
          >
            {appData.settings.soundEnabled ? (
              <Volume2 size={14} color={colors.text} />
            ) : (
              <VolumeX size={14} color={colors.text} />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={cycleTheme}
            style={[styles.headerSmallBtn, { backgroundColor: colors.subTileBg, borderColor: colors.borderSubtle }]}
            activeOpacity={0.75}
          >
            <Palette size={14} color={colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => updateSettings({ darkMode: !isDark })}
            style={[styles.headerSmallBtn, { backgroundColor: colors.subTileBg, borderColor: colors.borderSubtle }]}
            activeOpacity={0.75}
          >
            {isDark ? <Sun size={14} color={colors.text} /> : <Moon size={14} color={colors.text} />}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setSubScreen(subScreen === 'settings' ? null : 'settings')}
            style={[styles.headerSmallBtn, { backgroundColor: colors.subTileBg, borderColor: colors.borderSubtle }]}
            activeOpacity={0.75}
          >
            <Sliders size={14} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Toast & Undo Strip */}
      {(toastMsg || undoSnapshot) ? (
        <View style={styles.toastRow}>
          {toastMsg ? (
            <View style={[styles.toastPill, { backgroundColor: colors.primary }]}>
              <Text style={styles.toastText} numberOfLines={1}>
                {toastMsg}
              </Text>
            </View>
          ) : <View />}
          {undoSnapshot ? (
            <TouchableOpacity
              onPress={handleUndoLastLog}
              style={[styles.undoBtn, { backgroundColor: colors.subTileBg, borderColor: colors.borderSubtle }]}
              activeOpacity={0.75}
            >
              <Undo2 size={12} color={colors.text} />
              <Text style={[styles.undoText, { color: colors.text }]}>Undo</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {/* Main Scrollable Screen Body */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {subScreen === 'settings' ? (
          <SettingsScreen
            appData={appData}
            accent={accent}
            colors={colors}
            isDark={isDark}
            onUpdateSettings={updateSettings}
            onOpenJournal={() => setSubScreen('journal')}
            onOpenPacks={() => setSubScreen('packs')}
            onResetAll={handleResetAll}
          />
        ) : subScreen === 'journal' ? (
          <JournalScreen
            appData={appData}
            todayKey={todayKey}
            colors={colors}
            onSaveJournal={(mood: string, reflection: string) => {
              setAppData((prev) => ({
                ...prev,
                journals: {
                  ...prev.journals,
                  [todayKey]: { mood, reflection, updatedAt: getCurrentTime24() },
                },
              }));
              triggerFeedback(appData.settings, 'complete');
              showToast('Saved today journal');
            }}
          />
        ) : subScreen === 'packs' ? (
          <RoutinePacksScreen colors={colors} onApplyPack={handleAddPackHabits} />
        ) : subScreen === 'details' && selectedHabit ? (
          <HabitDetailsScreen
            habit={selectedHabit}
            appData={appData}
            todayKey={todayKey}
            colors={colors}
            isDark={isDark}
            onEditHabit={() => setHabitFormState({ open: true, editingHabit: selectedHabit })}
            onDeleteHabit={() => handleDeleteHabit(selectedHabit.id)}
            onDuplicateHabit={() => handleDuplicateHabit(selectedHabit)}
            onToggleStatus={(nextSt: string) => handleToggleHabitStatus(selectedHabit.id, nextSt)}
            onToggleRestToday={() => handleToggleRestDayToday(selectedHabit.id)}
            onQuickIncrement={(amt: number) =>
              addHabitLogEntry(selectedHabit, amt, getCurrentTime24(), '')
            }
            onOpenCustomLog={(entry = null) =>
              setCustomLogModal({ open: true, habitId: selectedHabit.id, editingEntry: entry })
            }
            onDeleteEntry={(entryId: string) => deleteHabitLogEntry(selectedHabit.id, entryId)}
            onOpenTimer={() => setTimerModalHabitId(selectedHabit.id)}
            onToggleSubStep={(idx: number) => handleToggleSubStep(selectedHabit.id, idx)}
            onAddSubStep={(txt: string) => handleAddSubStep(selectedHabit.id, txt)}
            onUpdateNotes={(txt: string) =>
              setAppData((prev) => ({
                ...prev,
                habits: prev.habits.map((h: any) =>
                  h.id === selectedHabit.id ? { ...h, notes: txt } : h
                ),
              }))
            }
          />
        ) : activeTab === 'today' ? (
          <TodayDashboardScreen
            appData={appData}
            todayKey={todayKey}
            colors={colors}
            isDark={isDark}
            onOpenCreateHabit={() => setHabitFormState({ open: true, editingHabit: null })}
            onOpenPacks={() => setSubScreen('packs')}
            onOpenJournal={() => setSubScreen('journal')}
            onOpenHabitDetails={openHabitDetails}
            onQuickIncrement={(habit: any, amt: number) =>
              addHabitLogEntry(habit, amt, getCurrentTime24(), '')
            }
            onToggleCheckmark={handleToggleCheckmark}
            onOpenCustomLog={(habit: any, entry = null) =>
              setCustomLogModal({ open: true, habitId: habit.id, editingEntry: entry })
            }
            onDeleteEntry={deleteHabitLogEntry}
            onOpenTimer={(habit: any) => setTimerModalHabitId(habit.id)}
          />
        ) : activeTab === 'habits' ? (
          <AllHabitsScreen
            appData={appData}
            todayKey={todayKey}
            colors={colors}
            onOpenCreateHabit={() => setHabitFormState({ open: true, editingHabit: null })}
            onOpenHabitDetails={openHabitDetails}
            onEditHabit={(h: any) => setHabitFormState({ open: true, editingHabit: h })}
            onDuplicateHabit={handleDuplicateHabit}
            onToggleStatus={handleToggleHabitStatus}
            onDeleteHabit={handleDeleteHabit}
          />
        ) : activeTab === 'calendar' ? (
          <CalendarScreen
            appData={appData}
            todayKey={todayKey}
            colors={colors}
            isDark={isDark}
            onOpenHabitDetails={openHabitDetails}
          />
        ) : (
          <InsightsScreen
            appData={appData}
            todayKey={todayKey}
            colors={colors}
            isDark={isDark}
            onOpenHabitDetails={openHabitDetails}
          />
        )}
      </ScrollView>

      {/* Floating Add Button on Today Tab */}
      {!subScreen && activeTab === 'today' ? (
        <TouchableOpacity
          onPress={() => setHabitFormState({ open: true, editingHabit: null })}
          style={[styles.fab, { backgroundColor: colors.primary }]}
          activeOpacity={0.85}
        >
          <Plus size={22} color="#ffffff" strokeWidth={2.5} />
        </TouchableOpacity>
      ) : null}

      {/* Bottom 4-Tab Navigation Bar */}
      <View
        style={[
          styles.bottomNav,
          { backgroundColor: colors.cardBg, borderTopColor: colors.cardBorder },
        ]}
      >
        {[
          { id: 'today', label: 'Today', Icon: CheckCircle2 },
          { id: 'habits', label: 'Habits', Icon: ListChecks },
          { id: 'calendar', label: 'Calendar', Icon: CalendarIcon },
          { id: 'insights', label: 'Insights', Icon: BarChart3 },
        ].map(({ id, label, Icon }) => {
          const active = !subScreen && activeTab === id;
          return (
            <TouchableOpacity
              key={id}
              onPress={() => {
                setSubScreen(null);
                setActiveTab(id as any);
                triggerFeedback(appData.settings, 'tap');
              }}
              style={[styles.navItem, active && { backgroundColor: colors.subTileBg }]}
              activeOpacity={0.8}
            >
              <Icon size={18} color={active ? colors.primary : colors.muted} />
              <Text
                style={[
                  styles.navLabel,
                  { color: active ? colors.primary : colors.muted, fontWeight: active ? '700' : '500' },
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Add / Edit Habit Modal */}
      {habitFormState.open && (
        <HabitFormModal
          editingHabit={habitFormState.editingHabit}
          todayKey={todayKey}
          colors={colors}
          onClose={() => setHabitFormState({ open: false, editingHabit: null })}
          onSave={(payload: any) =>
            handleSaveHabit(payload, habitFormState.editingHabit?.id || null)
          }
        />
      )}

      {/* Custom / Edit Log Modal */}
      {customLogModal.open && customLogHabit && (
        <CustomLogEntryModal
          habit={customLogHabit}
          todayKey={todayKey}
          editingEntry={customLogModal.editingEntry}
          colors={colors}
          onClose={() => setCustomLogModal({ open: false, habitId: null, editingEntry: null })}
          onSubmit={({ amount, time24, note }: any) => {
            if (customLogModal.editingEntry) {
              updateHabitLogEntry(
                customLogHabit.id,
                customLogModal.editingEntry.id,
                amount,
                time24,
                note
              );
            } else {
              addHabitLogEntry(customLogHabit, amount, time24, note);
            }
            setCustomLogModal({ open: false, habitId: null, editingEntry: null });
          }}
        />
      )}

      {/* Live Session Timer Modal */}
      {timerModalHabitId && timerHabit && (
        <LiveHabitTimerModal
          habit={timerHabit}
          colors={colors}
          onClose={(elapsedSeconds: number) => {
            setTimerModalHabitId(null);
            if (elapsedSeconds > 0) {
              const minsDecimal = Number((elapsedSeconds / 60).toFixed(4));
              addHabitLogEntry(
                timerHabit,
                minsDecimal,
                getCurrentTime24(),
                `${formatSecondsCompact(elapsedSeconds)} timer`
              );
            }
          }}
        />
      )}

      {/* Alarm Ringing Modal */}
      <Modal visible={Boolean(activeAlarm)} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.dialogCard, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
            <View style={[styles.alarmBadge, { backgroundColor: colors.primary }]}>
              <AlarmClock size={22} color="#ffffff" />
            </View>
            <Text style={[styles.alarmMeta, { color: colors.muted }]}>
              HABIT ALARM • {activeAlarm ? formatTimeDisplay(activeAlarm.time24, appData.settings.use24h) : ''}
            </Text>
            <Text style={[styles.alarmTitle, { color: colors.text }]}>
              {activeAlarm?.habit?.title}
            </Text>
            <View style={styles.rowGap8}>
              {[5, 10, 15].map((m) => (
                <TouchableOpacity
                  key={m}
                  onPress={() => handleSnoozeAlarm(m)}
                  style={[styles.snoozeBtn, { backgroundColor: colors.subTileBg }]}
                >
                  <Text style={[styles.snoozeText, { color: colors.text }]}>+{m}m</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.rowGap8}>
              <TouchableOpacity
                onPress={() => {
                  const h = activeAlarm.habit;
                  setActiveAlarm(null);
                  if (h.trackingType === 'timer') setTimerModalHabitId(h.id);
                  else addHabitLogEntry(h, h.quickIncrements?.[0] || 1, getCurrentTime24(), '');
                }}
                style={[styles.primaryBtn, { flex: 1, backgroundColor: colors.primary }]}
              >
                <Text style={styles.primaryBtnText}>Start / Log</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setActiveAlarm(null)}
                style={[styles.secondaryBtn, { backgroundColor: colors.subTileBg }]}
              >
                <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Dismiss</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------------------
// 1. Today Dashboard Screen
// ---------------------------------------------------------------------------

function TodayDashboardScreen({
  appData,
  todayKey,
  colors,
  isDark,
  onOpenCreateHabit,
  onOpenPacks,
  onOpenJournal,
  onOpenHabitDetails,
  onQuickIncrement,
  onToggleCheckmark,
  onOpenCustomLog,
  onDeleteEntry,
  onOpenTimer,
}: any) {
  const [routineFilter, setRoutineFilter] = useState('all');
  const [expandedHabitId, setExpandedHabitId] = useState<string | null>(null);
  const [showAddMenu, setShowAddMenu] = useState(false);

  const scheduledToday = useMemo(
    () => appData.habits.filter((h: any) => h.status === 'active' && isHabitScheduledOnDate(h, todayKey)),
    [appData.habits, todayKey]
  );

  const visibleHabits = useMemo(() => {
    if (routineFilter === 'all') return scheduledToday;
    return scheduledToday.filter((h: any) => h.routine === routineFilter);
  }, [scheduledToday, routineFilter]);

  const completedCount = useMemo(
    () =>
      scheduledToday.filter((h: any) => getHabitDayCompletionRatio(h, appData.logs, todayKey) >= 1)
        .length,
    [scheduledToday, appData.logs, todayKey]
  );

  const completionPct = scheduledToday.length
    ? Math.round((completedCount / scheduledToday.length) * 100)
    : 0;

  const last7Days = useMemo(() => {
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return Array.from({ length: 7 }, (_, idx) => {
      const k = addDaysToKey(todayKey, idx - 6);
      const dt = parseDateKey(k);
      const due = appData.habits.filter((h: any) => h.status === 'active' && isHabitScheduledOnDate(h, k));
      const done = due.filter((h: any) => getHabitDayCompletionRatio(h, appData.logs, k) >= 1).length;
      const pct = due.length ? Math.round((done / due.length) * 100) : 0;
      return { key: k, label: dayNames[dt.getDay()], pct, isToday: k === todayKey };
    });
  }, [appData.habits, appData.logs, todayKey]);

  const upcomingAlerts = useMemo(() => {
    const nowTime = getCurrentTime24();
    const list: any[] = [];
    for (const h of scheduledToday) {
      if (!h.reminderMode || h.reminderMode === 'off') continue;
      for (const rt of h.reminderTimes || []) {
        list.push({ id: `${h.id}-${rt}`, habit: h, time24: rt, mode: h.reminderMode, isPast: rt < nowTime });
      }
    }
    return list.sort((a, b) => a.time24.localeCompare(b.time24)).slice(0, 3);
  }, [scheduledToday]);

  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (completionPct / 100) * ringCircumference;

  return (
    <View style={styles.sectionGap}>
      {/* Daily Progress Summary Card */}
      <View style={[styles.card, styles.rowBetween, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <View style={{ flex: 1, marginRight: 12 }}>
          <Text style={[styles.smallMuted, { color: colors.muted }]}>
            {parseDateKey(todayKey).toLocaleDateString(undefined, {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
            })}
          </Text>
          <Text style={[styles.h2, { color: colors.text, marginTop: 2 }]}>
            {completedCount} of {scheduledToday.length} completed
          </Text>
          <View style={[styles.rowCenter, { marginTop: 8, gap: 8 }]}>
            <TouchableOpacity
              onPress={onOpenJournal}
              style={[styles.pillChip, { backgroundColor: colors.subTileBg }]}
            >
              <BookOpen size={12} color={colors.primary} />
              <Text style={[styles.pillChipText, { color: colors.text }]}>Journal</Text>
            </TouchableOpacity>
            {appData.journals?.[todayKey]?.mood ? (
              <Text style={[styles.smallMuted, { color: colors.muted }]}>
                Mood: {appData.journals[todayKey].mood}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.ringWrap}>
          <Svg width={64} height={64} style={{ transform: [{ rotate: '-90deg' }] }}>
            <Circle
              cx={32}
              cy={32}
              r={ringRadius}
              fill="none"
              stroke={colors.borderSubtle}
              strokeWidth={5}
            />
            <Circle
              cx={32}
              cy={32}
              r={ringRadius}
              fill="none"
              stroke={colors.primary}
              strokeWidth={5}
              strokeLinecap="round"
              strokeDasharray={`${ringCircumference} ${ringCircumference}`}
              strokeDashoffset={ringOffset}
            />
          </Svg>
          <Text style={[styles.ringText, { color: colors.text }]}>{completionPct}%</Text>
        </View>
      </View>

      {/* 7-Day Consistency Strip */}
      <View style={[styles.card, { padding: 10, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <View style={styles.grid7}>
          {last7Days.map((d) => (
            <View
              key={d.key}
              style={[
                styles.dayCol,
                d.isToday && { backgroundColor: colors.subTileBg, borderWidth: 1, borderColor: colors.primary },
              ]}
            >
              <Text style={[styles.tinyLabel, { color: colors.muted }]}>{d.label}</Text>
              <View
                style={[
                  styles.dayCircle,
                  d.pct === 100 && { backgroundColor: colors.primary },
                ]}
              >
                {d.pct === 100 ? (
                  <Check size={12} color="#ffffff" strokeWidth={2.5} />
                ) : (
                  <Text style={[styles.tinyBold, { color: d.pct > 0 ? colors.text : colors.muted }]}>
                    {d.pct}%
                  </Text>
                )}
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Routine Filter & '+' Menu */}
      <View style={[styles.rowBetween, { zIndex: 10 }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {[
            { id: 'all', label: 'All' },
            { id: 'morning', label: 'Morning' },
            { id: 'afternoon', label: 'Afternoon' },
            { id: 'evening', label: 'Evening' },
          ].map((tab) => {
            const active = routineFilter === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setRoutineFilter(tab.id)}
                style={[
                  styles.filterPill,
                  { backgroundColor: active ? colors.primary : colors.subTileBg },
                ]}
              >
                <Text style={[styles.filterPillText, { color: active ? '#ffffff' : colors.text }]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <TouchableOpacity
          onPress={() => setShowAddMenu((prev) => !prev)}
          style={[styles.smallAddBtn, { backgroundColor: colors.primary }]}
        >
          <Plus size={16} color="#ffffff" strokeWidth={2.5} />
        </TouchableOpacity>

        {showAddMenu && (
          <View
            style={[
              styles.dropdownMenu,
              { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
            ]}
          >
            <TouchableOpacity
              onPress={() => {
                setShowAddMenu(false);
                onOpenCreateHabit();
              }}
              style={styles.dropdownItem}
            >
              <Plus size={14} color={colors.primary} />
              <Text style={[styles.dropdownText, { color: colors.text }]}>New Habit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setShowAddMenu(false);
                onOpenPacks();
              }}
              style={styles.dropdownItem}
            >
              <Layers size={14} color={colors.primary} />
              <Text style={[styles.dropdownText, { color: colors.text }]}>Routine Packs</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Habit Cards */}
      {visibleHabits.length === 0 ? (
        <View style={[styles.card, { alignItems: 'center', paddingVertical: 24, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
          <Text style={[styles.smallMuted, { color: colors.muted, marginBottom: 10 }]}>
            No habits scheduled in this view today.
          </Text>
          <TouchableOpacity
            onPress={onOpenCreateHabit}
            style={[styles.primaryBtn, { backgroundColor: colors.primary, paddingHorizontal: 18 }]}
          >
            <Text style={styles.primaryBtnText}>Add Habit</Text>
          </TouchableOpacity>
        </View>
      ) : (
        visibleHabits.map((habit: any) => {
          const logsToday = appData.logs?.[todayKey]?.[habit.id] || [];
          const totalToday = getHabitDayAmount(appData.logs, todayKey, habit.id);
          const target = Math.max(0.01, Number(habit.targetValue) || 1);
          const ratio = getHabitDayCompletionRatio(habit, appData.logs, todayKey);
          const isDone = ratio >= 1;
          const { currentStreak } = computeHabitStreak(habit, appData.logs, appData.restDays, todayKey);
          const isExpanded = expandedHabitId === habit.id;
          const remaining = Math.max(0, Number((target - totalToday).toFixed(4)));

          return (
            <View
              key={habit.id}
              style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
            >
              <View style={styles.rowBetween}>
                <TouchableOpacity
                  onPress={() => onOpenHabitDetails(habit.id)}
                  style={[styles.rowCenter, { flex: 1, marginRight: 8 }]}
                  activeOpacity={0.75}
                >
                  <View style={[styles.iconBox, { backgroundColor: colors.subTileBg }]}>
                    <HabitIcon iconKey={habit.icon} size={18} color={colors.text} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.habitTitle,
                        { color: colors.text },
                        isDone && { textDecorationLine: 'line-through', opacity: 0.65 },
                      ]}
                      numberOfLines={1}
                    >
                      {habit.title}
                    </Text>
                    <View style={[styles.rowCenter, { gap: 6 }]}>
                      <Text style={[styles.smallMuted, { color: colors.muted }]}>{habit.category}</Text>
                      {currentStreak > 0 ? (
                        <View style={styles.rowCenter}>
                          <Flame size={11} color={colors.primary} />
                          <Text style={[styles.tinyBold, { color: colors.primary }]}> {currentStreak}d</Text>
                        </View>
                      ) : null}
                      {habit.reminderTimes?.[0] ? (
                        <Text style={[styles.smallMuted, { color: colors.muted }]}>
                          • {formatTimeDisplay(habit.reminderTimes[0], appData.settings.use24h)}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                </TouchableOpacity>

                {habit.trackingType === 'checkmark' ? (
                  <TouchableOpacity
                    onPress={() => onToggleCheckmark(habit)}
                    style={[
                      styles.checkBtn,
                      {
                        backgroundColor: isDone ? colors.primary : 'transparent',
                        borderColor: isDone ? colors.primary : colors.borderSubtle,
                      },
                    ]}
                  >
                    <Check size={17} color={isDone ? '#ffffff' : colors.muted} strokeWidth={2.6} />
                  </TouchableOpacity>
                ) : habit.trackingType === 'timer' ? (
                  <TouchableOpacity
                    onPress={() => onOpenTimer(habit)}
                    style={[styles.timerBtn, { backgroundColor: colors.primary }]}
                  >
                    <Play size={12} color="#ffffff" fill="#ffffff" />
                    <Text style={styles.timerBtnText}>Timer</Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={[styles.pctText, { color: isDone ? colors.primary : colors.text }]}>
                    {Math.round(ratio * 100)}%
                  </Text>
                )}
              </View>

              {habit.trackingType !== 'checkmark' && (
                <View style={{ marginTop: 10 }}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.smallBold, { color: colors.text }]}>
                      {formatHabitValue(habit, totalToday)} / {formatHabitValue(habit, target)}
                    </Text>
                    <Text style={[styles.smallBold, { color: colors.primary }]}>
                      {Math.round(ratio * 100)}%
                    </Text>
                  </View>
                  <View style={[styles.progressTrack, { backgroundColor: colors.subTileBg }]}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${Math.round(ratio * 100)}%`, backgroundColor: colors.primary },
                      ]}
                    />
                  </View>

                  <View style={[styles.rowBetween, { marginTop: 8 }]}>
                    <View style={[styles.rowWrap, { flex: 1, gap: 6 }]}>
                      {(habit.quickIncrements || [1]).map((inc: number) => (
                        <TouchableOpacity
                          key={inc}
                          onPress={() => onQuickIncrement(habit, inc)}
                          style={[styles.chipBtn, { backgroundColor: colors.subTileBg }]}
                        >
                          <Text style={[styles.chipText, { color: colors.text }]}>
                            +{formatHabitValue(habit, inc)}
                          </Text>
                        </TouchableOpacity>
                      ))}
                      {totalToday > 0 && !isDone && remaining > 0 && (
                        <TouchableOpacity
                          onPress={() => onQuickIncrement(habit, remaining)}
                          style={[styles.chipBtn, { backgroundColor: colors.primary }]}
                        >
                          <Text style={[styles.chipText, { color: '#ffffff' }]}>Finish</Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        onPress={() => onOpenCustomLog(habit, null)}
                        style={[styles.chipBtn, { backgroundColor: colors.subTileBg }]}
                      >
                        <Text style={[styles.chipText, { color: colors.muted }]}>Custom</Text>
                      </TouchableOpacity>
                    </View>

                    {logsToday.length > 0 && (
                      <TouchableOpacity onPress={() => setExpandedHabitId(isExpanded ? null : habit.id)}>
                        <Text style={[styles.smallMuted, { color: colors.muted, fontWeight: '600' }]}>
                          {logsToday.length} {logsToday.length === 1 ? 'log' : 'logs'}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              )}

              {isExpanded && logsToday.length > 0 && (
                <View style={[styles.timelineBox, { backgroundColor: colors.subTileBg }]}>
                  {[...logsToday].reverse().map((entry: any) => (
                    <View key={entry.id} style={[styles.rowBetween, { paddingVertical: 4 }]}>
                      <Text style={[styles.smallText, { color: colors.text, flex: 1 }]}>
                        <Text style={{ fontWeight: '700' }}>+{formatHabitValue(habit, entry.amount)}</Text>
                        <Text style={{ color: colors.muted }}>
                          {' '}• {formatTimeDisplay(entry.time, appData.settings.use24h)}{' '}
                        </Text>
                        <Text style={{ color: colors.primary, fontWeight: '600' }}>
                          ({formatRelativeTime(todayKey, entry.time, todayKey)})
                        </Text>
                      </Text>
                      <View style={[styles.rowCenter, { gap: 8 }]}>
                        <TouchableOpacity onPress={() => onOpenCustomLog(habit, entry)}>
                          <Edit3 size={13} color={colors.muted} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => onDeleteEntry(habit.id, entry.id)}>
                          <Trash2 size={13} color="#f43f5e" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          );
        })
      )}

      {/* Today Alerts */}
      {upcomingAlerts.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
          <View style={[styles.rowBetween, { marginBottom: 8 }]}>
            <Text style={[styles.cardHeading, { color: colors.text }]}>Today Alerts</Text>
            <Text style={[styles.tinyLabel, { color: colors.muted }]}>Notifications & Alarms</Text>
          </View>
          {upcomingAlerts.map((item) => (
            <View
              key={item.id}
              style={[styles.alertRow, { backgroundColor: colors.subTileBg }]}
            >
              <View style={[styles.rowCenter, { gap: 8, flex: 1 }]}>
                {item.mode === 'alarm' ? (
                  <AlarmClock size={13} color={colors.primary} />
                ) : (
                  <Bell size={13} color={colors.primary} />
                )}
                <Text style={[styles.smallBold, { color: colors.text }]} numberOfLines={1}>
                  {item.habit.title}
                </Text>
              </View>
              <Text style={[styles.smallBold, { color: colors.text }]}>
                {formatTimeDisplay(item.time24, appData.settings.use24h)}{' '}
                <Text style={{ color: colors.muted, fontWeight: '500' }}>
                  {formatRelativeTime(todayKey, item.time24, todayKey)}
                </Text>
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// 2. All Habits Screen
// ---------------------------------------------------------------------------

function AllHabitsScreen({
  appData,
  todayKey,
  colors,
  onOpenCreateHabit,
  onOpenHabitDetails,
  onEditHabit,
  onDuplicateHabit,
  onToggleStatus,
  onDeleteHabit,
}: any) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');

  const filtered = useMemo(() => {
    return appData.habits.filter((h: any) => {
      const matchesStatus = statusFilter === 'all' ? true : h.status === statusFilter;
      const matchesQuery =
        !query.trim() ||
        h.title.toLowerCase().includes(query.toLowerCase()) ||
        h.category.toLowerCase().includes(query.toLowerCase());
      return matchesStatus && matchesQuery;
    });
  }, [appData.habits, query, statusFilter]);

  return (
    <View style={styles.sectionGap}>
      <View style={styles.rowBetween}>
        <Text style={[styles.h2, { color: colors.text }]}>All Habits ({appData.habits.length})</Text>
        <TouchableOpacity
          onPress={onOpenCreateHabit}
          style={[styles.primaryBtnSmall, { backgroundColor: colors.primary }]}
        >
          <Plus size={14} color="#ffffff" />
          <Text style={styles.primaryBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.searchBox, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <Search size={14} color={colors.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search habits or category..."
          placeholderTextColor={colors.muted}
          style={[styles.searchInput, { color: colors.text }]}
        />
      </View>

      <View style={[styles.rowCenter, { gap: 6 }]}>
        {['active', 'paused', 'archived', 'all'].map((st) => (
          <TouchableOpacity
            key={st}
            onPress={() => setStatusFilter(st)}
            style={[
              styles.filterPill,
              { backgroundColor: statusFilter === st ? colors.primary : colors.subTileBg },
            ]}
          >
            <Text style={[styles.filterPillText, { color: statusFilter === st ? '#ffffff' : colors.text }]}>
              {st.charAt(0).toUpperCase() + st.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {filtered.length === 0 ? (
        <View style={[styles.card, { alignItems: 'center', paddingVertical: 24, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
          <Text style={[styles.smallMuted, { color: colors.muted, marginBottom: 10 }]}>
            No habits match your current filter.
          </Text>
          <View style={styles.rowGap8}>
            <TouchableOpacity
              onPress={() => {
                setQuery('');
                setStatusFilter('active');
              }}
              style={[styles.secondaryBtn, { backgroundColor: colors.subTileBg }]}
            >
              <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Reset Filter</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onOpenCreateHabit}
              style={[styles.primaryBtnSmall, { backgroundColor: colors.primary }]}
            >
              <Text style={styles.primaryBtnText}>New Habit</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        filtered.map((h: any) => {
          const { currentStreak } = computeHabitStreak(h, appData.logs, appData.restDays, todayKey);
          return (
            <View
              key={h.id}
              style={[styles.card, styles.rowBetween, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
            >
              <TouchableOpacity
                onPress={() => onOpenHabitDetails(h.id)}
                style={[styles.rowCenter, { flex: 1, marginRight: 6 }]}
              >
                <View style={[styles.iconBox, { backgroundColor: colors.subTileBg }]}>
                  <HabitIcon iconKey={h.icon} size={17} color={colors.text} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.habitTitle, { color: colors.text }]} numberOfLines={1}>
                    {h.title}
                  </Text>
                  <Text style={[styles.smallMuted, { color: colors.muted }]}>
                    {h.category} •{' '}
                    {h.trackingType === 'checkmark'
                      ? 'Checkmark'
                      : `${formatHabitValue(h, h.targetValue)}/day`}
                    {currentStreak > 0 ? ` • ${currentStreak}d` : ''}
                  </Text>
                </View>
              </TouchableOpacity>

              <View style={[styles.rowCenter, { gap: 4 }]}>
                <TouchableOpacity onPress={() => onEditHabit(h)} style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}>
                  <Edit3 size={13} color={colors.text} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => onDuplicateHabit(h)} style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}>
                  <Copy size={13} color={colors.text} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => onToggleStatus(h.id, h.status === 'active' ? 'paused' : 'active')}
                  style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}
                >
                  {h.status === 'active' ? <Pause size={13} color={colors.text} /> : <Play size={13} color={colors.text} />}
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => onToggleStatus(h.id, 'archived')}
                  style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}
                >
                  <Archive size={13} color={colors.text} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => onDeleteHabit(h.id)}
                  style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}
                >
                  <Trash2 size={13} color="#f43f5e" />
                </TouchableOpacity>
              </View>
            </View>
          );
        })
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// 3. Habit Details Screen (SVG BarChart + 28-Day Grid + Sub-Steps)
// ---------------------------------------------------------------------------

function HabitDetailsScreen({
  habit,
  appData,
  todayKey,
  colors,
  isDark,
  onEditHabit,
  onDeleteHabit,
  onDuplicateHabit,
  onToggleStatus,
  onToggleRestToday,
  onQuickIncrement,
  onOpenCustomLog,
  onDeleteEntry,
  onOpenTimer,
  onToggleSubStep,
  onAddSubStep,
  onUpdateNotes,
}: any) {
  const [newStepText, setNewStepText] = useState('');
  const { currentStreak, longestStreak } = useMemo(
    () => computeHabitStreak(habit, appData.logs, appData.restDays, todayKey),
    [habit, appData.logs, appData.restDays, todayKey]
  );

  const last14 = useMemo(() => {
    return Array.from({ length: 14 }, (_, idx) => {
      const k = addDaysToKey(todayKey, idx - 13);
      const val = getHabitDayAmount(appData.logs, k, habit.id);
      const target = habit.trackingType === 'checkmark' ? 1 : Number(habit.targetValue) || 1;
      return { day: k.slice(8), value: val, target, done: val >= target };
    });
  }, [appData.logs, habit, todayKey]);

  const maxVal = Math.max(
    ...last14.map((d) => Math.max(d.value, d.target)),
    1
  );

  const grid28Days = useMemo(() => {
    return Array.from({ length: 28 }, (_, idx) => {
      const k = addDaysToKey(todayKey, idx - 27);
      const ratio = getHabitDayCompletionRatio(habit, appData.logs, k);
      return { key: k, dayNum: parseDateKey(k).getDate(), ratio };
    });
  }, [appData.logs, habit, todayKey]);

  const todayLogs = appData.logs?.[todayKey]?.[habit.id] || [];
  const todayTotal = getHabitDayAmount(appData.logs, todayKey, habit.id);
  const checkedTodaySteps = appData.checkedSubSteps?.[todayKey]?.[habit.id] || [];
  const isTodayRest = Boolean(appData.restDays?.[todayKey]?.[habit.id]);

  return (
    <View style={styles.sectionGap}>
      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <View style={styles.rowBetween}>
          <View style={[styles.rowCenter, { flex: 1 }]}>
            <View style={[styles.iconBox, { width: 44, height: 44, backgroundColor: colors.subTileBg }]}>
              <HabitIcon iconKey={habit.icon} size={20} color={colors.text} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.h2, { color: colors.text }]} numberOfLines={1}>{habit.title}</Text>
              <Text style={[styles.smallMuted, { color: colors.muted }]}>
                {habit.category} •{' '}
                {habit.trackingType === 'checkmark'
                  ? 'Checkmark'
                  : `Target ${formatHabitValue(habit, habit.targetValue)}`}
              </Text>
            </View>
          </View>
          <View style={[styles.rowCenter, { gap: 4 }]}>
            <TouchableOpacity onPress={onEditHabit} style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}>
              <Edit3 size={14} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity onPress={onDuplicateHabit} style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}>
              <Copy size={14} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => onToggleStatus(habit.status === 'active' ? 'paused' : 'active')} style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}>
              {habit.status === 'active' ? <Pause size={14} color={colors.text} /> : <Play size={14} color={colors.text} />}
            </TouchableOpacity>
            <TouchableOpacity onPress={onDeleteHabit} style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}>
              <Trash2 size={14} color="#f43f5e" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.grid3, { marginTop: 12 }]}>
          <View style={[styles.kpiTile, { backgroundColor: colors.subTileBg }]}>
            <Text style={[styles.kpiVal, { color: colors.text }]}>{currentStreak}d</Text>
            <Text style={[styles.tinyLabel, { color: colors.muted }]}>Current Streak</Text>
          </View>
          <View style={[styles.kpiTile, { backgroundColor: colors.subTileBg }]}>
            <Text style={[styles.kpiVal, { color: colors.text }]}>{longestStreak}d</Text>
            <Text style={[styles.tinyLabel, { color: colors.muted }]}>Best Streak</Text>
          </View>
          <View style={[styles.kpiTile, { backgroundColor: colors.subTileBg }]}>
            <Text style={[styles.kpiVal, { color: colors.text }]}>{formatHabitValue(habit, todayTotal)}</Text>
            <Text style={[styles.tinyLabel, { color: colors.muted }]}>Today Logged</Text>
          </View>
        </View>

        <View style={[styles.rowWrap, { gap: 6, marginTop: 12 }]}>
          {habit.trackingType === 'timer' && (
            <TouchableOpacity
              onPress={onOpenTimer}
              style={[styles.chipBtn, { backgroundColor: colors.primary, flexDirection: 'row', gap: 4 }]}
            >
              <Play size={12} color="#ffffff" fill="#ffffff" />
              <Text style={[styles.chipText, { color: '#ffffff' }]}>Open Timer</Text>
            </TouchableOpacity>
          )}
          {(habit.quickIncrements || [1]).map((inc: number) => (
            <TouchableOpacity
              key={inc}
              onPress={() => onQuickIncrement(inc)}
              style={[styles.chipBtn, { backgroundColor: colors.subTileBg }]}
            >
              <Text style={[styles.chipText, { color: colors.text }]}>+{formatHabitValue(habit, inc)}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            onPress={() => onOpenCustomLog(null)}
            style={[styles.chipBtn, { backgroundColor: colors.subTileBg }]}
          >
            <Text style={[styles.chipText, { color: colors.text }]}>+ Custom Time</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onToggleRestToday}
            style={[styles.chipBtn, { backgroundColor: isTodayRest ? colors.primary : colors.subTileBg }]}
          >
            <Text style={[styles.chipText, { color: isTodayRest ? '#ffffff' : colors.text }]}>
              {isTodayRest ? 'Rest Day Active' : 'Mark Rest Today'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Today Timeline */}
      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <View style={[styles.rowBetween, { marginBottom: 8 }]}>
          <Text style={[styles.cardHeading, { color: colors.text }]}>Today Log Timeline</Text>
          <Text style={[styles.tinyLabel, { color: colors.muted }]}>Today Only</Text>
        </View>
        {todayLogs.length === 0 ? (
          <Text style={[styles.smallMuted, { color: colors.muted }]}>No entries logged today yet.</Text>
        ) : (
          [...todayLogs].reverse().map((entry: any) => (
            <View key={entry.id} style={[styles.alertRow, { backgroundColor: colors.subTileBg }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.smallText, { color: colors.text }]}>
                  <Text style={{ fontWeight: '700' }}>+{formatHabitValue(habit, entry.amount)}</Text>
                  <Text style={{ color: colors.muted }}> {formatTimeDisplay(entry.time, appData.settings.use24h)} </Text>
                  <Text style={{ color: colors.primary, fontWeight: '600' }}>
                    ({formatRelativeTime(todayKey, entry.time, todayKey)})
                  </Text>
                </Text>
                {entry.note ? <Text style={[styles.tinyLabel, { color: colors.muted }]}>{entry.note}</Text> : null}
              </View>
              <View style={[styles.rowCenter, { gap: 10 }]}>
                <TouchableOpacity onPress={() => onOpenCustomLog(entry)}>
                  <Edit3 size={13} color={colors.muted} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => onDeleteEntry(entry.id)}>
                  <Trash2 size={13} color="#f43f5e" />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </View>

      {/* 14-Day SVG Bar Chart */}
      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <Text style={[styles.cardHeading, { color: colors.text, marginBottom: 8 }]}>Last 14 Days</Text>
        <Svg width="100%" height={120} viewBox="0 0 280 120">
          {habit.trackingType !== 'checkmark' && (
            <Line
              x1={0}
              x2={280}
              y1={100 - ((Number(habit.targetValue) || 1) / maxVal) * 90}
              y2={100 - ((Number(habit.targetValue) || 1) / maxVal) * 90}
              stroke={colors.primary}
              strokeDasharray="4 4"
              strokeWidth={1.2}
            />
          )}
          {last14.map((d, i) => {
            const barH = Math.max(4, (d.value / maxVal) * 90);
            const x = i * 20 + 4;
            return (
              <Rect
                key={i}
                x={x}
                y={100 - barH}
                width={12}
                height={barH}
                rx={4}
                fill={d.done ? colors.primary : isDark ? '#27493f' : '#cbd5e1'}
              />
            );
          })}
        </Svg>
      </View>

      {/* 28-Day Read-Only Grid */}
      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <View style={[styles.rowBetween, { marginBottom: 8 }]}>
          <Text style={[styles.cardHeading, { color: colors.text }]}>28-Day History</Text>
          <Text style={[styles.tinyLabel, { color: colors.muted }]}>Past days read-only</Text>
        </View>
        <View style={styles.grid7Wrap}>
          {grid28Days.map((cell) => {
            const done = cell.ratio >= 1;
            const partial = !done && cell.ratio > 0;
            return (
              <View
                key={cell.key}
                style={[
                  styles.historyCell,
                  {
                    backgroundColor: done ? colors.primary : colors.subTileBg,
                    borderColor: partial ? colors.primary : 'transparent',
                    borderWidth: partial ? 1.5 : 0,
                  },
                ]}
              >
                <Text style={[styles.tinyBold, { color: done ? '#ffffff' : colors.text }]}>
                  {cell.dayNum}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Sub-Steps & Notes */}
      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <Text style={[styles.cardHeading, { color: colors.text, marginBottom: 8 }]}>Routine Steps & Note</Text>
        {(habit.subSteps || []).map((step: string, idx: number) => {
          const checked = checkedTodaySteps.includes(idx);
          return (
            <TouchableOpacity
              key={idx}
              onPress={() => onToggleSubStep(idx)}
              style={[styles.alertRow, { backgroundColor: colors.subTileBg }]}
            >
              <Text
                style={[
                  styles.smallText,
                  { color: colors.text, flex: 1 },
                  checked && { textDecorationLine: 'line-through', opacity: 0.6 },
                ]}
              >
                {step}
              </Text>
              <View
                style={[
                  styles.stepCheck,
                  {
                    backgroundColor: checked ? colors.primary : 'transparent',
                    borderColor: checked ? colors.primary : colors.borderSubtle,
                  },
                ]}
              >
                {checked && <Check size={12} color="#ffffff" strokeWidth={3} />}
              </View>
            </TouchableOpacity>
          );
        })}

        <View style={[styles.rowGap8, { marginTop: 8 }]}>
          <TextInput
            value={newStepText}
            onChangeText={setNewStepText}
            placeholder="Add routine step..."
            placeholderTextColor={colors.muted}
            style={[styles.inputBox, { flex: 1, backgroundColor: colors.subTileBg, color: colors.text }]}
          />
          <TouchableOpacity
            onPress={() => {
              if (!newStepText.trim()) return;
              onAddSubStep(newStepText);
              setNewStepText('');
            }}
            style={[styles.primaryBtnSmall, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.primaryBtnText}>Add</Text>
          </TouchableOpacity>
        </View>

        <TextInput
          multiline
          numberOfLines={3}
          value={habit.notes || ''}
          onChangeText={onUpdateNotes}
          placeholder="Habit note..."
          placeholderTextColor={colors.muted}
          style={[
            styles.inputBox,
            { backgroundColor: colors.subTileBg, color: colors.text, marginTop: 8, minHeight: 60, textAlignVertical: 'top' },
          ]}
        />
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// 4. Calendar Screen
// ---------------------------------------------------------------------------

function CalendarScreen({ appData, todayKey, colors, isDark, onOpenHabitDetails }: any) {
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedKey, setSelectedKey] = useState(todayKey);

  const baseMonthDate = useMemo(() => {
    const dt = parseDateKey(todayKey);
    return new Date(dt.getFullYear(), dt.getMonth() + monthOffset, 1);
  }, [todayKey, monthOffset]);

  const year = baseMonthDate.getFullYear();
  const month = baseMonthDate.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthCells = useMemo(() => {
    const cells: any[] = [];
    for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      const k = toDateKey(new Date(year, month, d));
      const due = appData.habits.filter((h: any) => h.status === 'active' && isHabitScheduledOnDate(h, k));
      const doneCount = due.filter((h: any) => getHabitDayCompletionRatio(h, appData.logs, k) >= 1).length;
      const anyLog = Object.values(appData.logs?.[k] || {}).some((arr: any) => Array.isArray(arr) && arr.length > 0);
      const ratio = due.length ? doneCount / due.length : anyLog ? 0.5 : 0;
      cells.push({ key: k, day: d, ratio });
    }
    return cells;
  }, [firstWeekday, daysInMonth, year, month, appData.habits, appData.logs]);

  const monthSummary = useMemo(() => {
    let fullDays = 0;
    let partialDays = 0;
    for (const c of monthCells) {
      if (!c) continue;
      if (c.ratio >= 1) fullDays += 1;
      else if (c.ratio > 0) partialDays += 1;
    }
    return { fullDays, partialDays };
  }, [monthCells]);

  const selectedDayDetails = useMemo(() => {
    const due = appData.habits.filter((h: any) => h.status === 'active' && isHabitScheduledOnDate(h, selectedKey));
    return due.map((h: any) => {
      const entries = appData.logs?.[selectedKey]?.[h.id] || [];
      const total = entries.reduce((s: number, e: any) => s + (Number(e.amount) || 0), 0);
      const done = getHabitDayCompletionRatio(h, appData.logs, selectedKey) >= 1;
      return { habit: h, entries, total, done };
    });
  }, [appData.habits, appData.logs, selectedKey]);

  return (
    <View style={styles.sectionGap}>
      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <View style={styles.rowBetween}>
          <TouchableOpacity onPress={() => setMonthOffset((m) => m - 1)} style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}>
            <ChevronLeft size={16} color={colors.text} />
          </TouchableOpacity>
          <View style={{ alignItems: 'center' }}>
            <Text style={[styles.cardHeading, { color: colors.text }]}>
              {baseMonthDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </Text>
            {monthOffset !== 0 && (
              <TouchableOpacity
                onPress={() => {
                  setMonthOffset(0);
                  setSelectedKey(todayKey);
                }}
              >
                <Text style={[styles.tinyBold, { color: colors.primary }]}>Jump to Today</Text>
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity onPress={() => setMonthOffset((m) => m + 1)} style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}>
            <ChevronRight size={16} color={colors.text} />
          </TouchableOpacity>
        </View>

        <View style={[styles.grid2, { marginTop: 12 }]}>
          <View style={[styles.kpiTile, { backgroundColor: colors.subTileBg }]}>
            <Text style={[styles.kpiVal, { color: colors.primary }]}>{monthSummary.fullDays}</Text>
            <Text style={[styles.tinyLabel, { color: colors.muted }]}>100% Days</Text>
          </View>
          <View style={[styles.kpiTile, { backgroundColor: colors.subTileBg }]}>
            <Text style={[styles.kpiVal, { color: colors.text }]}>{monthSummary.partialDays}</Text>
            <Text style={[styles.tinyLabel, { color: colors.muted }]}>Partial Days</Text>
          </View>
        </View>

        <View style={[styles.grid7, { marginTop: 12, marginBottom: 4 }]}>
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((w, i) => (
            <Text key={i} style={[styles.tinyBold, { color: colors.muted, textAlign: 'center', flex: 1 }]}>
              {w}
            </Text>
          ))}
        </View>

        <View style={styles.grid7Wrap}>
          {monthCells.map((cell, idx) => {
            if (!cell) return <View key={`e-${idx}`} style={styles.calCellEmpty} />;
            const isFull = cell.ratio >= 1;
            const isPartial = !isFull && cell.ratio > 0;
            const isSelected = cell.key === selectedKey;
            return (
              <TouchableOpacity
                key={cell.key}
                onPress={() => setSelectedKey(cell.key)}
                style={[
                  styles.historyCell,
                  {
                    backgroundColor: isFull ? colors.primary : colors.subTileBg,
                    borderWidth: isSelected ? 2 : isPartial ? 1.5 : 1,
                    borderColor: isSelected
                      ? isDark ? '#ffffff' : '#18181b'
                      : isPartial
                      ? colors.primary
                      : colors.cardBorder,
                  },
                ]}
              >
                <Text style={[styles.tinyBold, { color: isFull ? '#ffffff' : colors.text }]}>
                  {cell.day}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <View style={[styles.rowBetween, { marginBottom: 8 }]}>
          <Text style={[styles.cardHeading, { color: colors.text }]}>
            {selectedKey === todayKey ? 'Today' : selectedKey}
          </Text>
          <Text style={[styles.tinyLabel, { color: colors.muted }]}>
            {selectedKey === todayKey ? 'Live' : 'Read-only history'}
          </Text>
        </View>
        {selectedDayDetails.length === 0 ? (
          <Text style={[styles.smallMuted, { color: colors.muted }]}>No habits scheduled on this date.</Text>
        ) : (
          selectedDayDetails.map(({ habit, entries, total, done }: any) => (
            <View key={habit.id} style={[styles.detailTile, { backgroundColor: colors.subTileBg }]}>
              <View style={styles.rowBetween}>
                <TouchableOpacity onPress={() => onOpenHabitDetails(habit.id)}>
                  <Text style={[styles.smallBold, { color: colors.text }]}>{habit.title}</Text>
                </TouchableOpacity>
                <Text style={[styles.tinyBold, { color: done ? colors.primary : colors.text }]}>
                  {habit.trackingType === 'checkmark'
                    ? done ? 'Done' : 'Pending'
                    : `${formatHabitValue(habit, total)} / ${formatHabitValue(habit, habit.targetValue)}`}
                </Text>
              </View>
              {entries.length > 0 && (
                <View style={[styles.rowWrap, { gap: 4, marginTop: 6 }]}>
                  {entries.map((e: any) => (
                    <Text key={e.id} style={[styles.tagPill, { color: colors.text, backgroundColor: colors.cardBg }]}>
                      {formatTimeDisplay(e.time, appData.settings.use24h)} (+{formatHabitValue(habit, e.amount)})
                    </Text>
                  ))}
                </View>
              )}
            </View>
          ))
        )}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// 5. Insights Screen (SVG Area Chart + Weekday Consistency)
// ---------------------------------------------------------------------------

function InsightsScreen({ appData, todayKey, colors, onOpenHabitDetails }: any) {
  const [rangeDays, setRangeDays] = useState(14);

  const trendData = useMemo(() => {
    return Array.from({ length: rangeDays }, (_, idx) => {
      const k = addDaysToKey(todayKey, idx - (rangeDays - 1));
      const due = appData.habits.filter((h: any) => h.status === 'active' && isHabitScheduledOnDate(h, k));
      const avgRatio = due.length
        ? due.reduce((sum: number, h: any) => sum + getHabitDayCompletionRatio(h, appData.logs, k), 0) / due.length
        : 0;
      return { label: k.slice(5), pct: Math.round(avgRatio * 100) };
    });
  }, [appData.habits, appData.logs, todayKey, rangeDays]);

  const avgCompletion = useMemo(() => {
    if (!trendData.length) return 0;
    return Math.round(trendData.reduce((s, d) => s + d.pct, 0) / trendData.length);
  }, [trendData]);

  const svgW = 300;
  const svgH = 110;
  const points = trendData.map((d, i) => {
    const x = trendData.length > 1 ? (i / (trendData.length - 1)) * svgW : svgW / 2;
    const y = svgH - (d.pct / 100) * (svgH - 16) - 8;
    return { x, y };
  });
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${svgW} ${svgH} L 0 ${svgH} Z`;

  const weekdayStats = useMemo(() => {
    const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const buckets = names.map((name) => ({ name, sum: 0, count: 0 }));
    for (let offset = -27; offset <= 0; offset += 1) {
      const k = addDaysToKey(todayKey, offset);
      const dow = parseDateKey(k).getDay();
      const due = appData.habits.filter((h: any) => h.status === 'active' && isHabitScheduledOnDate(h, k));
      if (due.length > 0) {
        const dayAvg =
          due.reduce((s: number, h: any) => s + getHabitDayCompletionRatio(h, appData.logs, k), 0) / due.length;
        buckets[dow].sum += dayAvg * 100;
        buckets[dow].count += 1;
      }
    }
    return buckets.map((b) => ({ day: b.name, pct: b.count ? Math.round(b.sum / b.count) : 0 }));
  }, [appData.habits, appData.logs, todayKey]);

  const habitRankings = useMemo(() => {
    const active = appData.habits.filter((h: any) => h.status === 'active');
    return active
      .map((h: any) => {
        let totalRatio = 0;
        let daysCount = 0;
        for (let offset = -13; offset <= 0; offset += 1) {
          const k = addDaysToKey(todayKey, offset);
          if (isHabitScheduledOnDate(h, k)) {
            totalRatio += getHabitDayCompletionRatio(h, appData.logs, k);
            daysCount += 1;
          }
        }
        return { habit: h, rate: daysCount ? Math.round((totalRatio / daysCount) * 100) : 0 };
      })
      .sort((a: any, b: any) => b.rate - a.rate);
  }, [appData.habits, appData.logs, todayKey]);

  const bestHabit = habitRankings[0] || null;
  const focusHabit = habitRankings.length > 1 ? habitRankings[habitRankings.length - 1] : null;

  return (
    <View style={styles.sectionGap}>
      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <View style={[styles.rowBetween, { marginBottom: 8 }]}>
          <View>
            <Text style={[styles.tinyLabel, { color: colors.muted }]}>Consistency Rate</Text>
            <Text style={[styles.bigStat, { color: colors.primary }]}>{avgCompletion}%</Text>
          </View>
          <View style={[styles.rowCenter, { gap: 4 }]}>
            {[7, 14, 30].map((d) => (
              <TouchableOpacity
                key={d}
                onPress={() => setRangeDays(d)}
                style={[styles.filterPill, { backgroundColor: rangeDays === d ? colors.primary : colors.subTileBg }]}
              >
                <Text style={[styles.filterPillText, { color: rangeDays === d ? '#ffffff' : colors.text }]}>
                  {d}D
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <Svg width="100%" height={120} viewBox={`0 0 ${svgW} ${svgH}`}>
          <Path d={areaPath} fill={colors.primary} opacity={0.22} />
          <Path d={linePath} fill="none" stroke={colors.primary} strokeWidth={2.5} />
        </Svg>
      </View>

      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <Text style={[styles.cardHeading, { color: colors.text, marginBottom: 12 }]}>
          Weekday Consistency (28d)
        </Text>
        <View style={styles.weekdayBarsRow}>
          {weekdayStats.map((w) => (
            <View key={w.day} style={styles.weekdayBarCol}>
              <Text style={[styles.tinyBold, { color: colors.text }]}>{w.pct}%</Text>
              <View
                style={{
                  width: '100%',
                  height: Math.max(10, w.pct * 0.6),
                  borderTopLeftRadius: 6,
                  borderTopRightRadius: 6,
                  backgroundColor: w.pct >= 75 ? colors.primary : colors.subTileBg,
                  marginVertical: 4,
                }}
              />
              <Text style={[styles.tinyLabel, { color: colors.muted }]}>{w.day}</Text>
            </View>
          ))}
        </View>
      </View>

      {(bestHabit || focusHabit) && (
        <View style={styles.grid2}>
          {bestHabit && (
            <TouchableOpacity
              onPress={() => onOpenHabitDetails(bestHabit.habit.id)}
              style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
            >
              <View style={[styles.rowCenter, { gap: 4 }]}>
                <TrendingUp size={11} color={colors.primary} />
                <Text style={[styles.tinyBold, { color: colors.muted }]}>TOP HABIT</Text>
              </View>
              <Text style={[styles.smallBold, { color: colors.text, marginTop: 4 }]} numberOfLines={1}>
                {bestHabit.habit.title}
              </Text>
              <Text style={[styles.kpiVal, { color: colors.primary, marginTop: 2 }]}>{bestHabit.rate}%</Text>
            </TouchableOpacity>
          )}
          {focusHabit && (
            <TouchableOpacity
              onPress={() => onOpenHabitDetails(focusHabit.habit.id)}
              style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
            >
              <Text style={[styles.tinyBold, { color: colors.muted }]}>NEEDS FOCUS</Text>
              <Text style={[styles.smallBold, { color: colors.text, marginTop: 4 }]} numberOfLines={1}>
                {focusHabit.habit.title}
              </Text>
              <Text style={[styles.kpiVal, { color: colors.text, marginTop: 2 }]}>{focusHabit.rate}%</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// 6. Routine Packs Screen
// ---------------------------------------------------------------------------

function RoutinePacksScreen({ colors, onApplyPack }: any) {
  return (
    <View style={styles.sectionGap}>
      <View style={[styles.rowCenter, { gap: 8 }]}>
        <Sparkles size={16} color={colors.primary} />
        <Text style={[styles.h2, { color: colors.text }]}>Routine Packs</Text>
      </View>
      {ROUTINE_PACKS.map((pack) => (
        <View key={pack.id} style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.habitTitle, { color: colors.text }]}>{pack.title}</Text>
              <Text style={[styles.smallMuted, { color: colors.muted }]}>{pack.subtitle}</Text>
            </View>
            <TouchableOpacity
              onPress={() => onApplyPack(pack)}
              style={[styles.primaryBtnSmall, { backgroundColor: colors.primary }]}
            >
              <Text style={styles.primaryBtnText}>Use Pack</Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.rowWrap, { gap: 6, marginTop: 10 }]}>
            {pack.habits.map((h, i) => (
              <Text key={i} style={[styles.tagPill, { backgroundColor: colors.subTileBg, color: colors.text }]}>
                {h.title} ({h.trackingType === 'checkmark' ? 'Done' : `${h.targetValue} ${h.unit}`})
              </Text>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------
// 7. Daily Journal Screen (Today Only)
// ---------------------------------------------------------------------------

function JournalScreen({ appData, todayKey, colors, onSaveJournal }: any) {
  const existing = appData.journals?.[todayKey] || {};
  const [mood, setMood] = useState(existing.mood || 'Focused');
  const [reflection, setReflection] = useState(existing.reflection || '');

  return (
    <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
      <View style={[styles.rowBetween, { marginBottom: 12 }]}>
        <Text style={[styles.h2, { color: colors.text }]}>Today Journal</Text>
        <Text style={[styles.smallMuted, { color: colors.muted }]}>{todayKey}</Text>
      </View>

      <View style={[styles.rowWrap, { gap: 6, marginBottom: 12 }]}>
        {['Focused', 'Energized', 'Calm', 'Tired'].map((m) => (
          <TouchableOpacity
            key={m}
            onPress={() => setMood(m)}
            style={[styles.filterPill, { backgroundColor: mood === m ? colors.primary : colors.subTileBg }]}
          >
            <Text style={[styles.filterPillText, { color: mood === m ? '#ffffff' : colors.text }]}>{m}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TextInput
        multiline
        numberOfLines={6}
        value={reflection}
        onChangeText={setReflection}
        placeholder="How did today go? (Today only)"
        placeholderTextColor={colors.muted}
        style={[
          styles.inputBox,
          { backgroundColor: colors.subTileBg, color: colors.text, minHeight: 120, textAlignVertical: 'top', marginBottom: 12 },
        ]}
      />

      <TouchableOpacity
        onPress={() => onSaveJournal(mood, reflection)}
        style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
      >
        <Text style={styles.primaryBtnText}>Save Today Entry</Text>
      </TouchableOpacity>
    </View>
  );
}

// ---------------------------------------------------------------------------
// 8. Settings Screen
// ---------------------------------------------------------------------------

function SettingsScreen({
  appData,
  accent,
  colors,
  isDark,
  onUpdateSettings,
  onOpenJournal,
  onOpenPacks,
  onResetAll,
}: any) {
  return (
    <View style={styles.sectionGap}>
      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <Text style={[styles.cardHeading, { color: colors.text, marginBottom: 10 }]}>Theme Palette</Text>
        <View style={[styles.rowBetween, { gap: 6 }]}>
          {THEME_ORDER.map((id) => {
            const t = THEMES[id];
            const active = accent.id === id;
            return (
              <TouchableOpacity
                key={id}
                onPress={() => onUpdateSettings({ themeId: id })}
                style={[
                  styles.themeTile,
                  {
                    backgroundColor: colors.subTileBg,
                    borderColor: active ? colors.text : 'transparent',
                    borderWidth: active ? 1.5 : 0,
                  },
                ]}
              >
                <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: t.primary, marginBottom: 4 }} />
                <Text style={[styles.tinyLabel, { color: colors.text }]}>{t.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <Text style={[styles.cardHeading, { color: colors.text, marginBottom: 8 }]}>Preferences</Text>
        {[
          { key: 'darkMode', label: 'Dark Mode' },
          { key: 'notificationsEnabled', label: 'Notifications & Alarms' },
          { key: 'soundEnabled', label: 'Sound Effects' },
          { key: 'hapticsEnabled', label: 'Haptic Vibration' },
          { key: 'use24h', label: '24-Hour Time Format' },
        ].map((item) => {
          const enabled = Boolean(appData.settings[item.key]);
          return (
            <View key={item.key} style={[styles.rowBetween, { paddingVertical: 8 }]}>
              <Text style={[styles.smallText, { color: colors.text }]}>{item.label}</Text>
              <TouchableOpacity
                onPress={() => onUpdateSettings({ [item.key]: !enabled })}
                style={[
                  styles.toggleTrack,
                  {
                    backgroundColor: enabled ? colors.primary : isDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.15)',
                    alignItems: enabled ? 'flex-end' : 'flex-start',
                  },
                ]}
              >
                <View style={styles.toggleThumb} />
              </TouchableOpacity>
            </View>
          );
        })}
      </View>

      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <Text style={[styles.cardHeading, { color: colors.text, marginBottom: 8 }]}>Tools</Text>
        <View style={styles.grid2}>
          <TouchableOpacity
            onPress={onOpenPacks}
            style={[styles.secondaryBtn, { backgroundColor: colors.subTileBg, flexDirection: 'row', gap: 6, justifyContent: 'center' }]}
          >
            <Layers size={14} color={colors.primary} />
            <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Routine Packs</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onOpenJournal}
            style={[styles.secondaryBtn, { backgroundColor: colors.subTileBg, flexDirection: 'row', gap: 6, justifyContent: 'center' }]}
          >
            <BookOpen size={14} color={colors.primary} />
            <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Daily Journal</Text>
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity
        onPress={() =>
          Alert.alert('Reset Data', 'Clear all habits, logs, and settings?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Reset', style: 'destructive', onPress: onResetAll },
          ])
        }
        style={[styles.card, { backgroundColor: 'rgba(244,63,94,0.15)', borderColor: 'transparent', alignItems: 'center' }]}
      >
        <Text style={{ color: '#f43f5e', fontWeight: '700', fontSize: 12 }}>Reset Habit Hub Data</Text>
      </TouchableOpacity>
    </View>
  );
}

// ---------------------------------------------------------------------------
// 9. Habit Form Modal (Create / Edit)
// ---------------------------------------------------------------------------

function HabitFormModal({ editingHabit, todayKey, colors, onClose, onSave }: any) {
  const [title, setTitle] = useState(editingHabit?.title || '');
  const [category, setCategory] = useState(editingHabit?.category || 'Health');
  const [routine, setRoutine] = useState(editingHabit?.routine || 'morning');
  const [icon, setIcon] = useState(editingHabit?.icon || 'droplets');
  const [trackingType, setTrackingType] = useState(editingHabit?.trackingType || 'counter');
  const [targetValue, setTargetValue] = useState(String(editingHabit?.targetValue || 10));
  const [unit, setUnit] = useState(editingHabit?.unit || 'glasses');
  const [quickText, setQuickText] = useState((editingHabit?.quickIncrements || [1, 2]).join(', '));
  const [scheduleType, setScheduleType] = useState(editingHabit?.scheduleType || 'daily');
  const [weekdays, setWeekdays] = useState<number[]>(editingHabit?.weekdays || [0, 1, 2, 3, 4, 5, 6]);
  const [intervalDays, setIntervalDays] = useState(String(editingHabit?.intervalDays || 2));
  const [reminderMode, setReminderMode] = useState(editingHabit?.reminderMode || 'off');
  const [reminderTimes, setReminderTimes] = useState<string[]>(
    editingHabit?.reminderMode && editingHabit.reminderMode !== 'off'
      ? editingHabit?.reminderTimes?.length ? editingHabit.reminderTimes : ['08:00']
      : []
  );
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleTrackingChange = (nextType: string) => {
    setTrackingType(nextType);
    if (nextType === 'timer') {
      setTargetValue('10');
      setUnit('mins');
      setQuickText('5, 10');
    } else if (nextType === 'counter') {
      setTargetValue('10');
      setUnit('glasses');
      setQuickText('1, 2');
    } else {
      setTargetValue('1');
      setUnit('done');
      setQuickText('1');
    }
  };

  const handleSubmit = () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setErrorMsg('Please enter a habit name.');
      return;
    }
    const parsedTarget = trackingType === 'checkmark' ? 1 : Math.max(0.1, Number(targetValue) || 1);
    const parsedQuick = quickText
      .split(',')
      .map((s: string) => Number(s.trim()))
      .filter((n: number) => !Number.isNaN(n) && n > 0);

    onSave({
      title: cleanTitle,
      category,
      routine,
      icon,
      trackingType,
      targetValue: parsedTarget,
      unit: trackingType === 'checkmark' ? 'done' : unit.trim() || 'units',
      quickIncrements: parsedQuick.length ? parsedQuick : [1],
      scheduleType,
      weekdays: weekdays.length ? weekdays : [0, 1, 2, 3, 4, 5, 6],
      intervalDays: Math.max(1, Number(intervalDays) || 2),
      startDate: editingHabit?.startDate || todayKey,
      reminderMode,
      reminderTimes: reminderMode === 'off' ? [] : reminderTimes.filter(Boolean),
    });
  };

  return (
    <Modal visible transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={[styles.formSheet, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            <View style={styles.rowBetween}>
              <Text style={[styles.h2, { color: colors.text }]}>
                {editingHabit ? 'Edit Habit' : 'New Habit'}
              </Text>
              <TouchableOpacity onPress={onClose}>
                <X size={18} color={colors.muted} />
              </TouchableOpacity>
            </View>

            {errorMsg ? <Text style={{ color: '#f43f5e', fontSize: 12, fontWeight: '600' }}>{errorMsg}</Text> : null}

            <View>
              <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Habit Name</Text>
              <View style={styles.rowGap8}>
                <TouchableOpacity
                  onPress={() => setShowIconPicker((p) => !p)}
                  style={[styles.iconBox, { backgroundColor: colors.primary }]}
                >
                  <HabitIcon iconKey={icon} size={18} color="#ffffff" />
                </TouchableOpacity>
                <TextInput
                  value={title}
                  onChangeText={(t) => {
                    setTitle(t);
                    setErrorMsg('');
                  }}
                  placeholder="e.g., Drink Water, 10-Min Yoga"
                  placeholderTextColor={colors.muted}
                  style={[styles.inputBox, { flex: 1, backgroundColor: colors.subTileBg, color: colors.text }]}
                />
              </View>
            </View>

            {showIconPicker && (
              <View style={[styles.pickerGrid, { backgroundColor: colors.subTileBg }]}>
                {Object.keys(ICON_MAP).map((k) => {
                  const selected = icon === k;
                  return (
                    <TouchableOpacity
                      key={k}
                      onPress={() => {
                        setIcon(k);
                        setShowIconPicker(false);
                      }}
                      style={[
                        styles.pickerCell,
                        { backgroundColor: selected ? colors.primary : colors.cardBg },
                      ]}
                    >
                      <HabitIcon iconKey={k} size={16} color={selected ? '#ffffff' : colors.text} />
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <View>
              <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Tracking Type</Text>
              <View style={styles.grid3}>
                {[
                  { id: 'counter', label: 'Counter' },
                  { id: 'timer', label: 'Timer' },
                  { id: 'checkmark', label: 'Checkmark' },
                ].map((m) => (
                  <TouchableOpacity
                    key={m.id}
                    onPress={() => handleTrackingChange(m.id)}
                    style={[styles.segBtn, { backgroundColor: trackingType === m.id ? colors.primary : colors.subTileBg }]}
                  >
                    <Text style={[styles.segText, { color: trackingType === m.id ? '#ffffff' : colors.text }]}>
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {trackingType !== 'checkmark' && (
              <>
                <View style={styles.grid2}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Daily Target</Text>
                    <TextInput
                      keyboardType="decimal-pad"
                      value={targetValue}
                      onChangeText={setTargetValue}
                      style={[styles.inputBox, { backgroundColor: colors.subTileBg, color: colors.text }]}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Unit</Text>
                    <TextInput
                      value={unit}
                      onChangeText={setUnit}
                      placeholder="glasses, mins"
                      placeholderTextColor={colors.muted}
                      style={[styles.inputBox, { backgroundColor: colors.subTileBg, color: colors.text }]}
                    />
                  </View>
                </View>

                <View>
                  <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>
                    Quick Chips (comma separated)
                  </Text>
                  <TextInput
                    value={quickText}
                    onChangeText={setQuickText}
                    placeholder="1, 2"
                    placeholderTextColor={colors.muted}
                    style={[styles.inputBox, { backgroundColor: colors.subTileBg, color: colors.text }]}
                  />
                </View>
              </>
            )}

            <View>
              <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {CATEGORIES.map((c) => (
                  <TouchableOpacity
                    key={c}
                    onPress={() => setCategory(c)}
                    style={[styles.filterPill, { backgroundColor: category === c ? colors.primary : colors.subTileBg }]}
                  >
                    <Text style={[styles.filterPillText, { color: category === c ? '#ffffff' : colors.text }]}>{c}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View>
              <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Time of Day</Text>
              <View style={[styles.rowWrap, { gap: 6 }]}>
                {['morning', 'afternoon', 'evening', 'anytime'].map((r) => (
                  <TouchableOpacity
                    key={r}
                    onPress={() => setRoutine(r)}
                    style={[styles.filterPill, { backgroundColor: routine === r ? colors.primary : colors.subTileBg }]}
                  >
                    <Text style={[styles.filterPillText, { color: routine === r ? '#ffffff' : colors.text }]}>
                      {r.charAt(0).toUpperCase() + r.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View>
              <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Schedule</Text>
              <View style={styles.grid3}>
                {[
                  { id: 'daily', label: 'Every Day' },
                  { id: 'weekdays', label: 'Weekdays' },
                  { id: 'interval', label: 'Every X Days' },
                ].map((s) => (
                  <TouchableOpacity
                    key={s.id}
                    onPress={() => setScheduleType(s.id)}
                    style={[styles.segBtn, { backgroundColor: scheduleType === s.id ? colors.primary : colors.subTileBg }]}
                  >
                    <Text style={[styles.segText, { color: scheduleType === s.id ? '#ffffff' : colors.text }]}>
                      {s.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {scheduleType === 'weekdays' && (
                <View style={[styles.grid7, { marginTop: 8 }]}>
                  {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((lbl, idx) => {
                    const active = weekdays.includes(idx);
                    return (
                      <TouchableOpacity
                        key={idx}
                        onPress={() =>
                          setWeekdays((prev) =>
                            prev.includes(idx) ? prev.filter((d) => d !== idx) : [...prev, idx]
                          )
                        }
                        style={[styles.segBtn, { flex: 1, backgroundColor: active ? colors.primary : colors.subTileBg }]}
                      >
                        <Text style={[styles.segText, { color: active ? '#ffffff' : colors.text }]}>{lbl}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              {scheduleType === 'interval' && (
                <View style={[styles.rowCenter, { gap: 8, marginTop: 8 }]}>
                  <Text style={[styles.smallMuted, { color: colors.muted }]}>Repeat every</Text>
                  <TextInput
                    keyboardType="number-pad"
                    value={intervalDays}
                    onChangeText={setIntervalDays}
                    style={[styles.inputBox, { width: 56, textAlign: 'center', backgroundColor: colors.subTileBg, color: colors.text }]}
                  />
                  <Text style={[styles.smallMuted, { color: colors.muted }]}>days</Text>
                </View>
              )}
            </View>

            <View>
              <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Alert Mode</Text>
              <View style={styles.grid3}>
                {[
                  { id: 'notification', label: 'Notification' },
                  { id: 'alarm', label: 'Alarm' },
                  { id: 'off', label: 'Off' },
                ].map((rm) => (
                  <TouchableOpacity
                    key={rm.id}
                    onPress={() => {
                      setReminderMode(rm.id);
                      if (rm.id === 'off') setReminderTimes([]);
                      else if (reminderTimes.length === 0) setReminderTimes(['08:00']);
                    }}
                    style={[styles.segBtn, { backgroundColor: reminderMode === rm.id ? colors.primary : colors.subTileBg }]}
                  >
                    <Text style={[styles.segText, { color: reminderMode === rm.id ? '#ffffff' : colors.text }]}>
                      {rm.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {reminderMode !== 'off' && (
                <View style={{ marginTop: 8, gap: 6 }}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.tinyLabel, { color: colors.muted }]}>Alert Times (HH:MM)</Text>
                    {reminderTimes.length < 4 && (
                      <TouchableOpacity onPress={() => setReminderTimes((prev) => [...prev, '13:00'])}>
                        <Text style={[styles.tinyBold, { color: colors.primary }]}>+ Add Time</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  <View style={[styles.rowWrap, { gap: 6 }]}>
                    {reminderTimes.map((rt, idx) => (
                      <View key={idx} style={[styles.rowCenter, { gap: 4 }]}>
                        <TextInput
                          value={rt}
                          onChangeText={(val) =>
                            setReminderTimes((prev) => prev.map((t, i) => (i === idx ? val : t)))
                          }
                          placeholder="08:00"
                          placeholderTextColor={colors.muted}
                          style={[styles.inputBox, { width: 78, textAlign: 'center', backgroundColor: colors.subTileBg, color: colors.text }]}
                        />
                        {reminderTimes.length > 1 && (
                          <TouchableOpacity onPress={() => setReminderTimes((prev) => prev.filter((_, i) => i !== idx))}>
                            <X size={13} color="#f43f5e" />
                          </TouchableOpacity>
                        )}
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>

            <TouchableOpacity
              onPress={handleSubmit}
              style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: 6 }]}
            >
              <Text style={styles.primaryBtnText}>
                {editingHabit ? 'Save Changes' : 'Create Habit'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// 10. Custom / Edit Timestamped Log Modal
// ---------------------------------------------------------------------------

function CustomLogEntryModal({ habit, todayKey, editingEntry, colors, onClose, onSubmit }: any) {
  const [amount, setAmount] = useState(
    editingEntry ? String(editingEntry.amount) : String(habit.quickIncrements?.[0] || 1)
  );
  const [time24, setTime24] = useState(editingEntry ? editingEntry.time : getCurrentTime24());
  const [note, setNote] = useState(editingEntry ? editingEntry.note || '' : '');

  const setRelativeTodayTime = (minsAgo: number) => {
    const dt = new Date(Date.now() - minsAgo * 60000);
    setTime24(toDateKey(dt) === todayKey ? getCurrentTime24(dt) : '00:00');
  };

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={[styles.dialogCard, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder, alignItems: 'stretch' }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardHeading, { color: colors.text }]}>
              {editingEntry ? 'Edit Entry' : `Log ${habit.title}`}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <X size={16} color={colors.muted} />
            </TouchableOpacity>
          </View>

          <View>
            <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Amount ({habit.unit})</Text>
            <TextInput
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
              style={[styles.inputBox, { backgroundColor: colors.subTileBg, color: colors.text }]}
            />
          </View>

          <View>
            <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Time (Today Only, HH:MM)</Text>
            <TextInput
              value={time24}
              onChangeText={setTime24}
              placeholder="14:30"
              placeholderTextColor={colors.muted}
              style={[styles.inputBox, { backgroundColor: colors.subTileBg, color: colors.text }]}
            />
          </View>

          <View style={[styles.rowGap8, { justifyContent: 'space-between' }]}>
            {[
              { label: 'Now', mins: 0 },
              { label: '15m ago', mins: 15 },
              { label: '30m ago', mins: 30 },
              { label: '1h ago', mins: 60 },
            ].map((p) => (
              <TouchableOpacity
                key={p.label}
                onPress={() => setRelativeTodayTime(p.mins)}
                style={[styles.segBtn, { flex: 1, backgroundColor: colors.subTileBg }]}
              >
                <Text style={[styles.tinyBold, { color: colors.text }]}>{p.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View>
            <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Note</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Optional note..."
              placeholderTextColor={colors.muted}
              style={[styles.inputBox, { backgroundColor: colors.subTileBg, color: colors.text }]}
            />
          </View>

          <TouchableOpacity
            onPress={() => {
              const num = Number(amount);
              if (Number.isNaN(num) || num <= 0) return;
              onSubmit({ amount: num, time24: time24 || getCurrentTime24(), note });
            }}
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.primaryBtnText}>{editingEntry ? 'Update Log' : 'Save Log'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// 11. Live Session Timer Modal (Stopwatch / Countdown + Auto-Save)
// ---------------------------------------------------------------------------

function LiveHabitTimerModal({ habit, colors, onClose }: any) {
  const targetSeconds = Math.max(60, Math.round((Number(habit.targetValue) || 10) * 60));
  const [elapsedSec, setElapsedSec] = useState(0);
  const [running, setRunning] = useState(true);
  const [countdownMode, setCountdownMode] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setElapsedSec((prev) => prev + 1), 1000);
    return () => clearInterval(id);
  }, [running]);

  const displaySec = countdownMode ? Math.max(0, targetSeconds - elapsedSec) : elapsedSec;

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={[styles.dialogCard, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
          <View style={[styles.rowBetween, { width: '100%' }]}>
            <Text style={[styles.cardHeading, { color: colors.text }]} numberOfLines={1}>
              {habit.title}
            </Text>
            <TouchableOpacity onPress={() => onClose(elapsedSec)}>
              <X size={16} color={colors.muted} />
            </TouchableOpacity>
          </View>

          <View style={[styles.grid2, { width: '100%' }]}>
            <TouchableOpacity
              onPress={() => setCountdownMode(false)}
              style={[styles.segBtn, { flex: 1, backgroundColor: !countdownMode ? colors.primary : colors.subTileBg }]}
            >
              <Text style={[styles.segText, { color: !countdownMode ? '#ffffff' : colors.text }]}>Stopwatch</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setCountdownMode(true)}
              style={[styles.segBtn, { flex: 1, backgroundColor: countdownMode ? colors.primary : colors.subTileBg }]}
            >
              <Text style={[styles.segText, { color: countdownMode ? '#ffffff' : colors.text }]}>
                Countdown ({Math.round(targetSeconds / 60)}m)
              </Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.timerDisplay, { backgroundColor: colors.subTileBg }]}>
            <Text style={[styles.timerClock, { color: colors.text }]}>{formatTimerClock(displaySec)}</Text>
            <Text style={[styles.smallMuted, { color: colors.muted }]}>
              Elapsed: {formatSecondsCompact(elapsedSec)}
            </Text>
          </View>

          <View style={styles.rowGap8}>
            <TouchableOpacity
              onPress={() => setRunning((r) => !r)}
              style={[styles.secondaryBtn, { backgroundColor: colors.subTileBg, flexDirection: 'row', gap: 6 }]}
            >
              {running ? <Pause size={14} color={colors.text} /> : <Play size={14} color={colors.text} />}
              <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
                {running ? 'Pause' : 'Resume'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setRunning(false);
                setElapsedSec(0);
              }}
              style={[styles.secondaryBtn, { backgroundColor: colors.subTileBg, paddingHorizontal: 14 }]}
            >
              <RotateCcw size={15} color={colors.text} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => onClose(elapsedSec)}
            style={[styles.primaryBtn, { width: '100%', backgroundColor: colors.primary }]}
          >
            <Text style={styles.primaryBtnText}>Save {formatSecondsCompact(elapsedSec)}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 12 : 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 20,
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSmallBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandDot: { width: 10, height: 10, borderRadius: 5 },
  brandTitle: { fontSize: 15, fontWeight: '700' },
  toastRow: {
    paddingHorizontal: 16,
    paddingTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  toastPill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, flexShrink: 1 },
  toastText: { color: '#ffffff', fontSize: 11, fontWeight: '700' },
  undoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  undoText: { fontSize: 11, fontWeight: '700' },
  scrollContent: { padding: 16, paddingBottom: 100 },
  sectionGap: { gap: 14 },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowCenter: { flexDirection: 'row', alignItems: 'center' },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  rowGap8: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  grid2: { flexDirection: 'row', gap: 8 },
  grid3: { flexDirection: 'row', gap: 8 },
  grid7: { flexDirection: 'row', gap: 6 },
  grid7Wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  h2: { fontSize: 17, fontWeight: '700' },
  cardHeading: { fontSize: 13, fontWeight: '700' },
  habitTitle: { fontSize: 14, fontWeight: '700' },
  smallText: { fontSize: 12 },
  smallBold: { fontSize: 11, fontWeight: '700' },
  smallMuted: { fontSize: 11 },
  tinyLabel: { fontSize: 10, fontWeight: '500' },
  tinyBold: { fontSize: 10, fontWeight: '700' },
  bigStat: { fontSize: 22, fontWeight: '800' },
  pctText: { fontSize: 12, fontWeight: '800' },
  pillChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  pillChipText: { fontSize: 11, fontWeight: '600' },
  ringWrap: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
  ringText: { position: 'absolute', fontSize: 12, fontWeight: '800' },
  dayCol: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 14, gap: 4 },
  dayCircle: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  filterPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  filterPillText: { fontSize: 11, fontWeight: '700' },
  smallAddBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  dropdownMenu: {
    position: 'absolute',
    right: 0,
    top: 38,
    width: 170,
    borderRadius: 16,
    borderWidth: 1,
    padding: 6,
    zIndex: 40,
    elevation: 8,
  },
  dropdownItem: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 8 },
  dropdownText: { fontSize: 12, fontWeight: '600' },
  iconBox: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  checkBtn: { width: 36, height: 36, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  timerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
  },
  timerBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  progressTrack: { height: 8, borderRadius: 999, overflow: 'hidden', marginTop: 6 },
  progressFill: { height: '100%', borderRadius: 999 },
  chipBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontSize: 11, fontWeight: '700' },
  timelineBox: { marginTop: 10, borderRadius: 16, padding: 10, gap: 4 },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    marginBottom: 6,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 78,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  bottomNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  navItem: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16 },
  navLabel: { fontSize: 10, marginTop: 2 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: { flex: 1, fontSize: 12, paddingVertical: 0 },
  miniIconBtn: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  kpiTile: { flex: 1, paddingVertical: 10, borderRadius: 16, alignItems: 'center' },
  kpiVal: { fontSize: 14, fontWeight: '800' },
  historyCell: { width: '12.5%', aspectRatio: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  calCellEmpty: { width: '12.5%', aspectRatio: 1 },
  detailTile: { padding: 10, borderRadius: 14, marginBottom: 8 },
  tagPill: { fontSize: 10, fontWeight: '600', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  stepCheck: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  weekdayBarsRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 100 },
  weekdayBarCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', marginHorizontal: 2 },
  themeTile: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 16 },
  toggleTrack: { width: 44, height: 24, borderRadius: 12, padding: 2, justifyContent: 'center' },
  toggleThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#ffffff' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  formSheet: {
    width: '100%',
    maxHeight: '88%',
    borderRadius: 28,
    borderWidth: 1,
    padding: 16,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 320,
    borderRadius: 28,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  inputBox: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 12, fontWeight: '600' },
  pickerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 10, borderRadius: 16 },
  pickerCell: { width: '12.5%', aspectRatio: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  segText: { fontSize: 11, fontWeight: '700' },
  primaryBtn: { paddingVertical: 12, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  primaryBtnSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  primaryBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  secondaryBtn: { paddingHorizontal: 16, paddingVertical: 11, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  secondaryBtnText: { fontSize: 12, fontWeight: '700' },
  alarmBadge: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  alarmMeta: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  alarmTitle: { fontSize: 16, fontWeight: '700' },
  snoozeBtn: { flex: 1, paddingVertical: 9, borderRadius: 12, alignItems: 'center' },
  snoozeText: { fontSize: 12, fontWeight: '700' },
  timerDisplay: { width: '100%', paddingVertical: 20, borderRadius: 24, alignItems: 'center', gap: 4 },
  timerClock: { fontSize: 32, fontWeight: '800' },
});
