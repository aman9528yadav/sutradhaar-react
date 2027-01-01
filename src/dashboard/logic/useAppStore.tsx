import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import { router, useFocusEffect } from 'expo-router';
import {
  ALL_TOOLS,
  ActivityItem,
  DEFAULT_PINNED_IDS,
  DEFAULT_WIDGET_CONFIG,
  HabitItem,
  INITIAL_ACTIVITY_FEED,
  INITIAL_HABITS,
  INITIAL_NOTIFICATIONS,
  INITIAL_QUICK_NOTES,
  ToolItem,
  WidgetConfigItem,
} from './toolsData';
import {
  BUDGET_STORAGE_KEY,
  HABIT_STORAGE_KEY,
  KHATA_STORAGE_KEY,
  STORAGE_KEY,
  WARRANTY_PREFS_KEY,
  WARRANTY_STORAGE_KEY,
  ZERO_BUDGET,
  ZERO_KHATA,
  ZERO_WARRANTY,
  buildDashboardHabits,
  deriveBudgetSummary,
  deriveKhataSummary,
  deriveWarrantySummary,
  getHabitDayTotal,
  getHabitTarget,
  getLocalDateKey,
  isHabitDoneOnDate,
} from './derivations';
import type { BudgetSummary, KhataSummary, WarrantySummary } from './derivations';
export type TabId = 'home' | 'tools' | 'pro' | 'profile' | 'settings';

export interface ToastState {
  msg: string;
  icon: string;
}

