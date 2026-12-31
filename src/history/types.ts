export type HistoryToolType =
  | 'calculator'
  | 'converter'
  | 'timer'
  | 'stopwatch'
  | 'datecalc'
  | 'qrcode';

export interface LapSplit {
  lap: number;
  split: string;
  total: string;
  isBest?: boolean;
}

export interface HistoryItem {
  id: string;
  type: HistoryToolType;
  dateGroup: 'Today' | 'Yesterday' | 'Earlier this week';
  timestamp: string;
  starred?: boolean;
  createdAt?: number;
  // calculator
  label?: string;
  expression?: string;
  result?: string;
  subNote?: string;
  // converter
  category?: string;
  fromUnit?: string;
  toUnit?: string;
  fromValue?: string;
  toValue?: string;
  rateInfo?: string;
  // timer
  presetName?: string;
  duration?: string;
  status?: string;
  // stopwatch
  sessionName?: string;
  totalDuration?: string;
  lapsCount?: number;
  bestLap?: string;
  laps?: LapSplit[];
  // datecalc
  mode?: string;
  query?: string;
  breakdown?: string;
  // qrcode
  title?: string;
  qrType?: 'Wi-Fi' | 'URL' | 'Contact' | string;
  action?: string;
  payload?: string;
  displayValue?: string;
  // typed per-tool state so reuse can restore inputs without loss
  toolState?: Record<string, unknown>;
}
