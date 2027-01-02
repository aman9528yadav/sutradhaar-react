import React, { useEffect, useRef, useState } from 'react';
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
  LapRecord,
  LapView,
  formatStopwatch,
} from '../timer/utils/timeFormat';
import {
  playChimeTone,
  triggerHaptic,
} from '../timer/utils/feedback';
import { useTimerStorage } from '../timer/hooks/useTimerStorage';
import { playSound } from '../utils/sound';
import { useTheme } from '../dashboard/theme/ThemeContext';
import { useHistoryStore } from '../history/HistoryStore';
import { useRestoreHistoryItem } from '../history/restore';
import {
  ArrowLeftIcon,
  VolumeOffIcon,
  VolumeOnIcon,
  ExpandIcon,
  StopwatchNavIcon,
} from '../timer/components/Icons';
import { StopwatchScreen } from '../timer/screens/StopwatchScreen';
import { FullscreenLedDisplay } from '../timer/components/FullscreenLedDisplay';

export default function StopwatchRoute() {
  const { hydrated, savedState, persistState } = useTimerStorage();
  const { addHistoryItem } = useHistoryStore();
  const { restoreItem, clearRestore } = useRestoreHistoryItem();

  const { isDark: darkMode } = useTheme();
  const [muted, setMuted] = useState(savedState.muted);
  const [ledColor, setLedColor] = useState(savedState.ledColor);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [tickNow, setTickNow] = useState(() => Date.now());

  const [swRunning, setSwRunning] = useState(false);
  const [swStartTs, setSwStartTs] = useState<number | null>(null);
  const [swAccumulatedMs, setSwAccumulatedMs] = useState(0);
  const [laps, setLaps] = useState<LapRecord[]>([]);
  const [lapView, setLapView] = useState<LapView>('both');
  const [targetPaceSec, setTargetPaceSec] = useState(savedState.targetPaceSec);
  const [preStartEnabled, setPreStartEnabled] = useState(false);
  const [preStartCount, setPreStartCount] = useState(0);

  const hasLoadedRef = useRef(false);
  const savedSessionKeyRef = useRef('');

  useEffect(() => {
    if (!hydrated || hasLoadedRef.current) return;
    hasLoadedRef.current = true;
    setMuted(savedState.muted);
    setLedColor(savedState.ledColor);
    setTargetPaceSec(savedState.targetPaceSec);
    setSwRunning(Boolean(savedState.swRunning));
    setSwStartTs(typeof savedState.swStartTs === 'number' ? savedState.swStartTs : null);
    setSwAccumulatedMs(savedState.swAccumulatedMs ?? 0);
    setLaps(Array.isArray(savedState.laps) ? savedState.laps : []);
    if (savedState.lapView) setLapView(savedState.lapView);
    setPreStartEnabled(Boolean(savedState.preStartEnabled));
  }, [hydrated, savedState]);

  useEffect(() => {
    if (!hasLoadedRef.current) return;
    persistState({
      ...savedState,
      muted,
      ledColor,
      targetPaceSec,
      swRunning,
      swStartTs,
      swAccumulatedMs,
      laps,
      lapView,
      preStartEnabled,
    });
  }, [
    muted,
    ledColor,
    targetPaceSec,
    swRunning,
    swStartTs,
    swAccumulatedMs,
    laps,
    lapView,
    preStartEnabled,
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
    const restoredElapsed =
      typeof st.elapsedMs === 'number' && Number.isFinite(st.elapsedMs) ? Math.max(0, st.elapsedMs) : 0;
    const restoredLaps = Array.isArray(st.laps)
      ? (st.laps as LapRecord[]).filter(
          (lap) =>
            lap &&
            typeof lap.id === 'string' &&
            typeof lap.num === 'number' &&
            typeof lap.lapMs === 'number' &&
            typeof lap.splitMs === 'number'
        )
      : [];
    setSwRunning(false);
    setSwStartTs(null);
    setSwAccumulatedMs(restoredElapsed);
    setTickNow(Date.now());
    setLaps(restoredLaps);
    setPreStartCount(0);
    if (st.lapView === 'both' || st.lapView === 'lap' || st.lapView === 'split') {
      setLapView(st.lapView);
    }
    if (typeof st.targetPaceSec === 'number' && Number.isFinite(st.targetPaceSec)) {
      setTargetPaceSec(Math.max(0, st.targetPaceSec));
    }
    if (typeof st.preStartEnabled === 'boolean') {
      setPreStartEnabled(st.preStartEnabled);
    }
    savedSessionKeyRef.current = '';
    clearRestore();
    showToast('Loaded stopwatch from history');
  }, [hydrated, restoreItem, clearRestore]);

  useEffect(() => {
    if (!swRunning && !isFullscreen) return;
    const id = setInterval(() => {
      setTickNow(Date.now());
    }, isFullscreen ? 35 : 150);
    return () => clearInterval(id);
  }, [swRunning, isFullscreen]);

  const elapsedMs = swRunning && swStartTs ? swAccumulatedMs + (tickNow - swStartTs) : swAccumulatedMs;
  const currentLapStartMs = laps.length === 0 ? 0 : laps.reduce((acc, l) => acc + l.lapMs, 0);
  const liveLapMs = elapsedMs - currentLapStartMs;

  const saveStopwatchSession = (finalElapsedMs: number, sessionLaps: LapRecord[]) => {
    if (finalElapsedMs <= 0 && sessionLaps.length === 0) return;
    const key = `${Math.round(finalElapsedMs)}:${sessionLaps.length}:${sessionLaps[0]?.id ?? ''}`;
    if (savedSessionKeyRef.current === key) return;
    savedSessionKeyRef.current = key;

    const bestMs = sessionLaps.length > 0 ? Math.min(...sessionLaps.map((lap) => lap.lapMs)) : null;
    const sortedLaps = [...sessionLaps].sort((a, b) => a.num - b.num);
    addHistoryItem({
      type: 'stopwatch',
      sessionName: sessionLaps.length
        ? `Stopwatch · ${sessionLaps.length} lap${sessionLaps.length === 1 ? '' : 's'}`
        : 'Stopwatch Session',
      totalDuration: formatStopwatch(finalElapsedMs).full,
      lapsCount: sessionLaps.length,
      bestLap: bestMs !== null ? formatStopwatch(bestMs).full : '—',
      laps: sortedLaps.map((lap) => ({
        lap: lap.num,
        split: formatStopwatch(lap.lapMs).full,
        total: formatStopwatch(lap.splitMs).full,
        isBest: bestMs !== null && lap.lapMs === bestMs,
      })),
      toolState: {
        elapsedMs: finalElapsedMs,
        laps: sessionLaps,
        lapView,
        targetPaceSec,
        preStartEnabled,
      },
    });
  };

  const toggleStopwatch = () => {
    if (!muted) playSound('tap');
    if (swRunning) {
      saveStopwatchSession(elapsedMs, laps);
      setSwAccumulatedMs(elapsedMs);
      setSwRunning(false);
      setSwStartTs(null);
      triggerHaptic('light');
    } else {
      if (preStartEnabled && elapsedMs === 0) {
        setPreStartCount(3);
        triggerHaptic('light');
        return;
      }
      setSwStartTs(Date.now());
      setSwRunning(true);
      triggerHaptic('medium');
    }
  };

  const recordLap = () => {
    if (!swRunning) return;
    const lapDuration = liveLapMs;
    const splitDuration = elapsedMs;
    const prevLap = laps[0];
    const delta = prevLap ? lapDuration - prevLap.lapMs : 0;

    const newRecord: LapRecord = {
      id: `lap-${Date.now()}`,
      num: laps.length + 1,
      lapMs: lapDuration,
      splitMs: splitDuration,
      deltaMs: delta,
      note: '',
    };
    setLaps((prev) => [newRecord, ...prev]);
    playChimeTone(muted, 'digital');
    triggerHaptic('success');
  };

  const resetStopwatch = () => {
    if (swRunning) saveStopwatchSession(elapsedMs, laps);
    savedSessionKeyRef.current = '';
    setSwRunning(false);
    setSwStartTs(null);
    setSwAccumulatedMs(0);
    setTickNow(Date.now());
    setLaps([]);
    setPreStartCount(0);
    if (!muted) playSound('op');
    triggerHaptic('light');
  };

  const theme = getTheme(darkMode);

  const swDigits = formatStopwatch(elapsedMs);
  const ledDigits = {
    showHours: false,
    hh: '00',
    mm: swDigits.main.slice(0, 2),
    ss: swDigits.main.slice(3, 5),
    cs: swDigits.centis,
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
              <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>Sutradhaar Stopwatch</Text>
              <Text style={[styles.headerSubtitle, { color: theme.textSub }]}>
                Chronograph & Lap Splits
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
        <StopwatchScreen
          theme={theme}
          swRunning={swRunning}
          elapsedMs={elapsedMs}
          liveLapMs={liveLapMs}
          laps={laps}
          lapView={lapView}
          setLapView={setLapView}
          targetPaceSec={targetPaceSec}
          setTargetPaceSec={setTargetPaceSec}
          preStartEnabled={preStartEnabled}
          setPreStartEnabled={setPreStartEnabled}
          preStartCount={preStartCount}
          onToggleStopwatch={toggleStopwatch}
          onRecordLap={recordLap}
          onResetStopwatch={resetStopwatch}
          onUpdateLapNote={(id, note) => {
            setLaps((prev) => prev.map((l) => (l.id === id ? { ...l, note } : l)));
          }}
          showToast={showToast}
        />
      </View>

      <FullscreenLedDisplay
        visible={isFullscreen}
        onClose={() => setIsFullscreen(false)}
        mode="stopwatch"
        setMode={(m) => {
          if (m === 'timer') {
            setIsFullscreen(false);
            router.replace('/timer');
          }
        }}
        activeHeading="STOPWATCH"
        ledDigits={ledDigits}
        ledColor={ledColor}
        setLedColor={setLedColor}
        timerRunning={false}
        timerDoneAlert={false}
        remainingMs={0}
        swRunning={swRunning}
        elapsedMs={elapsedMs}
        lapsCount={laps.length}
        lastLapMs={laps[0]?.lapMs}
        tickNow={tickNow}
        onToggleTimer={() => {}}
        onResetTimer={() => {}}
        onAdjustMinutes={() => {}}
        onToggleStopwatch={toggleStopwatch}
        onResetStopwatch={resetStopwatch}
        onRecordLap={recordLap}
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
