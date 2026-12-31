import React, { Component, useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  StyleSheet,
  Platform,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../dashboard/theme/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import Svg, { Circle } from 'react-native-svg';
import {
  Calendar,
  CalendarDays,
  CheckCircle2,
  Circle as CircleIcon,
  Clock,
  Plus,
  Trash2,
  Edit3,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  BarChart3,
  Settings,
  Sparkles,
  Timer,
  Play,
  Pause,
  Flag,
  Tag,
  FolderKanban,
  Layers,
  Repeat,
  X,
  Check,
  Download,
  Upload,
  Filter,
  SlidersHorizontal,
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  Copy,
} from 'lucide-react-native';

// --- Versioned Storage Keys (v14) ---
const STORAGE_KEYS = {
  tasks: 'taskflow_v14_tasks',
  projects: 'taskflow_v14_projects',
  smartLists: 'taskflow_v14_smartlists',
  settings: 'taskflow_v14_settings',
};

// --- Constants ---
const PRIORITIES: Record<string, { label: string; color: string; bg: string }> = {
  high: { label: 'High', color: '#f43f5e', bg: 'rgba(244, 63, 94, 0.14)' },
  medium: { label: 'Medium', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.14)' },
  low: { label: 'Low', color: '#059669', bg: 'rgba(16, 185, 129, 0.14)' },
};

const REPEAT_OPTIONS = [
  { id: 'none', label: 'One-time' },
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'yearly', label: 'Yearly' },
  { id: 'custom', label: 'Custom' },
];

const WEEKDAYS = [
  { value: 1, short: 'Mon' },
  { value: 2, short: 'Tue' },
  { value: 3, short: 'Wed' },
  { value: 4, short: 'Thu' },
  { value: 5, short: 'Fri' },
  { value: 6, short: 'Sat' },
  { value: 0, short: 'Sun' },
];

const KANBAN_COLUMNS = [
  { id: 'todo', label: 'To Do', color: '#94a3b8' },
  { id: 'in_progress', label: 'In Progress', color: '#10b981' },
  { id: 'done', label: 'Done', color: '#047857' },
];

const TIMELINE_HOURS = Array.from({ length: 24 }, (_, i) => i);
const PX_PER_MIN = 2;
const HOUR_HEIGHT = 60 * PX_PER_MIN; // 120
const TIMELINE_TOTAL_HEIGHT = 24 * HOUR_HEIGHT; // 2880

const getInitialSettings = () => ({
  darkMode: true,
  compactView: false,
});

// --- Safe Date & Time Helpers ---
const getTodayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

const addDaysISO = (isoStr: string, delta: number) => {
  const base = /^\d{4}-\d{2}-\d{2}$/.test(isoStr) ? isoStr : getTodayISO();
  const [y, m, d] = base.split('-').map(Number);
  const dt = new Date(y || 2026, (m || 1) - 1, (d || 1) + (Number(delta) || 0));
  if (Number.isNaN(dt.getTime())) return getTodayISO();
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
};

const addMonthsISO = (isoStr: string, monthsDelta: number) => {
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

const addYearsISO = (isoStr: string, yearsDelta: number) => {
  const base = /^\d{4}-\d{2}-\d{2}$/.test(isoStr) ? isoStr : getTodayISO();
  const [y, m, d] = base.split('-').map(Number);
  const targetYear = (y || 2026) + (Number(yearsDelta) || 0);
  const maxDay = new Date(targetYear, m || 1, 0).getDate();
  const clampedDay = Math.min(d || 1, maxDay);
  return `${targetYear}-${String(m || 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
};

const diffDaysISO = (startKey: string, endKey: string) => {
  if (!startKey || !endKey) return 0;
  const [sy, sm, sd] = String(startKey).split('-').map(Number);
  const [ey, em, ed] = String(endKey).split('-').map(Number);
  const sUtc = Date.UTC(sy || 2026, (sm || 1) - 1, sd || 1);
  const eUtc = Date.UTC(ey || 2026, (em || 1) - 1, ed || 1);
  return Math.round((eUtc - sUtc) / 86400000);
};

const formatDateShort = (isoStr: string) => {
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

const parseTimeToMinutes = (timeStr?: string): number | null => {
  if (!timeStr) return null;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
};

const formatMinutesTo12h = (mins: number) => {
  const clamped = Math.max(0, Math.min(1439, Math.round(Number(mins) || 0)));
  const h24 = Math.floor(clamped / 60);
  const m = String(clamped % 60).padStart(2, '0');
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${m} ${suffix}`;
};

const minutesToHHMM = (mins: number) => {
  const clamped = Math.max(0, Math.min(1439, Math.round(Number(mins) || 0)));
  return `${String(Math.floor(clamped / 60)).padStart(2, '0')}:${String(clamped % 60).padStart(
    2,
    '0'
  )}`;
};

const formatHourLabel = (h: number) => formatMinutesTo12h(h * 60);
const formatTimeSlotLabel = (timeStr: string) => {
  const mins = parseTimeToMinutes(timeStr);
  return mins === null ? '12:00 AM' : formatMinutesTo12h(mins);
};

const formatClock = (seconds: number) => {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

const getDayOfWeekISO = (isoStr: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) return null;
  const [y, m, d] = isoStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return Number.isNaN(dt.getTime()) ? null : dt.getDay();
};

// --- Repeat & Task Helpers ---
const normalizeRepeatRule = (task: any) => {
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

const normalizeTask = (raw: any) => {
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

const getRepeatLabel = (task: any) => {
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

const isTaskVisibleOnDate = (task: any, dateStr: string) => {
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

const computeNextOccurrenceDate = (baseDateKey: string, task: any) => {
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

const parseQuickInput = (rawText: string) => {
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
class ErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; errorMessage: string }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }
  static getDerivedStateFromError(error: any) {
    return { hasError: true, errorMessage: error?.message || 'Unexpected runtime error' };
  }
  handleResetV14 = async () => {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const tfKeys = keys.filter((k) => k.startsWith('taskflow_'));
      if (tfKeys.length > 0) await AsyncStorage.multiRemove(tfKeys);
    } catch {}
    this.setState({ hasError: false, errorMessage: '' });
  };
  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView style={styles.errorWrap}>
          <View style={styles.errorCard}>
            <AlertTriangle size={28} color="#f43f5e" />
            <Text style={styles.errorTitle}>Runtime Recovery</Text>
            <Text style={styles.errorSub}>{this.state.errorMessage}</Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={this.handleResetV14}>
              <RotateCcw size={14} color="#fff" />
              <Text style={styles.primaryBtnText}>Reset App Data (v14)</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      );
    }
    return this.props.children;
  }
}

