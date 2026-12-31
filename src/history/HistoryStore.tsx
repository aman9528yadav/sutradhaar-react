import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { HistoryItem, HistoryToolType } from './types';
import {
  formatHistoryTimestamp,
  getHistoryDateGroup,
  historySignature,
  makeHistoryId,
  normalizeHistoryList,
} from './historyUtils';

export const HISTORY_STORAGE_KEY = '@utility_history_v1';
const MAX_HISTORY_ITEMS = 200;
const DUPLICATE_WINDOW_MS = 1500;

export type AddHistoryInput = Omit<
  HistoryItem,
  'id' | 'dateGroup' | 'timestamp' | 'starred' | 'createdAt'
> & {
  id?: string;
  starred?: boolean;
};

interface HistoryStoreValue {
  items: HistoryItem[];
  hydrated: boolean;
  addHistoryItem: (input: AddHistoryInput) => void;
  toggleStar: (id: string) => void;
  deleteItem: (id: string) => void;
  clearByType: (type: HistoryToolType) => void;
  clearAll: () => void;
}

const HistoryStoreContext = createContext<HistoryStoreValue | null>(null);

export const HistoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const itemsRef = useRef<HistoryItem[]>([]);
  const recentSavesRef = useRef<Record<string, number>>({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(HISTORY_STORAGE_KEY);
        if (!cancelled && raw) {
          const loaded = normalizeHistoryList(JSON.parse(raw));
          setItems((prev) => {
            const knownIds = new Set(prev.map((item) => item.id));
            const merged = [...prev, ...loaded.filter((item) => !knownIds.has(item.id))]
              .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
              .slice(0, MAX_HISTORY_ITEMS);
            itemsRef.current = merged;
            return merged;
          });
        }
      } catch {
        // Corrupt or unreadable storage falls back to an empty history.
      } finally {
        if (!cancelled) setHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items)).catch(() => {
      // Storage quota or platform restriction: keep in-memory history working.
    });
  }, [hydrated, items]);

  const addHistoryItem = useCallback((input: AddHistoryInput) => {
    if (!input || !input.type) return;
    const now = Date.now();
    const signature = historySignature(input);
    const lastSave = recentSavesRef.current[signature];
    if (lastSave && now - lastSave < DUPLICATE_WINDOW_MS) return;

    const lastItem = itemsRef.current[0];
    if (
      lastItem &&
      historySignature(lastItem) === signature &&
      now - (lastItem.createdAt ?? 0) < DUPLICATE_WINDOW_MS
    ) {
      return;
    }

    recentSavesRef.current[signature] = now;
    const item: HistoryItem = {
      ...input,
      id: input.id || makeHistoryId(input.type, now),
      dateGroup: getHistoryDateGroup(now, now),
      timestamp: formatHistoryTimestamp(now),
      starred: Boolean(input.starred),
      createdAt: now,
    };
    setItems((prev) => {
      const next = [item, ...prev].slice(0, MAX_HISTORY_ITEMS);
      itemsRef.current = next;
      return next;
    });
  }, []);

  const toggleStar = useCallback((id: string) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, starred: !item.starred } : item)));
  }, []);

  const deleteItem = useCallback((id: string) => {
    setItems((prev) => {
      const next = prev.filter((item) => item.id !== id);
      itemsRef.current = next;
      return next;
    });
  }, []);

  const clearByType = useCallback((type: HistoryToolType) => {
    setItems((prev) => {
      const next = prev.filter((item) => item.type !== type);
      itemsRef.current = next;
      return next;
    });
  }, []);

  const clearAll = useCallback(() => {
    itemsRef.current = [];
    setItems([]);
  }, []);

  const value = useMemo<HistoryStoreValue>(
    () => ({
      items,
      hydrated,
      addHistoryItem,
      toggleStar,
      deleteItem,
      clearByType,
      clearAll,
    }),
    [items, hydrated, addHistoryItem, toggleStar, deleteItem, clearByType, clearAll]
  );

  return <HistoryStoreContext.Provider value={value}>{children}</HistoryStoreContext.Provider>;
};

export function useHistoryStore(): HistoryStoreValue {
  const ctx = useContext(HistoryStoreContext);
  if (!ctx) {
    throw new Error('useHistoryStore must be used inside <HistoryProvider>');
  }
  return ctx;
}
