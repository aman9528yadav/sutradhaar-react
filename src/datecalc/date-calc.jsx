import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Switch,
  Share,
  Animated,
  Platform,
  StatusBar,
  Dimensions,
} from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useHistoryStore } from '../history/HistoryStore';
import { useRestoreHistoryItem } from '../history/restore';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Calendar,
  PlusCircle,
  Briefcase,
  User,
  Sparkles,
  Search,
  Pin,
  Copy,
  Share2,
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Trash2,
  RotateCcw,
  Clock,
  Globe,
  Repeat,
  X,
  Check,
} from 'lucide-react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ============================================================
// UNIFIED EMERALD / TEAL THEME TOKENS
// ============================================================
const THEMES = {
  dark: {
    bg: '#06110e',
    surface: '#0c1f1a',
    surfaceElevated: '#122b24',
    border: '#1b3f35',
    borderLight: '#245245',
    text: '#ecfdf5',
    textMuted: '#6ee7b7',
    textDim: '#4b8270',
    primary: '#10b981',
    primaryDark: '#059669',
    primarySoft: 'rgba(16, 185, 129, 0.16)',
    heroGrad: ['#059669', '#0f766e', '#064e3b'],
    amber: '#f59e0b',
    amberSoft: 'rgba(245, 158, 11, 0.18)',
    weekendBg: 'rgba(100, 116, 139, 0.25)',
    weekendText: '#94a3b8',
    danger: '#f43f5e',
    navBg: '#091713',
  },
  light: {
    bg: '#f0fdf9',
    surface: '#ffffff',
    surfaceElevated: '#ecfdf5',
    border: '#d1fae5',
    borderLight: '#a7f3d0',
    text: '#064e3b',
    textMuted: '#059669',
    textDim: '#5b8276',
    primary: '#059669',
    primaryDark: '#047857',
    primarySoft: 'rgba(5, 150, 105, 0.12)',
    heroGrad: ['#10b981', '#059669', '#0f766e'],
    amber: '#d97706',
    amberSoft: 'rgba(217, 119, 6, 0.14)',
    weekendBg: '#e2e8f0',
    weekendText: '#64748b',
    danger: '#e11d48',
    navBg: '#ffffff',
  },
};

// ============================================================
// HOLIDAY PRESETS (2026 - 2027)
// ============================================================
const HOLIDAY_PRESETS = {
  IN: [
    { date: '2026-01-26', name: 'Republic Day' },
    { date: '2026-03-04', name: 'Holi' },
    { date: '2026-08-15', name: 'Independence Day' },
    { date: '2026-10-02', name: 'Gandhi Jayanti' },
    { date: '2026-11-08', name: 'Diwali' },
    { date: '2026-12-25', name: 'Christmas' },
    { date: '2027-01-26', name: 'Republic Day' },
  ],
  US: [
    { date: '2026-01-01', name: "New Year's Day" },
    { date: '2026-07-04', name: 'Independence Day' },
    { date: '2026-09-07', name: 'Labor Day' },
    { date: '2026-11-26', name: 'Thanksgiving' },
    { date: '2026-12-25', name: 'Christmas' },
    { date: '2027-01-01', name: "New Year's Day" },
  ],
  UK: [
    { date: '2026-01-01', name: "New Year's Day" },
    { date: '2026-04-03', name: 'Good Friday' },
    { date: '2026-05-25', name: 'Spring Bank Holiday' },
    { date: '2026-08-31', name: 'Summer Bank Holiday' },
    { date: '2026-12-25', name: 'Christmas Day' },
    { date: '2026-12-28', name: 'Boxing Day' },
  ],
};

const WORKWEEK_OPTIONS = [
  { id: 'std', label: 'Mon–Fri', offDays: [0, 6] },
  { id: 'me', label: 'Sun–Thu', offDays: [5, 6] },
  { id: 'six', label: '6-Day (Sun Off)', offDays: [0] },
  { id: 'four', label: '4-Day (Mon–Thu)', offDays: [0, 5, 6] },
  { id: 'shift', label: 'Rotating Shift', offDays: [] },
];

const TIMEZONES = [
  { label: 'IST (India +5:30)', offset: 5.5 },
  { label: 'UTC (+0:00)', offset: 0 },
  { label: 'EST (New York -5:00)', offset: -5 },
  { label: 'PST (LA -8:00)', offset: -8 },
  { label: 'GMT (London +0:00)', offset: 0 },
  { label: 'GST (Dubai +4:00)', offset: 4 },
  { label: 'SGT (Singapore +8:00)', offset: 8 },
  { label: 'JST (Tokyo +9:00)', offset: 9 },
];

// ============================================================
// SAFE UTC DATE HELPERS
// ============================================================
const toISO = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const toTimeStr = (d) => {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
};

const parseISO = (str) => {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const toUTCms = (str) => {
  const [y, m, d] = str.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

const formatDisplayDate = (str) => {
  if (!str) return '';
  const d = parseISO(str);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const addDaysToISO = (str, days) => {
  const d = parseISO(str);
  d.setDate(d.getDate() + days);
  return toISO(d);
};

const calcYMD = (startStr, endStr) => {
  let d1 = parseISO(startStr);
  let d2 = parseISO(endStr);
  if (d1 > d2) [d1, d2] = [d2, d1];
  let years = d2.getFullYear() - d1.getFullYear();
  let months = d2.getMonth() - d1.getMonth();
  let days = d2.getDate() - d1.getDate();
  if (days < 0) {
    months--;
    const prevMonth = new Date(d2.getFullYear(), d2.getMonth(), 0);
    days += prevMonth.getDate();
  }
  if (months < 0) {
    years--;
    months += 12;
  }
  return { years, months, days };
};

// ============================================================
// REUSABLE MINI CALENDAR GRID
// ============================================================
const MiniCalendarGrid = ({ startStr, endStr, offDays, holidaySet, theme }) => {
  const [viewDate, setViewDate] = useState(() => parseISO(startStr));

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const sMs = Math.min(toUTCms(startStr), toUTCms(endStr));
  const eMs = Math.max(toUTCms(startStr), toUTCms(endStr));

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const monthName = viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, marginTop: 12 }]}>
      <View style={styles.rowBetween}>
        <TouchableOpacity onPress={() => setViewDate(new Date(year, month - 1, 1))} style={styles.iconBtn}>
          <ChevronLeft size={18} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>{monthName}</Text>
        <TouchableOpacity onPress={() => setViewDate(new Date(year, month + 1, 1))} style={styles.iconBtn}>
          <ChevronRight size={18} color={theme.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.calRow}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <Text key={i} style={[styles.calHeaderCell, { color: theme.textDim }]}>{d}</Text>
        ))}
      </View>

      <View style={styles.calGrid}>
        {cells.map((day, idx) => {
          if (!day) return <View key={idx} style={styles.calCell} />;
          const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const ms = toUTCms(iso);
          const dow = new Date(year, month, day).getDay();
          const inRange = ms >= sMs && ms <= eMs;
          const isEdge = ms === sMs || ms === eMs;
          const isHoliday = holidaySet?.has(iso);
          const isOff = offDays?.includes(dow);

          let bg = 'transparent';
          let txtColor = theme.text;
          if (isHoliday) {
            bg = theme.amberSoft;
            txtColor = theme.amber;
          } else if (isEdge) {
            bg = theme.primary;
            txtColor = '#ffffff';
          } else if (inRange) {
            bg = theme.primarySoft;
            txtColor = theme.text;
          } else if (isOff) {
            bg = theme.weekendBg;
            txtColor = theme.weekendText;
          }

          return (
            <View key={idx} style={[styles.calCell, { backgroundColor: bg, borderRadius: 8 }]}>
              <Text style={{ fontSize: 12, fontWeight: isEdge ? '700' : '500', color: txtColor }}>
                {day}
              </Text>
            </View>
          );
        })}
      </View>

      <View style={[styles.row, { justifyContent: 'center', marginTop: 10, gap: 14 }]}>
        <View style={styles.row}>
          <View style={[styles.legendDot, { backgroundColor: theme.primary }]} />
          <Text style={[styles.legendText, { color: theme.textDim }]}>Range</Text>
        </View>
        <View style={styles.row}>
          <View style={[styles.legendDot, { backgroundColor: theme.weekendText }]} />
          <Text style={[styles.legendText, { color: theme.textDim }]}>Off Day</Text>
        </View>
        <View style={styles.row}>
          <View style={[styles.legendDot, { backgroundColor: theme.amber }]} />
          <Text style={[styles.legendText, { color: theme.textDim }]}>Holiday</Text>
        </View>
      </View>
    </View>
  );
};