// --- TaskCard ---
function TaskCard({
  task,
  project,
  compact,
  expanded,
  dark,
  onToggleExpand,
  onToggleComplete,
  onToggleSubtask,
  onEdit,
  onDuplicate,
  onDelete,
  onClearDueDate,
  onStartFocus,
}: any) {
  const pri = PRIORITIES[task.priority] || PRIORITIES.medium;
  const subtasks = task.subtasks || [];
  const doneSubtasks = subtasks.filter((s: any) => s.completed).length;
  const subPct = subtasks.length > 0 ? Math.round((doneSubtasks / subtasks.length) * 100) : 0;
  const repeatLabel = getRepeatLabel(task);
  const startDate = task.startDate || task.dueDate;
  const isMultiDay = Boolean(startDate && task.dueDate && startDate !== task.dueDate);
  const startsLater = Boolean(startDate && startDate > getTodayISO());
  const dur = Number(task.durationMin ?? task.duration) || 30;

  const surface = dark ? '#1e293b' : '#ffffff';
  const border = dark ? '#334155' : '#e2e8f0';
  const textMain = dark ? '#f1f5f9' : '#0f172a';
  const textMuted = dark ? '#94a3b8' : '#64748b';

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: surface,
          borderColor: border,
          padding: compact ? 10 : 14,
          opacity: task.completed ? 0.72 : 1,
        },
      ]}
    >
      <View style={styles.rowStart}>
        <TouchableOpacity onPress={() => onToggleComplete(task.id)} style={{ marginTop: 2 }}>
          {task.completed ? (
            <CheckCircle2 size={20} color="#059669" />
          ) : (
            <CircleIcon size={20} color={pri.color} />
          )}
        </TouchableOpacity>

        <TouchableOpacity style={{ flex: 1 }} onPress={() => onToggleExpand(task.id)}>
          <View style={styles.rowBetween}>
            <Text
              numberOfLines={2}
              style={[
                styles.taskTitle,
                {
                  color: task.completed ? '#94a3b8' : textMain,
                  textDecorationLine: task.completed ? 'line-through' : 'none',
                  fontSize: compact ? 12 : 14,
                },
              ]}
            >
              {task.title}
            </Text>
            <View style={[styles.badge, { backgroundColor: pri.bg }]}>
              <Text style={[styles.badgeText, { color: pri.color }]}>{pri.label}</Text>
            </View>
          </View>

          <View style={styles.metaRow}>
            {isMultiDay ? (
              <View style={styles.pillEmerald}>
                <Calendar size={11} color="#059669" />
                <Text style={styles.pillEmeraldText}>
                  Start {formatDateShort(startDate)} · Due {formatDateShort(task.dueDate)}
                  {task.dueTime ? ` • ${task.dueTime}` : ''}
                </Text>
              </View>
            ) : (
              <>
                {startsLater && (
                  <View style={styles.pillEmerald}>
                    <Play size={10} color="#059669" />
                    <Text style={styles.pillEmeraldText}>Starts {formatDateShort(startDate)}</Text>
                  </View>
                )}
                {task.dueDate ? (
                  <View style={styles.rowGap}>
                    <Calendar
                      size={11}
                      color={task.dueDate < getTodayISO() && !task.completed ? '#f43f5e' : textMuted}
                    />
                    <Text
                      style={{
                        fontSize: 10,
                        color:
                          task.dueDate < getTodayISO() && !task.completed ? '#f43f5e' : textMuted,
                        fontWeight:
                          task.dueDate < getTodayISO() && !task.completed ? '700' : '500',
                      }}
                    >
                      {formatDateShort(task.dueDate)}
                      {task.dueTime ? ` • ${task.dueTime}` : ''}
                    </Text>
                  </View>
                ) : null}
              </>
            )}
            <View style={styles.rowGap}>
              <Clock size={11} color={textMuted} />
              <Text style={{ fontSize: 10, color: textMuted }}>{dur}m</Text>
            </View>
            {project && (
              <View
                style={[styles.pill, { backgroundColor: `${project.color || '#059669'}22` }]}
              >
                <Layers size={10} color={project.color || '#059669'} />
                <Text style={{ fontSize: 10, fontWeight: '700', color: project.color || '#059669' }}>
                  {project.name}
                </Text>
              </View>
            )}
            {repeatLabel && (
              <View style={styles.pillEmerald}>
                <Repeat size={10} color="#059669" />
                <Text style={styles.pillEmeraldText}>{repeatLabel}</Text>
              </View>
            )}
          </View>

          {subtasks.length > 0 && (
            <View style={{ marginTop: 8 }}>
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 9, color: textMuted, fontWeight: '700' }}>
                  Subtasks {doneSubtasks}/{subtasks.length}
                </Text>
                <Text style={{ fontSize: 9, color: textMuted, fontWeight: '700' }}>{subPct}%</Text>
              </View>
              <View style={[styles.progressTrack, { backgroundColor: dark ? '#334155' : '#f1f5f9' }]}>
                <View style={[styles.progressFill, { width: `${subPct}%` }]} />
              </View>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {expanded && (
        <View style={[styles.expandedBox, { borderTopColor: border }]}>
          {!!task.notes && <Text style={{ fontSize: 12, color: textMain }}>{task.notes}</Text>}
          {!!task.waitingOn && (
            <Text style={{ fontSize: 11, color: '#f59e0b', fontWeight: '600' }}>
              Waiting on: {task.waitingOn}
            </Text>
          )}
          {task.tags?.length > 0 && (
            <View style={styles.metaRow}>
              {task.tags.map((tg: string) => (
                <View key={tg} style={[styles.pill, { backgroundColor: dark ? '#334155' : '#f1f5f9' }]}>
                  <Tag size={10} color={textMuted} />
                  <Text style={{ fontSize: 10, color: textMuted }}>{tg}</Text>
                </View>
              ))}
            </View>
          )}
          {subtasks.map((st: any) => (
            <TouchableOpacity
              key={st.id}
              style={styles.rowGap}
              onPress={() => onToggleSubtask(task.id, st.id)}
            >
              {st.completed ? (
                <CheckCircle2 size={14} color="#10b981" />
              ) : (
                <CircleIcon size={14} color={textMuted} />
              )}
              <Text
                style={{
                  fontSize: 12,
                  color: st.completed ? '#94a3b8' : textMain,
                  textDecorationLine: st.completed ? 'line-through' : 'none',
                }}
              >
                {st.title}
              </Text>
            </TouchableOpacity>
          ))}
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.focusMiniBtn} onPress={() => onStartFocus(task)}>
              <Timer size={13} color="#fff" />
              <Text style={styles.focusMiniText}>Focus</Text>
            </TouchableOpacity>
            {!!task.dueDate && (
              <TouchableOpacity style={styles.clearDueBtn} onPress={() => onClearDueDate(task.id)}>
                <X size={13} color="#f59e0b" />
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#f59e0b' }}>Due</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.iconActionBtn, { backgroundColor: dark ? '#334155' : '#f1f5f9' }]}
              onPress={() => onDuplicate(task)}
            >
              <Copy size={13} color={textMain} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.iconActionBtn, { backgroundColor: dark ? '#334155' : '#f1f5f9' }]}
              onPress={() => onEdit(task)}
            >
              <Edit3 size={13} color={textMain} />
              <Text style={{ fontSize: 11, fontWeight: '700', color: textMain }}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.deleteBtn} onPress={() => onDelete(task.id)}>
              <Trash2 size={13} color="#f43f5e" />
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

