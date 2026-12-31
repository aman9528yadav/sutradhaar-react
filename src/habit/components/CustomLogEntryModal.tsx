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
export function CustomLogEntryModal({ habit, todayKey, editingEntry, colors, onClose, onSubmit }: any) {
  const [amount, setAmount] = useState(
    editingEntry ? String(editingEntry.amount) : String(habit.quickIncrements?.[0] || 1)
  );
  const [time24, setTime24] = useState(editingEntry ? editingEntry.time : getCurrentTime24());
  const [note, setNote] = useState(editingEntry ? editingEntry.note || '' : '');

  const setRelativeTodayTime = (minsAgo: number) => {
    const dt = new Date(Date.now() - minsAgo * 60000);
    setTime24(toDateKey(dt) === todayKey ? getCurrentTime24(dt) : '00:00');
  };

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={[styles.dialogCard, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder, alignItems: 'stretch' }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardHeading, { color: colors.text }]}>
              {editingEntry ? 'Edit Entry' : `Log ${habit.title}`}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <X size={16} color={colors.muted} />
            </TouchableOpacity>
          </View>

          <View>
            <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Amount ({habit.unit})</Text>
            <TextInput
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
              style={[styles.inputBox, { backgroundColor: colors.subTileBg, color: colors.text }]}
            />
          </View>

          <View>
            <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Time (Today Only, HH:MM)</Text>
            <TextInput
              value={time24}
              onChangeText={setTime24}
              placeholder="14:30"
              placeholderTextColor={colors.muted}
              style={[styles.inputBox, { backgroundColor: colors.subTileBg, color: colors.text }]}
            />
          </View>

          <View style={[styles.rowGap8, { justifyContent: 'space-between' }]}>
            {[
              { label: 'Now', mins: 0 },
              { label: '15m ago', mins: 15 },
              { label: '30m ago', mins: 30 },
              { label: '1h ago', mins: 60 },
            ].map((p) => (
              <TouchableOpacity
                key={p.label}
                onPress={() => setRelativeTodayTime(p.mins)}
                style={[styles.segBtn, { flex: 1, backgroundColor: colors.subTileBg }]}
              >
                <Text style={[styles.tinyBold, { color: colors.text }]}>{p.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View>
            <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Note</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Optional note..."
              placeholderTextColor={colors.muted}
              style={[styles.inputBox, { backgroundColor: colors.subTileBg, color: colors.text }]}
            />
          </View>

          <TouchableOpacity
            onPress={() => {
              const num = Number(amount);
              if (Number.isNaN(num) || num <= 0) return;
              onSubmit({ amount: num, time24: time24 || getCurrentTime24(), note });
            }}
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.primaryBtnText}>{editingEntry ? 'Update Log' : 'Save Log'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
