import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { COLORS, ThemeTokens } from '../utils/theme';
import {
  ChimeTone,
  formatCountdown,
  SavedTimer,
  TimerStage,
  TimerStyle,
} from '../utils/timeFormat';
import { playChimeTone } from '../utils/feedback';
import {
  BookmarkIcon,
  CheckIcon,
  KeypadIcon,
  LayersIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  RepeatIcon,
  ResetIcon,
  SlidersIcon,
  TrashIcon,
} from '../components/Icons';
import { TimerRing } from '../components/TimerRing';
import { BottomSheet } from '../components/BottomSheet';

const PRESETS = [
  { sec: 60, chip: '1m', name: '1 Min Sprint' },
  { sec: 180, chip: '3m', name: 'Tea Steep' },
  { sec: 300, chip: '5m', name: 'Short Break' },
  { sec: 900, chip: '15m', name: 'Quick Review' },
  { sec: 1500, chip: '25m', name: 'Pomodoro' },
  { sec: 3600, chip: '1h', name: 'Deep Session' },
];

interface TimerScreenProps {
  theme: ThemeTokens;
  timerStyle: TimerStyle;
  setTimerStyle: (s: TimerStyle) => void;
  timerLabel: string;
  setTimerLabel: (l: string) => void;
  activeHeading: string;
  baseDurationSec: number;
  stages: TimerStage[];
  stageIndex: number;
  sequenceRounds: number;
  setSequenceRounds: React.Dispatch<React.SetStateAction<number>>;
  remainingMs: number;
  remainingWholeSec: number;
  totalStageMs: number;
  pausedRemainingMs: number;
  timerRunning: boolean;
  timerDoneAlert: boolean;
  setTimerDoneAlert: (v: boolean) => void;
  repeatLoop: boolean;
  setRepeatLoop: React.Dispatch<React.SetStateAction<boolean>>;
  voiceAnnounce: boolean;
  setVoiceAnnounce: React.Dispatch<React.SetStateAction<boolean>>;
  chimeTone: ChimeTone;
  setChimeTone: (t: ChimeTone) => void;
  savedTimers: SavedTimer[];
  onDeleteSavedTimer: (id: string) => void;
  onSaveCurrentTimer: () => void;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onSelectPreset: (sec: number, label?: string) => void;
  onAdjustMinutes: (deltaMin: number) => void;
  onSnoozeFiveMin: () => void;
  onOpenKeypad: () => void;
  onAddStage: (name: string, mins: number) => void;
  onUpdateStageDuration: (id: string, deltaSec: number) => void;
  onRemoveStage: (id: string) => void;
  onJumpToStage: (idx: number) => void;
  onSwitchToSingle: () => void;
  onSwitchToSequence: () => void;
  showToast: (msg: string) => void;
}

