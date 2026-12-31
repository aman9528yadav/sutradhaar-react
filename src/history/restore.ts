import { useCallback, useMemo } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import type { HistoryItem, HistoryToolType } from './types';
import { isRecord } from './historyUtils';

export const HISTORY_TOOL_ROUTES: Record<HistoryToolType, '/calculator' | '/converter' | '/timer' | '/stopwatch' | '/datecalc' | '/qr'> = {
  calculator: '/calculator',
  converter: '/converter',
  timer: '/timer',
  stopwatch: '/stopwatch',
  datecalc: '/datecalc',
  qrcode: '/qr',
};

export function parseRestoreHistoryItem(raw?: string | string[]): HistoryItem | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (isRecord(parsed) && typeof parsed.type === 'string' && parsed.type in HISTORY_TOOL_ROUTES) {
      return parsed as unknown as HistoryItem;
    }
  } catch {
    // Ignore malformed route params instead of crashing the tool.
  }
  return null;
}

export function navigateToHistoryTool(item: HistoryItem): void {
  const pathname = HISTORY_TOOL_ROUTES[item.type];
  if (!pathname) return;
  router.push({
    pathname,
    params: { restoreHistoryItem: JSON.stringify(item) },
  });
}

export function useRestoreHistoryItem(): {
  restoreItem: HistoryItem | null;
  clearRestore: () => void;
} {
  const params = useLocalSearchParams<{ restoreHistoryItem?: string }>();
  const raw = params.restoreHistoryItem;
  const restoreItem = useMemo(() => parseRestoreHistoryItem(raw), [raw]);
  const clearRestore = useCallback(() => {
    if (!raw) return;
    try {
      router.setParams({ restoreHistoryItem: '' });
    } catch {
      // Route params are best-effort; restore is still applied once.
    }
  }, [raw]);
  return { restoreItem, clearRestore };
}
