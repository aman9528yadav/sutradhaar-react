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
export function InsightsScreen({ appData, todayKey, colors, onOpenHabitDetails }: any) {
  const [rangeDays, setRangeDays] = useState(14);

  const trendData = useMemo(() => {
    return Array.from({ length: rangeDays }, (_, idx) => {
      const k = addDaysToKey(todayKey, idx - (rangeDays - 1));
      const due = appData.habits.filter((h: any) => h.status === 'active' && isHabitScheduledOnDate(h, k));
      const avgRatio = due.length
        ? due.reduce((sum: number, h: any) => sum + getHabitDayCompletionRatio(h, appData.logs, k), 0) / due.length
        : 0;
      return { label: k.slice(5), pct: Math.round(avgRatio * 100) };
    });
  }, [appData.habits, appData.logs, todayKey, rangeDays]);

  const avgCompletion = useMemo(() => {
    if (!trendData.length) return 0;
    return Math.round(trendData.reduce((s, d) => s + d.pct, 0) / trendData.length);
  }, [trendData]);

  const svgW = 300;
  const svgH = 110;
  const points = trendData.map((d, i) => {
    const x = trendData.length > 1 ? (i / (trendData.length - 1)) * svgW : svgW / 2;
    const y = svgH - (d.pct / 100) * (svgH - 16) - 8;
    return { x, y };
  });
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${svgW} ${svgH} L 0 ${svgH} Z`;

  const weekdayStats = useMemo(() => {
    const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const buckets = names.map((name) => ({ name, sum: 0, count: 0 }));
    for (let offset = -27; offset <= 0; offset += 1) {
      const k = addDaysToKey(todayKey, offset);
      const dow = parseDateKey(k).getDay();
      const due = appData.habits.filter((h: any) => h.status === 'active' && isHabitScheduledOnDate(h, k));
      if (due.length > 0) {
        const dayAvg =
          due.reduce((s: number, h: any) => s + getHabitDayCompletionRatio(h, appData.logs, k), 0) / due.length;
        buckets[dow].sum += dayAvg * 100;
        buckets[dow].count += 1;
      }
    }
    return buckets.map((b) => ({ day: b.name, pct: b.count ? Math.round(b.sum / b.count) : 0 }));
  }, [appData.habits, appData.logs, todayKey]);

  const habitRankings = useMemo(() => {
    const active = appData.habits.filter((h: any) => h.status === 'active');
    return active
      .map((h: any) => {
        let totalRatio = 0;
        let daysCount = 0;
        for (let offset = -13; offset <= 0; offset += 1) {
          const k = addDaysToKey(todayKey, offset);
          if (isHabitScheduledOnDate(h, k)) {
            totalRatio += getHabitDayCompletionRatio(h, appData.logs, k);
            daysCount += 1;
          }
        }
        return { habit: h, rate: daysCount ? Math.round((totalRatio / daysCount) * 100) : 0 };
      })
      .sort((a: any, b: any) => b.rate - a.rate);
  }, [appData.habits, appData.logs, todayKey]);

  const bestHabit = habitRankings[0] || null;
  const focusHabit = habitRankings.length > 1 ? habitRankings[habitRankings.length - 1] : null;

  return (
    <View style={styles.sectionGap}>
      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <View style={[styles.rowBetween, { marginBottom: 8 }]}>
          <View>
            <Text style={[styles.tinyLabel, { color: colors.muted }]}>Consistency Rate</Text>
            <Text style={[styles.bigStat, { color: colors.primary }]}>{avgCompletion}%</Text>
          </View>
          <View style={[styles.rowCenter, { gap: 4 }]}>
            {[7, 14, 30].map((d) => (
              <TouchableOpacity
                key={d}
                onPress={() => setRangeDays(d)}
                style={[styles.filterPill, { backgroundColor: rangeDays === d ? colors.primary : colors.subTileBg }]}
              >
                <Text style={[styles.filterPillText, { color: rangeDays === d ? '#ffffff' : colors.text }]}>
                  {d}D
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <Svg width="100%" height={120} viewBox={`0 0 ${svgW} ${svgH}`}>
          <Path d={areaPath} fill={colors.primary} opacity={0.22} />
          <Path d={linePath} fill="none" stroke={colors.primary} strokeWidth={2.5} />
        </Svg>
      </View>

      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <Text style={[styles.cardHeading, { color: colors.text, marginBottom: 12 }]}>
          Weekday Consistency (28d)
        </Text>
        <View style={styles.weekdayBarsRow}>
          {weekdayStats.map((w) => (
            <View key={w.day} style={styles.weekdayBarCol}>
              <Text style={[styles.tinyBold, { color: colors.text }]}>{w.pct}%</Text>
              <View
                style={{
                  width: '100%',
                  height: Math.max(10, w.pct * 0.6),
                  borderTopLeftRadius: 6,
                  borderTopRightRadius: 6,
                  backgroundColor: w.pct >= 75 ? colors.primary : colors.subTileBg,
                  marginVertical: 4,
                }}
              />
              <Text style={[styles.tinyLabel, { color: colors.muted }]}>{w.day}</Text>
            </View>
          ))}
        </View>
      </View>

      {(bestHabit || focusHabit) && (
        <View style={styles.grid2}>
          {bestHabit && (
            <TouchableOpacity
              onPress={() => onOpenHabitDetails(bestHabit.habit.id)}
              style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
            >
              <View style={[styles.rowCenter, { gap: 4 }]}>
                <TrendingUp size={11} color={colors.primary} />
                <Text style={[styles.tinyBold, { color: colors.muted }]}>TOP HABIT</Text>
              </View>
              <Text style={[styles.smallBold, { color: colors.text, marginTop: 4 }]} numberOfLines={1}>
                {bestHabit.habit.title}
              </Text>
              <Text style={[styles.kpiVal, { color: colors.primary, marginTop: 2 }]}>{bestHabit.rate}%</Text>
            </TouchableOpacity>
          )}
          {focusHabit && (
            <TouchableOpacity
              onPress={() => onOpenHabitDetails(focusHabit.habit.id)}
              style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
            >
              <Text style={[styles.tinyBold, { color: colors.muted }]}>NEEDS FOCUS</Text>
              <Text style={[styles.smallBold, { color: colors.text, marginTop: 4 }]} numberOfLines={1}>
                {focusHabit.habit.title}
              </Text>
              <Text style={[styles.kpiVal, { color: colors.text, marginTop: 2 }]}>{focusHabit.rate}%</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}
