import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  StyleSheet,
  StatusBar,
  Vibration,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useTheme } from '../dashboard/theme/ThemeContext';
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

import { styles } from './styles';
import {
  STORAGE_KEY,
  toDateKey,
  parseDateKey,
  addDaysToKey,
  getCurrentTime24,
  formatTimeDisplay,
  formatRelativeTime,
  formatSecondsCompact,
  formatHabitValue,
  formatTimerClock,
  triggerFeedback,
  isHabitScheduledOnDate,
  getHabitDayAmount,
  getHabitDayCompletionRatio,
  computeHabitStreak,
} from './utils';
import {
  THEME_ORDER,
  THEMES,
  ICON_MAP,
  HabitIcon,
  CATEGORIES,
  ROUTINE_PACKS,
  createInitialData,
} from './constants';

// Main App Component (React Native)
// ---------------------------------------------------------------------------

import { TodayDashboardScreen } from './components/TodayDashboardScreen';
import { AllHabitsScreen } from './components/AllHabitsScreen';
import { HabitDetailsScreen } from './components/HabitDetailsScreen';
import { CalendarScreen } from './components/CalendarScreen';
import { InsightsScreen } from './components/InsightsScreen';
import { RoutinePacksScreen } from './components/RoutinePacksScreen';
import { JournalScreen } from './components/JournalScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { HabitFormModal } from './components/HabitFormModal';
import { CustomLogEntryModal } from './components/CustomLogEntryModal';
import { LiveHabitTimerModal } from './components/LiveHabitTimerModal';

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
  // Dark mode follows the app-wide global theme (no per-tool toggle).
  const { isDark } = useTheme();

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
