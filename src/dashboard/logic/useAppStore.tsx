import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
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
  CalendarEvent,
  EventCategory,
  TODAY_ISO,
  generateTimelineDays,
} from './panchangData';

const STORAGE_KEY = 'sutradhaar_dashboard_v1';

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

  const [selectedDateIso, setSelectedDateIso] = useState(TODAY_ISO);
  const [panchangExpanded, setPanchangExpanded] = useState(false);
  const [eventCategoryFilter, setEventCategoryFilter] = useState<'All' | EventCategory>('All');
  const [completedEventIds, setCompletedEventIds] = useState<Record<string, boolean>>({});
  const [extraEvents, setExtraEvents] = useState<Record<string, CalendarEvent[]>>({});

  const [pinnedIds, setPinnedIds] = useState<string[]>(DEFAULT_PINNED_IDS);
  const [isCustomizingQuickApps, setIsCustomizingQuickApps] = useState(false);

  const [widgetConfig, setWidgetConfig] = useState<WidgetConfigItem[]>(DEFAULT_WIDGET_CONFIG);
  const [isCustomizingDashboard, setIsCustomizingDashboard] = useState(false);
  const [isCompactDensity, setIsCompactDensity] = useState(false);

  const [habits, setHabits] = useState<HabitItem[]>(INITIAL_HABITS);
  const [activityFeed, setActivityFeed] = useState<ActivityItem[]>(INITIAL_ACTIVITY_FEED);
  const [dismissedNotifIds, setDismissedNotifIds] = useState<Record<string, boolean>>({});
  const [showNotifications, setShowNotifications] = useState(false);

  const [calcLaunchCount, setCalcLaunchCount] = useState(0);
  const [upiCopied, setUpiCopied] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
          if (Array.isArray(parsed.pinnedIds)) setPinnedIds(parsed.pinnedIds);
          if (Array.isArray(parsed.widgetConfig)) setWidgetConfig(parsed.widgetConfig);
          if (typeof parsed.isCompactDensity === 'boolean') setIsCompactDensity(parsed.isCompactDensity);
          if (Array.isArray(parsed.habits)) setHabits(parsed.habits);
          if (parsed.completedEventIds) setCompletedEventIds(parsed.completedEventIds);
          if (parsed.extraEvents) setExtraEvents(parsed.extraEvents);
          if (typeof parsed.calcLaunchCount === 'number') setCalcLaunchCount(parsed.calcLaunchCount);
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
        completedEventIds,
        extraEvents,
        calcLaunchCount,
      })
    ).catch(() => {});
  }, [hydrated, pinnedIds, widgetConfig, isCompactDensity, habits, completedEventIds, extraEvents, calcLaunchCount]);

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
      if (found.id === 'timer') {
        router.push('/timer');
        return;
      }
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
        setCalcLaunchCount((c) => c + 1);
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
          triggerToast('Max 8 Quick Apps allowed — unpin one first', '⚠️');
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
    triggerToast('Reset to default 8 Quick Apps', '🔄');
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

  const toggleHabit = useCallback((id: string) => {
    setHabits((prev) => prev.map((h) => (h.id === id ? { ...h, done: !h.done } : h)));
  }, []);

  const toggleEventDone = useCallback(
    (ev: CalendarEvent) => {
      setCompletedEventIds((prev) => {
        const next = !prev[ev.id];
        if (next) triggerToast(`Completed "${ev.title}"`, '✅');
        return { ...prev, [ev.id]: next };
      });
    },
    [triggerToast]
  );

  const addEvent = useCallback(
    (title: string, time: string, category: EventCategory) => {
      const clean = title.trim();
      if (!clean) return;
      setExtraEvents((prev) => ({
        ...prev,
        [selectedDateIso]: [
          ...(prev[selectedDateIso] || []),
          { id: `custom-${Date.now()}`, title: clean, time: time.trim() || '07:00 PM', category },
        ],
      }));
      logActivity('calendar', `Scheduled "${clean}"`, category);
      triggerToast(`${category} event added`, '📅');
    },
    [selectedDateIso, logActivity, triggerToast]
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

  const timelineDays = useMemo(() => generateTimelineDays(), []);
  const todayIndex = useMemo(
    () => Math.max(0, timelineDays.findIndex((d) => d.iso === TODAY_ISO)),
    [timelineDays]
  );
  const activeTimelineDay = useMemo(
    () => timelineDays.find((d) => d.iso === selectedDateIso) || timelineDays[todayIndex],
    [timelineDays, selectedDateIso, todayIndex]
  );

  const allDayEvents = useMemo(
    () => [...activeTimelineDay.events, ...(extraEvents[activeTimelineDay.iso] || [])],
    [activeTimelineDay, extraEvents]
  );
  const activeDayEvents = useMemo(
    () =>
      eventCategoryFilter === 'All'
        ? allDayEvents
        : allDayEvents.filter((ev) => ev.category === eventCategoryFilter),
    [allDayEvents, eventCategoryFilter]
  );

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
  const completedEventsCount = Object.values(completedEventIds).filter(Boolean).length;
  const totalDoneCount = completedHabitsCount + completedEventsCount;
  const dailyProgressPct = Math.round((completedHabitsCount / habits.length) * 100);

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
    isCustomizingDashboard, setIsCustomizingDashboard,
    isCompactDensity, setIsCompactDensity,
    toggleWidgetVisibility, moveWidgetOrder, resetDashboardLayout,
    TODAY_ISO, timelineDays, todayIndex,
    selectedDateIso, setSelectedDateIso,
    activeTimelineDay,
    panchangExpanded, setPanchangExpanded,
    eventCategoryFilter, setEventCategoryFilter,
    allDayEvents, activeDayEvents,
    extraEvents,
    completedEventIds, toggleEventDone, addEvent,
    habits, toggleHabit,
    completedHabitsCount, totalDoneCount, dailyProgressPct,
    quickNotes: INITIAL_QUICK_NOTES,
    notificationsList, dismissNotification, clearAllNotifications,
    activityFeed,
    calcLaunchCount,
    upiCopied, copyUpiId,
    toast, triggerToast,
    launchToolById,
  };
}

export type AppStore = ReturnType<typeof useAppStore>;
