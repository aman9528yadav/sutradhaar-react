import AsyncStorage from '@react-native-async-storage/async-storage';

let ClipboardModule: { setString?: (text: string) => void } | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  ClipboardModule = require('@react-native-clipboard/clipboard')?.default ?? null;
} catch {
  ClipboardModule = null;
}

export function copyToClipboardSafe(text: string) {
  if (ClipboardModule?.setString) {
    ClipboardModule.setString(text);
  }
}

export function getCurrentLocalIsoDate(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatCurrentDisplayTime(now = new Date()) {
  return now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

export function formatIsoToDisplayDate(isoDateStr?: string) {
  const fallbackIso = getCurrentLocalIsoDate();
  const parts = String(isoDateStr || fallbackIso).split('-');
  if (parts.length !== 3) return formatIsoToDisplayDate(fallbackIso);
  const y = Number(parts[0]);
  const m = Number(parts[1]) - 1;
  const d = Number(parts[2]);
  const dt = new Date(Date.UTC(y, m, d));
  if (Number.isNaN(dt.getTime())) return formatIsoToDisplayDate(fallbackIso);
  return dt.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function shiftIsoDate(isoDateStr: string, deltaDays: number) {
  const parts = String(isoDateStr || getCurrentLocalIsoDate()).split('-');
  const dt = new Date(
    Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]) + deltaDays)
  );
  return dt.toISOString().slice(0, 10);
}

export async function readStorage<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function writeStorage<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

export function formatINR(num: number) {
  if (!Number.isFinite(num)) return '₹0';
  const rounded = Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, '');
  const [intPart, decPart] = rounded.split('.');
  const lastThree = intPart.slice(-3);
  const rest = intPart.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  const formattedInt = rest ? `${rest},${lastThree}` : lastThree;
  return decPart ? `₹${formattedInt}.${decPart}` : `₹${formattedInt}`;
}

export function formatRateValue(modalPerQtl: number, unit: 'Qtl' | 'kg') {
  const val = unit === 'kg' ? modalPerQtl / 100 : modalPerQtl;
  if (unit === 'kg') {
    const clean = Number(val.toFixed(2));
    return `₹${clean} / kg`;
  }
  return `${formatINR(val)} / Qtl`;
}
