import type { HistoryItem, HistoryToolType } from './types';

export const HISTORY_TOOL_TYPES: HistoryToolType[] = [
  'calculator',
  'converter',
  'timer',
  'stopwatch',
  'datecalc',
  'qrcode',
];

const DAY_MS = 24 * 60 * 60 * 1000;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function makeHistoryId(type: HistoryToolType, now = Date.now()): string {
  return `hist-${type}-${now}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getHistoryDateGroup(
  timestamp: number,
  now = Date.now()
): HistoryItem['dateGroup'] {
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const start = todayStart.getTime();
  if (timestamp >= start) return 'Today';
  if (timestamp >= start - DAY_MS) return 'Yesterday';
  return 'Earlier this week';
}

export function formatHistoryTimestamp(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function historySignature(item: Partial<HistoryItem>): string {
  return JSON.stringify({
    type: item.type ?? '',
    label: item.label ?? '',
    expression: item.expression ?? '',
    result: item.result ?? '',
    subNote: item.subNote ?? '',
    category: item.category ?? '',
    fromUnit: item.fromUnit ?? '',
    toUnit: item.toUnit ?? '',
    fromValue: item.fromValue ?? '',
    toValue: item.toValue ?? '',
    rateInfo: item.rateInfo ?? '',
    presetName: item.presetName ?? '',
    duration: item.duration ?? '',
    status: item.status ?? '',
    sessionName: item.sessionName ?? '',
    totalDuration: item.totalDuration ?? '',
    lapsCount: item.lapsCount ?? 0,
    bestLap: item.bestLap ?? '',
    laps: item.laps ?? [],
    mode: item.mode ?? '',
    query: item.query ?? '',
    breakdown: item.breakdown ?? '',
    title: item.title ?? '',
    qrType: item.qrType ?? '',
    action: item.action ?? '',
    payload: item.payload ?? '',
    displayValue: item.displayValue ?? '',
    toolState: item.toolState ?? null,
  });
}

export function normalizeHistoryItem(raw: unknown, now = Date.now()): HistoryItem | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.type !== 'string' || !HISTORY_TOOL_TYPES.includes(raw.type as HistoryToolType)) {
    return null;
  }
  const type = raw.type as HistoryToolType;
  const createdAt =
    typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt) ? raw.createdAt : now;
  const item: HistoryItem = {
    ...(raw as unknown as HistoryItem),
    id: typeof raw.id === 'string' && raw.id ? raw.id : makeHistoryId(type, createdAt),
    type,
    dateGroup: getHistoryDateGroup(createdAt, now),
    timestamp:
      typeof raw.timestamp === 'string' && raw.timestamp
        ? raw.timestamp
        : formatHistoryTimestamp(createdAt),
    starred: Boolean(raw.starred),
    createdAt,
  };
  if (raw.laps !== undefined && !Array.isArray(raw.laps)) delete item.laps;
  if (!isRecord(raw.toolState)) delete item.toolState;
  return item;
}

export function normalizeHistoryList(raw: unknown, now = Date.now()): HistoryItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: HistoryItem[] = [];
  for (const entry of raw) {
    const item = normalizeHistoryItem(entry, now);
    if (!item || seen.has(item.id)) continue;
    seen.add(item.id);
    result.push(item);
    if (result.length >= 200) break;
  }
  return result;
}
