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
export function HabitFormModal({ editingHabit, todayKey, colors, onClose, onSave }: any) {
  const [title, setTitle] = useState(editingHabit?.title || '');
  const [category, setCategory] = useState(editingHabit?.category || 'Health');
  const [routine, setRoutine] = useState(editingHabit?.routine || 'morning');
  const [icon, setIcon] = useState(editingHabit?.icon || 'droplets');
  const [trackingType, setTrackingType] = useState(editingHabit?.trackingType || 'counter');
  const [targetValue, setTargetValue] = useState(String(editingHabit?.targetValue || 10));
  const [unit, setUnit] = useState(editingHabit?.unit || 'glasses');
  const [quickText, setQuickText] = useState((editingHabit?.quickIncrements || [1, 2]).join(', '));
  const [scheduleType, setScheduleType] = useState(editingHabit?.scheduleType || 'daily');
  const [weekdays, setWeekdays] = useState<number[]>(editingHabit?.weekdays || [0, 1, 2, 3, 4, 5, 6]);
  const [intervalDays, setIntervalDays] = useState(String(editingHabit?.intervalDays || 2));
  const [reminderMode, setReminderMode] = useState(editingHabit?.reminderMode || 'off');
  const [reminderTimes, setReminderTimes] = useState<string[]>(
    editingHabit?.reminderMode && editingHabit.reminderMode !== 'off'
      ? editingHabit?.reminderTimes?.length ? editingHabit.reminderTimes : ['08:00']
      : []
  );
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleTrackingChange = (nextType: string) => {
    setTrackingType(nextType);
    if (nextType === 'timer') {
      setTargetValue('10');
      setUnit('mins');
      setQuickText('5, 10');
    } else if (nextType === 'counter') {
      setTargetValue('10');
      setUnit('glasses');
      setQuickText('1, 2');
    } else {
      setTargetValue('1');
      setUnit('done');
      setQuickText('1');
    }
  };

  const handleSubmit = () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setErrorMsg('Please enter a habit name.');
      return;
    }
    const parsedTarget = trackingType === 'checkmark' ? 1 : Math.max(0.1, Number(targetValue) || 1);
    const parsedQuick = quickText
      .split(',')
      .map((s: string) => Number(s.trim()))
      .filter((n: number) => !Number.isNaN(n) && n > 0);

    onSave({
      title: cleanTitle,
      category,
      routine,
      icon,
      trackingType,
      targetValue: parsedTarget,
      unit: trackingType === 'checkmark' ? 'done' : unit.trim() || 'units',
      quickIncrements: parsedQuick.length ? parsedQuick : [1],
      scheduleType,
      weekdays: weekdays.length ? weekdays : [0, 1, 2, 3, 4, 5, 6],
      intervalDays: Math.max(1, Number(intervalDays) || 2),
      startDate: editingHabit?.startDate || todayKey,
      reminderMode,
      reminderTimes: reminderMode === 'off' ? [] : reminderTimes.filter(Boolean),
    });
  };

  return (
    <Modal visible transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={[styles.formSheet, { backgroundColor: colors.cardBg, borderColor: colors.cardBorder }]}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            <View style={styles.rowBetween}>
              <Text style={[styles.h2, { color: colors.text }]}>
                {editingHabit ? 'Edit Habit' : 'New Habit'}
              </Text>
              <TouchableOpacity onPress={onClose}>
                <X size={18} color={colors.muted} />
              </TouchableOpacity>
            </View>

            {errorMsg ? <Text style={{ color: '#f43f5e', fontSize: 12, fontWeight: '600' }}>{errorMsg}</Text> : null}

            <View>
              <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Habit Name</Text>
              <View style={styles.rowGap8}>
                <TouchableOpacity
                  onPress={() => setShowIconPicker((p) => !p)}
                  style={[styles.iconBox, { backgroundColor: colors.primary }]}
                >
                  <HabitIcon iconKey={icon} size={18} color="#ffffff" />
                </TouchableOpacity>
                <TextInput
                  value={title}
                  onChangeText={(t) => {
                    setTitle(t);
                    setErrorMsg('');
                  }}
                  placeholder="e.g., Drink Water, 10-Min Yoga"
                  placeholderTextColor={colors.muted}
                  style={[styles.inputBox, { flex: 1, backgroundColor: colors.subTileBg, color: colors.text }]}
                />
              </View>
            </View>

            {showIconPicker && (
              <View style={[styles.pickerGrid, { backgroundColor: colors.subTileBg }]}>
                {Object.keys(ICON_MAP).map((k) => {
                  const selected = icon === k;
                  return (
                    <TouchableOpacity
                      key={k}
                      onPress={() => {
                        setIcon(k);
                        setShowIconPicker(false);
                      }}
                      style={[
                        styles.pickerCell,
                        { backgroundColor: selected ? colors.primary : colors.cardBg },
                      ]}
                    >
                      <HabitIcon iconKey={k} size={16} color={selected ? '#ffffff' : colors.text} />
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <View>
              <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Tracking Type</Text>
              <View style={styles.grid3}>
                {[
                  { id: 'counter', label: 'Counter' },
                  { id: 'timer', label: 'Timer' },
                  { id: 'checkmark', label: 'Checkmark' },
                ].map((m) => (
                  <TouchableOpacity
                    key={m.id}
                    onPress={() => handleTrackingChange(m.id)}
                    style={[styles.segBtn, { backgroundColor: trackingType === m.id ? colors.primary : colors.subTileBg }]}
                  >
                    <Text style={[styles.segText, { color: trackingType === m.id ? '#ffffff' : colors.text }]}>
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {trackingType !== 'checkmark' && (
              <>
                <View style={styles.grid2}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Daily Target</Text>
                    <TextInput
                      keyboardType="decimal-pad"
                      value={targetValue}
                      onChangeText={setTargetValue}
                      style={[styles.inputBox, { backgroundColor: colors.subTileBg, color: colors.text }]}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Unit</Text>
                    <TextInput
                      value={unit}
                      onChangeText={setUnit}
                      placeholder="glasses, mins"
                      placeholderTextColor={colors.muted}
                      style={[styles.inputBox, { backgroundColor: colors.subTileBg, color: colors.text }]}
                    />
                  </View>
                </View>

                <View>
                  <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>
                    Quick Chips (comma separated)
                  </Text>
                  <TextInput
                    value={quickText}
                    onChangeText={setQuickText}
                    placeholder="1, 2"
                    placeholderTextColor={colors.muted}
                    style={[styles.inputBox, { backgroundColor: colors.subTileBg, color: colors.text }]}
                  />
                </View>
              </>
            )}

            <View>
              <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {CATEGORIES.map((c) => (
                  <TouchableOpacity
                    key={c}
                    onPress={() => setCategory(c)}
                    style={[styles.filterPill, { backgroundColor: category === c ? colors.primary : colors.subTileBg }]}
                  >
                    <Text style={[styles.filterPillText, { color: category === c ? '#ffffff' : colors.text }]}>{c}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View>
              <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Time of Day</Text>
              <View style={[styles.rowWrap, { gap: 6 }]}>
                {['morning', 'afternoon', 'evening', 'anytime'].map((r) => (
                  <TouchableOpacity
                    key={r}
                    onPress={() => setRoutine(r)}
                    style={[styles.filterPill, { backgroundColor: routine === r ? colors.primary : colors.subTileBg }]}
                  >
                    <Text style={[styles.filterPillText, { color: routine === r ? '#ffffff' : colors.text }]}>
                      {r.charAt(0).toUpperCase() + r.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View>
              <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Schedule</Text>
              <View style={styles.grid3}>
                {[
                  { id: 'daily', label: 'Every Day' },
                  { id: 'weekdays', label: 'Weekdays' },
                  { id: 'interval', label: 'Every X Days' },
                ].map((s) => (
                  <TouchableOpacity
                    key={s.id}
                    onPress={() => setScheduleType(s.id)}
                    style={[styles.segBtn, { backgroundColor: scheduleType === s.id ? colors.primary : colors.subTileBg }]}
                  >
                    <Text style={[styles.segText, { color: scheduleType === s.id ? '#ffffff' : colors.text }]}>
                      {s.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {scheduleType === 'weekdays' && (
                <View style={[styles.grid7, { marginTop: 8 }]}>
                  {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((lbl, idx) => {
                    const active = weekdays.includes(idx);
                    return (
                      <TouchableOpacity
                        key={idx}
                        onPress={() =>
                          setWeekdays((prev) =>
                            prev.includes(idx) ? prev.filter((d) => d !== idx) : [...prev, idx]
                          )
                        }
                        style={[styles.segBtn, { flex: 1, backgroundColor: active ? colors.primary : colors.subTileBg }]}
                      >
                        <Text style={[styles.segText, { color: active ? '#ffffff' : colors.text }]}>{lbl}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              {scheduleType === 'interval' && (
                <View style={[styles.rowCenter, { gap: 8, marginTop: 8 }]}>
                  <Text style={[styles.smallMuted, { color: colors.muted }]}>Repeat every</Text>
                  <TextInput
                    keyboardType="number-pad"
                    value={intervalDays}
                    onChangeText={setIntervalDays}
                    style={[styles.inputBox, { width: 56, textAlign: 'center', backgroundColor: colors.subTileBg, color: colors.text }]}
                  />
                  <Text style={[styles.smallMuted, { color: colors.muted }]}>days</Text>
                </View>
              )}
            </View>

            <View>
              <Text style={[styles.tinyBold, { color: colors.muted, marginBottom: 4 }]}>Alert Mode</Text>
              <View style={styles.grid3}>
                {[
                  { id: 'notification', label: 'Notification' },
                  { id: 'alarm', label: 'Alarm' },
                  { id: 'off', label: 'Off' },
                ].map((rm) => (
                  <TouchableOpacity
                    key={rm.id}
                    onPress={() => {
                      setReminderMode(rm.id);
                      if (rm.id === 'off') setReminderTimes([]);
                      else if (reminderTimes.length === 0) setReminderTimes(['08:00']);
                    }}
                    style={[styles.segBtn, { backgroundColor: reminderMode === rm.id ? colors.primary : colors.subTileBg }]}
                  >
                    <Text style={[styles.segText, { color: reminderMode === rm.id ? '#ffffff' : colors.text }]}>
                      {rm.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {reminderMode !== 'off' && (
                <View style={{ marginTop: 8, gap: 6 }}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.tinyLabel, { color: colors.muted }]}>Alert Times (HH:MM)</Text>
                    {reminderTimes.length < 4 && (
                      <TouchableOpacity onPress={() => setReminderTimes((prev) => [...prev, '13:00'])}>
                        <Text style={[styles.tinyBold, { color: colors.primary }]}>+ Add Time</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  <View style={[styles.rowWrap, { gap: 6 }]}>
                    {reminderTimes.map((rt, idx) => (
                      <View key={idx} style={[styles.rowCenter, { gap: 4 }]}>
                        <TextInput
                          value={rt}
                          onChangeText={(val) =>
                            setReminderTimes((prev) => prev.map((t, i) => (i === idx ? val : t)))
                          }
                          placeholder="08:00"
                          placeholderTextColor={colors.muted}
                          style={[styles.inputBox, { width: 78, textAlign: 'center', backgroundColor: colors.subTileBg, color: colors.text }]}
                        />
                        {reminderTimes.length > 1 && (
                          <TouchableOpacity onPress={() => setReminderTimes((prev) => prev.filter((_, i) => i !== idx))}>
                            <X size={13} color="#f43f5e" />
                          </TouchableOpacity>
                        )}
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>

            <TouchableOpacity
              onPress={handleSubmit}
              style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: 6 }]}
            >
              <Text style={styles.primaryBtnText}>
                {editingHabit ? 'Save Changes' : 'Create Habit'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
