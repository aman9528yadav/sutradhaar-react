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
export function SettingsScreen({
  appData,
  accent,
  colors,
  isDark,
  onUpdateSettings,
  onOpenJournal,
  onOpenPacks,
  onResetAll,
}: any) {
  return (
    <View style={styles.sectionGap}>
      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <Text style={[styles.cardHeading, { color: colors.text, marginBottom: 10 }]}>Theme Palette</Text>
        <View style={[styles.rowBetween, { gap: 6 }]}>
          {THEME_ORDER.map((id) => {
            const t = THEMES[id];
            const active = accent.id === id;
            return (
              <TouchableOpacity
                key={id}
                onPress={() => onUpdateSettings({ themeId: id })}
                style={[
                  styles.themeTile,
                  {
                    backgroundColor: colors.subTileBg,
                    borderColor: active ? colors.text : 'transparent',
                    borderWidth: active ? 1.5 : 0,
                  },
                ]}
              >
                <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: t.primary, marginBottom: 4 }} />
                <Text style={[styles.tinyLabel, { color: colors.text }]}>{t.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <Text style={[styles.cardHeading, { color: colors.text, marginBottom: 8 }]}>Preferences</Text>
        {[
          { key: 'notificationsEnabled', label: 'Notifications & Alarms' },
          { key: 'soundEnabled', label: 'Sound Effects' },
          { key: 'hapticsEnabled', label: 'Haptic Vibration' },
          { key: 'use24h', label: '24-Hour Time Format' },
        ].map((item) => {
          const enabled = Boolean(appData.settings[item.key]);
          return (
            <View key={item.key} style={[styles.rowBetween, { paddingVertical: 8 }]}>
              <Text style={[styles.smallText, { color: colors.text }]}>{item.label}</Text>
              <TouchableOpacity
                onPress={() => onUpdateSettings({ [item.key]: !enabled })}
                style={[
                  styles.toggleTrack,
                  {
                    backgroundColor: enabled ? colors.primary : isDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.15)',
                    alignItems: enabled ? 'flex-end' : 'flex-start',
                  },
                ]}
              >
                <View style={styles.toggleThumb} />
              </TouchableOpacity>
            </View>
          );
        })}
      </View>

      <View style={[styles.card, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
        <Text style={[styles.cardHeading, { color: colors.text, marginBottom: 8 }]}>Tools</Text>
        <View style={styles.grid2}>
          <TouchableOpacity
            onPress={onOpenPacks}
            style={[styles.secondaryBtn, { backgroundColor: colors.subTileBg, flexDirection: 'row', gap: 6, justifyContent: 'center' }]}
          >
            <Layers size={14} color={colors.primary} />
            <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Routine Packs</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onOpenJournal}
            style={[styles.secondaryBtn, { backgroundColor: colors.subTileBg, flexDirection: 'row', gap: 6, justifyContent: 'center' }]}
          >
            <BookOpen size={14} color={colors.primary} />
            <Text style={[styles.secondaryBtnText, { color: colors.text }]}>Daily Journal</Text>
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity
        onPress={() =>
          Alert.alert('Reset Data', 'Clear all habits, logs, and settings?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Reset', style: 'destructive', onPress: onResetAll },
          ])
        }
        style={[styles.card, { backgroundColor: 'rgba(244,63,94,0.15)', borderColor: 'transparent', alignItems: 'center' }]}
      >
        <Text style={{ color: '#f43f5e', fontWeight: '700', fontSize: 12 }}>Reset Habit Hub Data</Text>
      </TouchableOpacity>
    </View>
  );
}
