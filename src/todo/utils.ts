import { PRIORITIES, REPEAT_OPTIONS, WEEKDAYS } from './constants';

export const getTodayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

export const addDaysISO = (isoStr: string, delta: number) => {
  const base = /^\d{4}-\d{2}-\d{2}$/.test(isoStr) ? isoStr : getTodayISO();
  const [y, m, d] = base.split('-').map(Number);
  const dt = new Date(y || 2026, (m || 1) - 1, (d || 1) + (Number(delta) || 0));
  if (Number.isNaN(dt.getTime())) return getTodayISO();
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
};

export const addMonthsISO = (isoStr: string, monthsDelta: number) => {
  const base = /^\d{4}-\d{2}-\d{2}$/.test(isoStr) ? isoStr : getTodayISO();
  const [y, m, d] = base.split('-').map(Number);
  const targetMonthIndex = (m || 1) - 1 + (Number(monthsDelta) || 0);
  const targetYear = (y || 2026) + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const maxDay = new Date(targetYear, normalizedMonth + 1, 0).getDate();
  const clampedDay = Math.min(d || 1, maxDay);
  return `${targetYear}-${String(normalizedMonth + 1).padStart(2, '0')}-${String(
    clampedDay
  ).padStart(2, '0')}`;
};

export const addYearsISO = (isoStr: string, yearsDelta: number) => {
  const base = /^\d{4}-\d{2}-\d{2}$/.test(isoStr) ? isoStr : getTodayISO();
  const [y, m, d] = base.split('-').map(Number);
  const targetYear = (y || 2026) + (Number(yearsDelta) || 0);
  const maxDay = new Date(targetYear, m || 1, 0).getDate();
  const clampedDay = Math.min(d || 1, maxDay);
  return `${targetYear}-${String(m || 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
};

export const diffDaysISO = (startKey: string, endKey: string) => {
  if (!startKey || !endKey) return 0;
  const [sy, sm, sd] = String(startKey).split('-').map(Number);
  const [ey, em, ed] = String(endKey).split('-').map(Number);
  const sUtc = Date.UTC(sy || 2026, (sm || 1) - 1, sd || 1);
  const eUtc = Date.UTC(ey || 2026, (em || 1) - 1, ed || 1);
  return Math.round((eUtc - sUtc) / 86400000);
};

export const formatDateShort = (isoStr: string) => {
  if (!isoStr) return 'No date';
  const today = getTodayISO();
  if (isoStr === today) return 'Today';
  if (isoStr === addDaysISO(today, 1)) return 'Tomorrow';
  if (isoStr === addDaysISO(today, -1)) return 'Yesterday';
  const parts = isoStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoStr;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return Number.isNaN(dt.getTime())
    ? isoStr
    : dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export const parseTimeToMinutes = (timeStr?: string): number | null => {
  if (!timeStr) return null;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
};

export const formatMinutesTo12h = (mins: number) => {
  const clamped = Math.max(0, Math.min(1439, Math.round(Number(mins) || 0)));
  const h24 = Math.floor(clamped / 60);
  const m = String(clamped % 60).padStart(2, '0');
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${m} ${suffix}`;
};

export const minutesToHHMM = (mins: number) => {
  const clamped = Math.max(0, Math.min(1439, Math.round(Number(mins) || 0)));
  return `${String(Math.floor(clamped / 60)).padStart(2, '0')}:${String(clamped % 60).padStart(
    2,
    '0'
  )}`;
};

export const formatHourLabel = (h: number) => formatMinutesTo12h(h * 60);
export const formatTimeSlotLabel = (timeStr: string) => {
  const mins = parseTimeToMinutes(timeStr);
  return mins === null ? '12:00 AM' : formatMinutesTo12h(mins);
};

export const formatClock = (seconds: number) => {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export const getDayOfWeekISO = (isoStr: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) return null;
  const [y, m, d] = isoStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return Number.isNaN(dt.getTime()) ? null : dt.getDay();
};

// --- Repeat & Task Helpers ---
export const normalizeRepeatRule = (task: any) => {
  const rule = task?.repeatRule || task?.repeatConfig || {};
  const type =
    rule.type || (typeof task?.repeat === 'string' ? task.repeat : '') || task?.recurrence || 'none';
  return {
    type,
    interval: Math.max(1, Number(rule.interval) || 1),
    unit: rule.unit || 'weeks',
    weekdays: Array.isArray(rule.weekdays) ? rule.weekdays : [],
  };
};

