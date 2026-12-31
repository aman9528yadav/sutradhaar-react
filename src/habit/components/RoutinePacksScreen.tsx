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
export function RoutinePacksScreen({ colors, onApplyPack }: any) {
  return (
    <View style={styles.sectionGap}>
      <View style={[styles.rowCenter, { gap: 8 }]}>
        <Sparkles size={16} color={colors.primary} />
        <Text style={[styles.h2, { color: colors.text }]}>Routine Packs</Text>
      </View>
      {ROUTINE_PACKS.map((pack) => (
        <View key={pack.id} style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.habitTitle, { color: colors.text }]}>{pack.title}</Text>
              <Text style={[styles.smallMuted, { color: colors.muted }]}>{pack.subtitle}</Text>
            </View>
            <TouchableOpacity
              onPress={() => onApplyPack(pack)}
              style={[styles.primaryBtnSmall, { backgroundColor: colors.primary }]}
            >
              <Text style={styles.primaryBtnText}>Use Pack</Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.rowWrap, { gap: 6, marginTop: 10 }]}>
            {pack.habits.map((h, i) => (
              <Text key={i} style={[styles.tagPill, { backgroundColor: colors.subTileBg, color: colors.text }]}>
                {h.title} ({h.trackingType === 'checkmark' ? 'Done' : `${h.targetValue} ${h.unit}`})
              </Text>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}
