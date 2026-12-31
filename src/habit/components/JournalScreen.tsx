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
export function JournalScreen({ appData, todayKey, colors, onSaveJournal }: any) {
  const existing = appData.journals?.[todayKey] || {};
  const [mood, setMood] = useState(existing.mood || 'Focused');
  const [reflection, setReflection] = useState(existing.reflection || '');

  return (
    <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
      <View style={[styles.rowBetween, { marginBottom: 12 }]}>
        <Text style={[styles.h2, { color: colors.text }]}>Today Journal</Text>
        <Text style={[styles.smallMuted, { color: colors.muted }]}>{todayKey}</Text>
      </View>

      <View style={[styles.rowWrap, { gap: 6, marginBottom: 12 }]}>
        {['Focused', 'Energized', 'Calm', 'Tired'].map((m) => (
          <TouchableOpacity
            key={m}
            onPress={() => setMood(m)}
            style={[styles.filterPill, { backgroundColor: mood === m ? colors.primary : colors.subTileBg }]}
          >
            <Text style={[styles.filterPillText, { color: mood === m ? '#ffffff' : colors.text }]}>{m}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TextInput
        multiline
        numberOfLines={6}
        value={reflection}
        onChangeText={setReflection}
        placeholder="How did today go? (Today only)"
        placeholderTextColor={colors.muted}
        style={[
          styles.inputBox,
          { backgroundColor: colors.subTileBg, color: colors.text, minHeight: 120, textAlignVertical: 'top', marginBottom: 12 },
        ]}
      />

      <TouchableOpacity
        onPress={() => onSaveJournal(mood, reflection)}
        style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
      >
        <Text style={styles.primaryBtnText}>Save Today Entry</Text>
      </TouchableOpacity>
    </View>
  );
}
