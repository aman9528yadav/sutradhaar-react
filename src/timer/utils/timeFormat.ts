export interface TimerStage {
  id: string;
  name: string;
  durationSec: number;
}

export interface SavedTimer {
  id: string;
  label: string;
  durationSec: number;
}

export interface LapRecord {
  id: string;
  num: number;
  lapMs: number;
  splitMs: number;
  deltaMs: number;
  note: string;
}

export type AppMode = 'timer' | 'stopwatch';
export type TimerStyle = 'single' | 'sequence';
export type ChimeTone = 'bell' | 'digital' | 'marimba';
export type LapView = 'both' | 'lap' | 'split';

export const DEFAULT_STAGES: TimerStage[] = [
  { id: 's1', name: 'Warmup', durationSec: 60 },
  { id: 's2', name: 'Deep Work', durationSec: 1500 },
  { id: 's3', name: 'Rest', durationSec: 300 },
];

export const DEFAULT_SAVED_TIMERS: SavedTimer[] = [
  { id: 't1', label: 'Pomodoro Focus', durationSec: 1500 },
  { id: 't2', label: 'Green Tea Steep', durationSec: 180 },
  { id: 't3', label: 'HIIT Plank Hold', durationSec: 60 },
];

export function formatCountdown(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatStopwatch(ms: number) {
  const safe = Math.max(0, Math.floor(ms));
  const totalSec = Math.floor(safe / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const cs = Math.floor((safe % 1000) / 10);
  const main = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const centis = String(cs).padStart(2, '0');
  return { main, centis, full: `${main}.${centis}` };
}

export function formatEndClock(remainingMs: number): string {
  const d = new Date(Date.now() + Math.max(0, remainingMs));
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
