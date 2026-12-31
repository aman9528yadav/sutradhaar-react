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
export function LiveHabitTimerModal({ habit, colors, onClose }: any) {
  const targetSeconds = Math.max(60, Math.round((Number(habit.targetValue) || 10) * 60));
  const [elapsedSec, setElapsedSec] = useState(0);
  const [running, setRunning] = useState(true);
  const [countdownMode, setCountdownMode] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setElapsedSec((prev) => prev + 1), 1000);
    return () => clearInterval(id);
  }, [running]);

  const displaySec = countdownMode ? Math.max(0, targetSeconds - elapsedSec) : elapsedSec;

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={[styles.dialogCard, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
          <View style={[styles.rowBetween, { width: '100%' }]}>
            <Text style={[styles.cardHeading, { color: colors.text }]} numberOfLines={1}>
              {habit.title}
            </Text>
            <TouchableOpacity onPress={() => onClose(elapsedSec)}>
              <X size={16} color={colors.muted} />
            </TouchableOpacity>
          </View>

          <View style={[styles.grid2, { width: '100%' }]}>
            <TouchableOpacity
              onPress={() => setCountdownMode(false)}
              style={[styles.segBtn, { flex: 1, backgroundColor: !countdownMode ? colors.primary : colors.subTileBg }]}
            >
              <Text style={[styles.segText, { color: !countdownMode ? '#ffffff' : colors.text }]}>Stopwatch</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setCountdownMode(true)}
              style={[styles.segBtn, { flex: 1, backgroundColor: countdownMode ? colors.primary : colors.subTileBg }]}
            >
              <Text style={[styles.segText, { color: countdownMode ? '#ffffff' : colors.text }]}>
                Countdown ({Math.round(targetSeconds / 60)}m)
              </Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.timerDisplay, { backgroundColor: colors.subTileBg }]}>
            <Text style={[styles.timerClock, { color: colors.text }]}>{formatTimerClock(displaySec)}</Text>
            <Text style={[styles.smallMuted, { color: colors.muted }]}>
              Elapsed: {formatSecondsCompact(elapsedSec)}
            </Text>
          </View>

          <View style={styles.rowGap8}>
            <TouchableOpacity
              onPress={() => setRunning((r) => !r)}
              style={[styles.secondaryBtn, { backgroundColor: colors.subTileBg, flexDirection: 'row', gap: 6 }]}
            >
              {running ? <Pause size={14} color={colors.text} /> : <Play size={14} color={colors.text} />}
              <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
                {running ? 'Pause' : 'Resume'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setRunning(false);
                setElapsedSec(0);
              }}
              style={[styles.secondaryBtn, { backgroundColor: colors.subTileBg, paddingHorizontal: 14 }]}
            >
              <RotateCcw size={15} color={colors.text} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => onClose(elapsedSec)}
            style={[styles.primaryBtn, { width: '100%', backgroundColor: colors.primary }]}
          >
            <Text style={styles.primaryBtnText}>Save {formatSecondsCompact(elapsedSec)}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Styles
