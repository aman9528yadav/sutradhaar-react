import AsyncStorage from '@react-native-async-storage/async-storage';

export interface AppNotification {
  id: string;
  title: string;
  desc: string;
  tag: string;
  toolId?: string;
  createdAt?: number;
}

const STORAGE_KEY = 'sutradhaar_notifications_v1';
type Listener = (items: AppNotification[]) => void;
const listeners = new Set<Listener>();
let cache: AppNotification[] | null = null;

function emit(items: AppNotification[]) {
  listeners.forEach((listener) => {
    try {
      listener(items);
    } catch {
      // Ignore listener errors so other subscribers still update
    }
  });
}

async function readAll(): Promise<AppNotification[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeAll(items: AppNotification[]) {
  cache = items;
  emit(items);
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Notifications are best-effort
  }
}

export function subscribeNotifications(listener: Listener): () => void {
  listeners.add(listener);
  if (cache) {
    listener(cache);
  } else {
    readAll().then((items) => {
      if (cache === null) cache = items;
      listener(cache);
    });
  }
  return () => {
    listeners.delete(listener);
  };
}

export async function addNotification(notification: Omit<AppNotification, 'id'>) {
  const items = cache ?? (await readAll());
  const next = [
    { ...notification, id: `notif-${Date.now()}`, createdAt: Date.now() },
    ...items,
  ].slice(0, 20);
  await writeAll(next);
}

export async function dismissNotificationById(id: string) {
  const items = cache ?? (await readAll());
  await writeAll(items.filter((n) => n.id !== id));
}

export async function clearNotifications() {
  await writeAll([]);
}
