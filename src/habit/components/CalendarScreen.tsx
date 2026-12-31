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
export function CalendarScreen({ appData, todayKey, colors, isDark, onOpenHabitDetails }: any) {
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedKey, setSelectedKey] = useState(todayKey);

  const baseMonthDate = useMemo(() => {
    const dt = parseDateKey(todayKey);
    return new Date(dt.getFullYear(), dt.getMonth() + monthOffset, 1);
  }, [todayKey, monthOffset]);

  const year = baseMonthDate.getFullYear();
  const month = baseMonthDate.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthCells = useMemo(() => {
    const cells: any[] = [];
    for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      const k = toDateKey(new Date(year, month, d));
      const due = appData.habits.filter((h: any) => h.status === 'active' && isHabitScheduledOnDate(h, k));
      const doneCount = due.filter((h: any) => getHabitDayCompletionRatio(h, appData.logs, k) >= 1).length;
      const anyLog = Object.values(appData.logs?.[k] || {}).some((arr: any) => Array.isArray(arr) && arr.length > 0);
      const ratio = due.length ? doneCount / due.length : anyLog ? 0.5 : 0;
      cells.push({ key: k, day: d, ratio });
    }
    return cells;
  }, [firstWeekday, daysInMonth, year, month, appData.habits, appData.logs]);

  const monthSummary = useMemo(() => {
    let fullDays = 0;
    let partialDays = 0;
    for (const c of monthCells) {
      if (!c) continue;
      if (c.ratio >= 1) fullDays += 1;
      else if (c.ratio > 0) partialDays += 1;
    }
    return { fullDays, partialDays };
  }, [monthCells]);

  const selectedDayDetails = useMemo(() => {
    const due = appData.habits.filter((h: any) => h.status === 'active' && isHabitScheduledOnDate(h, selectedKey));
    return due.map((h: any) => {
      const entries = appData.logs?.[selectedKey]?.[h.id] || [];
      const total = entries.reduce((s: number, e: any) => s + (Number(e.amount) || 0), 0);
      const done = getHabitDayCompletionRatio(h, appData.logs, selectedKey) >= 1;
      return { habit: h, entries, total, done };
    });
  }, [appData.habits, appData.logs, selectedKey]);

  return (
    <View style={styles.sectionGap}>
      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <View style={styles.rowBetween}>
          <TouchableOpacity onPress={() => setMonthOffset((m) => m - 1)} style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}>
            <ChevronLeft size={16} color={colors.text} />
          </TouchableOpacity>
          <View style={{ alignItems: 'center' }}>
            <Text style={[styles.cardHeading, { color: colors.text }]}>
              {baseMonthDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </Text>
            {monthOffset !== 0 && (
              <TouchableOpacity
                onPress={() => {
                  setMonthOffset(0);
                  setSelectedKey(todayKey);
                }}
              >
                <Text style={[styles.tinyBold, { color: colors.primary }]}>Jump to Today</Text>
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity onPress={() => setMonthOffset((m) => m + 1)} style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}>
            <ChevronRight size={16} color={colors.text} />
          </TouchableOpacity>
        </View>

        <View style={[styles.grid2, { marginTop: 12 }]}>
          <View style={[styles.kpiTile, { backgroundColor: colors.subTileBg }]}>
            <Text style={[styles.kpiVal, { color: colors.primary }]}>{monthSummary.fullDays}</Text>
            <Text style={[styles.tinyLabel, { color: colors.muted }]}>100% Days</Text>
          </View>
          <View style={[styles.kpiTile, { backgroundColor: colors.subTileBg }]}>
            <Text style={[styles.kpiVal, { color: colors.text }]}>{monthSummary.partialDays}</Text>
            <Text style={[styles.tinyLabel, { color: colors.muted }]}>Partial Days</Text>
          </View>
        </View>

        <View style={[styles.grid7, { marginTop: 12, marginBottom: 4 }]}>
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((w, i) => (
            <Text key={i} style={[styles.tinyBold, { color: colors.muted, textAlign: 'center', flex: 1 }]}>
              {w}
            </Text>
          ))}
        </View>

        <View style={styles.grid7Wrap}>
          {monthCells.map((cell, idx) => {
            if (!cell) return <View key={`e-${idx}`} style={styles.calCellEmpty} />;
            const isFull = cell.ratio >= 1;
            const isPartial = !isFull && cell.ratio > 0;
            const isSelected = cell.key === selectedKey;
            return (
              <TouchableOpacity
                key={cell.key}
                onPress={() => setSelectedKey(cell.key)}
                style={[
                  styles.historyCell,
                  {
                    backgroundColor: isFull ? colors.primary : colors.subTileBg,
                    borderWidth: isSelected ? 2 : isPartial ? 1.5 : 1,
                    borderColor: isSelected
                      ? isDark ? '#ffffff' : '#18181b'
                      : isPartial
                      ? colors.primary
                      : colors.cardBorder,
                  },
                ]}
              >
                <Text style={[styles.tinyBold, { color: isFull ? '#ffffff' : colors.text }]}>
                  {cell.day}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <View style={[styles.rowBetween, { marginBottom: 8 }]}>
          <Text style={[styles.cardHeading, { color: colors.text }]}>
            {selectedKey === todayKey ? 'Today' : selectedKey}
          </Text>
          <Text style={[styles.tinyLabel, { color: colors.muted }]}>
            {selectedKey === todayKey ? 'Live' : 'Read-only history'}
          </Text>
        </View>
        {selectedDayDetails.length === 0 ? (
          <Text style={[styles.smallMuted, { color: colors.muted }]}>No habits scheduled on this date.</Text>
        ) : (
          selectedDayDetails.map(({ habit, entries, total, done }: any) => (
            <View key={habit.id} style={[styles.detailTile, { backgroundColor: colors.subTileBg }]}>
              <View style={styles.rowBetween}>
                <TouchableOpacity onPress={() => onOpenHabitDetails(habit.id)}>
                  <Text style={[styles.smallBold, { color: colors.text }]}>{habit.title}</Text>
                </TouchableOpacity>
                <Text style={[styles.tinyBold, { color: done ? colors.primary : colors.text }]}>
                  {habit.trackingType === 'checkmark'
                    ? done ? 'Done' : 'Pending'
                    : `${formatHabitValue(habit, total)} / ${formatHabitValue(habit, habit.targetValue)}`}
                </Text>
              </View>
              {entries.length > 0 && (
                <View style={[styles.rowWrap, { gap: 4, marginTop: 6 }]}>
                  {entries.map((e: any) => (
                    <Text key={e.id} style={[styles.tagPill, { color: colors.text, backgroundColor: colors.cardBg }]}>
                      {formatTimeDisplay(e.time, appData.settings.use24h)} (+{formatHabitValue(habit, e.amount)})
                    </Text>
                  ))}
                </View>
              )}
            </View>
          ))
        )}
      </View>
    </View>
  );
}
