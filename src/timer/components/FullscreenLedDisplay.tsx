import React, { useEffect, useMemo, useRef, useState } from 'react';
/* eslint-disable react-hooks/refs, react-hooks/purity */
import {
  Modal,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import * as ScreenOrientation from 'expo-screen-orientation';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { StatusBar } from 'expo-status-bar';
import { AppMode, formatEndClock, formatStopwatch } from '../utils/timeFormat';
import {
  CloseIcon,
  FlagIcon,
  MinimizeIcon,
  PauseIcon,
  PlayIcon,
  ResetIcon,
  RotateIcon,
  SettingsIcon,
} from './Icons';

const SEGMENT_MAP: Record<string, number[]> = {
  '0': [1, 1, 1, 1, 1, 1, 0],
  '1': [0, 1, 1, 0, 0, 0, 0],
  '2': [1, 1, 0, 1, 1, 0, 1],
  '3': [1, 1, 1, 1, 0, 0, 1],
  '4': [0, 1, 1, 0, 0, 1, 1],
  '5': [1, 0, 1, 1, 0, 1, 1],
  '6': [1, 0, 1, 1, 1, 1, 1],
  '7': [1, 1, 1, 0, 0, 0, 0],
  '8': [1, 1, 1, 1, 1, 1, 1],
  '9': [1, 1, 1, 1, 0, 1, 1],
};

const SEGS = [
  'M 12 4 L 48 4 L 42 12 L 18 12 Z',
  'M 50 6 L 56 12 L 56 46 L 50 52 L 44 46 L 44 12 Z',
  'M 50 56 L 56 62 L 56 96 L 50 102 L 44 96 L 44 62 Z',
  'M 18 96 L 42 96 L 48 104 L 12 104 Z',
  'M 10 56 L 16 62 L 16 96 L 10 102 L 4 96 L 4 62 Z',
  'M 10 6 L 16 12 L 16 46 L 10 52 L 4 46 L 4 12 Z',
  'M 12 54 L 18 49 L 42 49 L 48 54 L 42 59 L 18 59 Z',
];

const LED_COLORS = [
  { hex: '#FFFFFF', label: 'Pure White' },
  { hex: '#10B981', label: 'Emerald' },
  { hex: '#F59E0B', label: 'Amber' },
  { hex: '#38BDF8', label: 'Cyan' },
  { hex: '#EF4444', label: 'Night Red' },
];

function SevenSegmentDigit({
  char = '0',
  x = 0,
  y = 0,
  scale = 1,
  activeColor = '#FFFFFF',
}: {
  char: string;
  x: number;
  y: number;
  scale?: number;
  activeColor: string;
}) {
  const active = SEGMENT_MAP[char] || SEGMENT_MAP['0'];
  const ghost = '#151515';

  return (
    <G transform={`translate(${x}, ${y}) scale(${scale})`}>
      {SEGS.map((d, idx) => (
        <Path key={idx} d={d} fill={active[idx] ? activeColor : ghost} />
      ))}
    </G>
  );
}

function SevenSegmentColon({
  x = 0,
  y = 0,
  activeColor = '#FFFFFF',
}: {
  x: number;
  y: number;
  activeColor: string;
}) {
  return (
    <G transform={`translate(${x}, ${y})`}>
      <Circle cx="9" cy="34" r="6" fill={activeColor} />
      <Circle cx="9" cy="74" r="6" fill={activeColor} />
    </G>
  );
}

interface FullscreenLedDisplayProps {
  visible: boolean;
  onClose: () => void;
  mode: AppMode;
  setMode: (m: AppMode) => void;
  activeHeading: string;
  ledDigits: { showHours: boolean; hh: string; mm: string; ss: string; cs: string };
  ledColor: string;
  setLedColor: (hex: string) => void;
  timerRunning: boolean;
  timerDoneAlert: boolean;
  remainingMs: number;
  swRunning: boolean;
  elapsedMs: number;
  lapsCount: number;
  lastLapMs?: number;
  tickNow: number;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onAdjustMinutes: (deltaMin: number) => void;
  onToggleStopwatch: () => void;
  onResetStopwatch: () => void;
  onRecordLap: () => void;
  showToast: (msg: string) => void;
}

export function FullscreenLedDisplay(props: FullscreenLedDisplayProps) {
  const { visible, mode, ledColor, setLedColor, timerDoneAlert, ledDigits } = props;
  const [controlsVisible, setControlsVisible] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [autoLandscape, setAutoLandscape] = useState(true);
  const [wakeLockActive, setWakeLockActive] = useState(true);
  const [showAmbientClock, setShowAmbientClock] = useState(false);
  const [brightness, setBrightness] = useState(1);
  const [pixelShift, setPixelShift] = useState({ x: 0, y: 0 });

  const lastTapRef = useRef<number>(0);
  const tapTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!visible) {
      deactivateKeepAwake('sutradhaar-led');
      ScreenOrientation.unlockAsync().catch(() => {});
    }
  }, [visible]);

  useEffect(() => {
    if (!visible || !wakeLockActive) {
      return;
    }
    const shifts = [
      { x: 0, y: 0 },
      { x: 2, y: 1 },
      { x: -2, y: 2 },
      { x: 1, y: -2 },
      { x: -1, y: -1 },
    ];
    let idx = 0;
    const id = setInterval(() => {
      idx = (idx + 1) % shifts.length;
      setPixelShift(shifts[idx]);
    }, 30000);
    return () => clearInterval(id);
  }, [visible, wakeLockActive]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderRelease: (_, gestureState) => {
          const { dx, dy } = gestureState;
          if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.3) {
            const next: AppMode = dx < 0 ? 'stopwatch' : 'timer';
            props.setMode(next);
            props.showToast(next === 'timer' ? 'Timer LED' : 'Stopwatch LED');
            return;
          }
          if (Math.abs(dy) > 50 && Math.abs(dy) > Math.abs(dx) * 1.3) {
            const delta = dy < 0 ? 0.15 : -0.15;
            setBrightness((b) => {
              const next = Math.max(0.25, Math.min(1, Number((b + delta).toFixed(2))));
              props.showToast(`Brightness ${Math.round(next * 100)}%`);
              return next;
            });
            return;
          }

          const now = Date.now();
          if (now - lastTapRef.current < 260) {
            if (tapTimeoutRef.current) clearTimeout(tapTimeoutRef.current);
            lastTapRef.current = 0;
            if (props.mode === 'timer') props.onToggleTimer();
            else props.onToggleStopwatch();
          } else {
            lastTapRef.current = now;
            tapTimeoutRef.current = setTimeout(() => {
              setSettingsOpen((open) => {
                if (open) {
                  return false;
                } else {
                  setControlsVisible((v) => !v);
                  return open;
                }
              });
            }, 260);
          }
        },
      }),
    [props]
  );

  const activeColor = mode === 'timer' && timerDoneAlert ? '#F43F5E' : ledColor;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      onShow={() => {
        if (autoLandscape) {
          ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => {});
        }
        if (wakeLockActive) {
          activateKeepAwakeAsync('sutradhaar-led').catch(() => {});
        }
      }}
      onRequestClose={props.onClose}
    >
      <StatusBar hidden />
      <View style={styles.root}>
        <View style={[styles.topBar, !controlsVisible && styles.hidden]}>
          <View style={styles.topLeft}>
            <Text style={styles.topLabel}>
              {mode === 'timer' ? props.activeHeading.toUpperCase() : 'STOPWATCH'}
            </Text>
            {mode === 'timer' && props.timerRunning && (
              <View style={styles.pill}>
                <Text style={styles.pillText}>Ends {formatEndClock(props.remainingMs)}</Text>
              </View>
            )}
            {mode === 'stopwatch' && props.lapsCount > 0 && props.lastLapMs !== undefined && (
              <View style={styles.pill}>
                <Text style={styles.pillText}>
                  Lap #{props.lapsCount}: {formatStopwatch(props.lastLapMs).full}
                </Text>
              </View>
            )}
            {mode === 'timer' && timerDoneAlert && (
              <View style={[styles.pill, styles.pillAlert]}>
                <Text style={styles.pillAlertText}>TIME UP</Text>
              </View>
            )}
          </View>

          <View style={styles.topRight}>
            {showAmbientClock && (
              <View style={styles.pill}>
                <Text style={styles.pillText}>
                  {new Date(props.tickNow).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </View>
            )}
            <TouchableOpacity onPress={props.onClose} style={styles.exitBtn}>
              <CloseIcon size={15} color="#A3A3A3" />
            </TouchableOpacity>
          </View>
        </View>

        <View
          {...panResponder.panHandlers}
          style={[
            styles.ledArea,
            {
              opacity: brightness,
              transform: [{ translateX: pixelShift.x }, { translateY: pixelShift.y }],
            },
          ]}
        >
          {ledDigits.showHours ? (
            <Svg viewBox="0 0 436 112" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
              <SevenSegmentDigit char={ledDigits.hh[0]} x={4} y={4} activeColor={activeColor} />
              <SevenSegmentDigit char={ledDigits.hh[1]} x={68} y={4} activeColor={activeColor} />
              <SevenSegmentColon x={132} y={4} activeColor={activeColor} />
              <SevenSegmentDigit char={ledDigits.mm[0]} x={154} y={4} activeColor={activeColor} />
              <SevenSegmentDigit char={ledDigits.mm[1]} x={218} y={4} activeColor={activeColor} />
              <SevenSegmentColon x={282} y={4} activeColor={activeColor} />
              <SevenSegmentDigit char={ledDigits.ss[0]} x={304} y={4} activeColor={activeColor} />
              <SevenSegmentDigit char={ledDigits.ss[1]} x={368} y={4} activeColor={activeColor} />
            </Svg>
          ) : (
            <Svg viewBox="0 0 356 112" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
              <SevenSegmentDigit char={ledDigits.mm[0]} x={4} y={4} activeColor={activeColor} />
              <SevenSegmentDigit char={ledDigits.mm[1]} x={68} y={4} activeColor={activeColor} />
              <SevenSegmentColon x={132} y={4} activeColor={activeColor} />
              <SevenSegmentDigit char={ledDigits.ss[0]} x={154} y={4} activeColor={activeColor} />
              <SevenSegmentDigit char={ledDigits.ss[1]} x={218} y={4} activeColor={activeColor} />
              <SevenSegmentDigit char={ledDigits.cs[0]} x={286} y={60} scale={0.46} activeColor={activeColor} />
              <SevenSegmentDigit char={ledDigits.cs[1]} x={317} y={60} scale={0.46} activeColor={activeColor} />
            </Svg>
          )}
        </View>

        <View style={[styles.bottomBar, !controlsVisible && styles.hidden]}>
          <TouchableOpacity
            onPress={() => (mode === 'timer' ? props.onToggleTimer() : props.onToggleStopwatch())}
            style={styles.ctrlBtn}
          >
            {(mode === 'timer' ? props.timerRunning : props.swRunning) ? (
              <PauseIcon size={16} color="#FFFFFF" />
            ) : (
              <PlayIcon size={16} color="#FFFFFF" />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => (mode === 'timer' ? props.onResetTimer() : props.onResetStopwatch())}
            style={styles.ctrlBtn}
          >
            <ResetIcon size={16} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSettingsOpen((v) => !v)}
            style={styles.ctrlBtn}
          >
            <SettingsIcon size={16} color="#FFFFFF" />
          </TouchableOpacity>

          {settingsOpen && controlsVisible && (
            <View style={styles.popover}>
              <View style={styles.popHeader}>
                <Text style={styles.popTitle}>LED Display Options</Text>
                <TouchableOpacity onPress={() => setSettingsOpen(false)}>
                  <CloseIcon size={14} color="#A3A3A3" />
                </TouchableOpacity>
              </View>

              <View style={styles.modeSwitch}>
                <TouchableOpacity
                  onPress={() => props.setMode('stopwatch')}
                  style={[styles.modeBtn, mode === 'stopwatch' && styles.modeBtnActive]}
                >
                  <Text style={[styles.modeBtnText, mode === 'stopwatch' && { color: '#FFF' }]}>
                    Stopwatch
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => props.setMode('timer')}
                  style={[styles.modeBtn, mode === 'timer' && styles.modeBtnActive]}
                >
                  <Text style={[styles.modeBtnText, mode === 'timer' && { color: '#FFF' }]}>
                    Timer
                  </Text>
                </TouchableOpacity>
              </View>

              {mode === 'timer' ? (
                <View style={styles.row2}>
                  <TouchableOpacity onPress={() => props.onAdjustMinutes(-1)} style={styles.popBtn}>
                    <Text style={styles.popBtnText}>-1m</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => props.onAdjustMinutes(1)} style={styles.popBtn}>
                    <Text style={styles.popBtnText}>+1m</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  disabled={!props.swRunning && props.elapsedMs === 0}
                  onPress={() => {
                    props.onRecordLap();
                    props.showToast(`Lap #${props.lapsCount + 1} recorded`);
                  }}
                  style={[
                    styles.popBtn,
                    { flexDirection: 'row', gap: 6, opacity: !props.swRunning && props.elapsedMs === 0 ? 0.4 : 1 },
                  ]}
                >
                  <FlagIcon size={13} color="#10B981" />
                  <Text style={styles.popBtnText}>Record Lap ({props.lapsCount})</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                onPress={() => setAutoLandscape((v) => !v)}
                style={styles.toggleRow}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <RotateIcon size={13} color="#A3A3A3" />
                  <Text style={styles.popBtnText}>Auto-Landscape</Text>
                </View>
                <Text style={{ color: autoLandscape ? '#10B981' : '#737373', fontWeight: '700', fontSize: 11 }}>
                  {autoLandscape ? 'ON' : 'OFF'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setWakeLockActive((v) => !v)}
                style={styles.toggleRow}
              >
                <Text style={styles.popBtnText}>Keep Screen Awake</Text>
                <Text style={{ color: wakeLockActive ? '#10B981' : '#737373', fontWeight: '700', fontSize: 11 }}>
                  {wakeLockActive ? 'ON' : 'OFF'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setShowAmbientClock((v) => !v)}
                style={styles.toggleRow}
              >
                <Text style={styles.popBtnText}>Ambient Wall Clock</Text>
                <Text style={{ color: showAmbientClock ? '#10B981' : '#737373', fontWeight: '700', fontSize: 11 }}>
                  {showAmbientClock ? 'ON' : 'OFF'}
                </Text>
              </TouchableOpacity>

              <View style={styles.optionRow}>
                <Text style={styles.optionLabel}>Brightness</Text>
                <View style={{ flexDirection: 'row', gap: 4 }}>
                  {[0.3, 0.65, 1].map((lvl) => (
                    <TouchableOpacity
                      key={lvl}
                      onPress={() => setBrightness(lvl)}
                      style={[
                        styles.brightChip,
                        Math.abs(brightness - lvl) < 0.05 && styles.brightChipActive,
                      ]}
                    >
                      <Text style={styles.brightText}>{Math.round(lvl * 100)}%</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.optionRow}>
                <Text style={styles.optionLabel}>LED Color</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {LED_COLORS.map((c) => (
                    <TouchableOpacity
                      key={c.hex}
                      onPress={() => setLedColor(c.hex)}
                      style={[
                        styles.colorDot,
                        { backgroundColor: c.hex },
                        ledColor === c.hex && styles.colorDotActive,
                      ]}
                    />
                  ))}
                </View>
              </View>

              <TouchableOpacity onPress={props.onClose} style={styles.exitFullBtn}>
                <MinimizeIcon size={14} color="#FFFFFF" />
                <Text style={styles.popBtnText}>Exit Fullscreen</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000000',
    paddingHorizontal: 18,
    paddingVertical: 14,
    justifyContent: 'space-between',
  },
  hidden: { opacity: 0, pointerEvents: 'none' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  topLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  topLabel: { color: '#A3A3A3', fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  pill: {
    backgroundColor: '#171717',
    borderColor: '#262626',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pillText: { color: '#D4D4D4', fontSize: 11, fontWeight: '600', fontVariant: ['tabular-nums'] },
  pillAlert: { backgroundColor: '#4C0519', borderColor: '#9F1239' },
  pillAlertText: { color: '#FB7185', fontSize: 11, fontWeight: '800' },
  exitBtn: {
    width: 36,
    height: 28,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#262626',
    backgroundColor: '#0A0A0A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ledArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 20,
  },
  ctrlBtn: {
    width: 96,
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#262626',
    backgroundColor: '#080808',
    alignItems: 'center',
    justifyContent: 'center',
  },
  popover: {
    position: 'absolute',
    bottom: 48,
    right: 0,
    width: 280,
    backgroundColor: '#0A0A0A',
    borderColor: '#262626',
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  popHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  popTitle: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: '#000',
    borderColor: '#262626',
    borderWidth: 1,
    borderRadius: 8,
    padding: 3,
    gap: 4,
  },
  modeBtn: { flex: 1, paddingVertical: 6, borderRadius: 6, alignItems: 'center' },
  modeBtnActive: { backgroundColor: '#262626' },
  modeBtnText: { color: '#737373', fontSize: 11, fontWeight: '700' },
  row2: { flexDirection: 'row', gap: 6 },
  popBtn: {
    flex: 1,
    backgroundColor: '#000',
    borderColor: '#262626',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popBtnText: { color: '#E5E5E5', fontSize: 11, fontWeight: '700' },
  toggleRow: {
    backgroundColor: '#000',
    borderColor: '#262626',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  optionLabel: { color: '#A3A3A3', fontSize: 11, fontWeight: '600' },
  brightChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#262626',
    backgroundColor: '#000',
  },
  brightChipActive: { backgroundColor: '#262626', borderColor: '#FFFFFF' },
  brightText: { color: '#E5E5E5', fontSize: 10, fontWeight: '700' },
  colorDot: { width: 18, height: 18, borderRadius: 9, opacity: 0.7 },
  colorDotActive: { borderWidth: 2, borderColor: '#FFFFFF', opacity: 1, transform: [{ scale: 1.1 }] },
  exitFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#171717',
    borderRadius: 8,
    paddingVertical: 9,
  },
});