// --- Main Inner App ---
function TaskFlowAppInner() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [smartLists, setSmartLists] = useState<any[]>([]);
  const [settings, setSettings] = useState(getInitialSettings);
  const [hydrated, setHydrated] = useState(false);
  const { isDark } = useTheme();

  const [activeTab, setActiveTab] = useState<'today' | 'calendar' | 'projects' | 'analytics' | 'settings'>('today');
  const [todayView, setTodayView] = useState<'list' | 'timeline'>('timeline');
  const [activeSmartList, setActiveSmartList] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [quickInput, setQuickInput] = useState('');
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [showSmartFilterBar, setShowSmartFilterBar] = useState(true);

  const [slotPickerTime, setSlotPickerTime] = useState<string | null>(null);
  const [nowMinutes, setNowMinutes] = useState(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });

  const [calendarDate, setCalendarDate] = useState(() => getTodayISO());
  const [calendarMode, setCalendarMode] = useState<'week' | 'month'>('week');

  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [projectView, setProjectView] = useState<'list' | 'board'>('board');
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectColor, setNewProjectColor] = useState('#059669');

  const [smartListModalOpen, setSmartListModalOpen] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [newListPriority, setNewListPriority] = useState('all');
  const [newListMaxDuration, setNewListMaxDuration] = useState('');

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [taskForm, setTaskForm] = useState<any>({
    title: '',
    notes: '',
    priority: 'medium',
    startDate: getTodayISO(),
    dueDate: getTodayISO(),
    dueTime: '',
    durationMin: 30,
    projectId: '',
    status: 'todo',
    repeatType: 'none',
    repeatInterval: 1,
    repeatUnit: 'weeks',
    repeatWeekdays: [],
    tagsText: '',
    waitingOn: '',
    subtasks: [],
  });
  const [newSubtaskText, setNewSubtaskText] = useState('');

  const [focusTask, setFocusTask] = useState<any>(null);
  const [focusMode, setFocusMode] = useState<'focus' | 'break'>('focus');
  const [focusSecondsLeft, setFocusSecondsLeft] = useState(25 * 60);
  const [focusRunning, setFocusRunning] = useState(false);

  const [toast, setToast] = useState<{ message: string; allowUndo: boolean } | null>(null);
  const toastTimerRef = useRef<any>(null);
  const lastDeletedRef = useRef<any>(null);

  useEffect(() => {
    (async () => {
      try {
        const [tRaw, pRaw, slRaw, sRaw] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.tasks),
          AsyncStorage.getItem(STORAGE_KEYS.projects),
          AsyncStorage.getItem(STORAGE_KEYS.smartLists),
          AsyncStorage.getItem(STORAGE_KEYS.settings),
        ]);
        if (tRaw) {
          const parsed = JSON.parse(tRaw);
          if (Array.isArray(parsed)) setTasks(parsed.map(normalizeTask));
        }
        if (pRaw) {
          const parsed = JSON.parse(pRaw);
          if (Array.isArray(parsed)) {
            setProjects(parsed);
            if (parsed[0]?.id) setSelectedProjectId(parsed[0].id);
          }
        }
        if (slRaw) {
          const parsed = JSON.parse(slRaw);
          if (Array.isArray(parsed)) setSmartLists(parsed);
        }
        if (sRaw) {
          const parsed = JSON.parse(sRaw);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            setSettings({ ...getInitialSettings(), ...parsed });
          }
        }
      } catch {}
      setHydrated(true);
    })();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(tasks)).catch(() => {});
  }, [tasks, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.projects, JSON.stringify(projects)).catch(() => {});
  }, [projects, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.smartLists, JSON.stringify(smartLists)).catch(() => {});
  }, [smartLists, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings)).catch(() => {});
  }, [settings, hydrated]);

  useEffect(() => {
    const syncNow = () => {
      const d = new Date();
      setNowMinutes(d.getHours() * 60 + d.getMinutes());
    };
    syncNow();
    const id = setInterval(syncNow, 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!focusRunning) return undefined;
    const id = setInterval(() => {
      setFocusSecondsLeft((prev) => {
        if (prev <= 1) {
          setFocusRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [focusRunning]);

  const showToast = (message: string, allowUndo = false) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, allowUndo });
    toastTimerRef.current = setTimeout(() => setToast(null), 4500);
  };

  const openFocusTimer = (task: any) => {
    setFocusTask(task);
    setFocusMode('focus');
    setFocusSecondsLeft(25 * 60);
    setFocusRunning(false);
  };

  const openCreateTask = (
    defaultDate = getTodayISO(),
    defaultStatus = 'todo',
    defaultTime = '',
    defaultProject: string | null = null
  ) => {
    setEditingTaskId(null);
    setTaskForm({
      title: '',
      notes: '',
      priority: 'medium',
      startDate: defaultDate,
      dueDate: defaultDate,
      dueTime: defaultTime,
      durationMin: 30,
      projectId: defaultProject ?? (projects[0]?.id || ''),
      status: defaultStatus,
      repeatType: 'none',
      repeatInterval: 1,
      repeatUnit: 'weeks',
      repeatWeekdays: [],
      tagsText: '',
      waitingOn: '',
      subtasks: [],
    });
    setNewSubtaskText('');
    setTaskModalOpen(true);
  };

  const openEditTask = (task: any) => {
    const rule = normalizeRepeatRule(task);
    setEditingTaskId(task.id);
    setTaskForm({
      title: task.title || '',
      notes: task.notes || '',
      priority: task.priority || 'medium',
      startDate: task.startDate || task.dueDate || '',
      dueDate: task.dueDate || '',
      dueTime: task.dueTime || '',
      durationMin: Number(task.durationMin ?? task.duration) || 30,
      projectId: task.projectId || '',
      status: task.status || (task.completed ? 'done' : 'todo'),
      repeatType: rule.type,
      repeatInterval: rule.interval,
      repeatUnit: rule.unit,
      repeatWeekdays: rule.weekdays,
      tagsText: Array.isArray(task.tags) ? task.tags.join(', ') : '',
      waitingOn: task.waitingOn || '',
      subtasks: Array.isArray(task.subtasks) ? task.subtasks.map((s: any) => ({ ...s })) : [],
    });
    setNewSubtaskText('');
    setTaskModalOpen(true);
  };

  const handleDuplicateTask = (task: any) => {
    const copy = normalizeTask({
      ...task,
      id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      title: `${task.title} (Copy)`,
      completed: false,
      status: 'todo',
      completedAt: null,
      subtasks: (task.subtasks || []).map((s: any, idx: number) => ({
        ...s,
        id: `s_${Date.now()}_${idx}`,
        completed: false,
      })),
    });
    setTasks((prev) => [copy, ...prev]);
    showToast('Task duplicated');
  };

  const toggleRepeatWeekday = (dayVal: number) => {
    setTaskForm((prev: any) => {
      const exists = prev.repeatWeekdays.includes(dayVal);
      return {
        ...prev,
        repeatWeekdays: exists
          ? prev.repeatWeekdays.filter((d: number) => d !== dayVal)
          : [...prev.repeatWeekdays, dayVal],
      };
    });
  };

  const handleSaveTask = () => {
    const cleanTitle = taskForm.title.trim();
    if (!cleanTitle) return;
    const tags = taskForm.tagsText
      .split(',')
      .map((s: string) => s.trim().toLowerCase())
      .filter(Boolean);
    const repeatRule = {
      type: taskForm.repeatType,
      interval: Math.max(1, Number(taskForm.repeatInterval) || 1),
      unit: taskForm.repeatUnit,
      weekdays: taskForm.repeatWeekdays,
    };
    const isDone = taskForm.status === 'done';
    const dur = Math.max(5, Number(taskForm.durationMin) || 30);

    if (editingTaskId) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === editingTaskId
            ? normalizeTask({
                ...t,
                title: cleanTitle,
                notes: taskForm.notes.trim(),
                priority: taskForm.priority,
                startDate: taskForm.startDate || '',
                dueDate: taskForm.dueDate || '',
                dueTime: taskForm.dueTime,
                durationMin: dur,
                duration: dur,
                projectId: taskForm.projectId,
                status: taskForm.status,
                completed: isDone,
                completedAt: isDone ? t.completedAt || new Date().toISOString() : null,
                repeatRule,
                tags,
                waitingOn: taskForm.waitingOn.trim(),
                subtasks: taskForm.subtasks,
              })
            : t
        )
      );
      showToast('Task updated');
    } else {
      const newTask = normalizeTask({
        id: `t_${Date.now()}`,
        title: cleanTitle,
        notes: taskForm.notes.trim(),
        priority: taskForm.priority,
        status: taskForm.status,
        completed: isDone,
        completedAt: isDone ? new Date().toISOString() : null,
        startDate: taskForm.startDate || '',
        dueDate: taskForm.dueDate || '',
        dueTime: taskForm.dueTime,
        durationMin: dur,
        duration: dur,
        projectId: taskForm.projectId,
        repeatRule,
        tags,
        waitingOn: taskForm.waitingOn.trim(),
        subtasks: taskForm.subtasks,
        createdAt: getTodayISO(),
      });
      setTasks((prev) => [newTask, ...prev]);
      showToast('Task added');
    }
    setTaskModalOpen(false);
  };

  const handleQuickAdd = () => {
    if (!quickInput.trim()) return;
    const parsed = parseQuickInput(quickInput);
    const repeatRule = {
      type: parsed.repeatType,
      interval: 1,
      unit:
        parsed.repeatType === 'monthly'
          ? 'months'
          : parsed.repeatType === 'yearly'
          ? 'years'
          : 'weeks',
      weekdays: [],
    };
    const newTask = normalizeTask({
      id: `t_${Date.now()}`,
      title: parsed.title,
      priority: parsed.priority,
      status: 'todo',
      startDate: parsed.startDate,
      dueDate: parsed.dueDate,
      durationMin: parsed.durationMin,
      projectId: projects[0]?.id || '',
      repeatRule,
      tags: parsed.tags,
      completed: false,
      createdAt: getTodayISO(),
    });
    setTasks((prev) => [newTask, ...prev]);
    setQuickInput('');
    showToast(`Added "${parsed.title}"`);
  };

  const toggleTaskComplete = (taskId: string) => {
    let nextToast: string | null = null;
    setTasks((prev) => {
      const extra: any[] = [];
      const updated = prev.map((t) => {
        if (t.id !== taskId) return t;
        const nextDone = !t.completed;
        const base = {
          ...t,
          completed: nextDone,
          status: nextDone ? 'done' : 'todo',
          completedAt: nextDone ? new Date().toISOString() : null,
        };
        if (nextDone) {
          const nextDue = computeNextOccurrenceDate(t.dueDate, t);
          if (nextDue) {
            const span = Math.max(0, diffDaysISO(t.startDate || t.dueDate, t.dueDate));
            const nextStart = t.dueDate ? addDaysISO(nextDue, -span) : nextDue;
            extra.push(
              normalizeTask({
                ...t,
                id: `t_${Date.now()}_next`,
                startDate: nextStart,
                dueDate: t.dueDate ? nextDue : '',
                status: 'todo',
                completed: false,
                completedAt: null,
                subtasks: (t.subtasks || []).map((s: any, idx: number) => ({
                  ...s,
                  id: `s_${Date.now()}_${idx}`,
                  completed: false,
                })),
              })
            );
            nextToast = `Completed & scheduled next on ${formatDateShort(nextDue)}`;
          }
        }
        return base;
      });
      return extra.length > 0 ? [...extra, ...updated] : updated;
    });
    if (nextToast) showToast(nextToast);
  };

  const toggleSubtask = (taskId: string, subtaskId: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: (t.subtasks || []).map((s: any) =>
                s.id === subtaskId ? { ...s, completed: !s.completed } : s
              ),
            }
          : t
      )
    );
  };

  const handleClearTaskDueDate = (taskId: string) => {
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, dueDate: '' } : t)));
    showToast('Due date removed');
  };

  const deleteTask = (taskId: string) => {
    const found = tasks.find((t) => t.id === taskId);
    if (found) lastDeletedRef.current = found;
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    showToast('Task deleted', true);
  };

  const handleUndoDelete = () => {
    if (lastDeletedRef.current) {
      setTasks((prev) => [lastDeletedRef.current, ...prev]);
      lastDeletedRef.current = null;
      setToast(null);
    }
  };

  const assignTaskToSlot = (taskId: string, timeStr: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, dueDate: getTodayISO(), dueTime: timeStr } : t))
    );
    setSlotPickerTime(null);
    showToast(`Scheduled at ${formatTimeSlotLabel(timeStr)}`);
  };

  const setKanbanStatus = (taskId: string, nextStatus: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: nextStatus,
              completed: nextStatus === 'done',
              completedAt: nextStatus === 'done' ? t.completedAt || new Date().toISOString() : null,
            }
          : t
      )
    );
  };

  const moveKanbanTask = (taskId: string, direction: number) => {
    const order = ['todo', 'in_progress', 'done'];
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return;
    const cur = target.status || (target.completed ? 'done' : 'todo');
    const idx = order.indexOf(cur);
    setKanbanStatus(taskId, order[Math.max(0, Math.min(order.length - 1, idx + direction))]);
  };

  const handleCreateSmartList = () => {
    if (!newListName.trim()) return;
    const custom = {
      id: `sl_${Date.now()}`,
      name: newListName.trim(),
      type: 'custom',
      priority: newListPriority,
      maxDuration: newListMaxDuration ? Number(newListMaxDuration) : null,
      builtin: false,
    };
    setSmartLists((prev) => [...prev, custom]);
    setActiveSmartList(custom.id);
    setNewListName('');
    setNewListPriority('all');
    setNewListMaxDuration('');
    setSmartListModalOpen(false);
    showToast(`Created "${custom.name}"`);
  };

  const handleCreateProject = () => {
    if (!newProjectName.trim()) return;
    const proj = {
      id: `proj_${Date.now()}`,
      name: newProjectName.trim(),
      color: newProjectColor || '#059669',
    };
    setProjects((prev) => [...prev, proj]);
    setSelectedProjectId(proj.id);
    setNewProjectName('');
    setNewProjectColor('#059669');
    setProjectModalOpen(false);
    showToast(`Created project "${proj.name}"`);
  };

  const matchesSmartList = (task: any, list: any) => {
    if (!list) return true;
    const today = getTodayISO();
    const dur = Number(task.durationMin ?? task.duration) || 30;
    switch (list.type) {
      case 'quick_wins':
        return !task.completed && dur <= 15;
      case 'overdue_high':
        return !task.completed && ((task.dueDate && task.dueDate < today) || task.priority === 'high');
      case 'waiting':
        return !task.completed && (Boolean(task.waitingOn) || (task.tags || []).includes('waiting'));
      case 'focus_ready':
        return !task.completed && dur >= 30;
      case 'all_scheduled':
        return Boolean(task.dueTime || (task.startDate && task.dueDate && task.startDate !== task.dueDate));
      case 'custom':
        if (task.completed) return false;
        if (list.priority && list.priority !== 'all' && task.priority !== list.priority) return false;
        if (list.maxDuration && dur > list.maxDuration) return false;
        return true;
      default:
        return true;
    }
  };

  const todayISO = getTodayISO();
  const dark = isDark;
  const compact = Boolean(settings.compactView);

  const smartListCounts = useMemo(() => {
    const map: Record<string, number> = {};
    smartLists.forEach((sl) => {
      map[sl.id] = tasks.filter((t) => matchesSmartList(t, sl)).length;
    });
    return map;
  }, [tasks, smartLists]);

  const activeSmartListObj = useMemo(
    () => smartLists.find((sl) => sl.id === activeSmartList) || null,
    [smartLists, activeSmartList]
  );

  const todayListTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      if (q && !task.title.toLowerCase().includes(q) && !(task.notes || '').toLowerCase().includes(q)) {
        return false;
      }
      if (activeSmartListObj) return matchesSmartList(task, activeSmartListObj);
      const isOverdueUnfinished = Boolean(task.dueDate && task.dueDate < todayISO && !task.completed);
      return isTaskVisibleOnDate(task, todayISO) || isOverdueUnfinished;
    });
  }, [tasks, searchQuery, activeSmartListObj, todayISO]);

  const scheduledTodayTasks = useMemo(
    () =>
      tasks
        .filter((task) => isTaskVisibleOnDate(task, todayISO) && parseTimeToMinutes(task.dueTime) !== null)
        .sort((a, b) => (parseTimeToMinutes(a.dueTime) || 0) - (parseTimeToMinutes(b.dueTime) || 0)),
    [tasks, todayISO]
  );

  const unscheduledTodayTasks = useMemo(
    () => tasks.filter((t) => isTaskVisibleOnDate(t, todayISO) && parseTimeToMinutes(t.dueTime) === null),
    [tasks, todayISO]
  );

  const selectedDateTasks = useMemo(
    () => tasks.filter((t) => isTaskVisibleOnDate(t, calendarDate)),
    [tasks, calendarDate]
  );

  const totalBusyMinutes = useMemo(
    () => scheduledTodayTasks.reduce((sum, t) => sum + (Number(t.durationMin ?? t.duration) || 30), 0),
    [scheduledTodayTasks]
  );
  const busyHoursText = (totalBusyMinutes / 60).toFixed(1).replace(/\.0$/, '');
  const freeHoursText = Math.max(0, 24 - totalBusyMinutes / 60).toFixed(1).replace(/\.0$/, '');

  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDaysISO(todayISO, i - 1)), [todayISO]);

  const monthDays = useMemo(() => {
    const [y, m] = calendarDate.split('-').map(Number);
    const first = new Date(y || 2026, (m || 1) - 1, 1);
    const daysInMonth = new Date(y || 2026, m || 1, 0).getDate();
    const cells: (string | null)[] = Array.from({ length: first.getDay() }, () => null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
    return cells;
  }, [calendarDate]);

  const analytics = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const byPriority: Record<string, number> = { high: 0, medium: 0, low: 0 };
    tasks.forEach((t) => {
      if (byPriority[t.priority] !== undefined) byPriority[t.priority] += 1;
    });
    const byProject = projects.map((p) => {
      const pTasks = tasks.filter((t) => t.projectId === p.id);
      return { ...p, count: pTasks.length, done: pTasks.filter((t) => t.completed).length };
    });
    return { total, completed, rate, byPriority, byProject };
  }, [tasks, projects]);

  const handleExportJSON = async () => {
    try {
      const payload = JSON.stringify({ tasks, projects, smartLists, settings }, null, 2);
      const file = new FileSystem.File(FileSystem.Paths.cache, `taskflow-v14-${todayISO}.json`);
      file.create({ overwrite: true });
      await file.write(payload);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, { mimeType: 'application/json' });
      }
      showToast('Exported JSON backup');
    } catch {
      showToast('Export failed');
    }
  };

  const handleImportJSON = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: 'application/json' });
      if (res.canceled || !res.assets?.[0]?.uri) return;
      const raw = new FileSystem.File(res.assets[0].uri).textSync();
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.tasks)) setTasks(parsed.tasks.map(normalizeTask));
      if (Array.isArray(parsed.projects)) {
        setProjects(parsed.projects);
        if (parsed.projects[0]?.id) setSelectedProjectId(parsed.projects[0].id);
      }
      if (Array.isArray(parsed.smartLists)) setSmartLists(parsed.smartLists);
      if (parsed.settings && typeof parsed.settings === 'object') {
        setSettings((prev) => ({ ...prev, ...parsed.settings }));
      }
      showToast('Imported JSON backup');
    } catch {
      showToast('Invalid JSON file');
    }
  };

  const handleClearAllData = () => {
    setTasks([]);
    setProjects([]);
    setSmartLists([]);
    setSelectedProjectId('');
    setActiveSmartList(null);
    showToast('All data cleared');
  };

  const bgApp = dark ? '#0f172a' : '#f8fafc';
  const surface = dark ? '#1e293b' : '#ffffff';
  const border = dark ? '#334155' : '#e2e8f0';
  const textMain = dark ? '#f1f5f9' : '#0f172a';
  const textMuted = dark ? '#94a3b8' : '#64748b';

  const focusTotal = focusMode === 'focus' ? 25 * 60 : 5 * 60;
  const focusProgress = 1 - focusSecondsLeft / focusTotal;
  const focusRadius = 70;
  const focusCircumference = 2 * Math.PI * focusRadius;

  return (
    <SafeAreaView style={[styles.app, { backgroundColor: bgApp }]}>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      {/* Header */}
      <View style={[styles.header, { backgroundColor: surface, borderBottomColor: border }]}>
        <View>
          <View style={styles.rowGap}>
            <View style={styles.logoBadge}>
              <Check size={14} color="#fff" />
            </View>
            <Text style={[styles.headerTitle, { color: textMain }]}>TaskFlow</Text>
          </View>
          <Text style={[styles.headerSub, { color: textMuted }]}>
            {activeTab === 'today' &&
              `${formatDateShort(todayISO)} • ${tasks.filter((t) => !t.completed).length} active`}
            {activeTab === 'calendar' && 'Schedule & Calendar'}
            {activeTab === 'projects' && 'Projects & Kanban'}
            {activeTab === 'analytics' && 'Productivity Insights'}
            {activeTab === 'settings' && 'Preferences & Data'}
          </Text>
        </View>
        <View style={styles.rowGap}>
          <TouchableOpacity style={styles.addHeaderBtn} onPress={() => openCreateTask(todayISO)}>
            <Plus size={16} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content */}
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {activeTab === 'today' && (
          <View style={{ gap: 12 }}>
            {/* Smart Lists */}
            <View style={styles.rowBetween}>
              <TouchableOpacity
                style={styles.rowGap}
                onPress={() => setShowSmartFilterBar((v) => !v)}
              >
                <SlidersHorizontal size={12} color={textMuted} />
                <Text style={[styles.microLabel, { color: textMuted }]}>SMART LISTS</Text>
              </TouchableOpacity>
              {activeSmartList && (
                <TouchableOpacity onPress={() => setActiveSmartList(null)}>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: '#059669' }}>
                    Reset filter
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {showSmartFilterBar && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                <TouchableOpacity
                  style={[
                    styles.chip,
                    {
                      backgroundColor: !activeSmartList ? '#059669' : surface,
                      borderColor: !activeSmartList ? '#059669' : border,
                    },
                  ]}
                  onPress={() => setActiveSmartList(null)}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: !activeSmartList ? '#fff' : textMain }}>
                    Today
                  </Text>
                </TouchableOpacity>
                {smartLists.map((sl) => {
                  const active = activeSmartList === sl.id;
                  return (
                    <TouchableOpacity
                      key={sl.id}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? '#059669' : surface,
                          borderColor: active ? '#059669' : border,
                        },
                      ]}
                      onPress={() => setActiveSmartList(active ? null : sl.id)}
                    >
                      <Filter size={11} color={active ? '#fff' : textMuted} />
                      <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#fff' : textMain }}>
                        {sl.name}
                      </Text>
                      <Text style={{ fontSize: 9, color: active ? '#fff' : textMuted }}>
                        {smartListCounts[sl.id] || 0}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
                <TouchableOpacity style={styles.newChipBtn} onPress={() => setSmartListModalOpen(true)}>
                  <Plus size={12} color="#059669" />
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#059669' }}>New List</Text>
                </TouchableOpacity>
              </ScrollView>
            )}

            {/* List / 24h Toggle */}
            <View style={[styles.segmented, { backgroundColor: dark ? '#1e293b' : '#e2e8f0' }]}>
              <TouchableOpacity
                style={[styles.segBtn, todayView === 'list' && { backgroundColor: dark ? '#334155' : '#fff' }]}
                onPress={() => setTodayView('list')}
              >
                <List size={14} color={todayView === 'list' ? '#059669' : textMuted} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: todayView === 'list' ? '#059669' : textMuted }}>
                  List
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.segBtn, todayView === 'timeline' && { backgroundColor: dark ? '#334155' : '#fff' }]}
                onPress={() => setTodayView('timeline')}
              >
                <Clock size={14} color={todayView === 'timeline' ? '#059669' : textMuted} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: todayView === 'timeline' ? '#059669' : textMuted }}>
                  Timeline (24h)
                </Text>
              </TouchableOpacity>
            </View>

            {/* Quick Add */}
            <View style={styles.rowGap}>
              <View style={[styles.quickInputWrap, { backgroundColor: surface, borderColor: border }]}>
                <Sparkles size={14} color="#10b981" />
                <TextInput
                  value={quickInput}
                  onChangeText={setQuickInput}
                  placeholder='Quick add: "Sync tomorrow !urgent #work nodue"'
                  placeholderTextColor={textMuted}
                  style={[styles.inputFlex, { color: textMain }]}
                  onSubmitEditing={handleQuickAdd}
                />
              </View>
              <TouchableOpacity style={styles.addSmallBtn} onPress={handleQuickAdd}>
                <Text style={styles.primaryBtnText}>Add</Text>
              </TouchableOpacity>
            </View>

            {todayView === 'list' ? (
              <View style={{ gap: 8 }}>
                <View style={[styles.searchBox, { backgroundColor: surface, borderColor: border }]}>
                  <Filter size={13} color={textMuted} />
                  <TextInput
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Search tasks..."
                    placeholderTextColor={textMuted}
                    style={[styles.inputFlex, { color: textMain }]}
                  />
                </View>
                {todayListTasks.length === 0 ? (
                  <View style={[styles.emptyCard, { backgroundColor: surface, borderColor: border }]}>
                    <CalendarDays size={26} color="#10b981" />
                    <Text style={{ fontSize: 12, fontWeight: '600', color: textMuted }}>
                      No tasks yet for this view.
                    </Text>
                    <TouchableOpacity style={styles.primaryBtn} onPress={() => openCreateTask(todayISO)}>
                      <Plus size={14} color="#fff" />
                      <Text style={styles.primaryBtnText}>Add Task</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  todayListTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      project={projects.find((p) => p.id === task.projectId)}
                      compact={compact}
                      expanded={expandedTaskId === task.id}
                      dark={dark}
                      onToggleExpand={(id: string) =>
                        setExpandedTaskId((prev) => (prev === id ? null : id))
                      }
                      onToggleComplete={toggleTaskComplete}
                      onToggleSubtask={toggleSubtask}
                      onEdit={openEditTask}
                      onDuplicate={handleDuplicateTask}
                      onDelete={deleteTask}
                      onClearDueDate={handleClearTaskDueDate}
                      onStartFocus={openFocusTimer}
                    />
                  ))
                )}
              </View>
            ) : (
              <View style={{ gap: 10 }}>
                <View style={[styles.card, { backgroundColor: surface, borderColor: border, padding: 12 }]}>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#059669' }}>
                      Busy: {busyHoursText}h
                    </Text>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: textMuted }}>
                      Free: {freeHoursText}h
                    </Text>
                  </View>
                  <View style={[styles.progressTrack, { backgroundColor: dark ? '#334155' : '#f1f5f9', marginTop: 8 }]}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${Math.min(100, (totalBusyMinutes / 1440) * 100)}%` },
                      ]}
                    />
                  </View>
                </View>

                {unscheduledTodayTasks.length > 0 && (
                  <View style={[styles.card, { backgroundColor: surface, borderColor: border, padding: 12, gap: 6 }]}>
                    <Text style={[styles.microLabel, { color: textMuted }]}>
                      UNSCHEDULED TODAY ({unscheduledTodayTasks.length})
                    </Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                      {unscheduledTodayTasks.map((ut) => (
                        <TouchableOpacity
                          key={ut.id}
                          style={[styles.chip, { backgroundColor: dark ? '#334155' : '#f1f5f9', borderColor: 'transparent' }]}
                          onPress={() => openEditTask(ut)}
                        >
                          <Text style={{ fontSize: 11, fontWeight: '600', color: textMain }}>{ut.title}</Text>
                          <Text style={{ fontSize: 9, color: textMuted }}>
                            {ut.durationMin ?? ut.duration ?? 30}m
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}

                <View style={[styles.timelineBox, { backgroundColor: surface, borderColor: border }]}>
                  <View style={{ height: TIMELINE_TOTAL_HEIGHT, position: 'relative' }}>
                    {TIMELINE_HOURS.map((hour) => {
                      const topTime = `${String(hour).padStart(2, '0')}:00`;
                      const halfTime = `${String(hour).padStart(2, '0')}:30`;
                      return (
                        <View
                          key={hour}
                          style={[
                            styles.hourRow,
                            { top: hour * HOUR_HEIGHT, height: HOUR_HEIGHT, borderBottomColor: border },
                          ]}
                        >
                          <TouchableOpacity
                            style={[styles.halfSlot, { borderBottomColor: border }]}
                            onPress={() => setSlotPickerTime(topTime)}
                          >
                            <Text style={[styles.hourLabel, { color: textMuted }]}>
                              {formatHourLabel(hour)}
                            </Text>
                            <Text style={{ fontSize: 10, color: '#059669', fontWeight: '600' }}>
                              + {topTime}
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.halfSlot}
                            onPress={() => setSlotPickerTime(halfTime)}
                          >
                            <Text style={[styles.halfLabel, { color: textMuted }]}>
                              {formatTimeSlotLabel(halfTime)}
                            </Text>
                            <Text style={{ fontSize: 10, color: '#059669', fontWeight: '600' }}>
                              + {halfTime}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      );
                    })}

                    {scheduledTodayTasks.map((st) => {
                      const startMin = parseTimeToMinutes(st.dueTime);
                      if (startMin === null) return null;
                      const durationMin = Math.max(15, Number(st.durationMin ?? st.duration) || 30);
                      const endMin = Math.min(1440, startMin + durationMin);
                      const heightPx = Math.max(56, durationMin * PX_PER_MIN);
                      const proj = projects.find((p) => p.id === st.projectId);
                      const accent = proj?.color || '#059669';
                      const repeatLabel = getRepeatLabel(st);
                      return (
                        <TouchableOpacity
                          key={st.id}
                          onPress={() => openEditTask(st)}
                          style={[
                            styles.timelineBlock,
                            {
                              top: startMin * PX_PER_MIN + 1,
                              height: heightPx - 2,
                              borderLeftColor: accent,
                              backgroundColor: dark ? '#0f172a' : '#ffffff',
                              borderColor: border,
                            },
                          ]}
                        >
                          <View style={styles.rowBetween}>
                            <TouchableOpacity onPress={() => toggleTaskComplete(st.id)}>
                              {st.completed ? (
                                <CheckCircle2 size={15} color="#10b981" />
                              ) : (
                                <CircleIcon size={15} color={PRIORITIES[st.priority]?.color || '#f59e0b'} />
                              )}
                            </TouchableOpacity>
                            <Text style={[styles.blockTitle, { color: textMain, flex: 1, marginLeft: 6 }]} numberOfLines={1}>
                              {st.title}
                            </Text>
                            <TouchableOpacity onPress={() => openFocusTimer(st)}>
                              <Play size={13} color="#059669" />
                            </TouchableOpacity>
                          </View>
                          <Text style={{ fontSize: 10, color: textMuted, marginTop: 2 }}>
                            {st.dueTime}-{minutesToHHMM(endMin)} • {durationMin}m
                            {repeatLabel ? ` • ${repeatLabel}` : ''}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}

                    <View style={[styles.nowLineWrap, { top: nowMinutes * PX_PER_MIN }]}>
                      <View style={styles.nowBadge}>
                        <Text style={styles.nowBadgeText}>{minutesToHHMM(nowMinutes)}</Text>
                      </View>
                      <View style={styles.nowDot} />
                      <View style={styles.nowLine} />
                    </View>
                  </View>
                </View>
              </View>
            )}
          </View>
        )}

        {activeTab === 'calendar' && (
          <View style={{ gap: 12 }}>
            <View style={[styles.segmented, { backgroundColor: dark ? '#1e293b' : '#e2e8f0' }]}>
              {(['week', 'month'] as const).map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[styles.segBtn, calendarMode === m && { backgroundColor: dark ? '#334155' : '#fff' }]}
                  onPress={() => setCalendarMode(m)}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: textMain, textTransform: 'capitalize' }}>
                    {m}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {calendarMode === 'week' ? (
              <View style={styles.weekGrid}>
                {weekDays.map((dk) => {
                  const count = tasks.filter((t) => isTaskVisibleOnDate(t, dk)).length;
                  const selected = calendarDate === dk;
                  const dt = new Date(`${dk}T00:00:00`);
                  return (
                    <TouchableOpacity
                      key={dk}
                      style={[
                        styles.dayCell,
                        {
                          backgroundColor: selected ? '#059669' : surface,
                          borderColor: selected ? '#059669' : border,
                        },
                      ]}
                      onPress={() => setCalendarDate(dk)}
                    >
                      <Text style={{ fontSize: 9, fontWeight: '700', color: selected ? '#fff' : textMuted }}>
                        {dt.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase()}
                      </Text>
                      <Text style={{ fontSize: 12, fontWeight: '800', color: selected ? '#fff' : textMain }}>
                        {dt.getDate()}
                      </Text>
                      <View
                        style={{
                          width: 5,
                          height: 5,
                          borderRadius: 3,
                          backgroundColor: count > 0 ? (selected ? '#fff' : '#10b981') : 'transparent',
                        }}
                      />
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <View style={[styles.card, { backgroundColor: surface, borderColor: border, padding: 12 }]}>
                <View style={[styles.rowBetween, { marginBottom: 8 }]}>
                  <TouchableOpacity onPress={() => setCalendarDate(addMonthsISO(calendarDate, -1))}>
                    <ChevronLeft size={18} color={textMain} />
                  </TouchableOpacity>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: textMain }}>
                    {new Date(`${calendarDate}T00:00:00`).toLocaleDateString('en-US', {
                      month: 'long',
                      year: 'numeric',
                    })}
                  </Text>
                  <TouchableOpacity onPress={() => setCalendarDate(addMonthsISO(calendarDate, 1))}>
                    <ChevronRight size={18} color={textMain} />
                  </TouchableOpacity>
                </View>
                <View style={styles.monthGrid}>
                  {monthDays.map((dk, i) => {
                    if (!dk) return <View key={`e-${i}`} style={styles.monthCell} />;
                    const hasTask = tasks.some((t) => isTaskVisibleOnDate(t, dk));
                    const selected = calendarDate === dk;
                    return (
                      <TouchableOpacity
                        key={dk}
                        style={[styles.monthCell, selected && { backgroundColor: '#059669', borderRadius: 10 }]}
                        onPress={() => setCalendarDate(dk)}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '700', color: selected ? '#fff' : textMain }}>
                          {Number(dk.split('-')[2])}
                        </Text>
                        {hasTask && (
                          <View
                            style={{
                              width: 4,
                              height: 4,
                              borderRadius: 2,
                              backgroundColor: selected ? '#fff' : '#10b981',
                            }}
                          />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            <View style={styles.rowBetween}>
              <Text style={[styles.microLabel, { color: textMuted }]}>
                {formatDateShort(calendarDate).toUpperCase()} TASKS
              </Text>
              <TouchableOpacity style={styles.rowGap} onPress={() => openCreateTask(calendarDate)}>
                <Plus size={14} color="#059669" />
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#059669' }}>Add</Text>
              </TouchableOpacity>
            </View>

            {selectedDateTasks.length === 0 ? (
              <View style={[styles.emptyCard, { backgroundColor: surface, borderColor: border }]}>
                <Text style={{ fontSize: 12, color: textMuted }}>No tasks scheduled for this date.</Text>
              </View>
            ) : (
              selectedDateTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  project={projects.find((p) => p.id === task.projectId)}
                  compact={compact}
                  expanded={expandedTaskId === task.id}
                  dark={dark}
                  onToggleExpand={(id: string) =>
                    setExpandedTaskId((prev) => (prev === id ? null : id))
                  }
                  onToggleComplete={toggleTaskComplete}
                  onToggleSubtask={toggleSubtask}
                  onEdit={openEditTask}
                  onDuplicate={handleDuplicateTask}
                  onDelete={deleteTask}
                  onClearDueDate={handleClearTaskDueDate}
                  onStartFocus={openFocusTimer}
                />
              ))
            )}
          </View>
        )}

        {activeTab === 'projects' && (
          <View style={{ gap: 12 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {projects.map((p) => {
                const active = selectedProjectId === p.id;
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? p.color || '#059669' : surface,
                        borderColor: active ? 'transparent' : border,
                      },
                    ]}
                    onPress={() => setSelectedProjectId(p.id)}
                  >
                    <Layers size={13} color={active ? '#fff' : textMain} />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#fff' : textMain }}>
                      {p.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity style={styles.newChipBtn} onPress={() => setProjectModalOpen(true)}>
                <Plus size={13} color="#059669" />
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#059669' }}>New Project</Text>
              </TouchableOpacity>
            </ScrollView>

            {projects.length === 0 ? (
              <View style={[styles.emptyCard, { backgroundColor: surface, borderColor: border }]}>
                <FolderKanban size={26} color="#10b981" />
                <Text style={{ fontSize: 12, color: textMuted }}>
                  No projects created yet. Create one to use List or Kanban views.
                </Text>
                <TouchableOpacity style={styles.primaryBtn} onPress={() => setProjectModalOpen(true)}>
                  <Plus size={14} color="#fff" />
                  <Text style={styles.primaryBtnText}>Create Project</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={[styles.segmented, { backgroundColor: dark ? '#1e293b' : '#e2e8f0' }]}>
                  <TouchableOpacity
                    style={[styles.segBtn, projectView === 'list' && { backgroundColor: dark ? '#334155' : '#fff' }]}
                    onPress={() => setProjectView('list')}
                  >
                    <LayoutGrid size={14} color={projectView === 'list' ? '#059669' : textMuted} />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: textMain }}>List</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.segBtn, projectView === 'board' && { backgroundColor: dark ? '#334155' : '#fff' }]}
                    onPress={() => setProjectView('board')}
                  >
                    <CheckCircle2 size={14} color={projectView === 'board' ? '#059669' : textMuted} />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: textMain }}>Board (Kanban)</Text>
                  </TouchableOpacity>
                </View>

                {projectView === 'list' ? (
                  tasks
                    .filter((t) => t.projectId === selectedProjectId)
                    .map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        project={projects.find((p) => p.id === task.projectId)}
                        compact={compact}
                        expanded={expandedTaskId === task.id}
                        dark={dark}
                        onToggleExpand={(id: string) =>
                          setExpandedTaskId((prev) => (prev === id ? null : id))
                        }
                        onToggleComplete={toggleTaskComplete}
                        onToggleSubtask={toggleSubtask}
                        onEdit={openEditTask}
                        onDuplicate={handleDuplicateTask}
                        onDelete={deleteTask}
                        onClearDueDate={handleClearTaskDueDate}
                        onStartFocus={openFocusTimer}
                      />
                    ))
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                    {KANBAN_COLUMNS.map((col, colIdx) => {
                      const colTasks = tasks.filter(
                        (t) =>
                          t.projectId === selectedProjectId &&
                          (t.status || (t.completed ? 'done' : 'todo')) === col.id
                      );
                      return (
                        <View
                          key={col.id}
                          style={[styles.kanbanCol, { backgroundColor: surface, borderColor: border }]}
                        >
                          <View style={styles.rowBetween}>
                            <View style={styles.rowGap}>
                              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: col.color }} />
                              <Text style={{ fontSize: 12, fontWeight: '700', color: textMain }}>{col.label}</Text>
                            </View>
                            <Text style={{ fontSize: 10, color: textMuted }}>{colTasks.length}</Text>
                          </View>
                          {colTasks.map((kt) => (
                            <View
                              key={kt.id}
                              style={[styles.kanbanCard, { backgroundColor: bgApp, borderColor: border }]}
                            >
                              <TouchableOpacity onPress={() => openEditTask(kt)}>
                                <Text
                                  style={{
                                    fontSize: 12,
                                    fontWeight: '700',
                                    color: kt.completed ? '#94a3b8' : textMain,
                                    textDecorationLine: kt.completed ? 'line-through' : 'none',
                                  }}
                                >
                                  {kt.title}
                                </Text>
                              </TouchableOpacity>
                              <View style={[styles.rowBetween, { marginTop: 8 }]}>
                                <Text style={{ fontSize: 10, color: textMuted }}>
                                  {kt.durationMin ?? 30}m • {PRIORITIES[kt.priority]?.label}
                                </Text>
                                <View style={styles.rowGap}>
                                  <TouchableOpacity
                                    disabled={colIdx === 0}
                                    onPress={() => moveKanbanTask(kt.id, -1)}
                                    style={{ opacity: colIdx === 0 ? 0.3 : 1 }}
                                  >
                                    <ArrowLeft size={14} color={textMain} />
                                  </TouchableOpacity>
                                  <TouchableOpacity
                                    disabled={colIdx === KANBAN_COLUMNS.length - 1}
                                    onPress={() => moveKanbanTask(kt.id, 1)}
                                    style={{ opacity: colIdx === KANBAN_COLUMNS.length - 1 ? 0.3 : 1 }}
                                  >
                                    <ArrowRight size={14} color={textMain} />
                                  </TouchableOpacity>
                                </View>
                              </View>
                            </View>
                          ))}
                          <TouchableOpacity
                            style={[styles.addCardBtn, { borderColor: border }]}
                            onPress={() => openCreateTask(todayISO, col.id, '', selectedProjectId)}
                          >
                            <Plus size={12} color={textMuted} />
                            <Text style={{ fontSize: 11, fontWeight: '700', color: textMuted }}>Add card</Text>
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                  </ScrollView>
                )}
              </>
            )}
          </View>
        )}

        {activeTab === 'analytics' && (
          <View style={{ gap: 12 }}>
            <View style={[styles.card, { backgroundColor: surface, borderColor: border, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }]}>
              <Svg width={88} height={88} viewBox="0 0 88 88">
                <Circle cx={44} cy={44} r={36} fill="none" stroke={dark ? '#334155' : '#e2e8f0'} strokeWidth={8} />
                <Circle
                  cx={44}
                  cy={44}
                  r={36}
                  fill="none"
                  stroke="#059669"
                  strokeWidth={8}
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 36}
                  strokeDashoffset={2 * Math.PI * 36 * (1 - analytics.rate / 100)}
                  transform="rotate(-90 44 44)"
                />
              </Svg>
              <View>
                <Text style={{ fontSize: 18, fontWeight: '800', color: '#059669' }}>{analytics.rate}%</Text>
                <Text style={{ fontSize: 14, fontWeight: '700', color: textMain }}>Completion Rate</Text>
                <Text style={{ fontSize: 12, color: textMuted }}>
                  {analytics.completed} of {analytics.total} tasks completed
                </Text>
              </View>
            </View>

            <View style={[styles.card, { backgroundColor: surface, borderColor: border, padding: 16, gap: 10 }]}>
              <View style={styles.rowGap}>
                <Flag size={13} color={textMuted} />
                <Text style={[styles.microLabel, { color: textMuted }]}>TASKS BY PRIORITY</Text>
              </View>
              {(['high', 'medium', 'low'] as const).map((key) => {
                const count = analytics.byPriority[key] || 0;
                const pct = analytics.total > 0 ? Math.round((count / analytics.total) * 100) : 0;
                return (
                  <View key={key} style={{ gap: 4 }}>
                    <View style={styles.rowBetween}>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: PRIORITIES[key].color }}>
                        {PRIORITIES[key].label}
                      </Text>
                      <Text style={{ fontSize: 12, color: textMain }}>
                        {count} ({pct}%)
                      </Text>
                    </View>
                    <View style={[styles.progressTrack, { backgroundColor: dark ? '#334155' : '#f1f5f9' }]}>
                      <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: PRIORITIES[key].color }]} />
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {activeTab === 'settings' && (
          <View style={{ gap: 12 }}>
            <View style={[styles.card, { backgroundColor: surface, borderColor: border, padding: 16, gap: 14 }]}>
              <TouchableOpacity
                style={styles.rowBetween}
                onPress={() => setSettings((prev) => ({ ...prev, compactView: !prev.compactView }))}
              >
                <View>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: textMain }}>Compact Cards</Text>
                  <Text style={{ fontSize: 11, color: textMuted }}>Tighter spacing in list view</Text>
                </View>
                <View style={[styles.toggle, { backgroundColor: compact ? '#059669' : '#cbd5e1' }]}>
                  <View style={[styles.knob, { transform: [{ translateX: compact ? 20 : 0 }] }]} />
                </View>
              </TouchableOpacity>
            </View>

            <View style={[styles.card, { backgroundColor: surface, borderColor: border, padding: 16, gap: 10 }]}>
              <TouchableOpacity style={styles.primaryBtn} onPress={handleExportJSON}>
                <Download size={15} color="#fff" />
                <Text style={styles.primaryBtnText}>Export Data (JSON)</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.secondaryBtn, { backgroundColor: dark ? '#334155' : '#f1f5f9' }]} onPress={handleImportJSON}>
                <Upload size={15} color={textMain} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: textMain }}>Import Data (JSON)</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.dangerBtn} onPress={handleClearAllData}>
                <Trash2 size={15} color="#f43f5e" />
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#f43f5e' }}>Clear All Data</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Toast */}
      {toast && (
        <View style={[styles.toast, { backgroundColor: dark ? '#f1f5f9' : '#0f172a' }]}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: dark ? '#0f172a' : '#fff', flex: 1 }}>
            {toast.message}
          </Text>
          {toast.allowUndo && (
            <TouchableOpacity onPress={handleUndoDelete}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#059669', marginLeft: 10 }}>Undo</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Bottom 5-Tab Nav */}
      <View style={[styles.nav, { backgroundColor: surface, borderTopColor: border }]}>
        {[
          { id: 'today', label: 'Today', Icon: CheckCircle2 },
          { id: 'calendar', label: 'Calendar', Icon: Calendar },
          { id: 'projects', label: 'Projects', Icon: FolderKanban },
          { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
          { id: 'settings', label: 'Settings', Icon: Settings },
        ].map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <TouchableOpacity key={id} style={styles.navItem} onPress={() => setActiveTab(id as any)}>
              <Icon size={20} color={active ? '#059669' : '#94a3b8'} />
              <Text style={{ fontSize: 10, fontWeight: '700', color: active ? '#059669' : '#94a3b8' }}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Modal: Slot Picker */}
      <Modal visible={slotPickerTime !== null} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: surface, gap: 10 }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: textMain }]}>
                Schedule at {slotPickerTime ? formatTimeSlotLabel(slotPickerTime) : ''}
              </Text>
              <TouchableOpacity onPress={() => setSlotPickerTime(null)}>
                <X size={18} color={textMain} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => {
                const slot = slotPickerTime || '';
                setSlotPickerTime(null);
                openCreateTask(todayISO, 'todo', slot);
              }}
            >
              <Plus size={15} color="#fff" />
              <Text style={styles.primaryBtnText}>Create New Task at {slotPickerTime}</Text>
            </TouchableOpacity>
            {unscheduledTodayTasks.map((ut) => (
              <TouchableOpacity
                key={ut.id}
                style={[styles.slotRow, { backgroundColor: bgApp }]}
                onPress={() => slotPickerTime && assignTaskToSlot(ut.id, slotPickerTime)}
              >
                <Text style={{ fontSize: 12, fontWeight: '600', color: textMain }}>{ut.title}</Text>
                <Text style={{ fontSize: 10, color: textMuted }}>{ut.durationMin ?? 30}m</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      {/* Modal: New Project */}
      <Modal visible={projectModalOpen} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: surface, gap: 12 }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: textMain }]}>New Project</Text>
              <TouchableOpacity onPress={() => setProjectModalOpen(false)}>
                <X size={18} color={textMain} />
              </TouchableOpacity>
            </View>
            <TextInput
              value={newProjectName}
              onChangeText={setNewProjectName}
              placeholder="Project name (e.g. Client Launch)"
              placeholderTextColor={textMuted}
              style={[styles.input, { backgroundColor: bgApp, color: textMain }]}
            />
            <View style={styles.rowGap}>
              {['#059669', '#10b981', '#047857', '#0d9488', '#0284c7'].map((hex) => (
                <TouchableOpacity
                  key={hex}
                  onPress={() => setNewProjectColor(hex)}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    backgroundColor: hex,
                    borderWidth: newProjectColor === hex ? 3 : 0,
                    borderColor: textMain,
                  }}
                />
              ))}
            </View>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleCreateProject}>
              <Text style={styles.primaryBtnText}>Create Project</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal: New Smart List */}
      <Modal visible={smartListModalOpen} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: surface, gap: 12 }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: textMain }]}>New Smart List</Text>
              <TouchableOpacity onPress={() => setSmartListModalOpen(false)}>
                <X size={18} color={textMain} />
              </TouchableOpacity>
            </View>
            <TextInput
              value={newListName}
              onChangeText={setNewListName}
              placeholder="List name (e.g. Quick High Priority)"
              placeholderTextColor={textMuted}
              style={[styles.input, { backgroundColor: bgApp, color: textMain }]}
            />
            <TextInput
              value={newListMaxDuration}
              onChangeText={setNewListMaxDuration}
              keyboardType="numeric"
              placeholder="Max mins (optional)"
              placeholderTextColor={textMuted}
              style={[styles.input, { backgroundColor: bgApp, color: textMain }]}
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleCreateSmartList}>
              <Text style={styles.primaryBtnText}>Save Smart List</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal: Create / Edit Task */}
      <Modal visible={taskModalOpen} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <ScrollView style={[styles.modalSheet, { backgroundColor: surface, maxHeight: '88%' }]} contentContainerStyle={{ gap: 10 }}>
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: textMain }]}>
                {editingTaskId ? 'Edit Task' : 'New Task'}
              </Text>
              <TouchableOpacity onPress={() => setTaskModalOpen(false)}>
                <X size={18} color={textMain} />
              </TouchableOpacity>
            </View>

            <TextInput
              value={taskForm.title}
              onChangeText={(v) => setTaskForm((p: any) => ({ ...p, title: v }))}
              placeholder="Task title"
              placeholderTextColor={textMuted}
              style={[styles.input, { backgroundColor: bgApp, color: textMain, fontWeight: '700' }]}
            />
            <TextInput
              value={taskForm.notes}
              onChangeText={(v) => setTaskForm((p: any) => ({ ...p, notes: v }))}
              placeholder="Notes (optional)"
              placeholderTextColor={textMuted}
              multiline
              style={[styles.input, { backgroundColor: bgApp, color: textMain, minHeight: 56 }]}
            />

            <View style={styles.rowGap}>
              <TextInput
                value={taskForm.startDate}
                onChangeText={(v) => setTaskForm((p: any) => ({ ...p, startDate: v }))}
                placeholder="Start YYYY-MM-DD"
                placeholderTextColor={textMuted}
                style={[styles.input, styles.inputFlex, { backgroundColor: bgApp, color: textMain }]}
              />
              <TextInput
                value={taskForm.dueDate}
                onChangeText={(v) => setTaskForm((p: any) => ({ ...p, dueDate: v }))}
                placeholder="Due YYYY-MM-DD"
                placeholderTextColor={textMuted}
                style={[styles.input, styles.inputFlex, { backgroundColor: bgApp, color: textMain }]}
              />
            </View>

            <View style={styles.rowGap}>
              <TextInput
                value={taskForm.dueTime}
                onChangeText={(v) => setTaskForm((p: any) => ({ ...p, dueTime: v }))}
                placeholder="Time HH:MM"
                placeholderTextColor={textMuted}
                style={[styles.input, styles.inputFlex, { backgroundColor: bgApp, color: textMain }]}
              />
              <TextInput
                value={String(taskForm.durationMin)}
                onChangeText={(v) => setTaskForm((p: any) => ({ ...p, durationMin: v }))}
                keyboardType="numeric"
                placeholder="Mins"
                placeholderTextColor={textMuted}
                style={[styles.input, { width: 80, backgroundColor: bgApp, color: textMain }]}
              />
            </View>

            <View style={styles.rowGap}>
              {(['high', 'medium', 'low'] as const).map((pr) => (
                <TouchableOpacity
                  key={pr}
                  style={[
                    styles.segBtn,
                    {
                      backgroundColor: taskForm.priority === pr ? PRIORITIES[pr].color : bgApp,
                    },
                  ]}
                  onPress={() => setTaskForm((p: any) => ({ ...p, priority: pr }))}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: taskForm.priority === pr ? '#fff' : textMain }}>
                    {PRIORITIES[pr].label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {REPEAT_OPTIONS.map((opt) => {
                const active = taskForm.repeatType === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    style={[styles.chip, { backgroundColor: active ? '#059669' : bgApp, borderColor: border }]}
                    onPress={() =>
                      setTaskForm((p: any) => ({
                        ...p,
                        repeatType: opt.id,
                        repeatWeekdays:
                          opt.id === 'custom' && p.repeatWeekdays.length === 0
                            ? [1, 2, 3, 4, 5, 6]
                            : p.repeatWeekdays,
                      }))
                    }
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#fff' : textMain }}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {taskForm.repeatType === 'custom' && (
              <View style={styles.rowGap}>
                {WEEKDAYS.map((wd) => {
                  const selected = taskForm.repeatWeekdays.includes(wd.value);
                  return (
                    <TouchableOpacity
                      key={wd.value}
                      style={[styles.dayMini, { backgroundColor: selected ? '#059669' : bgApp }]}
                      onPress={() => toggleRepeatWeekday(wd.value)}
                    >
                      <Text style={{ fontSize: 10, fontWeight: '700', color: selected ? '#fff' : textMain }}>
                        {wd.short}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <TextInput
              value={taskForm.tagsText}
              onChangeText={(v) => setTaskForm((p: any) => ({ ...p, tagsText: v }))}
              placeholder="Tags (comma separated)"
              placeholderTextColor={textMuted}
              style={[styles.input, { backgroundColor: bgApp, color: textMain }]}
            />

            <View style={styles.rowGap}>
              <TextInput
                value={newSubtaskText}
                onChangeText={setNewSubtaskText}
                placeholder="Add subtask..."
                placeholderTextColor={textMuted}
                style={[styles.input, styles.inputFlex, { backgroundColor: bgApp, color: textMain }]}
              />
              <TouchableOpacity
                style={styles.addSmallBtn}
                onPress={() => {
                  if (!newSubtaskText.trim()) return;
                  setTaskForm((p: any) => ({
                    ...p,
                    subtasks: [...p.subtasks, { id: `s_${Date.now()}`, title: newSubtaskText.trim(), completed: false }],
                  }));
                  setNewSubtaskText('');
                }}
              >
                <Text style={styles.primaryBtnText}>Add</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.primaryBtn} onPress={handleSaveTask}>
              <Text style={styles.primaryBtnText}>{editingTaskId ? 'Save Changes' : 'Create Task'}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      {/* Modal: Focus / Pomodoro Timer */}
      <Modal visible={Boolean(focusTask)} transparent animationType="fade">
        <View style={styles.focusBackdrop}>
          <TouchableOpacity
            style={styles.focusClose}
            onPress={() => {
              setFocusRunning(false);
              setFocusTask(null);
            }}
          >
            <X size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={{ fontSize: 11, fontWeight: '800', letterSpacing: 2, color: '#34d399' }}>
            {focusMode === 'focus' ? 'DEEP FOCUS' : 'SHORT BREAK'}
          </Text>
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 14 }}>
            {focusTask?.title}
          </Text>
          <View style={styles.rowGap}>
            <TouchableOpacity
              style={[styles.chip, { backgroundColor: focusMode === 'focus' ? '#059669' : 'rgba(255,255,255,0.12)', borderColor: 'transparent' }]}
              onPress={() => {
                setFocusMode('focus');
                setFocusRunning(false);
                setFocusSecondsLeft(25 * 60);
              }}
            >
              <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>Focus 25m</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.chip, { backgroundColor: focusMode === 'break' ? '#047857' : 'rgba(255,255,255,0.12)', borderColor: 'transparent' }]}
              onPress={() => {
                setFocusMode('break');
                setFocusRunning(false);
                setFocusSecondsLeft(5 * 60);
              }}
            >
              <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>Break 5m</Text>
            </TouchableOpacity>
          </View>
          <View style={{ marginVertical: 20, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={180} height={180} viewBox="0 0 180 180">
              <Circle cx={90} cy={90} r={focusRadius} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth={10} />
              <Circle
                cx={90}
                cy={90}
                r={focusRadius}
                fill="none"
                stroke={focusMode === 'focus' ? '#059669' : '#10b981'}
                strokeWidth={10}
                strokeLinecap="round"
                strokeDasharray={focusCircumference}
                strokeDashoffset={focusCircumference * (1 - focusProgress)}
                transform="rotate(-90 90 90)"
              />
            </Svg>
            <Text style={styles.focusClock}>{formatClock(focusSecondsLeft)}</Text>
          </View>
          <View style={styles.rowGap}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setFocusRunning((r) => !r)}>
              {focusRunning ? <Pause size={16} color="#fff" /> : <Play size={16} color="#fff" />}
              <Text style={styles.primaryBtnText}>{focusRunning ? 'Pause' : 'Start'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.headerBtn, { backgroundColor: 'rgba(255,255,255,0.15)' }]}
              onPress={() => {
                setFocusRunning(false);
                setFocusSecondsLeft(focusMode === 'focus' ? 25 * 60 : 5 * 60);
              }}
            >
              <RotateCcw size={16} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

export default function TaskFlowApp() {
  return (
    <ErrorBoundary>
      <TaskFlowAppInner />
    </ErrorBoundary>
  );
}

// Data shared with the dashboard Todo widget (today's tasks in list view).
export { STORAGE_KEYS, isTaskVisibleOnDate };

const styles = StyleSheet.create({
  app: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logoBadge: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: '#059669',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  headerSub: { fontSize: 11, marginTop: 2 },
  headerBtn: { padding: 8, borderRadius: 12 },
  addHeaderBtn: { padding: 8, borderRadius: 12, backgroundColor: '#059669' },
  scroll: { flex: 1 },
  scrollContent: { padding: 14, paddingBottom: 96 },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowStart: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  microLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  newChipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(16,185,129,0.12)',
  },
  segmented: { flexDirection: 'row', padding: 4, borderRadius: 16 },
  segBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 12,
  },
  quickInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  inputFlex: { flex: 1, fontSize: 12, paddingVertical: 10 },
  input: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 12 },
  addSmallBtn: { backgroundColor: '#059669', paddingHorizontal: 14, paddingVertical: 11, borderRadius: 16 },
  primaryBtn: {
    backgroundColor: '#059669',
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  secondaryBtn: {
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dangerBtn: {
    backgroundColor: 'rgba(244,63,94,0.12)',
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  card: { borderRadius: 18, borderWidth: 1 },
  taskTitle: { fontWeight: '700', flex: 1 },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 9, fontWeight: '800' },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 6 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  pillEmerald: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(16,185,129,0.12)',
  },
  pillEmeraldText: { fontSize: 10, fontWeight: '700', color: '#059669' },
  progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#059669', borderRadius: 3 },
  expandedBox: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, gap: 8 },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  focusMiniBtn: {
    flex: 1,
    backgroundColor: '#059669',
    paddingVertical: 7,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  focusMiniText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  clearDueBtn: {
    backgroundColor: 'rgba(245,158,11,0.14)',
    paddingHorizontal: 8,
    paddingVertical: 7,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  iconActionBtn: { paddingHorizontal: 9, paddingVertical: 7, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 4 },
  deleteBtn: { backgroundColor: 'rgba(244,63,94,0.14)', paddingHorizontal: 9, paddingVertical: 7, borderRadius: 12 },
  emptyCard: {
    paddingVertical: 32,
    paddingHorizontal: 16,
    borderRadius: 24,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    gap: 10,
  },
  timelineBox: { borderRadius: 24, borderWidth: 1, overflow: 'hidden' },
  hourRow: { position: 'absolute', left: 0, right: 0, borderBottomWidth: 1 },
  halfSlot: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', paddingHorizontal: 8, paddingTop: 4, borderBottomWidth: StyleSheet.hairlineWidth },
  hourLabel: { fontSize: 10, fontWeight: '700', width: 58 },
  halfLabel: { fontSize: 9, fontWeight: '600', width: 58 },
  timelineBlock: {
    position: 'absolute',
    left: 66,
    right: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: 8,
    zIndex: 10,
  },
  blockTitle: { fontSize: 12, fontWeight: '700' },
  nowLineWrap: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center', zIndex: 20 },
  nowBadge: { backgroundColor: '#f43f5e', paddingHorizontal: 5, paddingVertical: 2, borderRadius: 5, marginLeft: 4 },
  nowBadgeText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  nowDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#f43f5e', marginLeft: -2 },
  nowLine: { flex: 1, height: 2, backgroundColor: '#f43f5e' },
  weekGrid: { flexDirection: 'row', gap: 5 },
  dayCell: { flex: 1, paddingVertical: 10, borderRadius: 16, borderWidth: 1, alignItems: 'center', gap: 4 },
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  monthCell: { width: '14.28%', paddingVertical: 8, alignItems: 'center', gap: 2 },
  kanbanCol: { width: 250, borderRadius: 18, borderWidth: 1, padding: 10, gap: 8 },
  kanbanCard: { borderRadius: 12, borderWidth: 1, padding: 10 },
  addCardBtn: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  toggle: { width: 46, height: 26, borderRadius: 13, padding: 3 },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff' },
  toast: {
    position: 'absolute',
    bottom: 76,
    left: 16,
    right: 16,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  nav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 64,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingBottom: Platform.OS === 'ios' ? 6 : 0,
  },
  navItem: { alignItems: 'center', justifyContent: 'center', gap: 2 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20 },
  modalTitle: { fontSize: 15, fontWeight: '800' },
  slotRow: { padding: 12, borderRadius: 12, flexDirection: 'row', justifyContent: 'space-between' },
  dayMini: { flex: 1, paddingVertical: 7, borderRadius: 8, alignItems: 'center' },
  focusBackdrop: { flex: 1, backgroundColor: 'rgba(2,6,23,0.94)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  focusClose: { position: 'absolute', top: 52, right: 20, padding: 10, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.12)' },
  focusClock: { position: 'absolute', color: '#fff', fontSize: 30, fontWeight: '800' },
  errorWrap: { flex: 1, backgroundColor: '#020617', alignItems: 'center', justifyContent: 'center', padding: 24 },
  errorCard: { backgroundColor: '#0f172a', borderRadius: 24, padding: 24, alignItems: 'center', gap: 12, width: '100%', maxWidth: 340 },
  errorTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  errorSub: { color: '#94a3b8', fontSize: 12, textAlign: 'center' },
});