// ============================================================
// MAIN APP
// ============================================================
function DateButton({ label, value, onPress, theme }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.inputBox, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderLight }]}
    >
      <Text style={[styles.inputLabel, { color: theme.textMuted }]}>{label}</Text>
      <View style={styles.rowBetween}>
        <Text style={[styles.inputValue, { color: theme.text }]}>{formatDisplayDate(value)}</Text>
        <Calendar size={16} color={theme.primary} />
      </View>
    </TouchableOpacity>
  );
}

function TimeButton({ label, value, onPress, theme }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.inputBox, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderLight, flex: 1 }]}
    >
      <Text style={[styles.inputLabel, { color: theme.textMuted }]}>{label}</Text>
      <View style={styles.rowBetween}>
        <Text style={[styles.inputValue, { color: theme.text }]}>{value}</Text>
        <Clock size={15} color={theme.primary} />
      </View>
    </TouchableOpacity>
  );
}

function NumberField({ label, value, onChangeText, theme }) {
  return (
    <View style={[styles.numField, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderLight }]}>
      <Text style={[styles.inputLabel, { color: theme.textMuted }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType="number-pad"
        style={[styles.numInput, { color: theme.text }]}
        placeholderTextColor={theme.textDim}
      />
    </View>
  );
}

function DateCalcProApp() {
  const { addHistoryItem } = useHistoryStore();
  const { restoreItem, clearRestore } = useRestoreHistoryItem();
  const todayISO = toISO(new Date());

  // Theme & Navigation
  const [isDark] = useState(true);
  const theme = isDark ? THEMES.dark : THEMES.light;
  const [activeTab, setActiveTab] = useState('diff'); // diff | addsub | work | age | extras

  // Natural Language Quick Bar
  const [nlQuery, setNlQuery] = useState('');

  // Picker Modal State
  const [pickerState, setPickerState] = useState({ visible: false, mode: 'date', value: new Date(), onSelect: null });

  // Toast State
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  // Storage: History & Countdowns
  const [history, setHistory] = useState([]);
  const [deletedHistoryBackup, setDeletedHistoryBackup] = useState(null);
  const [countdowns, setCountdowns] = useState([
    { id: '1', label: 'New Year 2027', target: '2027-01-01', created: '2026-12-01' },
  ]);
  const [showCountdowns, setShowCountdowns] = useState(false);

  // ---- TAB 1: DIFF ----
  const [diffStart, setDiffStart] = useState(todayISO);
  const [diffEnd, setDiffEnd] = useState(addDaysToISO(todayISO, 45));
  const [diffIncludeTime, setDiffIncludeTime] = useState(false);
  const [diffStartTime, setDiffStartTime] = useState('09:00');
  const [diffEndTime, setDiffEndTime] = useState('17:30');
  const [diffInclusive, setDiffInclusive] = useState(false);
  const [showDiffCal, setShowDiffCal] = useState(false);

  // ---- TAB 2: ADD / SUB ----
  const [baseDate, setBaseDate] = useState(todayISO);
  const [baseTime, setBaseTime] = useState('09:00');
  const [addIncludeTime, setAddIncludeTime] = useState(false);
  const [addOp, setAddOp] = useState('add');
  const [addYears, setAddYears] = useState('0');
  const [addMonths, setAddMonths] = useState('0');
  const [addWeeks, setAddWeeks] = useState('0');
  const [addDays, setAddDays] = useState('30');
  const [addHours, setAddHours] = useState('0');
  const [addMins, setAddMins] = useState('0');

  // ---- TAB 3: WORKDAYS ----
  const [workStart, setWorkStart] = useState(todayISO);
  const [workEnd, setWorkEnd] = useState(addDaysToISO(todayISO, 30));
  const [workPreset, setWorkPreset] = useState('std');
  const [shiftOn, setShiftOn] = useState('4');
  const [shiftOff, setShiftOff] = useState('4');
  const [holidayPack, setHolidayPack] = useState('IN');
  const [customHolidays, setCustomHolidays] = useState([]);
  const [newHolDate, setNewHolDate] = useState(todayISO);
  const [newHolName, setNewHolName] = useState('');
  const [showWorkCal, setShowWorkCal] = useState(false);

  // ---- TAB 4: AGE ----
  const [birthDate, setBirthDate] = useState('1996-05-15');
  const [ageAsOf, setAgeAsOf] = useState(todayISO);
  const [compareMode, setCompareMode] = useState(false);
  const [birthDate2, setBirthDate2] = useState('2000-10-20');

  // ---- TAB 5: EXTRAS ----
  const [recStart, setRecStart] = useState(todayISO);
  const [recFreq, setRecFreq] = useState('monthly'); // weekly | biweekly | monthly | yearly
  const [recCount, setRecCount] = useState('6');
  const [tzFrom, setTzFrom] = useState(0); // index in TIMEZONES
  const [tzTo, setTzTo] = useState(2);
  const [tzDate, setTzDate] = useState(todayISO);
  const [tzTime, setTzTime] = useState('14:00');

  // Load persisted data
  useEffect(() => {
    (async () => {
      try {
        const h = await AsyncStorage.getItem('dcp_history');
        const c = await AsyncStorage.getItem('dcp_countdowns');
        const ch = await AsyncStorage.getItem('dcp_custom_holidays');
        if (h) setHistory(JSON.parse(h));
        if (c) setCountdowns(JSON.parse(c));
        if (ch) setCustomHolidays(JSON.parse(ch));
      } catch {}
    })();
  }, []);

  const showToast = (msg, undoAction = null) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ msg, undoAction });
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  };

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
  };

  const getHistoryContext = (tab) => {
    if (tab === 'diff') {
      return {
        mode: 'Date Difference',
        query: `${diffStart} -> ${diffEnd}`,
        breakdown: diffIncludeTime
          ? `${diffResult.timeText || `${diffResult.totalDays} days`} • inclusive: ${diffInclusive ? 'yes' : 'no'}`
          : `${diffResult.weeks}w ${diffResult.remDays}d • inclusive: ${diffInclusive ? 'yes' : 'no'}`,
        toolState: {
          tab: 'diff',
          diffStart,
          diffEnd,
          diffIncludeTime,
          diffStartTime,
          diffEndTime,
          diffInclusive,
        },
      };
    }
    if (tab === 'addsub') {
      return {
        mode: 'Add / Subtract Days',
        query: `${baseDate} ${addOp === 'add' ? '+' : '-'} ${addYears}y ${addMonths}m ${addWeeks}w ${addDays}d${addIncludeTime ? ` ${addHours}h ${addMins}m` : ''}`,
        breakdown: `${addSubResult.dayOfWeek}${addIncludeTime ? ` at ${addSubResult.timeFormatted}` : ''}`,
        toolState: {
          tab: 'addsub',
          baseDate,
          baseTime,
          addIncludeTime,
          addOp,
          addYears,
          addMonths,
          addWeeks,
          addDays,
          addHours,
          addMins,
        },
      };
    }
    if (tab === 'work') {
      return {
        mode: 'Workdays',
        query: `${workStart} -> ${workEnd}`,
        breakdown: `${workResult.offDays} off days • ${workResult.holidaysHit} holidays`,
        toolState: {
          tab: 'work',
          workStart,
          workEnd,
          workPreset,
          shiftOn,
          shiftOff,
          holidayPack,
        },
      };
    }
    if (tab === 'age') {
      return {
        mode: 'Age',
        query: `${birthDate} -> ${ageAsOf}`,
        breakdown: `${ageResult.totalDays.toLocaleString()} days old • next birthday in ${ageResult.daysToNext}d`,
        toolState: {
          tab: 'age',
          birthDate,
          ageAsOf,
          compareMode,
          birthDate2,
        },
      };
    }
    return {
      mode: 'Recurring / Timezone',
      query: `Recurring from ${recStart} (${recFreq}) • timezone ${tzDate} ${tzTime}`,
      breakdown: `${TIMEZONES[tzTo].label} • ${tzResult.date} ${tzResult.time}`,
      toolState: {
        tab: 'extras',
        recStart,
        recFreq,
        recCount,
        tzFrom,
        tzTo,
        tzDate,
        tzTime,
      },
    };
  };

  const saveHistory = async (label, summary, tab) => {
    const entry = {
      id: Date.now().toString(),
      label,
      summary,
      tab,
      ts: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    const next = [entry, ...history].slice(0, 20);
    setHistory(next);
    try {
      await AsyncStorage.setItem('dcp_history', JSON.stringify(next));
    } catch {}
    const ctx = getHistoryContext(tab);
    addHistoryItem({
      type: 'datecalc',
      mode: ctx.mode,
      query: ctx.query,
      result: label,
      breakdown: ctx.breakdown || summary,
      toolState: ctx.toolState,
    });
  };

  useEffect(() => {
    if (!restoreItem) return;
    const st =
      restoreItem.toolState && typeof restoreItem.toolState === 'object'
        ? restoreItem.toolState
        : {};
    const modeToTab = {
      'Date Difference': 'diff',
      'Add / Subtract Days': 'addsub',
      Workdays: 'work',
      Age: 'age',
      'Recurring / Timezone': 'extras',
    };
    const tab = ['diff', 'addsub', 'work', 'age', 'extras'].includes(st.tab)
      ? st.tab
      : modeToTab[restoreItem.mode] || 'diff';
    setActiveTab(tab);

    if (tab === 'diff') {
      if (typeof st.diffStart === 'string') setDiffStart(st.diffStart);
      if (typeof st.diffEnd === 'string') setDiffEnd(st.diffEnd);
      if (typeof st.diffIncludeTime === 'boolean') setDiffIncludeTime(st.diffIncludeTime);
      if (typeof st.diffStartTime === 'string') setDiffStartTime(st.diffStartTime);
      if (typeof st.diffEndTime === 'string') setDiffEndTime(st.diffEndTime);
      if (typeof st.diffInclusive === 'boolean') setDiffInclusive(st.diffInclusive);
    } else if (tab === 'addsub') {
      if (typeof st.baseDate === 'string') setBaseDate(st.baseDate);
      if (typeof st.baseTime === 'string') setBaseTime(st.baseTime);
      if (typeof st.addIncludeTime === 'boolean') setAddIncludeTime(st.addIncludeTime);
      if (st.addOp === 'add' || st.addOp === 'sub') setAddOp(st.addOp);
      if (typeof st.addYears === 'string') setAddYears(st.addYears);
      if (typeof st.addMonths === 'string') setAddMonths(st.addMonths);
      if (typeof st.addWeeks === 'string') setAddWeeks(st.addWeeks);
      if (typeof st.addDays === 'string') setAddDays(st.addDays);
      if (typeof st.addHours === 'string') setAddHours(st.addHours);
      if (typeof st.addMins === 'string') setAddMins(st.addMins);
    } else if (tab === 'work') {
      if (typeof st.workStart === 'string') setWorkStart(st.workStart);
      if (typeof st.workEnd === 'string') setWorkEnd(st.workEnd);
      if (typeof st.workPreset === 'string') setWorkPreset(st.workPreset);
      if (typeof st.shiftOn === 'string') setShiftOn(st.shiftOn);
      if (typeof st.shiftOff === 'string') setShiftOff(st.shiftOff);
      if (typeof st.holidayPack === 'string') setHolidayPack(st.holidayPack);
    } else if (tab === 'age') {
      if (typeof st.birthDate === 'string') setBirthDate(st.birthDate);
      if (typeof st.ageAsOf === 'string') setAgeAsOf(st.ageAsOf);
      if (typeof st.compareMode === 'boolean') setCompareMode(st.compareMode);
      if (typeof st.birthDate2 === 'string') setBirthDate2(st.birthDate2);
    } else {
      if (typeof st.recStart === 'string') setRecStart(st.recStart);
      if (typeof st.recFreq === 'string') setRecFreq(st.recFreq);
      if (typeof st.recCount === 'string') setRecCount(st.recCount);
      if (typeof st.tzFrom === 'number' && st.tzFrom >= 0 && st.tzFrom < TIMEZONES.length) {
        setTzFrom(st.tzFrom);
      }
      if (typeof st.tzTo === 'number' && st.tzTo >= 0 && st.tzTo < TIMEZONES.length) {
        setTzTo(st.tzTo);
      }
      if (typeof st.tzDate === 'string') setTzDate(st.tzDate);
      if (typeof st.tzTime === 'string') setTzTime(st.tzTime);
    }
    clearRestore();
    showToast('Loaded date calculation from history');
  }, [restoreItem, clearRestore]);

  const openDatePicker = (isoStr, onSelect) => {
    triggerHaptic();
    setPickerState({
      visible: true,
      mode: 'date',
      value: parseISO(isoStr || todayISO),
      onSelect: (selectedDate) => {
        if (selectedDate) onSelect(toISO(selectedDate));
      },
    });
  };

  const openTimePicker = (timeStr, onSelect) => {
    triggerHaptic();
    const [hh, mm] = (timeStr || '09:00').split(':').map(Number);
    const d = new Date();
    d.setHours(hh, mm, 0, 0);
    setPickerState({
      visible: true,
      mode: 'time',
      value: d,
      onSelect: (selectedDate) => {
        if (selectedDate) onSelect(toTimeStr(selectedDate));
      },
    });
  };

  // ============================================================
  // NATURAL LANGUAGE QUICK INPUT PARSER
  // ============================================================
  const handleNLSubmit = () => {
    const q = nlQuery.trim().toLowerCase();
    if (!q) return;
    triggerHaptic();

    const dayMatch = q.match(/([+-]?\d+)\s*d(ays?)?/);
    const weekMatch = q.match(/([+-]?\d+)\s*w(eeks?)?/);
    const monthMatch = q.match(/([+-]?\d+)\s*m(onths?)?/);
    const hourMatch = q.match(/([+-]?\d+)\s*h(ours?|rs?)?/);

    if (dayMatch || weekMatch || monthMatch || hourMatch) {
      setBaseDate(todayISO);
      setAddOp(q.includes('-') || q.includes('ago') ? 'sub' : 'add');
      setAddDays(dayMatch ? String(Math.abs(Number(dayMatch[1]))) : '0');
      setAddWeeks(weekMatch ? String(Math.abs(Number(weekMatch[1]))) : '0');
      setAddMonths(monthMatch ? String(Math.abs(Number(monthMatch[1]))) : '0');
      if (hourMatch) {
        setAddIncludeTime(true);
        setAddHours(String(Math.abs(Number(hourMatch[1]))));
      }
      setActiveTab('addsub');
      showToast(`Parsed: "${nlQuery}"`);
      setNlQuery('');
      return;
    }

    if (q.includes('next friday')) {
      const d = new Date();
      const diff = (5 - d.getDay() + 7) % 7 || 7;
      setDiffStart(todayISO);
      setDiffEnd(addDaysToISO(todayISO, diff));
      setActiveTab('diff');
      showToast('Jumped to Next Friday');
      setNlQuery('');
      return;
    }

    showToast('Try: "+45 days", "3 weeks ago", "48 hours", "next friday"');
  };

  // ============================================================
  // COMPUTED RESULTS
  // ============================================================
  // 1. Diff Result
  const diffResult = useMemo(() => {
    let totalDays = Math.round(Math.abs(toUTCms(diffEnd) - toUTCms(diffStart)) / 86400000);
    if (diffInclusive) totalDays += 1;
    const ymd = calcYMD(diffStart, diffEnd);
    const weeks = Math.floor(totalDays / 7);
    const remDays = totalDays % 7;

    let dCount = 0;
    let wEndCount = 0;
    const sMs = Math.min(toUTCms(diffStart), toUTCms(diffEnd));
    const eMs = Math.max(toUTCms(diffStart), toUTCms(diffEnd));
    const limit = Math.min(totalDays, 3660);
    for (let i = 0; i < limit + (diffInclusive ? 0 : 1); i++) {
      const cur = new Date(sMs + i * 86400000);
      const dow = cur.getUTCDay();
      if (dow === 0 || dow === 6) wEndCount++;
      else dCount++;
    }

    let timeText = null;
    let totalHours = totalDays * 24;
    let totalMins = totalHours * 60;
    if (diffIncludeTime) {
      const [h1, m1] = diffStartTime.split(':').map(Number);
      const [h2, m2] = diffEndTime.split(':').map(Number);
      const dt1 = parseISO(diffStart);
      dt1.setHours(h1, m1, 0, 0);
      const dt2 = parseISO(diffEnd);
      dt2.setHours(h2, m2, 0, 0);
      const diffMs = Math.abs(dt2.getTime() - dt1.getTime());
      totalMins = Math.floor(diffMs / 60000);
      totalHours = (diffMs / 3600000).toFixed(1);
      const d = Math.floor(totalMins / 1440);
      const h = Math.floor((totalMins % 1440) / 60);
      const m = totalMins % 60;
      timeText = `${d}d ${h}h ${m}m`;
    }

    return { totalDays, ymd, weeks, remDays, dCount, wEndCount, timeText, totalHours, totalMins };
  }, [diffStart, diffEnd, diffInclusive, diffIncludeTime, diffStartTime, diffEndTime]);

  // 2. Add/Sub Result
  const addSubResult = useMemo(() => {
    const sign = addOp === 'add' ? 1 : -1;
    const d = parseISO(baseDate);
    if (addIncludeTime) {
      const [hh, mm] = baseTime.split(':').map(Number);
      d.setHours(hh, mm, 0, 0);
    }
    d.setFullYear(d.getFullYear() + sign * (parseInt(addYears, 10) || 0));
    d.setMonth(d.getMonth() + sign * (parseInt(addMonths, 10) || 0));
    d.setDate(d.getDate() + sign * ((parseInt(addWeeks, 10) || 0) * 7 + (parseInt(addDays, 10) || 0)));
    if (addIncludeTime) {
      d.setHours(d.getHours() + sign * (parseInt(addHours, 10) || 0));
      d.setMinutes(d.getMinutes() + sign * (parseInt(addMins, 10) || 0));
    }
    const iso = toISO(d);
    const timeFormatted = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return {
      iso,
      display: formatDisplayDate(iso),
      timeFormatted,
      dayOfWeek: d.toLocaleDateString('en-US', { weekday: 'long' }),
    };
  }, [baseDate, baseTime, addIncludeTime, addOp, addYears, addMonths, addWeeks, addDays, addHours, addMins]);

  // 3. Workdays Result
  const activeHolidays = useMemo(() => {
    const preset = holidayPack === 'NONE' ? [] : HOLIDAY_PRESETS[holidayPack] || [];
    return [...preset, ...customHolidays];
  }, [holidayPack, customHolidays]);

  const holidaySet = useMemo(() => new Set(activeHolidays.map((h) => h.date)), [activeHolidays]);

  const workResult = useMemo(() => {
    const sMs = Math.min(toUTCms(workStart), toUTCms(workEnd));
    const eMs = Math.max(toUTCms(workStart), toUTCms(workEnd));
    const totalCalDays = Math.round((eMs - sMs) / 86400000) + 1;
    const presetObj = WORKWEEK_OPTIONS.find((w) => w.id === workPreset) || WORKWEEK_OPTIONS[0];
    const onN = Math.max(1, parseInt(shiftOn, 10) || 4);
    const offN = Math.max(1, parseInt(shiftOff, 10) || 4);
    const cycle = onN + offN;

    let workdays = 0;
    let offDays = 0;
    let holidaysHit = 0;
    const limit = Math.min(totalCalDays, 3660);

    for (let i = 0; i < limit; i++) {
      const cur = new Date(sMs + i * 86400000);
      const iso = cur.toISOString().slice(0, 10);
      const dow = cur.getUTCDay();
      const isOff = workPreset === 'shift' ? i % cycle >= onN : presetObj.offDays.includes(dow);

      if (holidaySet.has(iso) && !isOff) {
        holidaysHit++;
      } else if (isOff) {
        offDays++;
      } else {
        workdays++;
      }
    }

    return { totalCalDays, workdays, offDays, holidaysHit, offDayIndices: presetObj.offDays };
  }, [workStart, workEnd, workPreset, shiftOn, shiftOff, holidaySet]);

  // 4. Age Result
  const ageResult = useMemo(() => {
    const ymd = calcYMD(birthDate, ageAsOf);
    const totalDays = Math.round(Math.abs(toUTCms(ageAsOf) - toUTCms(birthDate)) / 86400000);
    const bDate = parseISO(birthDate);
    const aDate = parseISO(ageAsOf);
    const nextBday = new Date(aDate.getFullYear(), bDate.getMonth(), bDate.getDate());
    if (nextBday < aDate) nextBday.setFullYear(aDate.getFullYear() + 1);
    const daysToNext = Math.round((nextBday - aDate) / 86400000);

    // Fun Milestones
    const tenKDay = addDaysToISO(birthDate, 10000);
    const halfBday = new Date(nextBday);
    halfBday.setMonth(halfBday.getMonth() - 6);
    const goldenAge = bDate.getDate();
    const goldenYear = bDate.getFullYear() + goldenAge;
    const fullMoons = Math.floor(totalDays / 29.53);
    const weekendsLived = Math.floor(totalDays / 7);

    // Compare Two People
    const gap = calcYMD(birthDate, birthDate2);
    const gapDays = Math.round(Math.abs(toUTCms(birthDate) - toUTCms(birthDate2)) / 86400000);

    return {
      ymd,
      totalDays,
      daysToNext,
      tenKDay: formatDisplayDate(tenKDay),
      halfBday: formatDisplayDate(toISO(halfBday)),
      goldenYear,
      goldenAge,
      fullMoons,
      weekendsLived,
      gap,
      gapDays,
    };
  }, [birthDate, ageAsOf, birthDate2]);

  // 5. Extras: Recurring Dates & Timezone
  const recurringDates = useMemo(() => {
    const count = Math.min(Math.max(parseInt(recCount, 10) || 6, 1), 24);
    const out = [];
    const base = parseISO(recStart);
    for (let i = 0; i < count; i++) {
      const d = new Date(base);
      if (recFreq === 'weekly') d.setDate(d.getDate() + i * 7);
      else if (recFreq === 'biweekly') d.setDate(d.getDate() + i * 14);
      else if (recFreq === 'monthly') d.setMonth(d.getMonth() + i);
      else d.setFullYear(d.getFullYear() + i);
      out.push(formatDisplayDate(toISO(d)));
    }
    return out;
  }, [recStart, recFreq, recCount]);

  const tzResult = useMemo(() => {
    const [hh, mm] = tzTime.split(':').map(Number);
    const fromOff = TIMEZONES[tzFrom].offset;
    const toOff = TIMEZONES[tzTo].offset;
    const d = parseISO(tzDate);
    d.setHours(hh, mm, 0, 0);
    const deltaMins = (toOff - fromOff) * 60;
    d.setMinutes(d.getMinutes() + deltaMins);
    return {
      date: formatDisplayDate(toISO(d)),
      time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
  }, [tzFrom, tzTo, tzDate, tzTime]);

  // ============================================================
  // HERO ACTIONS (COPY, SHARE, PIN)
  // ============================================================
  const getActiveHeroSummary = () => {
    if (activeTab === 'diff') {
      return {
        title: diffIncludeTime ? diffResult.timeText : `${diffResult.totalDays.toLocaleString()} Days`,
        subtitle: `${formatDisplayDate(diffStart)} → ${formatDisplayDate(diffEnd)}`,
        target: diffEnd,
      };
    }
    if (activeTab === 'addsub') {
      return {
        title: addSubResult.display,
        subtitle: addIncludeTime ? `${addSubResult.dayOfWeek} at ${addSubResult.timeFormatted}` : addSubResult.dayOfWeek,
        target: addSubResult.iso,
      };
    }
    if (activeTab === 'work') {
      return {
        title: `${workResult.workdays} Workdays`,
        subtitle: `${workResult.offDays} Off Days • ${workResult.holidaysHit} Holidays`,
        target: workEnd,
      };
    }
    if (activeTab === 'age') {
      return {
        title: `${ageResult.ymd.years}y ${ageResult.ymd.months}m ${ageResult.ymd.days}d`,
        subtitle: `${ageResult.totalDays.toLocaleString()} days old • Next birthday in ${ageResult.daysToNext}d`,
        target: ageAsOf,
      };
    }
    return {
      title: tzResult.time,
      subtitle: `${tzResult.date} (${TIMEZONES[tzTo].label})`,
      target: tzDate,
    };
  };

  const hero = getActiveHeroSummary();

  const handleCopy = async () => {
    triggerHaptic();
    await Clipboard.setStringAsync(`${hero.title} — ${hero.subtitle}`);
    saveHistory(hero.title, hero.subtitle, activeTab);
    showToast('Copied to clipboard');
  };

  const handleShare = async () => {
    triggerHaptic();
    try {
      await Share.share({ message: `DateCalcPro Result:\n${hero.title}\n${hero.subtitle}` });
      saveHistory(hero.title, hero.subtitle, activeTab);
    } catch {}
  };

  const handleSave = async () => {
    triggerHaptic();
    await saveHistory(hero.title, hero.subtitle, activeTab);
    showToast('Saved to History');
  };

  const handlePin = async () => {
    triggerHaptic();
    const item = {
      id: Date.now().toString(),
      label: hero.title,
      target: hero.target,
      created: todayISO,
    };
    const next = [item, ...countdowns];
    setCountdowns(next);
    await AsyncStorage.setItem('dcp_countdowns', JSON.stringify(next));
    saveHistory(hero.title, hero.subtitle, activeTab);
    showToast('Pinned to Countdowns');
  };

  const handleAddCustomHoliday = async () => {
    if (!newHolName.trim()) return;
    const next = [...customHolidays, { date: newHolDate, name: newHolName.trim() }];
    setCustomHolidays(next);
    setNewHolName('');
    await AsyncStorage.setItem('dcp_custom_holidays', JSON.stringify(next));
    showToast('Holiday added');
  };

  const handleClearHistory = async () => {
    setDeletedHistoryBackup(history);
    setHistory([]);
    await AsyncStorage.removeItem('dcp_history');
    showToast('History cleared', async () => {
      setHistory(deletedHistoryBackup);
      await AsyncStorage.setItem('dcp_history', JSON.stringify(deletedHistoryBackup));
      setToast(null);
    });
  };



  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={['top']}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={theme.bg} />

      {/* HEADER */}
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <View style={styles.row}>
          <TouchableOpacity
            onPress={() => { triggerHaptic(); router.back(); }}
            style={[styles.headerIconBtn, { backgroundColor: theme.surface, borderColor: theme.border, marginRight: 8 }]}
          >
            <ChevronLeft size={18} color={theme.text} />
          </TouchableOpacity>
          <View style={[styles.logoBadge, { backgroundColor: theme.primary }]}>
            <Calendar size={18} color="#ffffff" />
          </View>
          <View style={{ marginLeft: 10 }}>
            <Text style={[styles.appTitle, { color: theme.text }]}>DateCalcPro</Text>
            <Text style={[styles.appSub, { color: theme.textMuted }]}>Emerald Edition</Text>
          </View>
        </View>

        <View style={styles.row}>
          <TouchableOpacity
            onPress={() => { triggerHaptic(); setShowCountdowns(true); }}
            style={[styles.headerIconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <Pin size={16} color={theme.primary} />
            {countdowns.length > 0 && (
              <View style={[styles.badge, { backgroundColor: theme.primary }]}>
                <Text style={styles.badgeText}>{countdowns.length}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* NATURAL LANGUAGE QUICK BAR */}
      <View style={[styles.nlBar, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Search size={16} color={theme.textDim} />
        <TextInput
          value={nlQuery}
          onChangeText={setNlQuery}
          onSubmitEditing={handleNLSubmit}
          placeholder='Quick calc: "+45 days", "3 weeks ago", "next friday"'
          placeholderTextColor={theme.textDim}
          style={[styles.nlInput, { color: theme.text }]}
          returnKeyType="go"
        />
        {nlQuery.length > 0 && (
          <TouchableOpacity onPress={handleNLSubmit} style={[styles.nlGoBtn, { backgroundColor: theme.primary }]}>
            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>Go</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* UNIFIED EMERALD HERO RESULT CARD */}
        <LinearGradient colors={theme.heroGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroCard}>
          <Text style={styles.heroEyebrow}>{activeTab.toUpperCase()} RESULT</Text>
          <Text style={styles.heroValue}>{hero.title}</Text>
          <Text style={styles.heroSub}>{hero.subtitle}</Text>

          <View style={styles.heroActions}>
            <TouchableOpacity onPress={handleCopy} style={styles.heroActionBtn}>
              <Copy size={14} color="#fff" />
              <Text style={styles.heroActionText}>Copy</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleShare} style={styles.heroActionBtn}>
              <Share2 size={14} color="#fff" />
              <Text style={styles.heroActionText}>Share</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSave} style={styles.heroActionBtn}>
              <Check size={14} color="#fff" />
              <Text style={styles.heroActionText}>Save</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handlePin} style={styles.heroActionBtn}>
              <Pin size={14} color="#fff" />
              <Text style={styles.heroActionText}>Pin</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* ================= TAB 1: DIFF ================= */}
        {activeTab === 'diff' && (
          <View>
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <DateButton theme={theme} label="START DATE" value={diffStart} onPress={() => openDatePicker(diffStart, setDiffStart)} />
              {diffIncludeTime && (
                <View style={{ marginTop: 8 }}>
                  <TimeButton theme={theme} label="START TIME" value={diffStartTime} onPress={() => openTimePicker(diffStartTime, setDiffStartTime)} />
                </View>
              )}

              <View style={{ alignItems: 'center', marginVertical: 6 }}>
                <TouchableOpacity
                  onPress={() => {
                    triggerHaptic();
                    setDiffStart(diffEnd);
                    setDiffEnd(diffStart);
                  }}
                  style={[styles.swapBtn, { backgroundColor: theme.primarySoft, borderColor: theme.primary }]}
                >
                  <ArrowLeftRight size={14} color={theme.primary} />
                  <Text style={{ color: theme.primary, fontSize: 12, fontWeight: '700', marginLeft: 6 }}>Swap Dates</Text>
                </TouchableOpacity>
              </View>

              <DateButton theme={theme} label="END DATE" value={diffEnd} onPress={() => openDatePicker(diffEnd, setDiffEnd)} />
              {diffIncludeTime && (
                <View style={{ marginTop: 8 }}>
                  <TimeButton theme={theme} label="END TIME" value={diffEndTime} onPress={() => openTimePicker(diffEndTime, setDiffEndTime)} />
                </View>
              )}

              <View style={[styles.toggleRow, { borderTopColor: theme.border }]}>
                <Text style={[styles.toggleLabel, { color: theme.text }]}>Include End Date (+1 day)</Text>
                <Switch
                  value={diffInclusive}
                  onValueChange={setDiffInclusive}
                  trackColor={{ false: theme.border, true: theme.primary }}
                  thumbColor="#fff"
                />
              </View>
              <View style={[styles.toggleRow, { borderTopColor: theme.border }]}>
                <Text style={[styles.toggleLabel, { color: theme.text }]}>Include Time (Hours/Mins)</Text>
                <Switch
                  value={diffIncludeTime}
                  onValueChange={setDiffIncludeTime}
                  trackColor={{ false: theme.border, true: theme.primary }}
                  thumbColor="#fff"
                />
              </View>
            </View>

            {/* Quick Chips */}
            <View style={styles.chipRow}>
              {[
                { label: 'Today', fn: () => setDiffStart(todayISO) },
                { label: '+1 Week', fn: () => setDiffEnd(addDaysToISO(diffStart, 7)) },
                { label: '+1 Month', fn: () => setDiffEnd(addDaysToISO(diffStart, 30)) },
                { label: '+90 Days', fn: () => setDiffEnd(addDaysToISO(diffStart, 90)) },
              ].map((c, i) => (
                <TouchableOpacity
                  key={i}
                  onPress={() => { triggerHaptic(); c.fn(); }}
                  style={[styles.chip, { backgroundColor: theme.surface, borderColor: theme.border }]}
                >
                  <Text style={{ color: theme.primary, fontSize: 12, fontWeight: '600' }}>{c.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Stats Grid */}
            <View style={styles.statsGrid}>
              <View style={[styles.statBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.statNum, { color: theme.primary }]}>
                  {diffResult.ymd.years}y {diffResult.ymd.months}m {diffResult.ymd.days}d
                </Text>
                <Text style={[styles.statLbl, { color: theme.textDim }]}>Exact Breakdown</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.statNum, { color: theme.primary }]}>
                  {diffResult.weeks}w {diffResult.remDays}d
                </Text>
                <Text style={[styles.statLbl, { color: theme.textDim }]}>Weeks & Days</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.statNum, { color: theme.text }]}>{diffResult.totalHours}</Text>
                <Text style={[styles.statLbl, { color: theme.textDim }]}>Total Hours</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.statNum, { color: theme.text }]}>{Number(diffResult.totalMins).toLocaleString()}</Text>
                <Text style={[styles.statLbl, { color: theme.textDim }]}>Total Minutes</Text>
              </View>
            </View>

            {/* Visual Stacked Breakdown Bar */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, marginTop: 12 }]}>
              <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: 8 }]}>Weekdays vs Weekends</Text>
              <View style={styles.stackedBar}>
                <View style={{ flex: Math.max(diffResult.dCount, 1), backgroundColor: theme.primary }} />
                <View style={{ flex: Math.max(diffResult.wEndCount, 0.2), backgroundColor: theme.weekendText }} />
              </View>
              <View style={[styles.rowBetween, { marginTop: 8 }]}>
                <Text style={{ color: theme.primary, fontSize: 12, fontWeight: '600' }}>Weekdays: {diffResult.dCount}</Text>
                <Text style={{ color: theme.weekendText, fontSize: 12, fontWeight: '600' }}>Weekends: {diffResult.wEndCount}</Text>
              </View>
            </View>

            {/* Collapsible Mini Calendar */}
            <TouchableOpacity
              onPress={() => setShowDiffCal(!showDiffCal)}
              style={[styles.collapseBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <Text style={{ color: theme.text, fontWeight: '600', fontSize: 13 }}>
                {showDiffCal ? 'Hide Calendar Grid' : 'Show Calendar Mini-Grid'}
              </Text>
              {showDiffCal ? <ChevronUp size={16} color={theme.primary} /> : <ChevronDown size={16} color={theme.primary} />}
            </TouchableOpacity>
            {showDiffCal && <MiniCalendarGrid startStr={diffStart} endStr={diffEnd} offDays={[0, 6]} holidaySet={holidaySet} theme={theme} />}
          </View>
        )}

        {/* ================= TAB 2: ADD / SUB ================= */}
        {activeTab === 'addsub' && (
          <View>
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <DateButton theme={theme} label="BASE DATE" value={baseDate} onPress={() => openDatePicker(baseDate, setBaseDate)} />
              {addIncludeTime && (
                <View style={{ marginTop: 8 }}>
                  <TimeButton theme={theme} label="BASE TIME" value={baseTime} onPress={() => openTimePicker(baseTime, setBaseTime)} />
                </View>
              )}

              <View style={[styles.segRow, { backgroundColor: theme.surfaceElevated, borderColor: theme.border, marginTop: 12 }]}>
                {['add', 'sub'].map((op) => (
                  <TouchableOpacity
                    key={op}
                    onPress={() => { triggerHaptic(); setAddOp(op); }}
                    style={[styles.segBtn, addOp === op && { backgroundColor: theme.primary }]}
                  >
                    <Text style={{ color: addOp === op ? '#fff' : theme.textMuted, fontWeight: '700', fontSize: 13 }}>
                      {op === 'add' ? '+ Add' : '− Subtract'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.numGrid}>
                <NumberField theme={theme} label="YEARS" value={addYears} onChangeText={setAddYears} />
                <NumberField theme={theme} label="MONTHS" value={addMonths} onChangeText={setAddMonths} />
                <NumberField theme={theme} label="WEEKS" value={addWeeks} onChangeText={setAddWeeks} />
                <NumberField theme={theme} label="DAYS" value={addDays} onChangeText={setAddDays} />
              </View>

              {addIncludeTime && (
                <View style={[styles.numGrid, { marginTop: 8 }]}>
                  <NumberField theme={theme} label="HOURS" value={addHours} onChangeText={setAddHours} />
                  <NumberField theme={theme} label="MINUTES" value={addMins} onChangeText={setAddMins} />
                </View>
              )}

              <View style={[styles.toggleRow, { borderTopColor: theme.border, marginTop: 12 }]}>
                <Text style={[styles.toggleLabel, { color: theme.text }]}>Include Hours & Minutes</Text>
                <Switch
                  value={addIncludeTime}
                  onValueChange={setAddIncludeTime}
                  trackColor={{ false: theme.border, true: theme.primary }}
                  thumbColor="#fff"
                />
              </View>
            </View>
          </View>
        )}

        {/* ================= TAB 3: WORKDAYS ================= */}
        {activeTab === 'work' && (
          <View>
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <DateButton theme={theme} label="START DATE" value={workStart} onPress={() => openDatePicker(workStart, setWorkStart)} />
              <View style={{ height: 10 }} />
              <DateButton theme={theme} label="END DATE" value={workEnd} onPress={() => openDatePicker(workEnd, setWorkEnd)} />

              <Text style={[styles.inputLabel, { color: theme.textMuted, marginTop: 14, marginBottom: 6 }]}>WORKWEEK / SHIFT PATTERN</Text>
              <View style={styles.chipRow}>
                {WORKWEEK_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt.id}
                    onPress={() => { triggerHaptic(); setWorkPreset(opt.id); }}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: workPreset === opt.id ? theme.primary : theme.surfaceElevated,
                        borderColor: workPreset === opt.id ? theme.primary : theme.border,
                      },
                    ]}
                  >
                    <Text style={{ color: workPreset === opt.id ? '#fff' : theme.text, fontSize: 12, fontWeight: '600' }}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {workPreset === 'shift' && (
                <View style={[styles.numGrid, { marginTop: 10 }]}>
                  <NumberField theme={theme} label="DAYS ON" value={shiftOn} onChangeText={setShiftOn} />
                  <NumberField theme={theme} label="DAYS OFF" value={shiftOff} onChangeText={setShiftOff} />
                </View>
              )}

              <Text style={[styles.inputLabel, { color: theme.textMuted, marginTop: 14, marginBottom: 6 }]}>HOLIDAY PRESET</Text>
              <View style={styles.chipRow}>
                {['IN', 'US', 'UK', 'NONE'].map((pk) => (
                  <TouchableOpacity
                    key={pk}
                    onPress={() => { triggerHaptic(); setHolidayPack(pk); }}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: holidayPack === pk ? theme.primary : theme.surfaceElevated,
                        borderColor: holidayPack === pk ? theme.primary : theme.border,
                      },
                    ]}
                  >
                    <Text style={{ color: holidayPack === pk ? '#fff' : theme.text, fontSize: 12, fontWeight: '600' }}>
                      {pk === 'NONE' ? 'No Preset' : `${pk} Holidays`}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Stacked Workdays Bar */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, marginTop: 12 }]}>
              <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: 8 }]}>Schedule Breakdown</Text>
              <View style={styles.stackedBar}>
                <View style={{ flex: Math.max(workResult.workdays, 1), backgroundColor: theme.primary }} />
                <View style={{ flex: Math.max(workResult.offDays, 0.2), backgroundColor: theme.weekendText }} />
                <View style={{ flex: Math.max(workResult.holidaysHit, 0), backgroundColor: theme.amber }} />
              </View>
              <View style={[styles.rowBetween, { marginTop: 8 }]}>
                <Text style={{ color: theme.primary, fontSize: 12, fontWeight: '600' }}>Work: {workResult.workdays}</Text>
                <Text style={{ color: theme.weekendText, fontSize: 12, fontWeight: '600' }}>Off: {workResult.offDays}</Text>
                <Text style={{ color: theme.amber, fontSize: 12, fontWeight: '600' }}>Holidays: {workResult.holidaysHit}</Text>
              </View>
            </View>

            {/* Add Custom Holiday */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, marginTop: 12 }]}>
              <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: 8 }]}>Custom Holidays</Text>
              <View style={styles.row}>
                <TouchableOpacity
                  onPress={() => openDatePicker(newHolDate, setNewHolDate)}
                  style={[styles.holDateBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderLight }]}
                >
                  <Text style={{ color: theme.text, fontSize: 12 }}>{newHolDate}</Text>
                </TouchableOpacity>
                <TextInput
                  value={newHolName}
                  onChangeText={setNewHolName}
                  placeholder="Holiday name"
                  placeholderTextColor={theme.textDim}
                  style={[styles.holInput, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderLight, color: theme.text }]}
                />
                <TouchableOpacity onPress={handleAddCustomHoliday} style={[styles.addBtn, { backgroundColor: theme.primary }]}>
                  <Text style={{ color: '#fff', fontWeight: '700' }}>+</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => setShowWorkCal(!showWorkCal)}
              style={[styles.collapseBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <Text style={{ color: theme.text, fontWeight: '600', fontSize: 13 }}>
                {showWorkCal ? 'Hide Calendar Grid' : 'Show Calendar Mini-Grid'}
              </Text>
              {showWorkCal ? <ChevronUp size={16} color={theme.primary} /> : <ChevronDown size={16} color={theme.primary} />}
            </TouchableOpacity>
            {showWorkCal && (
              <MiniCalendarGrid
                startStr={workStart}
                endStr={workEnd}
                offDays={workResult.offDayIndices}
                holidaySet={holidaySet}
                theme={theme}
              />
            )}
          </View>
        )}

        {/* ================= TAB 4: AGE ================= */}
        {activeTab === 'age' && (
          <View>
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <DateButton theme={theme} label="DATE OF BIRTH" value={birthDate} onPress={() => openDatePicker(birthDate, setBirthDate)} />
              <View style={{ height: 10 }} />
              <DateButton theme={theme} label="AS OF DATE" value={ageAsOf} onPress={() => openDatePicker(ageAsOf, setAgeAsOf)} />

              <View style={[styles.toggleRow, { borderTopColor: theme.border, marginTop: 10 }]}>
                <Text style={[styles.toggleLabel, { color: theme.text }]}>Compare Two People</Text>
                <Switch
                  value={compareMode}
                  onValueChange={setCompareMode}
                  trackColor={{ false: theme.border, true: theme.primary }}
                  thumbColor="#fff"
                />
              </View>

              {compareMode && (
                <View style={{ marginTop: 8 }}>
                  <DateButton theme={theme} label="PERSON 2 DOB" value={birthDate2} onPress={() => openDatePicker(birthDate2, setBirthDate2)} />
                  <View style={[styles.statBox, { backgroundColor: theme.primarySoft, borderColor: theme.primary, marginTop: 10 }]}>
                    <Text style={[styles.statNum, { color: theme.primary }]}>
                      {ageResult.gap.years}y {ageResult.gap.months}m {ageResult.gap.days}d apart
                    </Text>
                    <Text style={[styles.statLbl, { color: theme.text }]}>{ageResult.gapDays.toLocaleString()} total days difference</Text>
                  </View>
                </View>
              )}
            </View>

            {/* Fun Milestones */}
            <Text style={[styles.sectionTitle, { color: theme.text, marginTop: 14, marginBottom: 8 }]}>Fun Life Milestones</Text>
            <View style={styles.statsGrid}>
              <View style={[styles.statBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.statNum, { color: theme.primary, fontSize: 15 }]}>{ageResult.tenKDay}</Text>
                <Text style={[styles.statLbl, { color: theme.textDim }]}>10,000th Day Alive</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.statNum, { color: theme.primary, fontSize: 15 }]}>{ageResult.halfBday}</Text>
                <Text style={[styles.statLbl, { color: theme.textDim }]}>Half-Birthday</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.statNum, { color: theme.text }]}>{ageResult.fullMoons.toLocaleString()}</Text>
                <Text style={[styles.statLbl, { color: theme.textDim }]}>Full Moons Lived</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.statNum, { color: theme.text }]}>{ageResult.weekendsLived.toLocaleString()}</Text>
                <Text style={[styles.statLbl, { color: theme.textDim }]}>Weekends Lived</Text>
              </View>
            </View>
          </View>
        )}

        {/* ================= TAB 5: EXTRAS ================= */}
        {activeTab === 'extras' && (
          <View>
            {/* Recurring Events */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={[styles.row, { marginBottom: 10 }]}>
                <Repeat size={16} color={theme.primary} />
                <Text style={[styles.sectionTitle, { color: theme.text, marginLeft: 6 }]}>Recurring Billing / Events</Text>
              </View>
              <DateButton theme={theme} label="START DATE" value={recStart} onPress={() => openDatePicker(recStart, setRecStart)} />
              <View style={[styles.chipRow, { marginTop: 10 }]}>
                {['weekly', 'biweekly', 'monthly', 'yearly'].map((f) => (
                  <TouchableOpacity
                    key={f}
                    onPress={() => setRecFreq(f)}
                    style={[
                      styles.chip,
                      { backgroundColor: recFreq === f ? theme.primary : theme.surfaceElevated, borderColor: theme.border },
                    ]}
                  >
                    <Text style={{ color: recFreq === f ? '#fff' : theme.text, fontSize: 12, textTransform: 'capitalize' }}>{f}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={{ marginTop: 10 }}>
                {recurringDates.map((d, i) => (
                  <View key={i} style={[styles.recRow, { borderBottomColor: theme.border }]}>
                    <Text style={{ color: theme.textDim, fontSize: 12 }}>#{i + 1}</Text>
                    <Text style={{ color: theme.text, fontSize: 13, fontWeight: '600' }}>{d}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Timezone Converter */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, marginTop: 12 }]}>
              <View style={[styles.row, { marginBottom: 10 }]}>
                <Globe size={16} color={theme.primary} />
                <Text style={[styles.sectionTitle, { color: theme.text, marginLeft: 6 }]}>Timezone Converter</Text>
              </View>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <DateButton theme={theme} label="DATE" value={tzDate} onPress={() => openDatePicker(tzDate, setTzDate)} />
                </View>
                <View style={{ width: 8 }} />
                <TimeButton theme={theme} label="TIME" value={tzTime} onPress={() => openTimePicker(tzTime, setTzTime)} />
              </View>
              <Text style={[styles.inputLabel, { color: theme.textMuted, marginTop: 10 }]}>FROM: {TIMEZONES[tzFrom].label}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 4 }}>
                {TIMEZONES.map((tz, i) => (
                  <TouchableOpacity
                    key={i}
                    onPress={() => setTzFrom(i)}
                    style={[styles.chip, { marginRight: 6, backgroundColor: tzFrom === i ? theme.primary : theme.surfaceElevated, borderColor: theme.border }]}
                  >
                    <Text style={{ color: tzFrom === i ? '#fff' : theme.text, fontSize: 11 }}>{tz.label}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <Text style={[styles.inputLabel, { color: theme.textMuted, marginTop: 6 }]}>TO: {TIMEZONES[tzTo].label}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 4 }}>
                {TIMEZONES.map((tz, i) => (
                  <TouchableOpacity
                    key={i}
                    onPress={() => setTzTo(i)}
                    style={[styles.chip, { marginRight: 6, backgroundColor: tzTo === i ? theme.primary : theme.surfaceElevated, borderColor: theme.border }]}
                  >
                    <Text style={{ color: tzTo === i ? '#fff' : theme.text, fontSize: 11 }}>{tz.label}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* History */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, marginTop: 12 }]}>
              <View style={styles.rowBetween}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>Recent History</Text>
                {history.length > 0 && (
                  <TouchableOpacity onPress={handleClearHistory} style={styles.row}>
                    <Trash2 size={14} color={theme.danger} />
                    <Text style={{ color: theme.danger, fontSize: 12, marginLeft: 4 }}>Clear</Text>
                  </TouchableOpacity>
                )}
              </View>
              {history.length === 0 ? (
                <Text style={{ color: theme.textDim, fontSize: 12, marginTop: 8 }}>Copy any result to save it here.</Text>
              ) : (
                history.map((h) => (
                  <TouchableOpacity
                    key={h.id}
                    onPress={() => { setActiveTab(h.tab); showToast(`Loaded ${h.tab}`); }}
                    style={[styles.recRow, { borderBottomColor: theme.border }]}
                  >
                    <View>
                      <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13 }}>{h.label}</Text>
                      <Text style={{ color: theme.textDim, fontSize: 11 }}>{h.summary}</Text>
                    </View>
                    <Text style={{ color: theme.textMuted, fontSize: 11 }}>{h.ts}</Text>
                  </TouchableOpacity>
                ))
              )}
            </View>
          </View>
        )}

        <View style={{ height: 95 }} />
      </ScrollView>

      {/* BOTTOM NAVIGATION BAR */}
      <View style={[styles.bottomNav, { backgroundColor: theme.navBg, borderTopColor: theme.border }]}>
        {[
          { id: 'diff', label: 'Diff', Icon: Calendar },
          { id: 'addsub', label: 'Add/Sub', Icon: PlusCircle },
          { id: 'work', label: 'Work', Icon: Briefcase },
          { id: 'age', label: 'Age', Icon: User },
          { id: 'extras', label: 'Extras', Icon: Sparkles },
        ].map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <TouchableOpacity
              key={id}
              onPress={() => { triggerHaptic(); setActiveTab(id); }}
              style={styles.navItem}
            >
              <View style={[styles.navIconWrap, active && { backgroundColor: theme.primarySoft }]}>
                <Icon size={20} color={active ? theme.primary : theme.textDim} />
              </View>
              <Text style={{ fontSize: 11, fontWeight: active ? '700' : '500', color: active ? theme.primary : theme.textDim }}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* PINNED COUNTDOWNS MODAL */}
      <Modal visible={showCountdowns} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.sectionTitle, { color: theme.text, fontSize: 16 }]}>Pinned Countdowns</Text>
              <TouchableOpacity onPress={() => setShowCountdowns(false)}>
                <X size={20} color={theme.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ marginTop: 12 }}>
              {countdowns.map((c) => {
                const left = Math.round((toUTCms(c.target) - toUTCms(todayISO)) / 86400000);
                return (
                  <View key={c.id} style={[styles.countdownCard, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}>
                    <View style={styles.rowBetween}>
                      <View>
                        <Text style={{ color: theme.text, fontWeight: '700', fontSize: 14 }}>{c.label}</Text>
                        <Text style={{ color: theme.textDim, fontSize: 12 }}>{formatDisplayDate(c.target)}</Text>
                      </View>
                      <Text style={{ color: theme.primary, fontWeight: '800', fontSize: 15 }}>
                        {left >= 0 ? `${left}d left` : `${Math.abs(left)}d ago`}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* NATIVE DATE/TIME PICKER */}
      {pickerState.visible && (
        <DateTimePicker
          value={pickerState.value}
          mode={pickerState.mode}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(event, selectedDate) => {
            setPickerState((p) => ({ ...p, visible: false }));
            if (event.type !== 'dismissed' && selectedDate && pickerState.onSelect) {
              pickerState.onSelect(selectedDate);
            }
          }}
        />
      )}

      {/* TOAST */}
      {toast && (
        <View style={[styles.toast, { backgroundColor: theme.primaryDark }]}>
          <Check size={14} color="#fff" />
          <Text style={{ color: '#fff', fontSize: 13, fontWeight: '600', marginLeft: 6, flex: 1 }}>{toast.msg}</Text>
          {toast.undoAction && (
            <TouchableOpacity onPress={toast.undoAction} style={styles.row}>
              <RotateCcw size={14} color="#fff" />
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12, marginLeft: 4 }}>UNDO</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <DateCalcProApp />
    </SafeAreaProvider>
  );
}

// ============================================================
// STYLES
// ============================================================
const styles = StyleSheet.create({
  container: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  logoBadge: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  appTitle: { fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  appSub: { fontSize: 11, fontWeight: '600' },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  nlBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 4,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
  },
  nlInput: { flex: 1, marginLeft: 8, fontSize: 13 },
  nlGoBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  scrollContent: { padding: 16 },
  heroCard: { borderRadius: 20, padding: 20, marginBottom: 14 },
  heroEyebrow: { color: 'rgba(255,255,255,0.75)', fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  heroValue: { color: '#ffffff', fontSize: 30, fontWeight: '800', marginTop: 4 },
  heroSub: { color: 'rgba(255,255,255,0.9)', fontSize: 13, marginTop: 4 },
  heroActions: { flexDirection: 'row', marginTop: 16, gap: 8 },
  heroActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    gap: 5,
  },
  heroActionText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  card: { borderRadius: 16, padding: 14, borderWidth: 1 },
  sectionTitle: { fontSize: 14, fontWeight: '700' },
  inputBox: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1 },
  inputLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.6, marginBottom: 3 },
  inputValue: { fontSize: 14, fontWeight: '600' },
  swapBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    marginTop: 10,
    borderTopWidth: 1,
  },
  toggleLabel: { fontSize: 13, fontWeight: '600' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, borderWidth: 1 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  statBox: { width: (SCREEN_WIDTH - 42) / 2, borderRadius: 14, padding: 12, borderWidth: 1 },
  statNum: { fontSize: 18, fontWeight: '800' },
  statLbl: { fontSize: 11, marginTop: 2 },
  stackedBar: { flexDirection: 'row', height: 10, borderRadius: 6, overflow: 'hidden' },
  collapseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  calRow: { flexDirection: 'row', marginTop: 8 },
  calHeaderCell: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700' },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 },
  calCell: { width: `${100 / 7}%`, height: 32, alignItems: 'center', justifyContent: 'center' },
  legendDot: { width: 8, height: 8, borderRadius: 4, marginRight: 4 },
  legendText: { fontSize: 11 },
  segRow: { flexDirection: 'row', borderRadius: 12, borderWidth: 1, padding: 3 },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  numGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  numField: { flex: 1, minWidth: '22%', borderRadius: 12, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 8 },
  numInput: { fontSize: 16, fontWeight: '700', padding: 0 },
  holDateBtn: { paddingHorizontal: 10, height: 38, borderRadius: 10, borderWidth: 1, justifyContent: 'center' },
  holInput: { flex: 1, height: 38, borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, marginHorizontal: 6, fontSize: 13 },
  addBtn: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  recRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1 },
  bottomNav: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingVertical: 8,
    paddingBottom: Platform.OS === 'ios' ? 20 : 10,
  },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  navIconWrap: { paddingHorizontal: 14, paddingVertical: 4, borderRadius: 12, marginBottom: 2 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '70%', borderTopWidth: 1 },
  countdownCard: { padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 10 },
  iconBtn: { padding: 6 },
  toast: {
    position: 'absolute',
    bottom: 84,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
  },
});