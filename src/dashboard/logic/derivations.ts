import type { HabitItem } from './toolsData';
export const STORAGE_KEY = 'sutradhaar_dashboard_v1';
export const HABIT_STORAGE_KEY = 'habit_hub_mobile_state_v3';
export const BUDGET_STORAGE_KEY = 'arthaflow_fintech_v3';
export const KHATA_STORAGE_KEY = 'apna_khata_pro_state_v2';
export const WARRANTY_STORAGE_KEY = 'warranty_vault_items_v3';
export const WARRANTY_PREFS_KEY = 'warranty_vault_prefs_v2';

export interface BudgetSummary {
  balance: number;
  spent: number;
  currency: string;
}

export interface KhataSummary {
  toReceive: number;
  toPay: number;
  overdueCount: number;
}

export interface WarrantySummary {
  total: number;
  expiring: number;
  expired: number;
  nearest: { name: string; days: number } | null;
}

export const ZERO_BUDGET: BudgetSummary = { balance: 0, spent: 0, currency: 'INR' };
export const ZERO_KHATA: KhataSummary = { toReceive: 0, toPay: 0, overdueCount: 0 };
export const ZERO_WARRANTY: WarrantySummary = { total: 0, expiring: 0, expired: 0, nearest: null };

export function parseJsonSafe(raw: string | null): any {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function deriveBudgetSummary(raw: string | null): BudgetSummary {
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

export function deriveKhataSummary(raw: string | null): KhataSummary {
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

export function deriveWarrantySummary(rawItems: string | null, rawPrefs: string | null): WarrantySummary {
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

export function getLocalDateKey(dateObj: Date = new Date()): string {
  return `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(
    dateObj.getDate()
  ).padStart(2, '0')}`;
}

function parseLocalDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function isHabitScheduledOnDate(habit: any, dateKey: string): boolean {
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

export function getHabitTarget(habit: any): number {
  return habit.trackingType === 'checkmark' ? 1 : Math.max(0.01, Number(habit.targetValue) || 1);
}

export function getHabitDayTotal(logs: any, dateKey: string, habitId: string): number {
  const entries = logs?.[dateKey]?.[habitId];
  if (!Array.isArray(entries)) return 0;
  return entries.reduce((sum: number, item: any) => sum + (Number(item.amount) || 0), 0);
}

export function isHabitDoneOnDate(habit: any, logs: any, dateKey: string): boolean {
  return getHabitDayTotal(logs, dateKey, habit.id) >= getHabitTarget(habit) - 1e-9;
}

export function formatHabitProgressMeta(habit: any, logs: any, dateKey: string): string {
  if (habit.trackingType === 'checkmark') {
    return isHabitDoneOnDate(habit, logs, dateKey) ? 'Done' : 'Pending';
  }
  const total = Number(getHabitDayTotal(logs, dateKey, habit.id).toFixed(2));
  const target = Number(getHabitTarget(habit));
  const unit = habit.unit ? ` ${habit.unit}` : '';
  return `${total}/${target}${unit}`;
}

export function buildDashboardHabits(habitState: any, dateKey: string): HabitItem[] {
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

