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
export function HabitDetailsScreen({
  habit,
  appData,
  todayKey,
  colors,
  isDark,
  onEditHabit,
  onDeleteHabit,
  onDuplicateHabit,
  onToggleStatus,
  onToggleRestToday,
  onQuickIncrement,
  onOpenCustomLog,
  onDeleteEntry,
  onOpenTimer,
  onToggleSubStep,
  onAddSubStep,
  onUpdateNotes,
}: any) {
  const [newStepText, setNewStepText] = useState('');
  const { currentStreak, longestStreak } = useMemo(
    () => computeHabitStreak(habit, appData.logs, appData.restDays, todayKey),
    [habit, appData.logs, appData.restDays, todayKey]
  );

  const last14 = useMemo(() => {
    return Array.from({ length: 14 }, (_, idx) => {
      const k = addDaysToKey(todayKey, idx - 13);
      const val = getHabitDayAmount(appData.logs, k, habit.id);
      const target = habit.trackingType === 'checkmark' ? 1 : Number(habit.targetValue) || 1;
      return { day: k.slice(8), value: val, target, done: val >= target };
    });
  }, [appData.logs, habit, todayKey]);

  const maxVal = Math.max(
    ...last14.map((d) => Math.max(d.value, d.target)),
    1
  );

  const grid28Days = useMemo(() => {
    return Array.from({ length: 28 }, (_, idx) => {
      const k = addDaysToKey(todayKey, idx - 27);
      const ratio = getHabitDayCompletionRatio(habit, appData.logs, k);
      return { key: k, dayNum: parseDateKey(k).getDate(), ratio };
    });
  }, [appData.logs, habit, todayKey]);

  const todayLogs = appData.logs?.[todayKey]?.[habit.id] || [];
  const todayTotal = getHabitDayAmount(appData.logs, todayKey, habit.id);
  const checkedTodaySteps = appData.checkedSubSteps?.[todayKey]?.[habit.id] || [];
  const isTodayRest = Boolean(appData.restDays?.[todayKey]?.[habit.id]);

  return (
    <View style={styles.sectionGap}>
      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <View style={styles.rowBetween}>
          <View style={[styles.rowCenter, { flex: 1 }]}>
            <View style={[styles.iconBox, { width: 44, height: 44, backgroundColor: colors.subTileBg }]}>
              <HabitIcon iconKey={habit.icon} size={20} color={colors.text} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.h2, { color: colors.text }]} numberOfLines={1}>{habit.title}</Text>
              <Text style={[styles.smallMuted, { color: colors.muted }]}>
                {habit.category} •{' '}
                {habit.trackingType === 'checkmark'
                  ? 'Checkmark'
                  : `Target ${formatHabitValue(habit, habit.targetValue)}`}
              </Text>
            </View>
          </View>
          <View style={[styles.rowCenter, { gap: 4 }]}>
            <TouchableOpacity onPress={onEditHabit} style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}>
              <Edit3 size={14} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity onPress={onDuplicateHabit} style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}>
              <Copy size={14} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => onToggleStatus(habit.status === 'active' ? 'paused' : 'active')} style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}>
              {habit.status === 'active' ? <Pause size={14} color={colors.text} /> : <Play size={14} color={colors.text} />}
            </TouchableOpacity>
            <TouchableOpacity onPress={onDeleteHabit} style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}>
              <Trash2 size={14} color="#f43f5e" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.grid3, { marginTop: 12 }]}>
          <View style={[styles.kpiTile, { backgroundColor: colors.subTileBg }]}>
            <Text style={[styles.kpiVal, { color: colors.text }]}>{currentStreak}d</Text>
            <Text style={[styles.tinyLabel, { color: colors.muted }]}>Current Streak</Text>
          </View>
          <View style={[styles.kpiTile, { backgroundColor: colors.subTileBg }]}>
            <Text style={[styles.kpiVal, { color: colors.text }]}>{longestStreak}d</Text>
            <Text style={[styles.tinyLabel, { color: colors.muted }]}>Best Streak</Text>
          </View>
          <View style={[styles.kpiTile, { backgroundColor: colors.subTileBg }]}>
            <Text style={[styles.kpiVal, { color: colors.text }]}>{formatHabitValue(habit, todayTotal)}</Text>
            <Text style={[styles.tinyLabel, { color: colors.muted }]}>Today Logged</Text>
          </View>
        </View>

        <View style={[styles.rowWrap, { gap: 6, marginTop: 12 }]}>
          {habit.trackingType === 'timer' && (
            <TouchableOpacity
              onPress={onOpenTimer}
              style={[styles.chipBtn, { backgroundColor: colors.primary, flexDirection: 'row', gap: 4 }]}
            >
              <Play size={12} color="#ffffff" fill="#ffffff" />
              <Text style={[styles.chipText, { color: '#ffffff' }]}>Open Timer</Text>
            </TouchableOpacity>
          )}
          {(habit.quickIncrements || [1]).map((inc: number) => (
            <TouchableOpacity
              key={inc}
              onPress={() => onQuickIncrement(inc)}
              style={[styles.chipBtn, { backgroundColor: colors.subTileBg }]}
            >
              <Text style={[styles.chipText, { color: colors.text }]}>+{formatHabitValue(habit, inc)}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            onPress={() => onOpenCustomLog(null)}
            style={[styles.chipBtn, { backgroundColor: colors.subTileBg }]}
          >
            <Text style={[styles.chipText, { color: colors.text }]}>+ Custom Time</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onToggleRestToday}
            style={[styles.chipBtn, { backgroundColor: isTodayRest ? colors.primary : colors.subTileBg }]}
          >
            <Text style={[styles.chipText, { color: isTodayRest ? '#ffffff' : colors.text }]}>
              {isTodayRest ? 'Rest Day Active' : 'Mark Rest Today'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Today Timeline */}
      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <View style={[styles.rowBetween, { marginBottom: 8 }]}>
          <Text style={[styles.cardHeading, { color: colors.text }]}>Today Log Timeline</Text>
          <Text style={[styles.tinyLabel, { color: colors.muted }]}>Today Only</Text>
        </View>
        {todayLogs.length === 0 ? (
          <Text style={[styles.smallMuted, { color: colors.muted }]}>No entries logged today yet.</Text>
        ) : (
          [...todayLogs].reverse().map((entry: any) => (
            <View key={entry.id} style={[styles.alertRow, { backgroundColor: colors.subTileBg }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.smallText, { color: colors.text }]}>
                  <Text style={{ fontWeight: '700' }}>+{formatHabitValue(habit, entry.amount)}</Text>
                  <Text style={{ color: colors.muted }}> {formatTimeDisplay(entry.time, appData.settings.use24h)} </Text>
                  <Text style={{ color: colors.primary, fontWeight: '600' }}>
                    ({formatRelativeTime(todayKey, entry.time, todayKey)})
                  </Text>
                </Text>
                {entry.note ? <Text style={[styles.tinyLabel, { color: colors.muted }]}>{entry.note}</Text> : null}
              </View>
              <View style={[styles.rowCenter, { gap: 10 }]}>
                <TouchableOpacity onPress={() => onOpenCustomLog(entry)}>
                  <Edit3 size={13} color={colors.muted} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => onDeleteEntry(entry.id)}>
                  <Trash2 size={13} color="#f43f5e" />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </View>

      {/* 14-Day SVG Bar Chart */}
      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <Text style={[styles.cardHeading, { color: colors.text, marginBottom: 8 }]}>Last 14 Days</Text>
        <Svg width="100%" height={120} viewBox="0 0 280 120">
          {habit.trackingType !== 'checkmark' && (
            <Line
              x1={0}
              x2={280}
              y1={100 - ((Number(habit.targetValue) || 1) / maxVal) * 90}
              y2={100 - ((Number(habit.targetValue) || 1) / maxVal) * 90}
              stroke={colors.primary}
              strokeDasharray="4 4"
              strokeWidth={1.2}
            />
          )}
          {last14.map((d, i) => {
            const barH = Math.max(4, (d.value / maxVal) * 90);
            const x = i * 20 + 4;
            return (
              <Rect
                key={i}
                x={x}
                y={100 - barH}
                width={12}
                height={barH}
                rx={4}
                fill={d.done ? colors.primary : isDark ? '#27493f' : '#cbd5e1'}
              />
            );
          })}
        </Svg>
      </View>

      {/* 28-Day Read-Only Grid */}
      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <View style={[styles.rowBetween, { marginBottom: 8 }]}>
          <Text style={[styles.cardHeading, { color: colors.text }]}>28-Day History</Text>
          <Text style={[styles.tinyLabel, { color: colors.muted }]}>Past days read-only</Text>
        </View>
        <View style={styles.grid7Wrap}>
          {grid28Days.map((cell) => {
            const done = cell.ratio >= 1;
            const partial = !done && cell.ratio > 0;
            return (
              <View
                key={cell.key}
                style={[
                  styles.historyCell,
                  {
                    backgroundColor: done ? colors.primary : colors.subTileBg,
                    borderColor: partial ? colors.primary : 'transparent',
                    borderWidth: partial ? 1.5 : 0,
                  },
                ]}
              >
                <Text style={[styles.tinyBold, { color: done ? '#ffffff' : colors.text }]}>
                  {cell.dayNum}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Sub-Steps & Notes */}
      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <Text style={[styles.cardHeading, { color: colors.text, marginBottom: 8 }]}>Routine Steps & Note</Text>
        {(habit.subSteps || []).map((step: string, idx: number) => {
          const checked = checkedTodaySteps.includes(idx);
          return (
            <TouchableOpacity
              key={idx}
              onPress={() => onToggleSubStep(idx)}
              style={[styles.alertRow, { backgroundColor: colors.subTileBg }]}
            >
              <Text
                style={[
                  styles.smallText,
                  { color: colors.text, flex: 1 },
                  checked && { textDecorationLine: 'line-through', opacity: 0.6 },
                ]}
              >
                {step}
              </Text>
              <View
                style={[
                  styles.stepCheck,
                  {
                    backgroundColor: checked ? colors.primary : 'transparent',
                    borderColor: checked ? colors.primary : colors.borderSubtle,
                  },
                ]}
              >
                {checked && <Check size={12} color="#ffffff" strokeWidth={3} />}
              </View>
            </TouchableOpacity>
          );
        })}

        <View style={[styles.rowGap8, { marginTop: 8 }]}>
          <TextInput
            value={newStepText}
            onChangeText={setNewStepText}
            placeholder="Add routine step..."
            placeholderTextColor={colors.muted}
            style={[styles.inputBox, { flex: 1, backgroundColor: colors.subTileBg, color: colors.text }]}
          />
          <TouchableOpacity
            onPress={() => {
              if (!newStepText.trim()) return;
              onAddSubStep(newStepText);
              setNewStepText('');
            }}
            style={[styles.primaryBtnSmall, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.primaryBtnText}>Add</Text>
          </TouchableOpacity>
        </View>

        <TextInput
          multiline
          numberOfLines={3}
          value={habit.notes || ''}
          onChangeText={onUpdateNotes}
          placeholder="Habit note..."
          placeholderTextColor={colors.muted}
          style={[
            styles.inputBox,
            { backgroundColor: colors.subTileBg, color: colors.text, marginTop: 8, minHeight: 60, textAlignVertical: 'top' },
          ]}
        />
      </View>
    </View>
  );
}