export function useAppStore(onLaunchTool?: (id: string, tool: ToolItem) => void) {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [activeTool, setActiveTool] = useState<ToolItem | null>(null);
  const [toolCategory, setToolCategory] = useState<'All' | 'Finance' | 'Productivity' | 'Utilities'>('All');
  const [toolQuery, setToolQuery] = useState('');
  const [commandInput, setCommandInput] = useState('');

  const [pinnedIds, setPinnedIds] = useState<string[]>(DEFAULT_PINNED_IDS);
  const [isCustomizingQuickApps, setIsCustomizingQuickApps] = useState(false);

  const [widgetConfig, setWidgetConfig] = useState<WidgetConfigItem[]>(DEFAULT_WIDGET_CONFIG);
  const [isCompactDensity, setIsCompactDensity] = useState(false);

  const [habits, setHabits] = useState<HabitItem[]>(INITIAL_HABITS);
  const [budgetSummary, setBudgetSummary] = useState<BudgetSummary>(ZERO_BUDGET);
  const [khataSummary, setKhataSummary] = useState<KhataSummary>(ZERO_KHATA);
  const [warrantySummary, setWarrantySummary] = useState<WarrantySummary>(ZERO_WARRANTY);
  const [activityFeed, setActivityFeed] = useState<ActivityItem[]>(INITIAL_ACTIVITY_FEED);
  const [dismissedNotifIds, setDismissedNotifIds] = useState<Record<string, boolean>>({});
  const [showNotifications, setShowNotifications] = useState(false);

  const [upiCopied, setUpiCopied] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const habitToolStateRef = useRef<any | null>(null);

  const [hydrated, setHydrated] = useState(false);

  const [nowTime, setNowTime] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNowTime(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  const liveFormattedTime = nowTime
    .toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })
    .toUpperCase();
  const liveFormattedDate = `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][nowTime.getDay()]}, ${nowTime.getDate()} ${
    ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][nowTime.getMonth()]
  }`;

  const currentHour = nowTime.getHours();
  const dynamicGreeting =
    currentHour < 12
      ? 'Good Morning, Aman'
      : currentHour < 17
        ? 'Good Afternoon, Aman'
        : 'Good Evening, Aman';

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.pinnedIds)) {
          const next = parsed.pinnedIds.filter((id: unknown) => typeof id === 'string');
          if (!next.includes('docvault')) next.push('docvault');
          setPinnedIds(next.slice(0, 8));
        }
          if (Array.isArray(parsed.widgetConfig)) setWidgetConfig(parsed.widgetConfig);
          if (typeof parsed.isCompactDensity === 'boolean') setIsCompactDensity(parsed.isCompactDensity);
        }
      } catch {
        // Ignore storage read failures gracefully
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        pinnedIds,
        widgetConfig,
        isCompactDensity,
        habits,
      })
    ).catch(() => {});
  }, [hydrated, pinnedIds, widgetConfig, isCompactDensity, habits]);

  const triggerToast = useCallback((msg: string, icon = '⚡') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ msg, icon });
    toastTimerRef.current = setTimeout(() => setToast(null), 2400);
  }, []);

  const logActivity = useCallback((toolId: string, label: string, meta: string) => {
    setActivityFeed((prev) => [
      { id: `act-${Date.now()}`, toolId, label, meta, time: 'Just now' },
      ...prev.slice(0, 6),
    ]);
  }, []);

  const launchToolById = useCallback(
    (id: string, customLabel?: string) => {
      const found = ALL_TOOLS.find((t) => t.id === id);
      if (!found) return;
      if (found.id === 'stopwatch') {
        router.push('/stopwatch');
        return;
      }
      if (found.id === 'budget') {
        router.push('/budget');
        return;
      }
      if (found.id === 'warranty') {
        router.push('/warranty');
        return;
      }
      if (found.id === 'converter') {
        router.push('/converter');
        return;
      }
      if (found.id === 'khata') {
        router.push('/khata');
        return;
      }
      if (found.id === 'mandi') {
        router.push('/mandi');
        return;
      }
      if (found.id === 'qr') {
        router.push('/qr');
        return;
      }
      if (found.id === 'calculator') {
        router.push('/calculator');
        return;
      }
      if (found.id === 'datecalc') {
        router.push('/datecalc');
        return;
      }
      if (found.id === 'history') {
        router.push('/history');
        return;
      }
      if (found.id === 'vault') {
        router.push('/vault');
        return;
      }
      if (found.id === 'docvault') {
        router.push('/docvault');
        return;
      }
      if (found.id === 'habit') {
        router.push('/habit');
        return;
      }
      if (found.id === 'todo') {
        router.push('/todo');
        return;
      }
      if (found.id === 'calendar') {
        router.push('/calendar');
        return;
      }
      if (found.id === 'discount' || found.id === 'emi' || found.id === 'split') {
        router.push({ pathname: '/pocket', params: { tab: found.id } });
        return;
      }
      setActiveTool(found);
      logActivity(found.id, customLabel || `Launched ${found.name}`, found.category);
      onLaunchTool?.(found.id, found);
    },
    [logActivity, onLaunchTool]
  );

  const togglePinTool = useCallback(
    (id: string) => {
      setPinnedIds((prev) => {
        if (prev.includes(id)) {
          if (prev.length <= 1) {
            triggerToast('Keep at least 1 Quick App pinned', '📌');
            return prev;
          }
          return prev.filter((item) => item !== id);
        }
        if (prev.length >= 8) {
          triggerToast('Max 7 Quick Apps allowed — unpin one first', '⚠️');
          return prev;
        }
        return [...prev, id];
      });
    },
    [triggerToast]
  );

  const movePinnedTool = useCallback((index: number, direction: -1 | 1) => {
    setPinnedIds((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  }, []);

  const resetPinnedTools = useCallback(() => {
    setPinnedIds(DEFAULT_PINNED_IDS);
    triggerToast('Reset to default Quick Apps', '🔄');
  }, [triggerToast]);

  const toggleWidgetVisibility = useCallback((widgetId: WidgetConfigItem['id']) => {
    setWidgetConfig((prev) =>
      prev.map((w) => (w.id === widgetId ? { ...w, visible: !w.visible } : w))
    );
  }, []);

  const moveWidgetOrder = useCallback((index: number, direction: -1 | 1) => {
    setWidgetConfig((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  }, []);

  const resetDashboardLayout = useCallback(() => {
    setWidgetConfig(DEFAULT_WIDGET_CONFIG);
    setIsCompactDensity(false);
    triggerToast('Dashboard layout reset', '🔄');
  }, [triggerToast]);

  const refreshHabitsFromTool = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(HABIT_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.habits)) return;
      habitToolStateRef.current = parsed;
      setHabits(buildDashboardHabits(parsed, getLocalDateKey()));
    } catch {
      // Keep existing habits if the Habit Hub store cannot be read
    }
  }, []);

  const refreshLiveSummaries = useCallback(async () => {
    try {
      const [budgetRaw, khataRaw, warrantyRaw, warrantyPrefsRaw] = await Promise.all([
        AsyncStorage.getItem(BUDGET_STORAGE_KEY),
        AsyncStorage.getItem(KHATA_STORAGE_KEY),
        AsyncStorage.getItem(WARRANTY_STORAGE_KEY),
        AsyncStorage.getItem(WARRANTY_PREFS_KEY),
      ]);
      setBudgetSummary(deriveBudgetSummary(budgetRaw));
      setKhataSummary(deriveKhataSummary(khataRaw));
      setWarrantySummary(deriveWarrantySummary(warrantyRaw, warrantyPrefsRaw));
    } catch {
      // Keep existing summaries if tool storage cannot be read
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshHabitsFromTool();
      refreshLiveSummaries();
    }, [refreshHabitsFromTool, refreshLiveSummaries])
  );

  const toggleHabit = useCallback(
    (id: string) => {
      const toolState = habitToolStateRef.current;
      const dateKey = getLocalDateKey();
      const targetHabit =
        toolState && Array.isArray(toolState.habits)
          ? toolState.habits.find((h: any) => h.id === id)
          : null;

      if (toolState && targetHabit) {
        const wasDone = isHabitDoneOnDate(targetHabit, toolState.logs, dateKey);
        const nextLogs = { ...(toolState.logs || {}) };
        const dayMap = { ...(nextLogs[dateKey] || {}) };

        if (wasDone) {
          delete dayMap[id];
        } else {
          const total = getHabitDayTotal(toolState.logs, dateKey, id);
          const remaining = Math.max(getHabitTarget(targetHabit) - total, 0) || getHabitTarget(targetHabit);
          const now = new Date();
          const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
          dayMap[id] = [
            ...(dayMap[id] || []),
            {
              id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              amount: remaining,
              time,
              note: '',
            },
          ];
        }

        nextLogs[dateKey] = dayMap;
        const nextState = { ...toolState, logs: nextLogs };
        habitToolStateRef.current = nextState;
        setHabits(buildDashboardHabits(nextState, dateKey));
        AsyncStorage.setItem(HABIT_STORAGE_KEY, JSON.stringify(nextState)).catch(() => {});
        triggerToast(
          wasDone ? `Unchecked "${targetHabit.title}"` : `Completed "${targetHabit.title}"`,
          wasDone ? '↩️' : '✅'
        );
        return;
      }

      setHabits((prev) => prev.map((h) => (h.id === id ? { ...h, done: !h.done } : h)));
    },
    [triggerToast]
  );

  const copyUpiId = useCallback(async () => {
    await Clipboard.setStringAsync('amanyadav@okaxis');
    setUpiCopied(true);
    logActivity('qr', 'Copied UPI ID', 'amanyadav@okaxis');
    triggerToast('Copied amanyadav@okaxis', '💳');
    setTimeout(() => setUpiCopied(false), 2000);
  }, [logActivity, triggerToast]);

  const dismissNotification = useCallback((id: string) => {
    setDismissedNotifIds((prev) => ({ ...prev, [id]: true }));
  }, []);

  const clearAllNotifications = useCallback(() => {
    const all: Record<string, boolean> = {};
    INITIAL_NOTIFICATIONS.forEach((n) => {
      all[n.id] = true;
    });
    setDismissedNotifIds(all);
  }, []);

  const pinnedTools = useMemo(
    () => pinnedIds.map((id) => ALL_TOOLS.find((t) => t.id === id)).filter((t): t is ToolItem => Boolean(t)),
    [pinnedIds]
  );

  const visibleTools = useMemo(
    () =>
      ALL_TOOLS.filter((t) => {
        const matchesCat = toolCategory === 'All' || t.category === toolCategory;
        const matchesSearch = t.name.toLowerCase().includes(toolQuery.trim().toLowerCase());
        return matchesCat && matchesSearch;
      }),
    [toolCategory, toolQuery]
  );

  const commandMatches = useMemo(() => {
    const q = commandInput.trim().toLowerCase();
    if (!q) return [];
    return ALL_TOOLS.filter((t) => t.name.toLowerCase().includes(q) || t.id.includes(q)).slice(0, 4);
  }, [commandInput]);

  const handleCommandRun = useCallback(() => {
    const raw = commandInput.trim();
    if (!raw) return;
    const q = raw.toLowerCase();
    const match = commandMatches[0] || ALL_TOOLS.find((t) => q.includes(t.id) || q.includes(t.name.toLowerCase()));
    if (match) {
      launchToolById(match.id);
    } else {
      triggerToast(`No tool found for "${raw}"`, '⚠️');
    }
    setCommandInput('');
  }, [commandInput, commandMatches, launchToolById, logActivity, triggerToast]);

  const notificationsList = useMemo(
    () => INITIAL_NOTIFICATIONS.filter((n) => !dismissedNotifIds[n.id]),
    [dismissedNotifIds]
  );

  const completedHabitsCount = habits.filter((h) => h.done).length;
  const totalDoneCount = completedHabitsCount;
  const dailyProgressPct = habits.length
    ? Math.round((completedHabitsCount / habits.length) * 100)
    : 0;

  return {
    activeTab, setActiveTab,
    activeTool, setActiveTool,
    showNotifications, setShowNotifications,
    toolCategory, setToolCategory,
    toolQuery, setToolQuery,
    visibleTools,
    commandInput, setCommandInput,
    commandMatches, handleCommandRun,
    liveFormattedTime, liveFormattedDate, dynamicGreeting,
    pinnedIds, pinnedTools,
    isCustomizingQuickApps, setIsCustomizingQuickApps,
    togglePinTool, movePinnedTool, resetPinnedTools,
    widgetConfig,
    isCompactDensity, setIsCompactDensity,
    toggleWidgetVisibility, moveWidgetOrder, resetDashboardLayout,
    habits, toggleHabit,
    completedHabitsCount, totalDoneCount, dailyProgressPct,
    quickNotes: INITIAL_QUICK_NOTES,
    notificationsList, dismissNotification, clearAllNotifications,
    activityFeed,
    upiCopied, copyUpiId,
    toast, triggerToast,
    launchToolById,
    budgetSummary,
    khataSummary,
    warrantySummary,
  };
}

export type AppStore = ReturnType<typeof useAppStore>;

