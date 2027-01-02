import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AppMode,
  ChimeTone,
  DEFAULT_SAVED_TIMERS,
  DEFAULT_STAGES,
  LapRecord,
  LapView,
  SavedTimer,
  TimerStage,
  TimerStyle,
} from '../utils/timeFormat';

const STORAGE_KEY = 'sutradhaar_timer_stopwatch_rn_v1';

export interface PersistedState {
  darkMode: boolean;
  mode: AppMode;
  muted: boolean;
  chimeTone: ChimeTone;
  voiceAnnounce: boolean;
  ledColor: string;
  timerStyle: TimerStyle;
  timerLabel: string;
  baseDurationSec: number;
  stages: TimerStage[];
  sequenceRounds: number;
  savedTimers: SavedTimer[];
  targetPaceSec: number;
  timerRunning?: boolean;
  timerEndTs?: number | null;
  pausedRemainingMs?: number;
  stageIndex?: number;
  currentRound?: number;
  repeatLoop?: boolean;
  timerDoneAlert?: boolean;
  swRunning?: boolean;
  swStartTs?: number | null;
  swAccumulatedMs?: number;
  laps?: LapRecord[];
  lapView?: LapView;
  preStartEnabled?: boolean;
}

export const INITIAL_STATE: PersistedState = {
  darkMode: false,
  mode: 'timer',
  muted: false,
  chimeTone: 'bell',
  voiceAnnounce: false,
  ledColor: '#FFFFFF',
  timerStyle: 'single',
  timerLabel: 'Focus Sprint',
  baseDurationSec: 1500,
  stages: DEFAULT_STAGES,
  sequenceRounds: 1,
  savedTimers: DEFAULT_SAVED_TIMERS,
  targetPaceSec: 0,
};

export function useTimerStorage() {
  const [hydrated, setHydrated] = useState(false);
  const [savedState, setSavedState] = useState<PersistedState>(INITIAL_STATE);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          setSavedState({ ...INITIAL_STATE, ...parsed });
        }
      } catch {
        // Fallback to defaults
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  const persistState = async (next: PersistedState) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore write errors
    }
  };

  return { hydrated, savedState, persistState };
}
