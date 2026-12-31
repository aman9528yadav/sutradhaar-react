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
  CalendarEvent,
  EventCategory,
  TODAY_ISO,
  generateTimelineDays,
} from './panchangData';

const STORAGE_KEY = 'sutradhaar_dashboard_v1';
const HABIT_STORAGE_KEY = 'habit_hub_mobile_state_v3';
const BUDGET_STORAGE_KEY = 'arthaflow_fintech_v3';
const KHATA_STORAGE_KEY = 'apna_khata_pro_state_v2';
const WARRANTY_STORAGE_KEY = 'warranty_vault_items_v3';
const WARRANTY_PREFS_KEY = 'warranty_vault_prefs_v2';

interface BudgetSummary {
  balance: number;
  spent: number;
  currency: string;
}

interface KhataSummary {
  toReceive: number;
  toPay: number;
  overdueCount: number;
}

interface WarrantySummary {
  total: number;
  expiring: number;
  expired: number;
  nearest: { name: string; days: number } | null;
}

const ZERO_BUDGET: BudgetSummary = { balance: 0, spent: 0, currency: 'INR' };
const ZERO_KHATA: KhataSummary = { toReceive: 0, toPay: 0, overdueCount: 0 };
const ZERO_WARRANTY: WarrantySummary = { total: 0, expiring: 0, expired: 0, nearest: null };