export function TimerScreen(props: TimerScreenProps) {
  const { theme } = props;
  const [sheet, setSheet] = useState<'none' | 'options' | 'stages' | 'saved'>('none');
  const [newStageName, setNewStageName] = useState('');
  const [newStageMin, setNewStageMin] = useState('5');

  const isLowTime =
    props.timerRunning &&
    props.remainingWholeSec > 0 &&
    props.remainingWholeSec <= Math.ceil((props.totalStageMs / 1000) * 0.1);

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.scrollContainer}
    >
      <View
        style={[
          styles.heroCard,
          {
            backgroundColor: theme.bgCard,
            borderColor: theme.border,
            shadowColor: theme.darkMode ? '#000' : '#64748B',
          },
        ]}
      >
        <View style={styles.topRow}>
          {props.timerStyle === 'single' ? (
            <TextInput
              value={props.timerLabel}
              onChangeText={props.setTimerLabel}
              placeholder="Timer Name..."
              placeholderTextColor={theme.textSub}
              style={[styles.labelInput, { color: theme.textPrimary }]}
            />
          ) : (
            <TouchableOpacity
              onPress={() => setSheet('stages')}
              style={styles.stagePill}
              activeOpacity={0.8}
            >
              <LayersIcon size={14} color={COLORS.emerald} />
              <Text style={styles.stagePillText}>{props.activeHeading}</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={props.onOpenKeypad}
            style={[
              styles.editBtn,
              { backgroundColor: theme.bgTile, borderColor: theme.borderTile },
            ]}
            activeOpacity={0.75}
          >
            <KeypadIcon size={14} color={theme.accentText} />
            <Text style={[styles.editBtnText, { color: theme.textPrimary }]}>Edit Time</Text>
          </TouchableOpacity>
        </View>

        <TimerRing
          remainingMs={props.remainingMs}
          remainingWholeSec={props.remainingWholeSec}
          totalStageMs={props.totalStageMs}
          timerRunning={props.timerRunning}
          timerDoneAlert={props.timerDoneAlert}
          isLowTime={isLowTime}
          theme={theme}
          onPressDigits={props.onOpenKeypad}
        />

        <View style={styles.adjustRow}>
          <TouchableOpacity
            onPress={() => props.onAdjustMinutes(-1)}
            style={[
              styles.adjustBtn,
              { backgroundColor: theme.bgTile, borderColor: theme.borderTile },
            ]}
            activeOpacity={0.75}
          >
            <Text style={[styles.adjustText, { color: theme.textPrimary }]}>-1 min</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => props.onAdjustMinutes(1)}
            style={[
              styles.adjustBtn,
              { backgroundColor: theme.bgTile, borderColor: theme.borderTile },
            ]}
            activeOpacity={0.75}
          >
            <Text style={[styles.adjustText, { color: theme.textPrimary }]}>+1 min</Text>
          </TouchableOpacity>
        </View>

        {props.timerDoneAlert && (
          <View style={styles.doneBanner}>
            <Text style={styles.doneText}>Timer Finished!</Text>
            <View style={styles.doneActions}>
              <TouchableOpacity
                onPress={() => {
                  props.setTimerDoneAlert(false);
                  props.showToast(`Logged "${props.timerLabel}" to Sutradhaar Habits`);
                }}
                style={styles.logHabitBtn}
              >
                <CheckIcon size={13} color="#FFFFFF" />
                <Text style={styles.doneBtnText}>Log Habit</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={props.onSnoozeFiveMin} style={styles.snoozeBtn}>
                <Text style={styles.doneBtnText}>Snooze +5m</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      <View style={styles.transportRow}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={props.onToggleTimer}
          style={[
            styles.primaryBtn,
            { backgroundColor: props.timerRunning ? COLORS.amberDark : COLORS.emerald },
          ]}
        >
          {props.timerRunning ? (
            <PauseIcon size={20} color="#FFFFFF" />
          ) : (
            <PlayIcon size={20} color="#FFFFFF" />
          )}
          <Text style={styles.primaryBtnText}>
            {props.timerRunning
              ? 'Pause Timer'
              : props.pausedRemainingMs === 0
              ? 'Restart Timer'
              : 'Start Timer'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={props.onResetTimer}
          style={[
            styles.resetBtn,
            { backgroundColor: theme.bgCard, borderColor: theme.border },
          ]}
        >
          <ResetIcon size={16} color={theme.textPrimary} />
          <Text style={[styles.resetBtnText, { color: theme.textPrimary }]}>Reset</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.presetSection}>
        <Text style={[styles.sectionTitle, { color: theme.textSub }]}>QUICK PRESETS</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.presetRow}
        >
          {PRESETS.map((p) => {
            const active = props.timerStyle === 'single' && props.baseDurationSec === p.sec;
            return (
              <TouchableOpacity
                key={p.sec}
                activeOpacity={0.8}
                onPress={() => props.onSelectPreset(p.sec, p.name)}
                style={[
                  styles.presetChip,
                  {
                    backgroundColor: active ? COLORS.emerald : theme.bgCard,
                    borderColor: active ? COLORS.emerald : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.presetText,
                    { color: active ? '#FFFFFF' : theme.textPrimary },
                  ]}
                >
                  {p.chip}
                </Text>
                <Text
                  style={[
                    styles.presetSubText,
                    { color: active ? 'rgba(255,255,255,0.85)' : theme.textSub },
                  ]}
                  numberOfLines={1}
                >
                  {p.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.drawerBar}>
        <TouchableOpacity
          onPress={() => setSheet('options')}
          style={[
            styles.drawerBtn,
            { backgroundColor: theme.bgCard, borderColor: theme.border },
          ]}
          activeOpacity={0.8}
        >
          <SlidersIcon size={14} color={theme.accentText} />
          <Text style={[styles.drawerBtnText, { color: theme.textPrimary }]}>Options</Text>
          {(props.repeatLoop || props.voiceAnnounce) && <View style={styles.activeDot} />}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setSheet('stages')}
          style={[
            styles.drawerBtn,
            { backgroundColor: theme.bgCard, borderColor: theme.border },
          ]}
          activeOpacity={0.8}
        >
          <LayersIcon size={14} color={theme.accentText} />
          <Text style={[styles.drawerBtnText, { color: theme.textPrimary }]}>Stages</Text>
          {props.timerStyle === 'sequence' && <View style={styles.activeDot} />}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setSheet('saved')}
          style={[
            styles.drawerBtn,
            { backgroundColor: theme.bgCard, borderColor: theme.border },
          ]}
          activeOpacity={0.8}
        >
          <BookmarkIcon size={14} color={theme.accentText} />
          <Text style={[styles.drawerBtnText, { color: theme.textPrimary }]}>Saved</Text>
        </TouchableOpacity>
      </View>

      <BottomSheet
        open={sheet === 'options'}
        onClose={() => setSheet('none')}
        title="Timer Options"
        theme={theme}
      >
        <Text style={[styles.sheetLabel, { color: theme.textSub }]}>Timer Mode</Text>
        <View style={styles.grid2}>
          <TouchableOpacity
            onPress={props.onSwitchToSingle}
            style={[
              styles.optionBtn,
              {
                backgroundColor:
                  props.timerStyle === 'single' ? COLORS.emerald : theme.bgTile,
                borderColor:
                  props.timerStyle === 'single' ? COLORS.emerald : theme.borderTile,
              },
            ]}
          >
            <Text
              style={{
                color: props.timerStyle === 'single' ? '#FFFFFF' : theme.textPrimary,
                fontWeight: '700',
                fontSize: 13,
              }}
            >
              Single Countdown
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={props.onSwitchToSequence}
            style={[
              styles.optionBtn,
              {
                backgroundColor:
                  props.timerStyle === 'sequence' ? COLORS.emerald : theme.bgTile,
                borderColor:
                  props.timerStyle === 'sequence' ? COLORS.emerald : theme.borderTile,
              },
            ]}
          >
            <Text
              style={{
                color: props.timerStyle === 'sequence' ? '#FFFFFF' : theme.textPrimary,
                fontWeight: '700',
                fontSize: 13,
              }}
            >
              Multi-Stage Routine
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.grid2}>
          <TouchableOpacity
            onPress={() => props.setRepeatLoop((r) => !r)}
            style={[
              styles.toggleBtn,
              {
                backgroundColor: props.repeatLoop ? COLORS.emerald : theme.bgTile,
                borderColor: props.repeatLoop ? COLORS.emerald : theme.borderTile,
              },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <RepeatIcon
                size={16}
                color={props.repeatLoop ? '#FFFFFF' : theme.textPrimary}
              />
              <Text
                style={{
                  color: props.repeatLoop ? '#FFFFFF' : theme.textPrimary,
                  fontWeight: '700',
                  fontSize: 13,
                }}
              >
                Auto-Repeat Loop
              </Text>
            </View>
            <Text
              style={{
                color: props.repeatLoop ? '#FFFFFF' : theme.textSub,
                fontWeight: '800',
                fontSize: 12,
              }}
            >
              {props.repeatLoop ? 'ON' : 'OFF'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => props.setVoiceAnnounce((v) => !v)}
            style={[
              styles.toggleBtn,
              {
                backgroundColor: props.voiceAnnounce ? COLORS.emerald : theme.bgTile,
                borderColor: props.voiceAnnounce ? COLORS.emerald : theme.borderTile,
              },
            ]}
          >
            <Text
              style={{
                color: props.voiceAnnounce ? '#FFFFFF' : theme.textPrimary,
                fontWeight: '700',
                fontSize: 13,
              }}
            >
              Voice Cues
            </Text>
            <Text
              style={{
                color: props.voiceAnnounce ? '#FFFFFF' : theme.textSub,
                fontWeight: '800',
                fontSize: 12,
              }}
            >
              {props.voiceAnnounce ? 'ON' : 'OFF'}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.sheetLabel, { color: theme.textSub }]}>
          Completion Chime Tone
        </Text>
        <View style={styles.grid3}>
          {(['bell', 'digital', 'marimba'] as ChimeTone[]).map((t) => {
            const active = props.chimeTone === t;
            return (
              <TouchableOpacity
                key={t}
                onPress={() => {
                  props.setChimeTone(t);
                  playChimeTone(false, t);
                }}
                style={[
                  styles.optionBtn,
                  {
                    backgroundColor: active ? COLORS.emerald : theme.bgTile,
                    borderColor: active ? COLORS.emerald : theme.borderTile,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? '#FFFFFF' : theme.textPrimary,
                    fontWeight: '700',
                    fontSize: 13,
                    textTransform: 'capitalize',
                  }}
                >
                  {t}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </BottomSheet>

      <BottomSheet
        open={sheet === 'stages'}
        onClose={() => setSheet('none')}
        title="Multi-Stage Routine & Rounds"
        theme={theme}
      >
        <View style={styles.rowBetween}>
          <TouchableOpacity
            onPress={() =>
              props.timerStyle === 'sequence'
                ? props.onSwitchToSingle()
                : props.onSwitchToSequence()
            }
            style={[
              styles.smallChip,
              {
                backgroundColor:
                  props.timerStyle === 'sequence' ? COLORS.emerald : theme.bgTile,
                borderColor:
                  props.timerStyle === 'sequence' ? COLORS.emerald : theme.borderTile,
              },
            ]}
          >
            <Text
              style={{
                color: props.timerStyle === 'sequence' ? '#FFFFFF' : theme.textPrimary,
                fontSize: 13,
                fontWeight: '700',
              }}
            >
              {props.timerStyle === 'sequence' ? 'Sequence Active' : 'Enable Sequence'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => props.setSequenceRounds((r) => (r >= 10 ? 1 : r + 1))}
            style={[
              styles.smallChip,
              {
                backgroundColor:
                  props.sequenceRounds > 1 ? COLORS.emerald : theme.bgTile,
                borderColor:
                  props.sequenceRounds > 1 ? COLORS.emerald : theme.borderTile,
              },
            ]}
          >
            <Text
              style={{
                color: props.sequenceRounds > 1 ? '#FFFFFF' : theme.textPrimary,
                fontSize: 13,
                fontWeight: '700',
              }}
            >
              Rounds: {props.sequenceRounds}x
            </Text>
          </TouchableOpacity>
        </View>

        {props.stages.map((st, idx) => (
          <View
            key={st.id}
            style={[
              styles.stageRow,
              { backgroundColor: theme.bgTile, borderColor: theme.borderTile },
            ]}
          >
            <TouchableOpacity
              onPress={() => {
                props.onJumpToStage(idx);
                setSheet('none');
              }}
              style={{ flex: 1 }}
            >
              <Text style={{ color: theme.textPrimary, fontWeight: '700', fontSize: 13 }}>
                {idx + 1}. {st.name}
              </Text>
            </TouchableOpacity>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <TouchableOpacity
                onPress={() => props.onUpdateStageDuration(st.id, -30)}
                style={[styles.stepBtn, { backgroundColor: theme.bgCard, borderColor: theme.border }]}
              >
                <Text style={{ color: theme.textPrimary, fontSize: 12, fontWeight: '700' }}>
                  -30s
                </Text>
              </TouchableOpacity>
              <Text
                style={{
                  width: 64,
                  textAlign: 'center',
                  color: theme.textPrimary,
                  fontSize: 13,
                  fontWeight: '800',
                  fontVariant: ['tabular-nums'],
                }}
              >
                {formatCountdown(st.durationSec)}
              </Text>
              <TouchableOpacity
                onPress={() => props.onUpdateStageDuration(st.id, 30)}
                style={[styles.stepBtn, { backgroundColor: theme.bgCard, borderColor: theme.border }]}
              >
                <Text style={{ color: theme.textPrimary, fontSize: 12, fontWeight: '700' }}>
                  +30s
                </Text>
              </TouchableOpacity>
              {props.stages.length > 1 && (
                <TouchableOpacity onPress={() => props.onRemoveStage(st.id)} style={{ padding: 6 }}>
                  <TrashIcon size={16} color={COLORS.rose} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        ))}

        <View style={styles.addStageRow}>
          <TextInput
            value={newStageName}
            onChangeText={setNewStageName}
            placeholder="New phase name"
            placeholderTextColor={theme.textSub}
            style={[
              styles.stageInput,
              { backgroundColor: theme.bgTile, borderColor: theme.borderTile, color: theme.textPrimary },
            ]}
          />
          <TextInput
            value={newStageMin}
            onChangeText={setNewStageMin}
            keyboardType="decimal-pad"
            style={[
              styles.minInput,
              { backgroundColor: theme.bgTile, borderColor: theme.borderTile, color: theme.textPrimary },
            ]}
          />
          <Text style={{ color: theme.textSub, fontSize: 13, fontWeight: '600' }}>min</Text>
          <TouchableOpacity
            onPress={() => {
              const mins = Math.max(0.25, parseFloat(newStageMin) || 1);
              props.onAddStage(newStageName, mins);
              setNewStageName('');
              setNewStageMin('5');
            }}
            style={styles.addBtn}
          >
            <PlusIcon size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </BottomSheet>

      <BottomSheet
        open={sheet === 'saved'}
        onClose={() => setSheet('none')}
        title="Saved Presets"
        theme={theme}
      >
        <TouchableOpacity
          onPress={props.onSaveCurrentTimer}
          style={styles.saveCurrentBtn}
          activeOpacity={0.85}
        >
          <BookmarkIcon size={16} color="#FFFFFF" />
          <Text style={styles.saveCurrentText}>Save Current Timer ({props.timerLabel})</Text>
        </TouchableOpacity>

        {props.savedTimers.map((st) => (
          <View
            key={st.id}
            style={[
              styles.savedRow,
              { backgroundColor: theme.bgTile, borderColor: theme.borderTile },
            ]}
          >
            <TouchableOpacity
              onPress={() => {
                props.onSelectPreset(st.durationSec, st.label);
                setSheet('none');
              }}
              style={styles.savedLoadBtn}
            >
              <Text style={{ color: theme.textPrimary, fontWeight: '700', fontSize: 14 }}>
                {st.label}
              </Text>
              <Text
                style={{
                  color: theme.accentText,
                  fontWeight: '800',
                  fontSize: 14,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {formatCountdown(st.durationSec)}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => props.onDeleteSavedTimer(st.id)}
              style={{ padding: 8 }}
            >
              <TrashIcon size={18} color={theme.textSub} />
            </TouchableOpacity>
          </View>
        ))}
      </BottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    paddingBottom: 24,
    gap: 14,
  },
  heroCard: {
    borderRadius: 28,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  topRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 4,
  },
  labelInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    paddingVertical: 2,
  },
  stagePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16,185,129,0.14)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  stagePillText: {
    color: COLORS.emerald,
    fontSize: 12,
    fontWeight: '800',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  editBtnText: { fontSize: 12, fontWeight: '700' },
  adjustRow: { flexDirection: 'row', gap: 12, marginTop: 4 },
  adjustBtn: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 6,
  },
  adjustText: { fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  doneBanner: {
    marginTop: 10,
    width: '100%',
    backgroundColor: 'rgba(244,63,94,0.1)',
    borderColor: 'rgba(244,63,94,0.3)',
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  doneText: { color: COLORS.rose, fontSize: 12, fontWeight: '800' },
  doneActions: { flexDirection: 'row', gap: 6 },
  logHabitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.emerald,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  snoozeBtn: {
    backgroundColor: COLORS.rose,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  doneBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  transportRow: { flexDirection: 'row', gap: 10 },
  primaryBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 18,
    shadowColor: COLORS.emerald,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', letterSpacing: 0.3 },
  resetBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 16,
    borderRadius: 18,
    borderWidth: 1,
  },
  resetBtnText: { fontSize: 14, fontWeight: '700' },
  presetSection: { gap: 6 },
  sectionTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  presetRow: { gap: 8, paddingVertical: 2 },
  presetChip: {
    width: 86,
    height: 64,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  presetText: { fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] },
  presetSubText: { fontSize: 10, fontWeight: '600', marginTop: 2 },
  drawerBar: { flexDirection: 'row', gap: 8 },
  drawerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  drawerBtnText: { fontSize: 12, fontWeight: '700' },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.emerald,
  },
  sheetLabel: { fontSize: 13, fontWeight: '800', marginTop: 8, letterSpacing: 0.5 },
  grid2: { flexDirection: 'row', gap: 10 },
  grid3: { flexDirection: 'row', gap: 10 },
  optionBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  smallChip: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10 },
  stageRow: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  stepBtn: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  addStageRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  stageInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
  },
  minInput: {
    width: 64,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  addBtn: {
    backgroundColor: COLORS.emerald,
    padding: 11,
    borderRadius: 16,
  },
  saveCurrentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.emerald,
    borderRadius: 20,
    paddingVertical: 16,
  },
  saveCurrentText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  savedRow: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  savedLoadBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 10,
  },
});