export const normalizeTask = (raw: any) => {
  const t = raw && typeof raw === 'object' ? raw : {};
  const repeatRule = normalizeRepeatRule(t);
  const completed = Boolean(t.completed || t.status === 'done');
  const durationMin = Math.max(5, Number(t.durationMin ?? t.duration) || 30);
  return {
    id: t.id || `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: String(t.title || 'Untitled Task'),
    notes: String(t.notes || ''),
    priority: PRIORITIES[t.priority] ? t.priority : 'medium',
    status: t.status || (completed ? 'done' : 'todo'),
    startDate: typeof t.startDate === 'string' ? t.startDate : '',
    dueDate: typeof t.dueDate === 'string' ? t.dueDate : '',
    dueTime: t.dueTime || '',
    recurrence: repeatRule.type,
    repeat: repeatRule.type,
    repeatRule,
    repeatConfig: {
      interval: repeatRule.interval,
      unit: repeatRule.unit,
      weekdays: repeatRule.weekdays,
    },
    projectId: t.projectId || '',
    tags: Array.isArray(t.tags) ? t.tags : [],
    waitingOn: t.waitingOn || '',
    durationMin,
    duration: durationMin,
    pomodoros: Math.max(0, Number(t.pomodoros) || 0),
    completed,
    completedAt: completed ? t.completedAt || new Date().toISOString() : null,
    createdAt: t.createdAt || t.startDate || t.dueDate || getTodayISO(),
    subtasks: Array.isArray(t.subtasks) ? t.subtasks : [],
  };
};

export const getRepeatLabel = (task: any) => {
  const rule = normalizeRepeatRule(task);
  if (rule.type === 'none') return null;
  if (rule.type === 'daily') return 'Daily';
  if (rule.type === 'weekly') return 'Weekly';
  if (rule.type === 'monthly') return 'Monthly';
  if (rule.type === 'yearly') return 'Yearly';
  const dayNames = rule.weekdays
    .map((d: number) => WEEKDAYS.find((w) => w.value === d)?.short)
    .filter(Boolean);
  if (dayNames.length === 6 && !rule.weekdays.includes(0)) return 'Mon-Sat (Skip Sun)';
  if (dayNames.length > 0) {
    return `Every ${rule.interval > 1 ? `${rule.interval}w ` : ''}${dayNames.join('/')}`;
  }
  return `Every ${rule.interval} ${rule.unit}`;
};

export const isTaskVisibleOnDate = (task: any, dateStr: string) => {
  if (!task || !dateStr) return false;
  const rule = normalizeRepeatRule(task);
  const repeatType = rule.type || 'none';
  const weekdays = rule.weekdays;
  const startAnchor = task.startDate || '';
  const dueAnchor = task.dueDate || '';
  const targetDow = getDayOfWeekISO(dateStr);

  if (repeatType === 'custom' && Array.isArray(weekdays) && weekdays.length > 0) {
    const afterStart = !startAnchor || dateStr >= startAnchor;
    return afterStart && targetDow !== null && weekdays.includes(targetDow);
  }

  if (!dueAnchor && repeatType !== 'none') {
    if (startAnchor && dateStr < startAnchor) return false;
    if (repeatType === 'daily') return true;
    if (!startAnchor) return dateStr === getTodayISO();
    const [, sm, sd] = startAnchor.split('-').map(Number);
    const [, tm, td] = dateStr.split('-').map(Number);
    if (repeatType === 'weekly') return getDayOfWeekISO(startAnchor) === targetDow && dateStr >= startAnchor;
    if (repeatType === 'monthly') return sd === td && dateStr >= startAnchor;
    if (repeatType === 'yearly') return sm === tm && sd === td && dateStr >= startAnchor;
    if (repeatType === 'custom') {
      const span = Math.max(1, Number(rule.interval) || 1);
      const daysDiff = diffDaysISO(startAnchor, dateStr);
      if (rule.unit === 'days') return daysDiff >= 0 && daysDiff % span === 0;
      if (rule.unit === 'weeks') return daysDiff >= 0 && daysDiff % (span * 7) === 0;
      return daysDiff >= 0;
    }
  }

  if (startAnchor && dueAnchor && startAnchor <= dateStr && dateStr <= dueAnchor) return true;
  if (dueAnchor) return dueAnchor === dateStr;
  if (startAnchor) return dateStr >= startAnchor;
  return false;
};

export const computeNextOccurrenceDate = (baseDateKey: string, task: any) => {
  const rule = normalizeRepeatRule(task);
  if (rule.type === 'none') return null;
  const anchor = baseDateKey || task?.startDate || getTodayISO();
  if (rule.type === 'daily') return addDaysISO(anchor, 1);
  if (rule.type === 'weekly') return addDaysISO(anchor, 7);
  if (rule.type === 'monthly') return addMonthsISO(anchor, 1);
  if (rule.type === 'yearly') return addYearsISO(anchor, 1);
  if (rule.type === 'custom') {
    const interval = Math.max(1, Number(rule.interval) || 1);
    if (Array.isArray(rule.weekdays) && rule.weekdays.length > 0) {
      for (let offset = 1; offset <= 21; offset += 1) {
        const candidate = addDaysISO(anchor, offset);
        const dow = getDayOfWeekISO(candidate);
        if (dow !== null && rule.weekdays.includes(dow)) return candidate;
      }
    }
    if (rule.unit === 'days') return addDaysISO(anchor, interval);
    if (rule.unit === 'weeks') return addDaysISO(anchor, interval * 7);
    if (rule.unit === 'months') return addMonthsISO(anchor, interval);
    if (rule.unit === 'years') return addYearsISO(anchor, interval);
  }
  return null;
};

export const parseQuickInput = (rawText: string) => {
  let text = String(rawText || '').trim();
  let priority = 'medium';
  const today = getTodayISO();
  let dueDate = today;
  let startDate = today;
  let repeatType = 'none';
  let durationMin = 30;
  const tags: string[] = [];

  if (/!urgent|!high/i.test(text)) {
    priority = 'high';
    text = text.replace(/!urgent|!high/gi, '');
  } else if (/!low/i.test(text)) {
    priority = 'low';
    text = text.replace(/!low/gi, '');
  }

  if (/\b(?:nodue|no-due)\b/i.test(text)) {
    dueDate = '';
    text = text.replace(/\b(?:nodue|no-due)\b/gi, '');
  }

  const startIsoMatch = text.match(/\bstart:(\d{4}-\d{2}-\d{2})\b/i);
  if (startIsoMatch) {
    startDate = startIsoMatch[1];
    text = text.replace(startIsoMatch[0], '');
  } else if (/\bfrom:tomorrow\b/i.test(text)) {
    startDate = addDaysISO(today, 1);
    text = text.replace(/\bfrom:tomorrow\b/gi, '');
  } else if (/\bfrom:today\b/i.test(text)) {
    startDate = today;
    text = text.replace(/\bfrom:today\b/gi, '');
  }

  if (/\btomorrow\b/i.test(text)) {
    dueDate = addDaysISO(today, 1);
    if (!startIsoMatch && !/\bfrom:/i.test(rawText)) startDate = dueDate;
    text = text.replace(/\btomorrow\b/gi, '');
  }

  const hourMatch = text.match(/\b(\d{1,2})h\b/i);
  const minMatch = text.match(/\b(\d{1,3})m\b/i);
  if (hourMatch) {
    durationMin = Math.max(5, Number(hourMatch[1]) * 60);
    text = text.replace(hourMatch[0], '');
  } else if (minMatch) {
    durationMin = Math.max(5, Number(minMatch[1]));
    text = text.replace(minMatch[0], '');
  }

  if (/\bevery\s+week\b|\bweekly\b/i.test(text)) {
    repeatType = 'weekly';
    text = text.replace(/\bevery\s+week\b|\bweekly\b/gi, '');
  } else if (/\bevery\s+day\b|\bdaily\b/i.test(text)) {
    repeatType = 'daily';
    text = text.replace(/\bevery\s+day\b|\bdaily\b/gi, '');
  } else if (/\bevery\s+month\b|\bmonthly\b/i.test(text)) {
    repeatType = 'monthly';
    text = text.replace(/\bevery\s+month\b|\bmonthly\b/gi, '');
  } else if (/\bevery\s+year\b|\byearly\b/i.test(text)) {
    repeatType = 'yearly';
    text = text.replace(/\bevery\s+year\b|\byearly\b/gi, '');
  }

  const tagMatches = text.match(/#[a-zA-Z0-9_-]+/g);
  if (tagMatches) {
    tagMatches.forEach((tg) => tags.push(tg.slice(1).toLowerCase()));
    text = text.replace(/#[a-zA-Z0-9_-]+/g, '');
  }

  return {
    title: text.replace(/\s{2,}/g, ' ').trim() || rawText.trim(),
    priority,
    startDate,
    dueDate,
    repeatType,
    durationMin,
    tags,
  };
};

// --- ErrorBoundary ---