function parseJsonSafe(raw: string | null): any {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function deriveBudgetSummary(raw: string | null): BudgetSummary {
  const parsed = parseJsonSafe(raw);
  if (!parsed || typeof parsed !== 'object') return ZERO_BUDGET;
  const accounts = Array.isArray(parsed.accounts) ? parsed.accounts : [];
  const txns = Array.isArray(parsed.transactions) ? parsed.transactions : [];
  const balance = accounts.reduce((sum: number, acc: any) => sum + (Number(acc.balance) || 0), 0);
  const now = new Date();
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const spent = txns
    .filter((tx: any) => tx?.type === 'expense' && typeof tx?.date === 'string' && tx.date.startsWith(monthPrefix))
    .reduce((sum: number, tx: any) => sum + (Number(tx.amount) || 0), 0);
  return {
    balance,
    spent,
    currency: parsed.settings?.currency || 'INR',
  };
}

function deriveKhataSummary(raw: string | null): KhataSummary {
  const parsed = parseJsonSafe(raw);
  if (!parsed || typeof parsed !== 'object') return ZERO_KHATA;
  const parties: any[] = Array.isArray(parsed.parties) ? parsed.parties : [];
  const entries: any[] = Array.isArray(parsed.entries) ? parsed.entries : [];
  const totals: Record<string, { gave: number; got: number }> = {};
  parties.forEach((p: any) => {
    totals[p.id] = { gave: 0, got: 0 };
  });
  const todayKey = getLocalDateKey();
  const overduePartyIds = new Set<string>();
  entries.forEach((entry: any) => {
    const bucket = totals[entry?.partyId];
    if (!bucket) return;
    const amt = Number(entry.amount) || 0;
    if (entry.type === 'gave') bucket.gave += amt;
    else bucket.got += amt;
    if (entry.dueDate && !entry.settled && entry.dueDate < todayKey) {
      overduePartyIds.add(entry.partyId);
    }
  });

  let toReceive = 0;
  let toPay = 0;
  let overdueCount = 0;
  parties.forEach((party: any) => {
    const bucket = totals[party.id] || { gave: 0, got: 0 };
    const net = party.type === 'customer' ? bucket.gave - bucket.got : bucket.got - bucket.gave;
    if (party.type === 'customer') {
      if (net > 0) toReceive += net;
      else if (net < 0) toPay += Math.abs(net);
    } else {
      if (net > 0) toPay += net;
      else if (net < 0) toReceive += Math.abs(net);
    }
    if (overduePartyIds.has(party.id) && Math.abs(net) > 0) overdueCount += 1;
  });

  return { toReceive, toPay, overdueCount };
}

function deriveWarrantySummary(rawItems: string | null, rawPrefs: string | null): WarrantySummary {
  const items = parseJsonSafe(rawItems);
  if (!Array.isArray(items) || items.length === 0) return ZERO_WARRANTY;
  const prefs = parseJsonSafe(rawPrefs);
  const cadence = [90, 30, 7].includes(Number(prefs?.reminderCadenceDays))
    ? Number(prefs.reminderCadenceDays)
    : 30;
  const now = new Date(`${getLocalDateKey()}T00:00:00`).getTime();
  const msPerDay = 1000 * 60 * 60 * 24;

  let expiring = 0;
  let expired = 0;
  let nearest: { name: string; days: number } | null = null;

  items.forEach((item: any) => {
    if (!item?.expirationDate) return;
    const end = new Date(`${item.expirationDate}T00:00:00`).getTime();
    if (Number.isNaN(end)) return;
    const days = Math.round((end - now) / msPerDay);
    if (days < 0) {
      expired += 1;
      return;
    }
    if (days <= cadence) expiring += 1;
    if (!nearest || days < nearest.days) {
      nearest = { name: item.name || item.brand || 'Warranty', days };
    }
  });

  return { total: items.length, expiring, expired, nearest };
}

const HABIT_ICON_EMOJI: Record<string, string> = {
  droplets: '💧',
  footprints: '👣',
  yoga: '🧘',
  book: '📚',
  dumbbell: '💪',
  brain: '🧠',
  coffee: '☕',
  moon: '🌙',
  heart: '❤️',
  briefcase: '💼',
  wallet: '💰',
  target: '🎯',
  check: '✅',
  sunrise: '🌅',
  sunset: '🌇',
  smile: '😊',
  zap: '⚡',
  shield: '🛡️',
  music: '🎵',
  laptop: '💻',
  award: '🏆',
};

const HABIT_COLORS = ['#38BDF8', '#A3E635', '#FBBF24', '#F43F5E', '#A78BFA', '#2DD4BF', '#FB7185', '#F97316'];

function getLocalDateKey(dateObj: Date = new Date()): string {
  return `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(
    dateObj.getDate()
  ).padStart(2, '0')}`;
}

function parseLocalDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function isHabitScheduledOnDate(habit: any, dateKey: string): boolean {
  if (!habit || habit.status !== 'active') return false;
  if (habit.startDate && dateKey < habit.startDate) return false;
  const dt = parseLocalDateKey(dateKey);
  if (habit.scheduleType === 'weekdays') {
    return Array.isArray(habit.weekdays) && habit.weekdays.includes(dt.getDay());
  }
  if (habit.scheduleType === 'interval') {
    const step = Math.max(1, Number(habit.intervalDays) || 2);
    const startDt = parseLocalDateKey(habit.startDate || dateKey);
    const diffDays = Math.floor((dt.getTime() - startDt.getTime()) / 86400000);
    return diffDays >= 0 && diffDays % step === 0;
  }
  return true;
}

function getHabitTarget(habit: any): number {
  return habit.trackingType === 'checkmark' ? 1 : Math.max(0.01, Number(habit.targetValue) || 1);
}

function getHabitDayTotal(logs: any, dateKey: string, habitId: string): number {
  const entries = logs?.[dateKey]?.[habitId];
  if (!Array.isArray(entries)) return 0;
  return entries.reduce((sum: number, item: any) => sum + (Number(item.amount) || 0), 0);
}

function isHabitDoneOnDate(habit: any, logs: any, dateKey: string): boolean {
  return getHabitDayTotal(logs, dateKey, habit.id) >= getHabitTarget(habit) - 1e-9;
}

function formatHabitProgressMeta(habit: any, logs: any, dateKey: string): string {
  if (habit.trackingType === 'checkmark') {
    return isHabitDoneOnDate(habit, logs, dateKey) ? 'Done' : 'Pending';
  }
  const total = Number(getHabitDayTotal(logs, dateKey, habit.id).toFixed(2));
  const target = Number(getHabitTarget(habit));
  const unit = habit.unit ? ` ${habit.unit}` : '';
  return `${total}/${target}${unit}`;
}

function buildDashboardHabits(habitState: any, dateKey: string): HabitItem[] {
  const list = Array.isArray(habitState?.habits) ? habitState.habits : [];
  return list
    .filter((habit: any) => isHabitScheduledOnDate(habit, dateKey))
    .map((habit: any, idx: number) => ({
      id: habit.id,
      label: habit.title || 'Habit',
      meta: formatHabitProgressMeta(habit, habitState?.logs, dateKey),
      emoji: HABIT_ICON_EMOJI[habit.icon] || '🎯',
      done: isHabitDoneOnDate(habit, habitState?.logs, dateKey),
      color: HABIT_COLORS[idx % HABIT_COLORS.length],
    }));
}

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
  const [budgetSummary, setBudgetSummary] = useState<BudgetSummary>(ZERO_BUDGET);
  const [khataSummary, setKhataSummary] = useState<KhataSummary>(ZERO_KHATA);
  const [warrantySummary, setWarrantySummary] = useState<WarrantySummary>(ZERO_WARRANTY);
  const [activityFeed, setActivityFeed] = useState<ActivityItem[]>(INITIAL_ACTIVITY_FEED);
  const [dismissedNotifIds, setDismissedNotifIds] = useState<Record<string, boolean>>({});
  const [showNotifications, setShowNotifications] = useState(false);

  const [calcLaunchCount, setCalcLaunchCount] = useState(0);
  const [timerLaunchCount, setTimerLaunchCount] = useState(0);
  const [timerLaunchDate, setTimerLaunchDate] = useState(getLocalDateKey());
  const timerLaunchDateRef = useRef(timerLaunchDate);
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
          if (Array.isArray(parsed.pinnedIds)) setPinnedIds(parsed.pinnedIds);
          if (Array.isArray(parsed.widgetConfig)) setWidgetConfig(parsed.widgetConfig);
          if (typeof parsed.isCompactDensity === 'boolean') setIsCompactDensity(parsed.isCompactDensity);
          if (parsed.completedEventIds) setCompletedEventIds(parsed.completedEventIds);
          if (parsed.extraEvents) setExtraEvents(parsed.extraEvents);
          if (typeof parsed.calcLaunchCount === 'number') setCalcLaunchCount(parsed.calcLaunchCount);
          if (typeof parsed.timerLaunchCount === 'number') {
            const savedDate = parsed.timerLaunchDate;
            const today = getLocalDateKey();
            if (savedDate === today) {
              setTimerLaunchCount(parsed.timerLaunchCount);
              setTimerLaunchDate(savedDate);
              timerLaunchDateRef.current = savedDate;
            } else {
              setTimerLaunchCount(0);
              setTimerLaunchDate(today);
              timerLaunchDateRef.current = today;
            }
          }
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
        timerLaunchCount,
        timerLaunchDate,
      })
    ).catch(() => {});
  }, [hydrated, pinnedIds, widgetConfig, isCompactDensity, habits, completedEventIds, extraEvents, calcLaunchCount, timerLaunchCount, timerLaunchDate]);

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
        const today = getLocalDateKey();
        if (timerLaunchDateRef.current !== today) {
          timerLaunchDateRef.current = today;
          setTimerLaunchCount(1);
        } else {
          setTimerLaunchCount((prev) => prev + 1);
        }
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
      if (found.id === 'habit') {
        router.push('/habit');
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
    timerLaunchCount,
    upiCopied, copyUpiId,
    toast, triggerToast,
    launchToolById,
    budgetSummary,
    khataSummary,
    warrantySummary,
  };
}

export type AppStore = ReturnType<typeof useAppStore>;
