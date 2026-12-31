import React from 'react';
import {
  Home,
  ShieldCheck,
  Smartphone,
  Tv,
  Wind,
  Headphones,
  Wrench,
  Car,
  Sofa,
} from 'lucide-react-native';

// ============================================================================
// Constants & Helpers
// ============================================================================
export const STORAGE_KEY = 'warranty_vault_items_v3';
export const PREFS_STORAGE_KEY = 'warranty_vault_prefs_v2';

export const CATEGORIES = [
  'All',
  'Electronics',
  'Appliances',
  'Home & Living',
  'Automotive',
  'Tools',
];

export const FORM_CATEGORIES = [
  'Electronics',
  'Appliances',
  'Home & Living',
  'Automotive',
  'Tools',
];

export const DURATIONS_MONTHS = [6, 12, 18, 24, 36, 60];
export const CADENCE_OPTIONS = [90, 30, 7];

export function getTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function calculateExpirationDate(purchaseDateStr, durationMonths) {
  try {
    if (!purchaseDateStr) return '';
    const parts = purchaseDateStr.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return '';
    const [year, month, day] = parts;
    const targetMonthIndex = month - 1 + Number(durationMonths || 12);
    const targetYear = year + Math.floor(targetMonthIndex / 12);
    const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
    const maxDay = new Date(targetYear, normalizedMonth + 1, 0).getDate();
    const clampedDay = Math.min(day, maxDay);
    return `${String(targetYear).padStart(4, '0')}-${String(
      normalizedMonth + 1
    ).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
  } catch {
    return purchaseDateStr;
  }
}

export function getWarrantyMetrics(item, cadenceDays = 30) {
  const todayStr = getTodayStr();
  const start = new Date(`${item.purchaseDate}T00:00:00`);
  const end = new Date(`${item.expirationDate}T00:00:00`);
  const now = new Date(`${todayStr}T00:00:00`);

  const msPerDay = 1000 * 60 * 60 * 24;
  const totalDays = Math.max(1, Math.round((end - start) / msPerDay));
  const remainingDays = Math.round((end - now) / msPerDay);
  const elapsedDays = totalDays - remainingDays;
  const progressPercent = Math.min(100, Math.max(0, (elapsedDays / totalDays) * 100));

  const elapsedSincePurchase = Math.max(0, Math.round((now - start) / msPerDay));
  const returnWindowDays = Number(item.returnWindowDays) || 0;
  const returnDaysLeft = returnWindowDays - elapsedSincePurchase;

  let status = 'Active';
  if (remainingDays < 0) status = 'Expired';
  else if (remainingDays <= cadenceDays) status = 'Expiring Soon';

  return {
    totalDays,
    remainingDays,
    progressPercent,
    status,
    returnDaysLeft,
    hasActiveReturnWindow: returnWindowDays > 0 && returnDaysLeft >= 0,
  };
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return '—';
  try {
    const d = new Date(`${dateStr}T00:00:00`);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

export function formatINR(amount) {
  const num = Number(amount) || 0;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(num);
  } catch {
    return `₹${Math.round(num).toLocaleString('en-IN')}`;
  }
}

export function getItemIcon(item) {
  const lower = (item.name || '').toLowerCase();
  if (lower.includes('iphone') || lower.includes('phone') || lower.includes('pixel')) {
    return Smartphone;
  }
  if (lower.includes('headphone') || lower.includes('xm5') || lower.includes('buds')) {
    return Headphones;
  }
  if (lower.includes('tv') || lower.includes('oled')) return Tv;
  if (lower.includes('fridge') || lower.includes('refrigerator') || lower.includes('vacuum') || lower.includes('dyson')) {
    return Wind;
  }
  switch (item.category) {
    case 'Appliances':
      return Wind;
    case 'Home & Living':
      return Sofa;
    case 'Automotive':
      return Car;
    case 'Tools':
      return Wrench;
    default:
      return ShieldCheck;
  }
}

// ============================================================================
// Theme Tokens
// ============================================================================
export function getTheme(darkMode) {
  return darkMode
    ? {
        bg: '#020617',
        surface: '#0f172a',
        surfaceAlt: '#1e293b',
        border: '#1e293b',
        text: '#f8fafc',
        textMuted: '#94a3b8',
        primary: '#10b981',
        primaryDark: '#059669',
        primarySoft: 'rgba(16,185,129,0.16)',
        amber: '#f59e0b',
        amberSoft: 'rgba(245,158,11,0.16)',
        rose: '#f43f5e',
        roseSoft: 'rgba(244,63,94,0.16)',
        navBg: '#0f172a',
      }
    : {
        bg: '#f8faf9',
        surface: '#ffffff',
        surfaceAlt: '#f1f5f9',
        border: '#e2e8f0',
        text: '#0f172a',
        textMuted: '#64748b',
        primary: '#059669',
        primaryDark: '#047857',
        primarySoft: '#ecfdf5',
        amber: '#d97706',
        amberSoft: '#fffbeb',
        rose: '#e11d48',
        roseSoft: '#fff1f2',
        navBg: '#ffffff',
      };
}
