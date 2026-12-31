import { Vibration } from 'react-native';

export const STORAGE_KEY = 'habit_hub_mobile_state_v3';

export function toDateKey(dateObj: Date = new Date()): string {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDaysToKey(key: string, deltaDays: number): string {
  const dt = parseDateKey(key);
  dt.setDate(dt.getDate() + deltaDays);
  return toDateKey(dt);
}

export function getCurrentTime24(dateObj: Date = new Date()): string {
  const hh = String(dateObj.getHours()).padStart(2, '0');
  const mm = String(dateObj.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatTimeDisplay(time24: string, use24h = false): string {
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

export function formatRelativeTime(dateKey: string, time24: string, todayKey: string): string {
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

export function formatSecondsCompact(totalSeconds: number): string {
  const sec = Math.max(0, Math.round(Number(totalSeconds) || 0));
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  const remSec = sec % 60;
  if (remSec === 0) return `${mins}m`;
  return `${mins}m ${remSec}s`;
}

export function formatHabitValue(habit: any, amount: number): string {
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

export function formatTimerClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function triggerFeedback(settings: any, kind: 'tap' | 'complete' | 'alarm' = 'tap') {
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

export function isHabitScheduledOnDate(habit: any, dateKey: string): boolean {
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

export function getHabitDayAmount(logs: any, dateKey: string, habitId: string): number {
  const entries = logs?.[dateKey]?.[habitId] || [];
  return entries.reduce((sum: number, item: any) => sum + (Number(item.amount) || 0), 0);
}

export function getHabitDayCompletionRatio(habit: any, logs: any, dateKey: string): number {
  const target = Math.max(0.01, Number(habit.targetValue) || 1);
  if (habit.trackingType === 'checkmark') {
    const amt = getHabitDayAmount(logs, dateKey, habit.id);
    return amt >= 1 ? 1 : 0;
  }
  const amt = getHabitDayAmount(logs, dateKey, habit.id);
  return Math.min(1, amt / target);
}

export function computeHabitStreak(habit: any, logs: any, restDays: any, todayKey: string) {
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
