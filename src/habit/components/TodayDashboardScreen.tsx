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
import { useTheme } from '../../dashboard/theme/ThemeContext';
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

import { styles } from '../styles';
import { toDateKey, parseDateKey, addDaysToKey, getCurrentTime24, formatTimeDisplay, formatRelativeTime, formatSecondsCompact, formatHabitValue, formatTimerClock, triggerFeedback, isHabitScheduledOnDate, getHabitDayAmount, getHabitDayCompletionRatio, computeHabitStreak } from '../utils';
import { THEME_ORDER, THEMES, ICON_MAP, HabitIcon, CATEGORIES, ROUTINE_PACKS } from '../constants';
export function TodayDashboardScreen({
  appData,
  todayKey,
  colors,
  isDark,
  onOpenCreateHabit,
  onOpenPacks,
  onOpenJournal,
  onOpenHabitDetails,
  onQuickIncrement,
  onToggleCheckmark,
  onOpenCustomLog,
  onDeleteEntry,
  onOpenTimer,
}: any) {
  const [routineFilter, setRoutineFilter] = useState('all');
  const [expandedHabitId, setExpandedHabitId] = useState<string | null>(null);
  const [showAddMenu, setShowAddMenu] = useState(false);

  const scheduledToday = useMemo(
    () => appData.habits.filter((h: any) => h.status === 'active' && isHabitScheduledOnDate(h, todayKey)),
    [appData.habits, todayKey]
  );

  const visibleHabits = useMemo(() => {
    if (routineFilter === 'all') return scheduledToday;
    return scheduledToday.filter((h: any) => h.routine === routineFilter);
  }, [scheduledToday, routineFilter]);

  const completedCount = useMemo(
    () =>
      scheduledToday.filter((h: any) => getHabitDayCompletionRatio(h, appData.logs, todayKey) >= 1)
        .length,
    [scheduledToday, appData.logs, todayKey]
  );

  const completionPct = scheduledToday.length
    ? Math.round((completedCount / scheduledToday.length) * 100)
    : 0;

  const last7Days = useMemo(() => {
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return Array.from({ length: 7 }, (_, idx) => {
      const k = addDaysToKey(todayKey, idx - 6);
      const dt = parseDateKey(k);
      const due = appData.habits.filter((h: any) => h.status === 'active' && isHabitScheduledOnDate(h, k));
      const done = due.filter((h: any) => getHabitDayCompletionRatio(h, appData.logs, k) >= 1).length;
      const pct = due.length ? Math.round((done / due.length) * 100) : 0;
      return { key: k, label: dayNames[dt.getDay()], pct, isToday: k === todayKey };
    });
  }, [appData.habits, appData.logs, todayKey]);

  const upcomingAlerts = useMemo(() => {
    const nowTime = getCurrentTime24();
    const list: any[] = [];
    for (const h of scheduledToday) {
      if (!h.reminderMode || h.reminderMode === 'off') continue;
      for (const rt of h.reminderTimes || []) {
        list.push({ id: `${h.id}-${rt}`, habit: h, time24: rt, mode: h.reminderMode, isPast: rt < nowTime });
      }
    }
    return list.sort((a, b) => a.time24.localeCompare(b.time24)).slice(0, 3);
  }, [scheduledToday]);

  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (completionPct / 100) * ringCircumference;

  return (
    <View style={styles.sectionGap}>
      {/* Daily Progress Summary Card */}
      <View style={[styles.card, styles.rowBetween, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <View style={{ flex: 1, marginRight: 12 }}>
          <Text style={[styles.smallMuted, { color: colors.muted }]}>
            {parseDateKey(todayKey).toLocaleDateString(undefined, {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
            })}
          </Text>
          <Text style={[styles.h2, { color: colors.text, marginTop: 2 }]}>
            {completedCount} of {scheduledToday.length} completed
          </Text>
          <View style={[styles.rowCenter, { marginTop: 8, gap: 8 }]}>
            <TouchableOpacity
              onPress={onOpenJournal}
              style={[styles.pillChip, { backgroundColor: colors.subTileBg }]}
            >
              <BookOpen size={12} color={colors.primary} />
              <Text style={[styles.pillChipText, { color: colors.text }]}>Journal</Text>
            </TouchableOpacity>
            {appData.journals?.[todayKey]?.mood ? (
              <Text style={[styles.smallMuted, { color: colors.muted }]}>
                Mood: {appData.journals[todayKey].mood}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.ringWrap}>
          <Svg width={64} height={64} style={{ transform: [{ rotate: '-90deg' }] }}>
            <Circle
              cx={32}
              cy={32}
              r={ringRadius}
              fill="none"
              stroke={colors.borderSubtle}
              strokeWidth={5}
            />
            <Circle
              cx={32}
              cy={32}
              r={ringRadius}
              fill="none"
              stroke={colors.primary}
              strokeWidth={5}
              strokeLinecap="round"
              strokeDasharray={`${ringCircumference} ${ringCircumference}`}
              strokeDashoffset={ringOffset}
            />
          </Svg>
          <Text style={[styles.ringText, { color: colors.text }]}>{completionPct}%</Text>
        </View>
      </View>

      {/* 7-Day Consistency Strip */}
      <View style={[styles.card, { padding: 10, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <View style={styles.grid7}>
          {last7Days.map((d) => (
            <View
              key={d.key}
              style={[
                styles.dayCol,
                d.isToday && { backgroundColor: colors.subTileBg, borderWidth: 1, borderColor: colors.primary },
              ]}
            >
              <Text style={[styles.tinyLabel, { color: colors.muted }]}>{d.label}</Text>
              <View
                style={[
                  styles.dayCircle,
                  d.pct === 100 && { backgroundColor: colors.primary },
                ]}
              >
                {d.pct === 100 ? (
                  <Check size={12} color="#ffffff" strokeWidth={2.5} />
                ) : (
                  <Text style={[styles.tinyBold, { color: d.pct > 0 ? colors.text : colors.muted }]}>
                    {d.pct}%
                  </Text>
                )}
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Routine Filter & '+' Menu */}
      <View style={[styles.rowBetween, { zIndex: 10 }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {[
            { id: 'all', label: 'All' },
            { id: 'morning', label: 'Morning' },
            { id: 'afternoon', label: 'Afternoon' },
            { id: 'evening', label: 'Evening' },
          ].map((tab) => {
            const active = routineFilter === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setRoutineFilter(tab.id)}
                style={[
                  styles.filterPill,
                  { backgroundColor: active ? colors.primary : colors.subTileBg },
                ]}
              >
                <Text style={[styles.filterPillText, { color: active ? '#ffffff' : colors.text }]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <TouchableOpacity
          onPress={() => setShowAddMenu((prev) => !prev)}
          style={[styles.smallAddBtn, { backgroundColor: colors.primary }]}
        >
          <Plus size={16} color="#ffffff" strokeWidth={2.5} />
        </TouchableOpacity>

        {showAddMenu && (
          <View
            style={[
              styles.dropdownMenu,
              { backgroundColor: colors.cardBg, borderColor: colors.cardBorder },
            ]}
          >
            <TouchableOpacity
              onPress={() => {
                setShowAddMenu(false);
                onOpenCreateHabit();
              }}
              style={styles.dropdownItem}
            >
              <Plus size={14} color={colors.primary} />
              <Text style={[styles.dropdownText, { color: colors.text }]}>New Habit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setShowAddMenu(false);
                onOpenPacks();
              }}
              style={styles.dropdownItem}
            >
              <Layers size={14} color={colors.primary} />
              <Text style={[styles.dropdownText, { color: colors.text }]}>Routine Packs</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Habit Cards */}
      {visibleHabits.length === 0 ? (
        <View style={[styles.card, { alignItems: 'center', paddingVertical: 24, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
          <Text style={[styles.smallMuted, { color: colors.muted, marginBottom: 10 }]}>
            No habits scheduled in this view today.
          </Text>
          <TouchableOpacity
            onPress={onOpenCreateHabit}
            style={[styles.primaryBtn, { backgroundColor: colors.primary, paddingHorizontal: 18 }]}
          >
            <Text style={styles.primaryBtnText}>Add Habit</Text>
          </TouchableOpacity>
        </View>
      ) : (
        visibleHabits.map((habit: any) => {
          const logsToday = appData.logs?.[todayKey]?.[habit.id] || [];
          const totalToday = getHabitDayAmount(appData.logs, todayKey, habit.id);
          const target = Math.max(0.01, Number(habit.targetValue) || 1);
          const ratio = getHabitDayCompletionRatio(habit, appData.logs, todayKey);
          const isDone = ratio >= 1;
          const { currentStreak } = computeHabitStreak(habit, appData.logs, appData.restDays, todayKey);
          const isExpanded = expandedHabitId === habit.id;
          const remaining = Math.max(0, Number((target - totalToday).toFixed(4)));

          return (
            <View
              key={habit.id}
              style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
            >
              <View style={styles.rowBetween}>
                <TouchableOpacity
                  onPress={() => onOpenHabitDetails(habit.id)}
                  style={[styles.rowCenter, { flex: 1, marginRight: 8 }]}
                  activeOpacity={0.75}
                >
                  <View style={[styles.iconBox, { backgroundColor: colors.subTileBg }]}>
                    <HabitIcon iconKey={habit.icon} size={18} color={colors.text} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.habitTitle,
                        { color: colors.text },
                        isDone && { textDecorationLine: 'line-through', opacity: 0.65 },
                      ]}
                      numberOfLines={1}
                    >
                      {habit.title}
                    </Text>
                    <View style={[styles.rowCenter, { gap: 6 }]}>
                      <Text style={[styles.smallMuted, { color: colors.muted }]}>{habit.category}</Text>
                      {currentStreak > 0 ? (
                        <View style={styles.rowCenter}>
                          <Flame size={11} color={colors.primary} />
                          <Text style={[styles.tinyBold, { color: colors.primary }]}> {currentStreak}d</Text>
                        </View>
                      ) : null}
                      {habit.reminderTimes?.[0] ? (
                        <Text style={[styles.smallMuted, { color: colors.muted }]}>
                          • {formatTimeDisplay(habit.reminderTimes[0], appData.settings.use24h)}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                </TouchableOpacity>

                {habit.trackingType === 'checkmark' ? (
                  <TouchableOpacity
                    onPress={() => onToggleCheckmark(habit)}
                    style={[
                      styles.checkBtn,
                      {
                        backgroundColor: isDone ? colors.primary : 'transparent',
                        borderColor: isDone ? colors.primary : colors.borderSubtle,
                      },
                    ]}
                  >
                    <Check size={17} color={isDone ? '#ffffff' : colors.muted} strokeWidth={2.6} />
                  </TouchableOpacity>
                ) : habit.trackingType === 'timer' ? (
                  <TouchableOpacity
                    onPress={() => onOpenTimer(habit)}
                    style={[styles.timerBtn, { backgroundColor: colors.primary }]}
                  >
                    <Play size={12} color="#ffffff" fill="#ffffff" />
                    <Text style={styles.timerBtnText}>Timer</Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={[styles.pctText, { color: isDone ? colors.primary : colors.text }]}>
                    {Math.round(ratio * 100)}%
                  </Text>
                )}
              </View>

              {habit.trackingType !== 'checkmark' && (
                <View style={{ marginTop: 10 }}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.smallBold, { color: colors.text }]}>
                      {formatHabitValue(habit, totalToday)} / {formatHabitValue(habit, target)}
                    </Text>
                    <Text style={[styles.smallBold, { color: colors.primary }]}>
                      {Math.round(ratio * 100)}%
                    </Text>
                  </View>
                  <View style={[styles.progressTrack, { backgroundColor: colors.subTileBg }]}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${Math.round(ratio * 100)}%`, backgroundColor: colors.primary },
                      ]}
                    />
                  </View>

                  <View style={[styles.rowBetween, { marginTop: 8 }]}>
                    <View style={[styles.rowWrap, { flex: 1, gap: 6 }]}>
                      {(habit.quickIncrements || [1]).map((inc: number) => (
                        <TouchableOpacity
                          key={inc}
                          onPress={() => onQuickIncrement(habit, inc)}
                          style={[styles.chipBtn, { backgroundColor: colors.subTileBg }]}
                        >
                          <Text style={[styles.chipText, { color: colors.text }]}>
                            +{formatHabitValue(habit, inc)}
                          </Text>
                        </TouchableOpacity>
                      ))}
                      {totalToday > 0 && !isDone && remaining > 0 && (
                        <TouchableOpacity
                          onPress={() => onQuickIncrement(habit, remaining)}
                          style={[styles.chipBtn, { backgroundColor: colors.primary }]}
                        >
                          <Text style={[styles.chipText, { color: '#ffffff' }]}>Finish</Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        onPress={() => onOpenCustomLog(habit, null)}
                        style={[styles.chipBtn, { backgroundColor: colors.subTileBg }]}
                      >
                        <Text style={[styles.chipText, { color: colors.muted }]}>Custom</Text>
                      </TouchableOpacity>
                    </View>

                    {logsToday.length > 0 && (
                      <TouchableOpacity onPress={() => setExpandedHabitId(isExpanded ? null : habit.id)}>
                        <Text style={[styles.smallMuted, { color: colors.muted, fontWeight: '600' }]}>
                          {logsToday.length} {logsToday.length === 1 ? 'log' : 'logs'}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              )}

              {isExpanded && logsToday.length > 0 && (
                <View style={[styles.timelineBox, { backgroundColor: colors.subTileBg }]}>
                  {[...logsToday].reverse().map((entry: any) => (
                    <View key={entry.id} style={[styles.rowBetween, { paddingVertical: 4 }]}>
                      <Text style={[styles.smallText, { color: colors.text, flex: 1 }]}>
                        <Text style={{ fontWeight: '700' }}>+{formatHabitValue(habit, entry.amount)}</Text>
                        <Text style={{ color: colors.muted }}>
                          {' '}• {formatTimeDisplay(entry.time, appData.settings.use24h)}{' '}
                        </Text>
                        <Text style={{ color: colors.primary, fontWeight: '600' }}>
                          ({formatRelativeTime(todayKey, entry.time, todayKey)})
                        </Text>
                      </Text>
                      <View style={[styles.rowCenter, { gap: 8 }]}>
                        <TouchableOpacity onPress={() => onOpenCustomLog(habit, entry)}>
                          <Edit3 size={13} color={colors.muted} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => onDeleteEntry(habit.id, entry.id)}>
                          <Trash2 size={13} color="#f43f5e" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          );
        })
      )}

      {/* Today Alerts */}
      {upcomingAlerts.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
          <View style={[styles.rowBetween, { marginBottom: 8 }]}>
            <Text style={[styles.cardHeading, { color: colors.text }]}>Today Alerts</Text>
            <Text style={[styles.tinyLabel, { color: colors.muted }]}>Notifications & Alarms</Text>
          </View>
          {upcomingAlerts.map((item) => (
            <View
              key={item.id}
              style={[styles.alertRow, { backgroundColor: colors.subTileBg }]}
            >
              <View style={[styles.rowCenter, { gap: 8, flex: 1 }]}>
                {item.mode === 'alarm' ? (
                  <AlarmClock size={13} color={colors.primary} />
                ) : (
                  <Bell size={13} color={colors.primary} />
                )}
                <Text style={[styles.smallBold, { color: colors.text }]} numberOfLines={1}>
                  {item.habit.title}
                </Text>
              </View>
              <Text style={[styles.smallBold, { color: colors.text }]}>
                {formatTimeDisplay(item.time24, appData.settings.use24h)}{' '}
                <Text style={{ color: colors.muted, fontWeight: '500' }}>
                  {formatRelativeTime(todayKey, item.time24, todayKey)}
                </Text>
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
