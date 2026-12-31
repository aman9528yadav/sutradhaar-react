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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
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
import {
  ArrowLeftIcon,
  MoonIcon,
  SunIcon,
  VolumeOffIcon,
  VolumeOnIcon,
  ExpandIcon,
  StopwatchNavIcon,
} from '../timer/components/Icons';
import { StopwatchScreen } from '../timer/screens/StopwatchScreen';
import { FullscreenLedDisplay } from '../timer/components/FullscreenLedDisplay';

export default function StopwatchRoute() {
  const { hydrated, savedState, persistState } = useTimerStorage();
  const insets = useSafeAreaInsets();

  const [darkMode, setDarkMode] = useState(savedState.darkMode);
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

  useEffect(() => {
    if (!hydrated || hasLoadedRef.current) return;
    hasLoadedRef.current = true;
    setDarkMode(savedState.darkMode);
    setMuted(savedState.muted);
    setLedColor(savedState.ledColor);
    setTargetPaceSec(savedState.targetPaceSec);
  }, [hydrated, savedState]);

  useEffect(() => {
    if (!hasLoadedRef.current) return;
    persistState({
      ...savedState,
      darkMode,
      muted,
      ledColor,
      targetPaceSec,
    });
  }, [darkMode, muted, ledColor, targetPaceSec]);

  const showToast = (msg: string) => setToastMsg(msg);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(''), 2300);
    return () => clearTimeout(t);
  }, [toastMsg]);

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

  const toggleStopwatch = () => {
    if (swRunning) {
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
    setSwRunning(false);
    setSwStartTs(null);
    setSwAccumulatedMs(0);
    setLaps([]);
    setPreStartCount(0);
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
            paddingTop: Math.max(insets.top, 4),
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
              onPress={() => {
                setDarkMode((d) => !d);
                triggerHaptic('light');
              }}
              style={[styles.iconBtn, { backgroundColor: theme.bgTile, borderColor: theme.border }]}
            >
              {darkMode ? <SunIcon size={15} color="#FBBF24" /> : <MoonIcon size={15} color={theme.textSub} />}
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
