import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { BlurView } from 'expo-blur';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getTheme, COLORS } from '../timer/utils/theme';
import {
  ChimeTone,
  SavedTimer,
  TimerStage,
  TimerStyle,
  formatCountdown,
} from '../timer/utils/timeFormat';
import {
  playChimeTone,
  playCountdownTick,
  speakCue,
  triggerHaptic,
} from '../timer/utils/feedback';
import { useTimerStorage } from '../timer/hooks/useTimerStorage';
import { playSound } from '../utils/sound';
import { addNotification } from '../utils/notifications';
import { useTheme } from '../dashboard/theme/ThemeContext';
import { useHistoryStore } from '../history/HistoryStore';
import { useRestoreHistoryItem } from '../history/restore';
import {
  ArrowLeftIcon,
  ClockIcon,
  ExpandIcon,
  VolumeOffIcon,
  VolumeOnIcon,
} from '../timer/components/Icons';
import { TimerScreen } from '../timer/screens/TimerScreen';
import { KeypadModal } from '../timer/components/KeypadModal';
import { FullscreenLedDisplay } from '../timer/components/FullscreenLedDisplay';

export default function TimerRoute() {
  const { hydrated, savedState, persistState } = useTimerStorage();
  const { addHistoryItem } = useHistoryStore();
  const { restoreItem, clearRestore } = useRestoreHistoryItem();

  const { isDark: darkMode } = useTheme();
  const [muted, setMuted] = useState(savedState.muted);
  const [chimeTone, setChimeTone] = useState<ChimeTone>(savedState.chimeTone);
  const [voiceAnnounce, setVoiceAnnounce] = useState(savedState.voiceAnnounce);
  const [ledColor, setLedColor] = useState(savedState.ledColor);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [tickNow, setTickNow] = useState(() => Date.now());

  const [timerStyle, setTimerStyle] = useState<TimerStyle>(savedState.timerStyle);
  const [timerLabel, setTimerLabel] = useState(savedState.timerLabel);
  const [baseDurationSec, setBaseDurationSec] = useState(savedState.baseDurationSec);
  const [stages, setStages] = useState<TimerStage[]>(savedState.stages);
  const [stageIndex, setStageIndex] = useState(0);
  const [sequenceRounds, setSequenceRounds] = useState(savedState.sequenceRounds);
  const [currentRound, setCurrentRound] = useState(1);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerEndTs, setTimerEndTs] = useState<number | null>(null);
  const [pausedRemainingMs, setPausedRemainingMs] = useState(savedState.baseDurationSec * 1000);
  const [repeatLoop, setRepeatLoop] = useState(false);
  const [timerDoneAlert, setTimerDoneAlert] = useState(false);
  const [savedTimers, setSavedTimers] = useState<SavedTimer[]>(savedState.savedTimers);

  const [keypadOpen, setKeypadOpen] = useState(false);
  const [keypadDigits, setKeypadDigits] = useState('002500');

  const lastTickSecRef = useRef<number | null>(null);
  const hasLoadedRef = useRef(false);

  useEffect(() => {
    if (!hydrated || hasLoadedRef.current) return;
    hasLoadedRef.current = true;
    setMuted(savedState.muted);
    setChimeTone(savedState.chimeTone);
    setVoiceAnnounce(savedState.voiceAnnounce);
    setLedColor(savedState.ledColor);
    setTimerStyle(savedState.timerStyle);
    setTimerLabel(savedState.timerLabel);
    setBaseDurationSec(savedState.baseDurationSec);
    setPausedRemainingMs(savedState.pausedRemainingMs ?? savedState.baseDurationSec * 1000);
    setStages(savedState.stages);
    setSequenceRounds(savedState.sequenceRounds);
    setSavedTimers(savedState.savedTimers);
    setTimerRunning(Boolean(savedState.timerRunning));
    setTimerEndTs(typeof savedState.timerEndTs === 'number' ? savedState.timerEndTs : null);
    setStageIndex(savedState.stageIndex ?? 0);
    setCurrentRound(savedState.currentRound ?? 1);
    setRepeatLoop(Boolean(savedState.repeatLoop));
    setTimerDoneAlert(Boolean(savedState.timerDoneAlert));
  }, [hydrated, savedState]);

  useEffect(() => {
    if (!hasLoadedRef.current) return;
    persistState({
      ...savedState,
      muted,
      chimeTone,
      voiceAnnounce,
      ledColor,
      timerStyle,
      timerLabel,
      baseDurationSec,
      stages,
      sequenceRounds,
      savedTimers,
      timerRunning,
      timerEndTs,
      pausedRemainingMs,
      stageIndex,
      currentRound,
      repeatLoop,
      timerDoneAlert,
    });
  }, [
    muted,
    chimeTone,
    voiceAnnounce,
    ledColor,
    timerStyle,
    timerLabel,
    baseDurationSec,
    stages,
    sequenceRounds,
    savedTimers,
    timerRunning,
    timerEndTs,
    pausedRemainingMs,
    stageIndex,
    currentRound,
    repeatLoop,
    timerDoneAlert,
  ]);

  const showToast = (msg: string) => setToastMsg(msg);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(''), 2300);
    return () => clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => {
    if (!hydrated || !restoreItem) return;
    const st = restoreItem.toolState && typeof restoreItem.toolState === 'object' ? restoreItem.toolState : {};
    const asNum = (value: unknown, fallback: number): number =>
      typeof value === 'number' && Number.isFinite(value) ? value : fallback;
    const parseDuration = (text: unknown, fallback: number): number => {
      const parts = String(text || '').split(':').map((part) => Number(part));
      if (parts.length === 3 && parts.every(Number.isFinite)) {
        return parts[0] * 3600 + parts[1] * 60 + parts[2];
      }
      return fallback;
    };
    const fallbackDuration = parseDuration(restoreItem.duration, baseDurationSec);
    const nextStyle: TimerStyle = st.timerStyle === 'sequence' ? 'sequence' : 'single';
    const restoredStages =
      Array.isArray(st.stages) && st.stages.length > 0
        ? (st.stages as TimerStage[]).filter(
            (stage) => stage && typeof stage.name === 'string' && typeof stage.durationSec === 'number'
          )
        : stages;
    const nextStages = restoredStages.length > 0 ? restoredStages : stages;
    const nextDuration = asNum(st.baseDurationSec, fallbackDuration);
    const nextRounds = Math.max(1, Math.round(asNum(st.sequenceRounds, 1)));
    const nextLabel = typeof st.timerLabel === 'string' && st.timerLabel ? st.timerLabel : restoreItem.presetName || timerLabel;

    setTimerStyle(nextStyle);
    setTimerLabel(nextLabel);
    setBaseDurationSec(nextDuration);
    setStages(nextStages);
    setSequenceRounds(nextRounds);
    setStageIndex(0);
    setCurrentRound(1);
    setRepeatLoop(false);
    setTimerRunning(false);
    setTimerEndTs(null);
    setTimerDoneAlert(false);
    setPausedRemainingMs((nextStyle === 'sequence' ? nextStages[0].durationSec : nextDuration) * 1000);
    clearRestore();
    showToast('Loaded timer from history');
  }, [hydrated, restoreItem, clearRestore]);

  useEffect(() => {
    if (!timerRunning && !isFullscreen) return;
    const id = setInterval(() => {
      setTickNow(Date.now());
    }, isFullscreen ? 35 : 150);
    return () => clearInterval(id);
  }, [timerRunning, isFullscreen]);

  const activeStage = stages[stageIndex] || stages[0] || { id: 's1', name: 'Timer', durationSec: 60 };
  const activeStageDurationSec = timerStyle === 'sequence' ? activeStage.durationSec : baseDurationSec;
  const activeHeading =
    timerStyle === 'sequence'
      ? `${sequenceRounds > 1 ? `Round ${currentRound}/${sequenceRounds} • ` : ''}${activeStage.name} (${
          stageIndex + 1
        }/${stages.length})`
      : timerLabel;

  const remainingMs = timerRunning && timerEndTs ? Math.max(0, timerEndTs - tickNow) : pausedRemainingMs;
  const remainingWholeSec = Math.ceil(remainingMs / 1000);

  useEffect(() => {
    if (!timerRunning) {
      lastTickSecRef.current = null;
      return;
    }
    if (remainingWholeSec <= 3 && remainingWholeSec >= 1 && lastTickSecRef.current !== remainingWholeSec) {
      lastTickSecRef.current = remainingWholeSec;
      playCountdownTick(muted);
    }
  }, [timerRunning, remainingWholeSec, muted]);

  const recordTimerCompletion = useCallback(() => {
    const totalDurationSec =
      timerStyle === 'sequence'
        ? stages.reduce((sum, stage) => sum + stage.durationSec, 0) * Math.max(1, sequenceRounds)
        : baseDurationSec;
    const presetName =
      timerStyle === 'sequence'
        ? `Sequence · ${stages.length} stage${stages.length === 1 ? '' : 's'}`
        : timerLabel || 'Timer';
    addHistoryItem({
      type: 'timer',
      presetName,
      duration: formatCountdown(totalDurationSec),
      status: 'Completed',
      toolState: {
        timerLabel,
        baseDurationSec,
        timerStyle,
        stages,
        sequenceRounds,
      },
    });
    addNotification({
      title: 'Timer Finished',
      desc: `${presetName} · ${formatCountdown(totalDurationSec)} completed`,
      tag: 'TIMER',
      toolId: 'timer',
    });
  }, [addHistoryItem, timerStyle, stages, sequenceRounds, baseDurationSec, timerLabel]);

  useEffect(() => {
    if (!timerRunning || !timerEndTs || tickNow < timerEndTs) return;

    playChimeTone(muted, chimeTone);
    if (!muted) playSound('notif');
    triggerHaptic('success');

    const timer = setTimeout(() => {
      if (timerStyle === 'sequence') {
        if (stageIndex < stages.length - 1) {
          const nextIdx = stageIndex + 1;
          setStageIndex(nextIdx);
          const nextSec = stages[nextIdx].durationSec;
          speakCue(`Stage complete. Starting ${stages[nextIdx].name}`, voiceAnnounce);
          setTimerEndTs(Date.now() + nextSec * 1000);
          setPausedRemainingMs(nextSec * 1000);
        } else if (currentRound < sequenceRounds) {
          setCurrentRound((r) => r + 1);
          setStageIndex(0);
          const firstSec = stages[0].durationSec;
          speakCue(`Round finished. Starting round ${currentRound + 1}`, voiceAnnounce);
          setTimerEndTs(Date.now() + firstSec * 1000);
          setPausedRemainingMs(firstSec * 1000);
        } else {
          if (repeatLoop) {
            setStageIndex(0);
            setCurrentRound(1);
            const firstSec = stages[0].durationSec;
            setTimerEndTs(Date.now() + firstSec * 1000);
            setPausedRemainingMs(firstSec * 1000);
          } else {
            setTimerRunning(false);
            setTimerEndTs(null);
            setTimerDoneAlert(true);
            recordTimerCompletion();
            speakCue('Timer sequence finished', voiceAnnounce);
          }
        }
      } else {
        if (repeatLoop) {
          setTimerEndTs(Date.now() + baseDurationSec * 1000);
          setPausedRemainingMs(baseDurationSec * 1000);
        } else {
          setTimerRunning(false);
          setTimerEndTs(null);
          setTimerDoneAlert(true);
          recordTimerCompletion();
          speakCue('Timer finished', voiceAnnounce);
        }
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [
    timerRunning,
    timerEndTs,
    tickNow,
    muted,
    chimeTone,
    voiceAnnounce,
    timerStyle,
    stageIndex,
    stages,
    currentRound,
    sequenceRounds,
    repeatLoop,
    baseDurationSec,
    recordTimerCompletion,
  ]);

  const toggleTimer = () => {
    if (timerRunning) {
      setTimerRunning(false);
      setPausedRemainingMs(remainingMs);
      setTimerEndTs(null);
      if (!muted) playSound('tap');
      triggerHaptic('light');
    } else {
      const ms = pausedRemainingMs > 0 ? pausedRemainingMs : activeStageDurationSec * 1000;
      if (ms <= 0) return;
      setTimerRunning(true);
      setTimerEndTs(Date.now() + ms);
      setTimerDoneAlert(false);
      if (!muted) playSound('tap');
      triggerHaptic('medium');
    }
  };

  const resetTimer = () => {
    setTimerRunning(false);
    setTimerEndTs(null);
    setTimerDoneAlert(false);
    const sec = timerStyle === 'sequence' ? stages[stageIndex].durationSec : baseDurationSec;
    setPausedRemainingMs(sec * 1000);
    if (!muted) playSound('op');
    triggerHaptic('light');
  };

  const selectPreset = (sec: number, label = 'Focus Sprint') => {
    setTimerStyle('single');
    setTimerLabel(label);
    setBaseDurationSec(sec);
    setPausedRemainingMs(sec * 1000);
    setTimerRunning(false);
    setTimerEndTs(null);
    setTimerDoneAlert(false);
    triggerHaptic('light');
  };

  const adjustMinutes = (deltaMin: number) => {
    if (timerStyle === 'sequence') {
      const st = stages[stageIndex];
      const nextSec = Math.max(10, st.durationSec + deltaMin * 60);
      setStages((prev) => prev.map((s, idx) => (idx === stageIndex ? { ...s, durationSec: nextSec } : s)));
      if (!timerRunning) setPausedRemainingMs(nextSec * 1000);
    } else {
      const nextSec = Math.max(10, baseDurationSec + deltaMin * 60);
      setBaseDurationSec(nextSec);
      if (!timerRunning) setPausedRemainingMs(nextSec * 1000);
    }
    triggerHaptic('light');
  };

  const theme = getTheme(darkMode);

  const ledDigits = {
    showHours: remainingWholeSec >= 3600,
    hh: String(Math.floor(remainingWholeSec / 3600)).padStart(2, '0'),
    mm: String(Math.floor((remainingWholeSec % 3600) / 60)).padStart(2, '0'),
    ss: String(remainingWholeSec % 60).padStart(2, '0'),
    cs: '00',
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bgPage }]} edges={['top', 'left', 'right']}>
      <StatusBar style={darkMode ? 'light' : 'dark'} />
      <BlurView
        intensity={darkMode ? 35 : 50}
        tint={darkMode ? 'dark' : 'light'}
        style={[
          styles.header,
          {
            backgroundColor: theme.bgCard,
            borderBottomColor: theme.border,
            paddingTop: 10,
            paddingBottom: 8,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <View style={styles.brand}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={[styles.iconBtn, { backgroundColor: theme.bgTile, borderColor: theme.border }]}
            >
              <ArrowLeftIcon size={16} color={theme.accentText} />
            </TouchableOpacity>
            <View>
              <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>Sutradhaar Timer</Text>
              <Text style={[styles.headerSubtitle, { color: theme.textSub }]}>
                Productivity & Focus Chronograph
              </Text>
            </View>
          </View>

          <View style={styles.headerRight}>
            <TouchableOpacity
              onPress={() => {
                setMuted((m) => !m);
                triggerHaptic('light');
              }}
              style={[styles.iconBtn, { backgroundColor: theme.bgTile, borderColor: theme.border }]}
            >
              {muted ? <VolumeOffIcon size={15} color={COLORS.rose} /> : <VolumeOnIcon size={15} color={theme.accentText} />}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setIsFullscreen(true)}
              style={[styles.iconBtn, { backgroundColor: theme.bgTile, borderColor: theme.border }]}
            >
              <ExpandIcon size={15} color={theme.accentText} />
            </TouchableOpacity>
          </View>
        </View>
      </BlurView>

      <View style={styles.body}>
        <TimerScreen
          theme={theme}
          timerStyle={timerStyle}
          setTimerStyle={setTimerStyle}
          timerLabel={timerLabel}
          setTimerLabel={setTimerLabel}
          activeHeading={activeHeading}
          baseDurationSec={baseDurationSec}
          stages={stages}
          stageIndex={stageIndex}
          sequenceRounds={sequenceRounds}
          setSequenceRounds={setSequenceRounds}
          remainingMs={remainingMs}
          remainingWholeSec={remainingWholeSec}
          totalStageMs={timerStyle === 'sequence' ? activeStage.durationSec * 1000 : baseDurationSec * 1000}
          pausedRemainingMs={pausedRemainingMs}
          timerRunning={timerRunning}
          timerDoneAlert={timerDoneAlert}
          setTimerDoneAlert={setTimerDoneAlert}
          repeatLoop={repeatLoop}
          setRepeatLoop={setRepeatLoop}
          voiceAnnounce={voiceAnnounce}
          setVoiceAnnounce={setVoiceAnnounce}
          chimeTone={chimeTone}
          setChimeTone={setChimeTone}
          savedTimers={savedTimers}
          onDeleteSavedTimer={(id) => setSavedTimers((s) => s.filter((x) => x.id !== id))}
          onSaveCurrentTimer={() => {
            const nextItem: SavedTimer = {
              id: `st-${Date.now()}`,
              label: timerLabel,
              durationSec: baseDurationSec,
            };
            setSavedTimers((s) => [nextItem, ...s]);
            showToast(`Saved "${timerLabel}"`);
          }}
          onToggleTimer={toggleTimer}
          onResetTimer={resetTimer}
          onSelectPreset={selectPreset}
          onAdjustMinutes={adjustMinutes}
          onSnoozeFiveMin={() => {
            setTimerDoneAlert(false);
            setPausedRemainingMs(300000);
            setTimerRunning(true);
            setTimerEndTs(Date.now() + 300000);
            showToast('Snoozed for 5 minutes');
          }}
          onOpenKeypad={() => {
            if (timerRunning) return;
            const totalSec = Math.floor(pausedRemainingMs / 1000);
            const hrs = String(Math.floor(totalSec / 3600)).padStart(2, '0');
            const mins = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
            const secs = String(totalSec % 60).padStart(2, '0');
            setKeypadDigits(`${hrs}${mins}${secs}`);
            setKeypadOpen(true);
          }}
          onAddStage={(name, mins) => {
            const sec = Math.round(mins * 60);
            const newSt: TimerStage = { id: `st-${Date.now()}`, name: name || 'Custom', durationSec: sec };
            setStages((prev) => [...prev, newSt]);
            showToast(`Added stage "${newSt.name}"`);
          }}
          onUpdateStageDuration={(id, deltaSec) => {
            setStages((prev) =>
              prev.map((st) => (st.id === id ? { ...st, durationSec: Math.max(10, st.durationSec + deltaSec) } : st))
            );
          }}
          onRemoveStage={(id) => {
            if (stages.length <= 1) return;
            setStages((prev) => prev.filter((st) => st.id !== id));
          }}
          onJumpToStage={(idx) => {
            setStageIndex(idx);
            setTimerStyle('sequence');
            const sec = stages[idx].durationSec;
            setPausedRemainingMs(sec * 1000);
            setTimerRunning(false);
            setTimerEndTs(null);
          }}
          onSwitchToSingle={() => {
            setTimerStyle('single');
            setPausedRemainingMs(baseDurationSec * 1000);
            setTimerRunning(false);
            setTimerEndTs(null);
          }}
          onSwitchToSequence={() => {
            setTimerStyle('sequence');
            setStageIndex(0);
            const sec = stages[0].durationSec;
            setPausedRemainingMs(sec * 1000);
            setTimerRunning(false);
            setTimerEndTs(null);
          }}
          showToast={showToast}
        />
      </View>

      <KeypadModal
        visible={keypadOpen}
        digits={keypadDigits}
        theme={theme}
        onChangeDigits={setKeypadDigits}
        onApply={() => {
          setKeypadOpen(false);
          const padded = keypadDigits.padStart(6, '0');
          const h = parseInt(padded.slice(0, 2), 10) || 0;
          const m = parseInt(padded.slice(2, 4), 10) || 0;
          const s = parseInt(padded.slice(4, 6), 10) || 0;
          const totalSec = h * 3600 + m * 60 + s;
          if (totalSec > 0) {
            setTimerStyle('single');
            setBaseDurationSec(totalSec);
            setPausedRemainingMs(totalSec * 1000);
            setTimerDoneAlert(false);
            showToast(`Timer set to ${formatCountdown(totalSec)}`);
          }
        }}
        onClose={() => setKeypadOpen(false)}
      />

      <FullscreenLedDisplay
        visible={isFullscreen}
        onClose={() => setIsFullscreen(false)}
        mode="timer"
        setMode={(m) => {
          if (m === 'stopwatch') {
            setIsFullscreen(false);
            router.replace('/stopwatch');
          }
        }}
        activeHeading={activeHeading}
        ledDigits={ledDigits}
        ledColor={ledColor}
        setLedColor={setLedColor}
        timerRunning={timerRunning}
        timerDoneAlert={timerDoneAlert}
        remainingMs={remainingMs}
        swRunning={false}
        elapsedMs={0}
        lapsCount={0}
        tickNow={tickNow}
        onToggleTimer={toggleTimer}
        onResetTimer={resetTimer}
        onAdjustMinutes={adjustMinutes}
        onToggleStopwatch={() => {}}
        onResetStopwatch={() => {}}
        onRecordLap={() => {}}
        showToast={showToast}
      />

      {!!toastMsg && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toastMsg}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    zIndex: 30,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerTitle: { fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  headerSubtitle: { fontSize: 10, marginTop: 1, fontWeight: '600' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16 },
  toast: {
    position: 'absolute',
    bottom: 24,
    alignSelf: 'center',
    backgroundColor: '#0F172A',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#334155',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  toastText: { color: '#F8FAFC', fontSize: 13, fontWeight: '700' },
});
