import React, { useState, useMemo, useEffect, useRef, Component } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  StatusBar,
  Platform,
  KeyboardAvoidingView,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../dashboard/theme/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { styles } from './styles';

// ==========================================
// ERROR BOUNDARY (Guarantees no crash screen)
// ==========================================
class ErrorBoundary extends Component<any, { hasError: boolean; message: string }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: any) {
    return {
      hasError: true,
      message: error ? String(error.message || error) : 'Unexpected rendering error',
    };
  }

  componentDidCatch(error: any) {
    console.error('Calendar App Error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.errorContainer}>
          <View style={styles.errorCard}>
            <View style={styles.errorIconBox}>
              <Text style={styles.errorIconText}>!</Text>
            </View>
            <Text style={styles.errorTitle}>Something went wrong</Text>
            <Text style={styles.errorMessage}>{this.state.message}</Text>
            <TouchableOpacity
              onPress={() => this.setState({ hasError: false, message: '' })}
              style={styles.errorButton}
            >
              <Text style={styles.errorButtonText}>Reload Calendar</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }
    return this.props.children;
  }
}

// ==========================================
// SVG ICONS (react-native-svg)
// ==========================================
const IconChevronLeft = ({ size = 20, color = '#0f172a' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M15 18l-6-6 6-6" />
  </Svg>
);

const IconChevronRight = ({ size = 20, color = '#0f172a' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M9 18l6-6-6-6" />
  </Svg>
);

const IconPlus = ({ size = 24, color = '#ffffff' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 5v14M5 12h14" />
  </Svg>
);

const IconCalendar = ({ size = 20, color = '#0f172a' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Rect x={3} y={4} width={18} height={18} rx={3} />
    <Path d="M16 2v4M8 2v4M3 10h18" />
  </Svg>
);

const IconList = ({ size = 20, color = '#0f172a' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
  </Svg>
);

const IconSearch = ({ size = 20, color = '#0f172a' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx={11} cy={11} r={7} />
    <Path d="M21 21l-4.35-4.35" />
  </Svg>
);

const IconClock = ({ size = 14, color = '#64748b' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx={12} cy={12} r={9} />
    <Path d="M12 7v5l3 2" />
  </Svg>
);

const IconX = ({ size = 18, color = '#64748b' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M18 6L6 18M6 6l12 12" />
  </Svg>
);

const IconEdit = ({ size = 16, color = '#ffffff' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
    <Path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
  </Svg>
);

const IconTrash = ({ size = 16, color = '#e11d48' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
    <Path d="M10 11v6M14 11v6" />
  </Svg>
);

const IconLock = ({ size = 12, color = '#f97316' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <Rect x={3} y={11} width={18} height={11} rx={2} ry={2} />
    <Path d="M7 11V7a5 5 0 0110 0v4" />
  </Svg>
);

const IconMoon = ({ size = 20, color = '#0f172a' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
  </Svg>
);

const IconSunrise = ({ size = 16, color = '#b45309' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 2v8M4.93 10.93l1.41 1.41M2 18h2M20 18h2M19.07 10.93l1.41 1.41M22 22H2M8 6l4-4 4 4M16 18a4 4 0 00-8 0" />
  </Svg>
);

const IconSunset = ({ size = 16, color = '#c2410c' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 10V2M4.93 10.93l1.41 1.41M2 18h2M20 18h2M19.07 10.93l1.41 1.41M22 22H2M16 6l-4 4-4-4M16 18a4 4 0 00-8 0" />
  </Svg>
);

const IconShieldAlert = ({ size = 16, color = '#e11d48' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <Path d="M12 8v4M12 16h.01" />
  </Svg>
);

const IconCheckCircle = ({ size = 16, color = '#059669' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx={12} cy={12} r={10} />
    <Path d="M9 12l2 2 4-4" />
  </Svg>
);

// ==========================================
// SAFE DATE & MATH UTILITIES
// ==========================================
export * from './calendarData';
import { pad2, positiveMod, toDateKey, dateObjToKey, parseDateKey, getOffsetDateKey, isAllDay, formatTime12h, formatMinutesTo12h, formatFriendlyDate, getCategoryStyle, buildAllFestivals2020To2050, detectLongWeekends, getMoonEmoji, buildChoghadiyaPeriods, buildHoraPeriods, getPanchangForDate, INDIAN_FESTIVALS, DEFAULT_CUSTOM_EVENTS, CUSTOM_EVENTS_STORAGE_KEY, LONG_WEEKEND_MAP, MONTHS, MONTHS_SHORT, REGION_FILTERS, WEEKDAYS_SHORT, REGION_LABELS, YEARS_2020_2050, USER_CATEGORIES } from './calendarData';

function CalendarApp() {
  const now = new Date();
  const todayKey = dateObjToKey(now);
  const initialYear = Math.min(2050, Math.max(2020, now.getFullYear()));

  const { isDark: darkMode } = useTheme();
  const [activeTab, setActiveTab] = useState<'month' | 'panchang' | 'agenda' | 'search'>('month');
  const [viewYear, setViewYear] = useState(initialYear);
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  const [customEvents, setCustomEvents] = useState<any[]>(DEFAULT_CUSTOM_EVENTS);
  const [regionFilter, setRegionFilter] = useState('all');
  const [panchangSubTab, setPanchangSubTab] = useState<'day' | 'night' | 'hora'>('day');
  const [agendaFilter, setAgendaFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [detailEvent, setDetailEvent] = useState<any>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState({
    title: '',
    date: todayKey,
    startTime: '09:00',
    endTime: '10:00',
    category: 'personal',
    note: '',
  });

  // Native Picker Visibility State
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<'month' | 'year' | null>(null);

  const eventsLoadedRef = useRef(false);

  // Load persisted data on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const storedEvents = await AsyncStorage.getItem(CUSTOM_EVENTS_STORAGE_KEY);
        if (storedEvents) {
          const parsed = JSON.parse(storedEvents);
          // shortcut: drop legacy seeded dummy events by id, remove when old installs are gone
          if (Array.isArray(parsed)) setCustomEvents(parsed.filter((e: any) => !['evt-1', 'evt-2', 'evt-3', 'evt-4'].includes(e?.id)));
        }
      } catch (err) {
        // Fallback to defaults
      } finally {
        eventsLoadedRef.current = true;
      }
    };
    loadData();
  }, []);

  // Save custom events
  useEffect(() => {
    if (!eventsLoadedRef.current) return;
    AsyncStorage.setItem(CUSTOM_EVENTS_STORAGE_KEY, JSON.stringify(customEvents)).catch(() => {});
  }, [customEvents]);

  const events = useMemo(() => [...customEvents, ...INDIAN_FESTIVALS], [customEvents]);

  const visibleEvents = useMemo(() => {
    return events.filter((e) => {
      if (e.category !== 'festival') return true;
      if (regionFilter === 'all') return true;
      const regs = e.regions || ['all'];
      return regs.includes('all') || regs.includes(regionFilter);
    });
  }, [events, regionFilter]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, any[]> = {};
    visibleEvents.forEach((evt) => {
      if (!map[evt.date]) map[evt.date] = [];
      map[evt.date].push(evt);
    });
    Object.keys(map).forEach((k) => {
      map[k].sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
    });
    return map;
  }, [visibleEvents]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: any[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ type: 'empty', key: `empty-${viewYear}-${viewMonth}-${i}` });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = toDateKey(viewYear, viewMonth, day);
      cells.push({ type: 'day', day, dateKey, key: dateKey });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const selectedDayEvents = eventsByDate[selectedDateKey] || [];
  const selectedLongWeekend = LONG_WEEKEND_MAP[selectedDateKey] || null;
  const selectedPanchang = useMemo(() => getPanchangForDate(selectedDateKey), [selectedDateKey]);

  const nextFestivalCountdown = useMemo(() => {
    const upcoming = INDIAN_FESTIVALS.filter((f) => {
      if (f.date < todayKey) return false;
      if (regionFilter === 'all') return true;
      const regs = f.regions || ['all'];
      return regs.includes('all') || regs.includes(regionFilter);
    }).sort((a, b) => a.date.localeCompare(b.date));
    const next = upcoming[0];
    if (!next) return null;
    const t0 = parseDateKey(todayKey);
    const t1 = parseDateKey(next.date);
    const diffDays = Math.max(0, Math.round((t1.getTime() - t0.getTime()) / 86400000));
    return { ...next, diffDays };
  }, [todayKey, regionFilter]);

  const agendaGroups = useMemo(() => {
    const q = agendaFilter.trim().toLowerCase();
    const future = visibleEvents
      .filter((e) => {
        if (e.date < todayKey) return false;
        if (!q) return true;
        const catLabel = getCategoryStyle(e.category).label.toLowerCase();
        return (
          e.title.toLowerCase().includes(q) ||
          (e.note && e.note.toLowerCase().includes(q)) ||
          (e.festivalType && e.festivalType.toLowerCase().includes(q)) ||
          catLabel.includes(q)
        );
      })
      .sort((a, b) => a.date.localeCompare(b.date) || (a.startTime || '').localeCompare(b.startTime || ''));

    const groups: { date: string; items: any[] }[] = [];
    let currentGroup: { date: string; items: any[] } | null = null;
    future.slice(0, 120).forEach((evt) => {
      if (!currentGroup || currentGroup.date !== evt.date) {
        currentGroup = { date: evt.date, items: [] };
        groups.push(currentGroup);
      }
      currentGroup.items.push(evt);
    });
    return groups;
  }, [visibleEvents, todayKey, agendaFilter]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return events
      .filter((evt) => {
        const catLabel = getCategoryStyle(evt.category).label.toLowerCase();
        return (
          evt.title.toLowerCase().includes(q) ||
          (evt.note && evt.note.toLowerCase().includes(q)) ||
          (evt.festivalType && evt.festivalType.toLowerCase().includes(q)) ||
          evt.date.includes(q) ||
          catLabel.includes(q)
        );
      })
      .sort((a, b) => a.date.localeCompare(b.date) || (a.startTime || '').localeCompare(b.startTime || ''))
      .slice(0, 100);
  }, [events, searchQuery]);

  // Navigation helpers
  const shiftSelectedDay = (deltaDays: number) => {
    const cur = parseDateKey(selectedDateKey);
    const next = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + deltaDays);
    if (next.getFullYear() < 2020 || next.getFullYear() > 2050) return;
    setSelectedDateKey(dateObjToKey(next));
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      if (viewYear > 2020) {
        setViewMonth(11);
        setViewYear((y) => y - 1);
      }
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      if (viewYear < 2050) {
        setViewMonth(0);
        setViewYear((y) => y + 1);
      }
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    const current = new Date();
    const safeYear = Math.min(2050, Math.max(2020, current.getFullYear()));
    setViewYear(safeYear);
    setViewMonth(current.getMonth());
    setSelectedDateKey(dateObjToKey(current));
    if (activeTab === 'search' || activeTab === 'agenda') {
      setActiveTab('month');
    }
  };

  // CRUD handlers
  const openCreateForm = () => {
    setEditingId(null);
    setDetailEvent(null);
    setFormState({
      title: '',
      date: selectedDateKey,
      startTime: '09:00',
      endTime: '10:00',
      category: 'personal',
      note: '',
    });
    setIsFormOpen(true);
  };

  const openEditForm = (evt: any) => {
    if (!evt || evt.readOnly || evt.category === 'festival') return;
    setEditingId(evt.id);
    setDetailEvent(null);
    setFormState({
      title: evt.title,
      date: evt.date,
      startTime: evt.startTime,
      endTime: evt.endTime,
      category: evt.category,
      note: evt.note || '',
    });
    setIsFormOpen(true);
  };

  const handleSaveEvent = () => {
    if (!formState.title.trim()) return;
    const safeCategory = formState.category === 'festival' ? 'personal' : formState.category;
    const payload = {
      title: formState.title.trim(),
      date: formState.date,
      startTime: formState.startTime || '09:00',
      endTime: formState.endTime || '10:00',
      category: safeCategory,
      note: formState.note.trim(),
      readOnly: false,
    };

    if (editingId) {
      setCustomEvents((prev) => prev.map((ev) => (ev.id === editingId ? { ...ev, ...payload } : ev)));
    } else {
      const newEvt = { id: `evt-${Date.now()}`, ...payload };
      setCustomEvents((prev) => [...prev, newEvt]);
    }

    setSelectedDateKey(payload.date);
    const d = parseDateKey(payload.date);
    if (d.getFullYear() >= 2020 && d.getFullYear() <= 2050) {
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
    }
    setIsFormOpen(false);
    setEditingId(null);
  };

  const handleDeleteEvent = (id: string) => {
    setCustomEvents((prev) => prev.filter((ev) => ev.id !== id));
    setDetailEvent(null);
  };

  const detailStyle = detailEvent ? getCategoryStyle(detailEvent.category) : null;

  // Dynamic Theme Palette
  const theme = {
    bg: darkMode ? '#000000' : '#f8fafc',
    surface: darkMode ? '#18181b' : '#ffffff',
    headerBg: darkMode ? '#09090b' : '#ffffff',
    border: darkMode ? '#27272a' : '#f1f5f9',
    borderStrong: darkMode ? '#3f3f46' : '#e2e8f0',
    textPrimary: darkMode ? '#f4f4f5' : '#0f172a',
    textSecondary: darkMode ? '#a1a1aa' : '#64748b',
    textMuted: darkMode ? '#71717a' : '#94a3b8',
    chipBg: darkMode ? '#18181b' : '#f1f5f9',
    inputBg: darkMode ? '#18181b' : '#ffffff',
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.headerBg }]}>
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} />
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        {/* TOP HEADER */}
        <View style={[styles.header, { backgroundColor: theme.headerBg, borderBottomColor: theme.border }]}>
          <View style={styles.headerTopRow}>
            <View>
              <Text style={styles.headerSub}>INDIA • {viewYear}</Text>
              <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
                {activeTab === 'month' && MONTHS[viewMonth]}
                {activeTab === 'panchang' && 'दैनिक पंचांग'}
                {activeTab === 'agenda' && 'Agenda'}
                {activeTab === 'search' && 'Search'}
              </Text>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity
                onPress={handleJumpToday}
                style={[styles.todayBtn, { backgroundColor: darkMode ? '#f97316' : '#0f172a' }]}
              >
                <Text style={styles.todayBtnText}>Today</Text>
              </TouchableOpacity>
            </View>
          </View>

          {activeTab === 'month' && (
            <>
              <View style={styles.monthControlsRow}>
                <View style={styles.rowGap6}>
                  <TouchableOpacity onPress={handlePrevMonth} style={[styles.navArrowBtn, { backgroundColor: theme.chipBg }]}>
                    <IconChevronLeft size={16} color={darkMode ? '#e4e4e7' : '#334155'} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={handleNextMonth} style={[styles.navArrowBtn, { backgroundColor: theme.chipBg }]}>
                    <IconChevronRight size={16} color={darkMode ? '#e4e4e7' : '#334155'} />
                  </TouchableOpacity>
                </View>

                <View style={styles.rowGap6}>
                  <TouchableOpacity
                    onPress={() => setPickerMode('month')}
                    style={[styles.dropdownBtn, { backgroundColor: theme.chipBg, borderColor: theme.borderStrong }]}
                  >
                    <Text style={[styles.dropdownBtnText, { color: theme.textPrimary }]}>{MONTHS_SHORT[viewMonth]}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setPickerMode('year')}
                    style={[styles.dropdownBtn, { backgroundColor: theme.chipBg, borderColor: theme.borderStrong }]}
                  >
                    <Text style={[styles.dropdownBtnText, { color: theme.textPrimary }]}>{viewYear}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.regionScroll} contentContainerStyle={styles.rowGap6}>
                {REGION_FILTERS.map((rf) => {
                  const active = regionFilter === rf.id;
                  return (
                    <TouchableOpacity
                      key={rf.id}
                      onPress={() => setRegionFilter(rf.id)}
                      style={[
                        styles.regionPill,
                        {
                          backgroundColor: active ? (darkMode ? '#f97316' : '#0f172a') : theme.chipBg,
                          borderColor: active ? (darkMode ? '#f97316' : '#0f172a') : theme.borderStrong,
                        },
                      ]}
                    >
                      <Text style={[styles.regionPillText, { color: active ? '#ffffff' : theme.textSecondary }]}>
                        {rf.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </>
          )}
        </View>

        {/* MAIN SCROLLABLE CONTENT */}
        <ScrollView style={styles.flex1} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* ==================== MONTH VIEW ==================== */}
          {activeTab === 'month' && (
            <View>
              {/* Calendar Grid */}
              <View style={[styles.gridCard, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
                <View style={styles.weekRow}>
                  {WEEKDAYS_SHORT.map((day) => (
                    <Text key={day} style={[styles.weekLabel, { color: theme.textMuted }]}>
                      {day}
                    </Text>
                  ))}
                </View>

                <View style={styles.daysGrid}>
                  {calendarCells.map((cell) => {
                    if (cell.type === 'empty') {
                      return <View key={cell.key} style={styles.dayCell} />;
                    }
                    const isSelected = cell.dateKey === selectedDateKey;
                    const isToday = cell.dateKey === todayKey;
                    const dayEvts = eventsByDate[cell.dateKey] || [];
                    const dots = dayEvts.slice(0, 3);
                    const cellPanchang = getPanchangForDate(cell.dateKey);
                    const isLongWknd = Boolean(LONG_WEEKEND_MAP[cell.dateKey]);

                    return (
                      <TouchableOpacity
                        key={cell.key}
                        onPress={() => setSelectedDateKey(cell.dateKey)}
                        style={styles.dayCell}
                      >
                        {isLongWknd && <View style={styles.longWeekendDot} />}
                        {(cellPanchang.isPurnima || cellPanchang.isAmavasya || cellPanchang.isEkadashi) && (
                          <View
                            style={[
                              styles.tithiDot,
                              {
                                backgroundColor: cellPanchang.isPurnima
                                  ? '#fcd34d'
                                  : cellPanchang.isAmavasya
                                  ? darkMode ? '#71717a' : '#1e293b'
                                  : '#fb923c',
                              },
                            ]}
                          />
                        )}
                        <View
                          style={[
                            styles.dayNumCircle,
                            isSelected && { backgroundColor: darkMode ? '#f97316' : '#0f172a' },
                            !isSelected && isToday && { backgroundColor: darkMode ? 'rgba(249,115,22,0.2)' : '#ffedd5' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.dayNumText,
                              {
                                color: isSelected
                                  ? '#ffffff'
                                  : isToday
                                  ? darkMode ? '#fdba74' : '#c2410c'
                                  : theme.textPrimary,
                              },
                            ]}
                          >
                            {cell.day}
                          </Text>
                        </View>
                        <View style={styles.eventDotsRow}>
                          {dots.map((evt) => (
                            <View
                              key={evt.id}
                              style={[styles.eventDot, { backgroundColor: getCategoryStyle(evt.category).dot }]}
                            />
                          ))}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Long Weekend Banner & Daily Panchang Card */}
              <View style={styles.sectionPad}>
                {selectedLongWeekend && (
                  <View
                    style={[
                      styles.longWeekendBanner,
                      {
                        backgroundColor: darkMode ? 'rgba(20,184,166,0.12)' : '#f0fdfa',
                        borderColor: darkMode ? 'rgba(20,184,166,0.3)' : '#99f6e4',
                      },
                    ]}
                  >
                    <View style={styles.tealDot} />
                    <Text
                      numberOfLines={1}
                      style={[styles.longWeekendText, { color: darkMode ? '#5eead4' : '#115e59' }]}
                    >
                      {selectedLongWeekend}
                    </Text>
                  </View>
                )}

                <View
                  style={[
                    styles.compactPanchangCard,
                    {
                      backgroundColor: darkMode ? 'rgba(249,115,22,0.12)' : '#fff7ed',
                      borderColor: darkMode ? 'rgba(249,115,22,0.3)' : '#fed7aa',
                    },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <View style={styles.compactPanchangLeft}>
                      <View
                        style={[
                          styles.moonBox,
                          { backgroundColor: darkMode ? '#18181b' : '#ffffff', borderColor: darkMode ? 'rgba(249,115,22,0.3)' : '#ffedd5' },
                        ]}
                      >
                        <Text style={styles.moonEmoji}>{selectedPanchang.moonEmoji}</Text>
                      </View>
                      <View style={styles.flex1}>
                        <Text style={[styles.compactPanchangSub, { color: darkMode ? '#fb923c' : '#ea580c' }]}>
                          आज का पंचांग • {selectedPanchang.maas} ({selectedPanchang.paksha})
                        </Text>
                        <Text numberOfLines={1} style={[styles.compactPanchangTitle, { color: theme.textPrimary }]}>
                          {selectedPanchang.tithiName} • {selectedPanchang.nakshatra}
                        </Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      onPress={() => setActiveTab('panchang')}
                      style={[
                        styles.fullPanchangBtn,
                        { backgroundColor: darkMode ? '#18181b' : '#ffffff', borderColor: darkMode ? 'rgba(249,115,22,0.3)' : '#fed7aa' },
                      ]}
                    >
                      <Text style={[styles.fullPanchangBtnText, { color: darkMode ? '#fdba74' : '#c2410c' }]}>पूर्ण पंचांग</Text>
                    </TouchableOpacity>
                  </View>

                  {selectedPanchang.vrats.length > 0 && (
                    <View style={styles.vratRow}>
                      {selectedPanchang.vrats.map((v) => (
                        <View
                          key={v.id}
                          style={[
                            styles.vratPill,
                            {
                              backgroundColor: darkMode ? 'rgba(249,115,22,0.2)' : '#ffedd5',
                              borderColor: darkMode ? 'rgba(249,115,22,0.3)' : '#fed7aa',
                            },
                          ]}
                        >
                          <Text style={[styles.vratPillText, { color: darkMode ? '#fed7aa' : '#9a3412' }]}>{v.label}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>

                {/* Selected Day Events List */}
                <View style={styles.dayEventsHeader}>
                  <Text style={[styles.dayEventsTitle, { color: theme.textPrimary }]}>
                    {formatFriendlyDate(selectedDateKey)}
                  </Text>
                  <Text style={[styles.dayEventsCount, { color: theme.textSecondary }]}>
                    {selectedDayEvents.length} {selectedDayEvents.length === 1 ? 'event' : 'events'}
                  </Text>
                </View>

                {selectedDayEvents.length === 0 ? (
                  <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}>
                    <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No events for this day</Text>
                    <TouchableOpacity onPress={openCreateForm}>
                      <Text style={styles.emptyAddBtn}>+ Add an event</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.gap10}>
                    {selectedDayEvents.map((evt) => {
                      const cat = getCategoryStyle(evt.category);
                      return (
                        <TouchableOpacity
                          key={evt.id}
                          onPress={() => setDetailEvent(evt)}
                          style={[
                            styles.eventCard,
                            {
                              backgroundColor: theme.surface,
                              borderColor: theme.border,
                              borderLeftColor: cat.accentBorder,
                            },
                          ]}
                        >
                          <View style={styles.rowBetweenStart}>
                            <Text style={[styles.eventTitle, { color: theme.textPrimary }]}>{evt.title}</Text>
                            <View
                              style={[
                                styles.catBadge,
                                {
                                  backgroundColor: darkMode ? cat.darkPillBg : cat.pillBg,
                                  borderColor: darkMode ? cat.darkPillBorder : cat.pillBorder,
                                },
                              ]}
                            >
                              <Text style={[styles.catBadgeText, { color: darkMode ? cat.darkPillText : cat.pillText }]}>
                                {evt.festivalType || cat.label}
                              </Text>
                            </View>
                          </View>
                          <View style={styles.eventMetaRow}>
                            <View style={styles.rowGap4}>
                              <IconClock size={13} color={theme.textSecondary} />
                              <Text style={[styles.eventTimeText, { color: theme.textSecondary }]}>
                                {isAllDay(evt) ? 'All day' : `${formatTime12h(evt.startTime)} – ${formatTime12h(evt.endTime)}`}
                              </Text>
                            </View>
                            {(evt.readOnly || evt.category === 'festival') && (
                              <View style={styles.rowGap4}>
                                <IconLock size={11} color="#f97316" />
                                <Text style={styles.readOnlyText}>Read-only</Text>
                              </View>
                            )}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>
            </View>
          )}

          {/* ==================== PANCHANG VIEW ==================== */}
          {activeTab === 'panchang' && (
            <View style={[styles.sectionPad, styles.gap12]}>
              {/* Day Navigation */}
              <View style={[styles.panchangNavCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <TouchableOpacity onPress={() => shiftSelectedDay(-1)} style={[styles.navArrowBtn, { backgroundColor: theme.chipBg }]}>
                  <IconChevronLeft size={16} color={darkMode ? '#e4e4e7' : '#334155'} />
                </TouchableOpacity>
                <View style={styles.alignCenter}>
                  <Text style={[styles.panchangNavDate, { color: theme.textPrimary }]}>{formatFriendlyDate(selectedDateKey)}</Text>
                  <Text style={[styles.panchangNavSub, { color: theme.textSecondary }]}>
                    {selectedPanchang.vaar} • {selectedDateKey}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => shiftSelectedDay(1)} style={[styles.navArrowBtn, { backgroundColor: theme.chipBg }]}>
                  <IconChevronRight size={16} color={darkMode ? '#e4e4e7' : '#334155'} />
                </TouchableOpacity>
              </View>

              {/* Hero Tithi Card */}
              <View style={styles.heroCard}>
                <View style={styles.rowBetweenStart}>
                  <View style={styles.flex1}>
                    <Text style={styles.heroSub}>
                      {selectedPanchang.maas} मास • {selectedPanchang.paksha}
                    </Text>
                    <Text style={styles.heroTitle}>{selectedPanchang.tithiName}</Text>
                    <Text style={styles.heroDesc}>चन्द्र कला (प्रकाश): {selectedPanchang.illumination}%</Text>
                  </View>
                  <View style={styles.heroMoonBox}>
                    <Text style={styles.heroMoonEmoji}>{selectedPanchang.moonEmoji}</Text>
                  </View>
                </View>

                {selectedPanchang.vrats.length > 0 && (
                  <View style={styles.vratRow}>
                    {selectedPanchang.vrats.map((v) => (
                      <View key={v.id} style={styles.heroVratPill}>
                        <Text style={styles.heroVratText}>{v.label}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              {/* Core Elements Grid */}
              <View style={styles.panchangGrid}>
                {[
                  { label: 'वार', value: selectedPanchang.vaar },
                  { label: 'नक्षत्र', value: selectedPanchang.nakshatra },
                  { label: 'योग', value: selectedPanchang.yoga },
                  { label: 'करण', value: selectedPanchang.karana },
                ].map((item) => (
                  <View key={item.label} style={[styles.panchangGridItem, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    <Text style={[styles.panchangItemLabel, { color: theme.textSecondary }]}>{item.label}</Text>
                    <Text style={[styles.panchangItemValue, { color: theme.textPrimary }]}>{item.value}</Text>
                  </View>
                ))}
              </View>

              {/* Sunrise / Sunset */}
              <View style={[styles.cardBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.cardBoxTitle, { color: theme.textSecondary }]}>सूर्योदय एवं सूर्यास्त (अनुमानित IST)</Text>
                <View style={styles.rowGap10}>
                  <View
                    style={[
                      styles.sunBox,
                      {
                        backgroundColor: darkMode ? 'rgba(245,158,11,0.1)' : '#fffbeb',
                        borderColor: darkMode ? 'rgba(245,158,11,0.25)' : '#fef3c7',
                      },
                    ]}
                  >
                    <View style={[styles.sunIconWrap, { backgroundColor: darkMode ? 'rgba(245,158,11,0.2)' : '#fef3c7' }]}>
                      <IconSunrise size={16} color={darkMode ? '#fcd34d' : '#b45309'} />
                    </View>
                    <View>
                      <Text style={[styles.sunLabel, { color: darkMode ? '#fcd34d' : '#b45309' }]}>सूर्योदय</Text>
                      <Text style={[styles.sunValue, { color: theme.textPrimary }]}>{selectedPanchang.sunrise}</Text>
                    </View>
                  </View>
                  <View
                    style={[
                      styles.sunBox,
                      {
                        backgroundColor: darkMode ? 'rgba(249,115,22,0.1)' : '#fff7ed',
                        borderColor: darkMode ? 'rgba(249,115,22,0.25)' : '#ffedd5',
                      },
                    ]}
                  >
                    <View style={[styles.sunIconWrap, { backgroundColor: darkMode ? 'rgba(249,115,22,0.2)' : '#ffedd5' }]}>
                      <IconSunset size={16} color={darkMode ? '#fdba74' : '#c2410c'} />
                    </View>
                    <View>
                      <Text style={[styles.sunLabel, { color: darkMode ? '#fdba74' : '#c2410c' }]}>सूर्यास्त</Text>
                      <Text style={[styles.sunValue, { color: theme.textPrimary }]}>{selectedPanchang.sunset}</Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Abhijit Muhurat & Rahu Kaal */}
              <View style={[styles.cardBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.cardBoxTitle, { color: theme.textSecondary }]}>शुभ एवं अशुभ मुहूर्त</Text>
                <View
                  style={[
                    styles.muhuratRow,
                    {
                      backgroundColor: darkMode ? 'rgba(16,185,129,0.1)' : '#ecfdf5',
                      borderColor: darkMode ? 'rgba(16,185,129,0.3)' : '#a7f3d0',
                    },
                  ]}
                >
                  <View style={styles.rowGap6}>
                    <IconCheckCircle size={16} color={darkMode ? '#34d399' : '#059669'} />
                    <Text style={[styles.muhuratLabel, { color: darkMode ? '#6ee7b7' : '#064e3b' }]}>अभिजीत मुहूर्त (शुभ)</Text>
                  </View>
                  <Text style={[styles.muhuratTime, { color: darkMode ? '#a7f3d0' : '#065f46' }]}>
                    {selectedPanchang.abhijitMuhurat}
                  </Text>
                </View>
                <View
                  style={[
                    styles.muhuratRow,
                    {
                      marginTop: 8,
                      backgroundColor: darkMode ? 'rgba(244,63,94,0.1)' : '#fff1f2',
                      borderColor: darkMode ? 'rgba(244,63,94,0.3)' : '#fecdd3',
                    },
                  ]}
                >
                  <View style={styles.rowGap6}>
                    <IconShieldAlert size={16} color={darkMode ? '#fb7185' : '#e11d48'} />
                    <Text style={[styles.muhuratLabel, { color: darkMode ? '#fda4af' : '#881337' }]}>राहुकाल (अशुभ)</Text>
                  </View>
                  <Text style={[styles.muhuratTime, { color: darkMode ? '#fecdd3' : '#9f1239' }]}>
                    {selectedPanchang.rahuKaal}
                  </Text>
                </View>
              </View>

              {/* Choghadiya & Hora */}
              <View style={[styles.cardBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.cardBoxTitle, { color: theme.textSecondary }]}>चौघड़िया एवं होरा मुहूर्त</Text>
                <View style={[styles.subTabBar, { backgroundColor: darkMode ? '#09090b' : '#f1f5f9' }]}>
                  {[
                    { id: 'day', label: 'दिन का चौघड़िया' },
                    { id: 'night', label: 'रात का चौघड़िया' },
                    { id: 'hora', label: 'होरा' },
                  ].map((tab) => {
                    const active = panchangSubTab === tab.id;
                    return (
                      <TouchableOpacity
                        key={tab.id}
                        onPress={() => setPanchangSubTab(tab.id as any)}
                        style={[
                          styles.subTabBtn,
                          active && { backgroundColor: darkMode ? '#27272a' : '#ffffff' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.subTabText,
                            { color: active ? (darkMode ? '#fdba74' : '#c2410c') : theme.textMuted },
                          ]}
                        >
                          {tab.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.gap6}>
                  {(panchangSubTab === 'day'
                    ? selectedPanchang.dayChoghadiya
                    : panchangSubTab === 'night'
                    ? selectedPanchang.nightChoghadiya
                    : selectedPanchang.horaList
                  ).map((item: any) => (
                    <View
                      key={item.id}
                      style={[
                        styles.choghadiyaRow,
                        {
                          backgroundColor: panchangSubTab === 'hora'
                            ? darkMode ? 'rgba(9,9,11,0.6)' : '#f8fafc'
                            : darkMode ? item.darkRowBg : item.rowBg,
                          borderColor: darkMode ? '#27272a' : '#f1f5f9',
                        },
                      ]}
                    >
                      <View style={styles.rowGap6}>
                        <Text style={[styles.choghadiyaName, { color: theme.textPrimary }]}>
                          {panchangSubTab === 'hora' ? `${item.planet} होरा` : item.name}
                        </Text>
                        <View
                          style={[
                            styles.choghadiyaBadge,
                            {
                              backgroundColor: darkMode ? item.darkBadgeBg : item.badgeBg,
                              borderColor: darkMode ? item.darkBadgeBorder : item.badgeBorder,
                            },
                          ]}
                        >
                          <Text style={[styles.choghadiyaBadgeText, { color: darkMode ? item.darkBadgeText : item.badgeText }]}>
                            {item.quality}
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.choghadiyaRange, { color: theme.textSecondary }]}>{item.range}</Text>
                    </View>
                  ))}
                </View>
              </View>

              <Text style={[styles.footerNote, { color: theme.textMuted }]}>
                2020–2050 के लिए अनुमानित भारतीय मानक समय (IST) गणना
              </Text>
            </View>
          )}

          {/* ==================== AGENDA VIEW ==================== */}
          {activeTab === 'agenda' && (
            <View style={[styles.sectionPad, styles.gap12]}>
              {nextFestivalCountdown && (
                <TouchableOpacity
                  onPress={() => {
                    const d = parseDateKey(nextFestivalCountdown.date);
                    setSelectedDateKey(nextFestivalCountdown.date);
                    setViewYear(Math.min(2050, Math.max(2020, d.getFullYear())));
                    setViewMonth(d.getMonth());
                    setActiveTab('month');
                  }}
                  style={styles.heroCard}
                >
                  <View style={styles.rowBetweenStart}>
                    <View style={styles.flex1}>
                      <Text style={styles.heroSub}>UPCOMING FESTIVAL</Text>
                      <Text style={styles.heroTitle}>{nextFestivalCountdown.title}</Text>
                      <Text style={styles.heroDesc}>
                        {nextFestivalCountdown.date} • {nextFestivalCountdown.festivalType}
                      </Text>
                    </View>
                    <View style={styles.countdownBadge}>
                      <Text style={styles.countdownText}>
                        {nextFestivalCountdown.diffDays === 0
                          ? 'Today!'
                          : `In ${nextFestivalCountdown.diffDays} ${nextFestivalCountdown.diffDays === 1 ? 'day' : 'days'}`}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.vratRow}>
                    {(nextFestivalCountdown.regions || ['all']).map((r: string) => (
                      <View key={r} style={styles.heroRegionPill}>
                        <Text style={styles.heroRegionText}>{REGION_LABELS[r] || r}</Text>
                      </View>
                    ))}
                  </View>
                </TouchableOpacity>
              )}

              <View style={[styles.searchInputWrap, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong }]}>
                <IconSearch size={16} color={theme.textMuted} />
                <TextInput
                  value={agendaFilter}
                  onChangeText={setAgendaFilter}
                  placeholder="Filter upcoming..."
                  placeholderTextColor={theme.textMuted}
                  style={[styles.searchInput, { color: theme.textPrimary }]}
                />
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rowGap6}>
                {REGION_FILTERS.map((rf) => {
                  const active = regionFilter === rf.id;
                  return (
                    <TouchableOpacity
                      key={rf.id}
                      onPress={() => setRegionFilter(rf.id)}
                      style={[
                        styles.regionPill,
                        {
                          backgroundColor: active ? (darkMode ? '#f97316' : '#0f172a') : theme.surface,
                          borderColor: active ? (darkMode ? '#f97316' : '#0f172a') : theme.borderStrong,
                        },
                      ]}
                    >
                      <Text style={[styles.regionPillText, { color: active ? '#ffffff' : theme.textSecondary }]}>
                        {rf.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {agendaGroups.length === 0 ? (
                <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}>
                  <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No upcoming events found</Text>
                </View>
              ) : (
                agendaGroups.map((group) => {
                  const lwLabel = LONG_WEEKEND_MAP[group.date];
                  return (
                    <View key={group.date} style={styles.gap8}>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.agendaDateHeading, { color: theme.textSecondary }]}>
                          {formatFriendlyDate(group.date).toUpperCase()} • {group.date}
                        </Text>
                        {lwLabel && (
                          <View
                            style={[
                              styles.lwBadge,
                              {
                                backgroundColor: darkMode ? 'rgba(20,184,166,0.15)' : '#f0fdfa',
                                borderColor: darkMode ? 'rgba(20,184,166,0.3)' : '#99f6e4',
                              },
                            ]}
                          >
                            <Text style={[styles.lwBadgeText, { color: darkMode ? '#5eead4' : '#0f766e' }]}>Long Weekend</Text>
                          </View>
                        )}
                      </View>
                      {group.items.map((evt) => {
                        const cat = getCategoryStyle(evt.category);
                        return (
                          <TouchableOpacity
                            key={evt.id}
                            onPress={() => setDetailEvent(evt)}
                            style={[
                              styles.eventCard,
                              {
                                backgroundColor: theme.surface,
                                borderColor: theme.border,
                                borderLeftColor: cat.accentBorder,
                              },
                            ]}
                          >
                            <View style={styles.rowBetweenStart}>
                              <Text style={[styles.eventTitle, { color: theme.textPrimary }]}>{evt.title}</Text>
                              <View
                                style={[
                                  styles.catBadge,
                                  {
                                    backgroundColor: darkMode ? cat.darkPillBg : cat.pillBg,
                                    borderColor: darkMode ? cat.darkPillBorder : cat.pillBorder,
                                  },
                                ]}
                              >
                                <Text style={[styles.catBadgeText, { color: darkMode ? cat.darkPillText : cat.pillText }]}>
                                  {evt.festivalType || cat.label}
                                </Text>
                              </View>
                            </View>
                            <Text style={[styles.eventTimeText, { color: theme.textSecondary, marginTop: 4 }]}>
                              {isAllDay(evt) ? 'All day' : `${formatTime12h(evt.startTime)} – ${formatTime12h(evt.endTime)}`}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  );
                })
              )}
            </View>
          )}

          {/* ==================== SEARCH VIEW ==================== */}
          {activeTab === 'search' && (
            <View style={[styles.sectionPad, styles.gap12]}>
              <View style={[styles.searchInputWrap, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong }]}>
                <IconSearch size={18} color={theme.textMuted} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search events, festivals, years (2020–2050)..."
                  placeholderTextColor={theme.textMuted}
                  style={[styles.searchInput, { color: theme.textPrimary, fontSize: 14 }]}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <IconX size={16} color={theme.textMuted} />
                  </TouchableOpacity>
                )}
              </View>

              {!searchQuery.trim() ? (
                <Text style={[styles.searchHint, { color: theme.textSecondary }]}>
                  Try searching “Diwali”, “Holi”, “2030”, or “National Holiday”
                </Text>
              ) : searchResults.length === 0 ? (
                <Text style={[styles.searchHint, { color: theme.textSecondary }]}>
                  No matches for “{searchQuery}”
                </Text>
              ) : (
                searchResults.map((evt) => {
                  const cat = getCategoryStyle(evt.category);
                  return (
                    <TouchableOpacity
                      key={evt.id}
                      onPress={() => setDetailEvent(evt)}
                      style={[
                        styles.eventCard,
                        {
                          backgroundColor: theme.surface,
                          borderColor: theme.border,
                          borderLeftColor: cat.accentBorder,
                        },
                      ]}
                    >
                      <View style={styles.rowBetweenStart}>
                        <Text style={[styles.eventTitle, { color: theme.textPrimary }]}>{evt.title}</Text>
                        <View
                          style={[
                            styles.catBadge,
                            {
                              backgroundColor: darkMode ? cat.darkPillBg : cat.pillBg,
                              borderColor: darkMode ? cat.darkPillBorder : cat.pillBorder,
                            },
                          ]}
                        >
                          <Text style={[styles.catBadgeText, { color: darkMode ? cat.darkPillText : cat.pillText }]}>
                            {evt.festivalType || cat.label}
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.eventTimeText, { color: theme.textSecondary, marginTop: 4 }]}>
                        {formatFriendlyDate(evt.date)} ({evt.date})
                      </Text>
                    </TouchableOpacity>
                  );
                })
              )}
            </View>
          )}
        </ScrollView>

        {/* FLOATING ACTION BUTTON */}
        <TouchableOpacity
          onPress={openCreateForm}
          style={[styles.fab, { backgroundColor: darkMode ? '#f97316' : '#0f172a' }]}
        >
          <IconPlus size={24} color="#ffffff" />
        </TouchableOpacity>

        {/* BOTTOM NAVIGATION BAR */}
        <View style={[styles.bottomNav, { backgroundColor: theme.headerBg, borderTopColor: theme.border }]}>
          {[
            { id: 'month', label: 'Month', Icon: IconCalendar },
            { id: 'panchang', label: 'पंचांग', Icon: IconMoon },
            { id: 'agenda', label: 'Agenda', Icon: IconList },
            { id: 'search', label: 'Search', Icon: IconSearch },
          ].map(({ id, label, Icon }) => {
            const active = activeTab === id;
            const tint = active ? '#f97316' : theme.textMuted;
            return (
              <TouchableOpacity key={id} onPress={() => setActiveTab(id as any)} style={styles.navItem}>
                <Icon size={20} color={tint} />
                <Text style={[styles.navLabel, { color: tint }]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ==================== MONTH / YEAR PICKER MODAL ==================== */}
        <Modal visible={pickerMode !== null} transparent animationType="fade" onRequestClose={() => setPickerMode(null)}>
          <Pressable style={styles.modalBackdrop} onPress={() => setPickerMode(null)}>
            <View style={[styles.pickerModalCard, { backgroundColor: theme.surface }]}>
              <Text style={[styles.pickerModalTitle, { color: theme.textPrimary }]}>
                Select {pickerMode === 'month' ? 'Month' : 'Year'}
              </Text>
              <Picker
                selectedValue={pickerMode === 'month' ? viewMonth : viewYear}
                onValueChange={(val) => {
                  if (pickerMode === 'month') setViewMonth(Number(val));
                  else setViewYear(Number(val));
                }}
                style={{ color: theme.textPrimary }}
              >
                {pickerMode === 'month'
                  ? MONTHS.map((m, idx) => <Picker.Item key={m} label={m} value={idx} />)
                  : YEARS_2020_2050.map((yr) => <Picker.Item key={yr} label={String(yr)} value={yr} />)}
              </Picker>
              <TouchableOpacity
                onPress={() => setPickerMode(null)}
                style={[styles.primaryBtn, { backgroundColor: darkMode ? '#f97316' : '#0f172a' }]}
              >
                <Text style={styles.primaryBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Modal>

        {/* ==================== EVENT DETAIL BOTTOM SHEET ==================== */}
        <Modal visible={Boolean(detailEvent)} transparent animationType="slide" onRequestClose={() => setDetailEvent(null)}>
          <Pressable style={styles.sheetBackdrop} onPress={() => setDetailEvent(null)}>
            {detailEvent && detailStyle && (
              <Pressable style={[styles.sheetCard, { backgroundColor: theme.surface, borderTopColor: theme.border }]}>
                <View style={[styles.sheetHandle, { backgroundColor: theme.borderStrong }]} />
                <View style={styles.rowBetweenStart}>
                  <View style={styles.flex1}>
                    <View style={[styles.rowGap6, { marginBottom: 8, flexWrap: 'wrap' }]}>
                      <View
                        style={[
                          styles.catBadge,
                          {
                            backgroundColor: darkMode ? detailStyle.darkPillBg : detailStyle.pillBg,
                            borderColor: darkMode ? detailStyle.darkPillBorder : detailStyle.pillBorder,
                          },
                        ]}
                      >
                        <Text style={[styles.catBadgeText, { color: darkMode ? detailStyle.darkPillText : detailStyle.pillText }]}>
                          {detailStyle.label}
                        </Text>
                      </View>
                      {detailEvent.festivalType && (
                        <View style={[styles.catBadge, { backgroundColor: theme.chipBg, borderColor: theme.borderStrong }]}>
                          <Text style={[styles.catBadgeText, { color: theme.textSecondary }]}>{detailEvent.festivalType}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.detailTitle, { color: theme.textPrimary }]}>{detailEvent.title}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setDetailEvent(null)}
                    style={[styles.iconCircleBtn, { backgroundColor: theme.chipBg, borderColor: theme.borderStrong }]}
                  >
                    <IconX size={16} color={theme.textSecondary} />
                  </TouchableOpacity>
                </View>

                <View style={[styles.gap8, { marginVertical: 16 }]}>
                  <View style={styles.rowGap8}>
                    <IconCalendar size={16} color={theme.textMuted} />
                    <Text style={[styles.detailMetaText, { color: theme.textSecondary }]}>
                      {formatFriendlyDate(detailEvent.date)} ({detailEvent.date})
                    </Text>
                  </View>
                  <View style={styles.rowGap8}>
                    <IconClock size={16} color={theme.textMuted} />
                    <Text style={[styles.detailMetaText, { color: theme.textSecondary }]}>
                      {isAllDay(detailEvent)
                        ? 'All day'
                        : `${formatTime12h(detailEvent.startTime)} – ${formatTime12h(detailEvent.endTime)}`}
                    </Text>
                  </View>
                  {detailEvent.note ? (
                    <View style={[styles.detailNoteBox, { backgroundColor: darkMode ? '#09090b' : '#f8fafc', borderColor: theme.border }]}>
                      <Text style={[styles.detailNoteText, { color: theme.textSecondary }]}>{detailEvent.note}</Text>
                    </View>
                  ) : null}
                </View>

                {detailEvent.readOnly || detailEvent.category === 'festival' ? (
                  <View style={styles.gap10}>
                    <View
                      style={[
                        styles.readOnlyBanner,
                        {
                          backgroundColor: darkMode ? 'rgba(249,115,22,0.15)' : '#fff7ed',
                          borderColor: darkMode ? 'rgba(249,115,22,0.3)' : '#fed7aa',
                        },
                      ]}
                    >
                      <IconLock size={14} color="#f97316" />
                      <Text style={[styles.readOnlyBannerText, { color: darkMode ? '#fdba74' : '#c2410c' }]}>
                        Read-only • Official Holiday / Festival
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => setDetailEvent(null)}
                      style={[styles.primaryBtn, { backgroundColor: darkMode ? '#f97316' : '#0f172a' }]}
                    >
                      <Text style={styles.primaryBtnText}>Close</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.rowGap10}>
                    <TouchableOpacity
                      onPress={() => openEditForm(detailEvent)}
                      style={[styles.flex1, styles.actionBtn, { backgroundColor: darkMode ? '#f97316' : '#0f172a' }]}
                    >
                      <IconEdit size={16} color="#ffffff" />
                      <Text style={styles.actionBtnText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDeleteEvent(detailEvent.id)}
                      style={[
                        styles.flex1,
                        styles.actionBtn,
                        {
                          backgroundColor: darkMode ? 'rgba(244,63,94,0.15)' : '#fff1f2',
                          borderWidth: 1,
                          borderColor: darkMode ? 'rgba(244,63,94,0.3)' : '#fecdd3',
                        },
                      ]}
                    >
                      <IconTrash size={16} color={darkMode ? '#fda4af' : '#e11d48'} />
                      <Text style={[styles.actionBtnText, { color: darkMode ? '#fda4af' : '#e11d48' }]}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </Pressable>
            )}
          </Pressable>
        </Modal>

        {/* ==================== CREATE / EDIT FORM BOTTOM SHEET ==================== */}
        <Modal visible={isFormOpen} transparent animationType="slide" onRequestClose={() => setIsFormOpen(false)}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex1}>
            <Pressable style={styles.sheetBackdrop} onPress={() => setIsFormOpen(false)}>
              <Pressable style={[styles.sheetCard, { backgroundColor: theme.surface, borderTopColor: theme.border, maxHeight: '88%' }]}>
                <View style={[styles.sheetHandle, { backgroundColor: theme.borderStrong }]} />
                <View style={[styles.rowBetween, { marginBottom: 14 }]}>
                  <Text style={[styles.formTitle, { color: theme.textPrimary }]}>
                    {editingId ? 'Edit Event' : 'New Event'}
                  </Text>
                  <TouchableOpacity
                    onPress={() => setIsFormOpen(false)}
                    style={[styles.iconCircleBtn, { backgroundColor: theme.chipBg, borderColor: theme.borderStrong }]}
                  >
                    <IconX size={16} color={theme.textSecondary} />
                  </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>
                  <View style={styles.gap12}>
                    <View>
                      <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Title</Text>
                      <TextInput
                        value={formState.title}
                        onChangeText={(title) => setFormState({ ...formState, title })}
                        placeholder="Event title"
                        placeholderTextColor={theme.textMuted}
                        style={[styles.textInput, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.textPrimary }]}
                      />
                    </View>

                    <View>
                      <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Date</Text>
                      <TouchableOpacity
                        onPress={() => setShowDatePicker(true)}
                        style={[styles.textInput, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong }]}
                      >
                        <Text style={{ color: theme.textPrimary, fontSize: 14 }}>{formState.date}</Text>
                      </TouchableOpacity>
                    </View>

                    <View style={styles.rowGap10}>
                      <View style={styles.flex1}>
                        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Start</Text>
                        <TouchableOpacity
                          onPress={() => setShowStartPicker(true)}
                          style={[styles.textInput, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong }]}
                        >
                          <Text style={{ color: theme.textPrimary, fontSize: 14 }}>{formState.startTime}</Text>
                        </TouchableOpacity>
                      </View>
                      <View style={styles.flex1}>
                        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>End</Text>
                        <TouchableOpacity
                          onPress={() => setShowEndPicker(true)}
                          style={[styles.textInput, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong }]}
                        >
                          <Text style={{ color: theme.textPrimary, fontSize: 14 }}>{formState.endTime}</Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    <View>
                      <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Category</Text>
                      <View style={styles.catSelectorRow}>
                        {USER_CATEGORIES.map((cat) => {
                          const active = formState.category === cat.id;
                          return (
                            <TouchableOpacity
                              key={cat.id}
                              onPress={() => setFormState({ ...formState, category: cat.id })}
                              style={[
                                styles.catSelectorPill,
                                {
                                  backgroundColor: active ? (darkMode ? cat.darkPillBg : cat.pillBg) : theme.inputBg,
                                  borderColor: active ? (darkMode ? '#f97316' : cat.accentBorder) : theme.borderStrong,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.catSelectorText,
                                  { color: active ? (darkMode ? cat.darkPillText : cat.pillText) : theme.textSecondary },
                                ]}
                              >
                                {cat.label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>

                    <View>
                      <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Notes</Text>
                      <TextInput
                        value={formState.note}
                        onChangeText={(note) => setFormState({ ...formState, note })}
                        placeholder="Optional details..."
                        placeholderTextColor={theme.textMuted}
                        multiline
                        numberOfLines={3}
                        style={[
                          styles.textInput,
                          {
                            height: 74,
                            textAlignVertical: 'top',
                            backgroundColor: theme.inputBg,
                            borderColor: theme.borderStrong,
                            color: theme.textPrimary,
                          },
                        ]}
                      />
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={handleSaveEvent}
                    style={[styles.primaryBtn, { marginTop: 20, backgroundColor: darkMode ? '#f97316' : '#0f172a' }]}
                  >
                    <Text style={styles.primaryBtnText}>{editingId ? 'Save Changes' : 'Create Event'}</Text>
                  </TouchableOpacity>
                </ScrollView>

                {showDatePicker && (
                  <DateTimePicker
                    value={parseDateKey(formState.date)}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={(_, selected) => {
                      setShowDatePicker(false);
                      if (selected) setFormState({ ...formState, date: dateObjToKey(selected) });
                    }}
                  />
                )}
                {showStartPicker && (
                  <DateTimePicker
                    value={new Date()}
                    mode="time"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={(_, selected) => {
                      setShowStartPicker(false);
                      if (selected) {
                        setFormState({ ...formState, startTime: `${pad2(selected.getHours())}:${pad2(selected.getMinutes())}` });
                      }
                    }}
                  />
                )}
                {showEndPicker && (
                  <DateTimePicker
                    value={new Date()}
                    mode="time"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={(_, selected) => {
                      setShowEndPicker(false);
                      if (selected) {
                        setFormState({ ...formState, endTime: `${pad2(selected.getHours())}:${pad2(selected.getMinutes())}` });
                      }
                    }}
                  />
                )}
              </Pressable>
            </Pressable>
          </KeyboardAvoidingView>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

// ==========================================
// STYLESHEET
// ==========================================

export default function App() {
  return (
    <ErrorBoundary>
      <CalendarApp />
    </ErrorBoundary>
  );
}

// Data shared with the dashboard home widget (today's panchang, festivals & custom events).
export { INDIAN_FESTIVALS, DEFAULT_CUSTOM_EVENTS, CUSTOM_EVENTS_STORAGE_KEY, getPanchangForDate };


