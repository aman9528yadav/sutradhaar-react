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
export function AllHabitsScreen({
  appData,
  todayKey,
  colors,
  onOpenCreateHabit,
  onOpenHabitDetails,
  onEditHabit,
  onDuplicateHabit,
  onToggleStatus,
  onDeleteHabit,
}: any) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');

  const filtered = useMemo(() => {
    return appData.habits.filter((h: any) => {
      const matchesStatus = statusFilter === 'all' ? true : h.status === statusFilter;
      const matchesQuery =
        !query.trim() ||
        h.title.toLowerCase().includes(query.toLowerCase()) ||
        h.category.toLowerCase().includes(query.toLowerCase());
      return matchesStatus && matchesQuery;
    });
  }, [appData.habits, query, statusFilter]);

  return (
    <View style={styles.sectionGap}>
      <View style={styles.rowBetween}>
        <Text style={[styles.h2, { color: colors.text }]}>All Habits ({appData.habits.length})</Text>
        <TouchableOpacity
          onPress={onOpenCreateHabit}
          style={[styles.primaryBtnSmall, { backgroundColor: colors.primary }]}
        >
          <Plus size={14} color="#ffffff" />
          <Text style={styles.primaryBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.searchBox, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <Search size={14} color={colors.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search habits or category..."
          placeholderTextColor={colors.muted}
          style={[styles.searchInput, { color: colors.text }]}
        />
      </View>

      <View style={[styles.rowCenter, { gap: 6 }]}>
        {['active', 'paused', 'archived', 'all'].map((st) => (
          <TouchableOpacity
            key={st}
            onPress={() => setStatusFilter(st)}
            style={[
              styles.filterPill,
              { backgroundColor: statusFilter === st ? colors.primary : colors.subTileBg },
            ]}
          >
            <Text style={[styles.filterPillText, { color: statusFilter === st ? '#ffffff' : colors.text }]}>
              {st.charAt(0).toUpperCase() + st.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {filtered.length === 0 ? (
        <View style={[styles.card, { alignItems: 'center', paddingVertical: 24, backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
          <Text style={[styles.smallMuted, { color: colors.muted, marginBottom: 10 }]}>
            No habits match your current filter.
          </Text>
          <View style={styles.rowGap8}>
            <TouchableOpacity
              onPress={() => {
                setQuery('');
                setStatusFilter('active');
              }}
              style={[styles.secondaryBtn, { backgroundColor: colors.subTileBg }]}
            >
              <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Reset Filter</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onOpenCreateHabit}
              style={[styles.primaryBtnSmall, { backgroundColor: colors.primary }]}
            >
              <Text style={styles.primaryBtnText}>New Habit</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        filtered.map((h: any) => {
          const { currentStreak } = computeHabitStreak(h, appData.logs, appData.restDays, todayKey);
          return (
            <View
              key={h.id}
              style={[styles.card, styles.rowBetween, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}
            >
              <TouchableOpacity
                onPress={() => onOpenHabitDetails(h.id)}
                style={[styles.rowCenter, { flex: 1, marginRight: 6 }]}
              >
                <View style={[styles.iconBox, { backgroundColor: colors.subTileBg }]}>
                  <HabitIcon iconKey={h.icon} size={17} color={colors.text} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.habitTitle, { color: colors.text }]} numberOfLines={1}>
                    {h.title}
                  </Text>
                  <Text style={[styles.smallMuted, { color: colors.muted }]}>
                    {h.category} •{' '}
                    {h.trackingType === 'checkmark'
                      ? 'Checkmark'
                      : `${formatHabitValue(h, h.targetValue)}/day`}
                    {currentStreak > 0 ? ` • ${currentStreak}d` : ''}
                  </Text>
                </View>
              </TouchableOpacity>

              <View style={[styles.rowCenter, { gap: 4 }]}>
                <TouchableOpacity onPress={() => onEditHabit(h)} style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}>
                  <Edit3 size={13} color={colors.text} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => onDuplicateHabit(h)} style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}>
                  <Copy size={13} color={colors.text} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => onToggleStatus(h.id, h.status === 'active' ? 'paused' : 'active')}
                  style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}
                >
                  {h.status === 'active' ? <Pause size={13} color={colors.text} /> : <Play size={13} color={colors.text} />}
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => onToggleStatus(h.id, 'archived')}
                  style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}
                >
                  <Archive size={13} color={colors.text} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => onDeleteHabit(h.id)}
                  style={[styles.miniIconBtn, { backgroundColor: colors.subTileBg }]}
                >
                  <Trash2 size={13} color="#f43f5e" />
                </TouchableOpacity>
              </View>
            </View>
          );
        })
      )}
    </View>
  );
}
