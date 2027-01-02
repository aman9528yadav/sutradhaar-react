import {
  Globe,
  Moon,
  Download,
  Bell,
  Lock,
  Laptop,
  HardDrive,
} from 'lucide-react-native';

export const STORAGE_KEY = 'sutradhaar_settings_rn_v1';

export type ThemeColors = {
  isDark: boolean;
  canvas: string;
  headerBg: string;
  divider: string;
  heading: string;
  subtext: string;
  label: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  subtleBorder: string;
  border: string;
  card: string;
  cardBorder: string;
  segmentedTrack: string;
  segmentedActive: string;
  subtleBox: string;
};

export type SettingsState = {
  colorMode: 'light' | 'dark';
  accentColor: string;
  language: string;
  startupScreen: string;
  textSize: string;
  pushNotifications: boolean;
  twoFactorAuth: boolean;
  compactDensity: boolean;
  autoSaveDrafts: boolean;
  hapticFeedback: boolean;
  soundEffects: boolean;
  region: string;
  use24HourClock: boolean;
  darkSurfaceTheme: string;
  surfaceTheme: string;
  defaultAiModel: string;
  workspaceDefaultView: string;
  cacheMB: number;
  cloudAutoBackup: boolean;
  autoDownloadUpdates: boolean;
  betaReleaseChannel: boolean;
  downloadNetwork: string;
  quietHoursEnabled: boolean;
  quietHoursRange: string;
  threadReplies: boolean;
  aiTaskCompletions: boolean;
  dailyDigest: boolean;
  biometricLock: boolean;
  analyticsTelemetry: boolean;
  autoSummarizeThreads: boolean;
  smartCitations: boolean;
};

export const INITIAL_SETTINGS: SettingsState = {
  colorMode: 'light',
  accentColor: 'indigo',
  language: 'English (India)',
  startupScreen: 'Dashboard',
  textSize: 'Medium',
  pushNotifications: true,
  twoFactorAuth: false,
  compactDensity: false,
  autoSaveDrafts: true,
  hapticFeedback: true,
  soundEffects: true,
  region: 'India',
  use24HourClock: false,
  darkSurfaceTheme: 'deepIndigo',
  surfaceTheme: 'paper',
  defaultAiModel: 'Sutradhaar AI',
  workspaceDefaultView: 'Home',
  cacheMB: 142,
  cloudAutoBackup: true,
  autoDownloadUpdates: false,
  betaReleaseChannel: false,
  downloadNetwork: 'Wi-Fi',
  quietHoursEnabled: false,
  quietHoursRange: '10 PM – 7 AM',
  threadReplies: true,
  aiTaskCompletions: true,
  dailyDigest: true,
  biometricLock: false,
  analyticsTelemetry: true,
  autoSummarizeThreads: true,
  smartCitations: true,
};

export const ACCENT_OPTIONS: Record<string, { name: string; hex: string; accentSoft: string; accentText: string; softDark: string; softLight: string }> = {
  indigo: { name: 'Indigo', hex: '#4F46E5', accentSoft: '#E0E7FF', accentText: '#4F46E5', softDark: '#312E81', softLight: '#EEF2FF' },
  emerald: { name: 'Emerald', hex: '#10B981', accentSoft: '#D1FAE5', accentText: '#10B981', softDark: '#065F46', softLight: '#ECFDF5' },
  amber: { name: 'Amber', hex: '#D97706', accentSoft: '#FEF3C7', accentText: '#D97706', softDark: '#92400E', softLight: '#FFFBEB' },
  rose: { name: 'Rose', hex: '#F43F5E', accentSoft: '#FFF1F2', accentText: '#F43F5E', softDark: '#9F1239', softLight: '#FFF1F2' },
};

export const INITIAL_DEVICES = [
  { id: 'd1', name: 'Personal Phone', location: 'Home', current: true },
  { id: 'd2', name: 'Work Tablet', location: 'Office', current: false },
];

export const ALL_RELEASES = [
  { tag: 'Stable', version: 'v2.5.0', date: 'Oct 2026', size: '42 MB', highlights: ['Stable release'], build: 'Build 2501', sizeMB: 42, summary: 'Stable release' },
  { tag: 'Beta', version: 'v2.6.0-beta.1', date: 'Dec 2026', size: '44 MB', highlights: ['Beta preview'], build: 'Build 2601-beta', sizeMB: 44, summary: 'Beta preview' },
  { tag: 'Patch', version: 'v2.5.1', date: 'Nov 2026', size: '8 MB', highlights: ['Patch release'], build: 'Build 2502', sizeMB: 8, summary: 'Patch release' },
  { tag: 'Feature', version: 'v2.6.0', date: 'Jan 2027', size: '45 MB', highlights: ['Feature release'], build: 'Build 2600', sizeMB: 45, summary: 'Feature release' },
  { tag: 'Major', version: 'v3.0.0', date: 'Mar 2027', size: '60 MB', highlights: ['Major release'], build: 'Build 3000', sizeMB: 60, summary: 'Major release' },
];

export const CATEGORY_KEYWORDS: Record<string, string> = {
  general: 'language startup screen text size',
  appearance: 'dark mode light theme accent color',
  updates: 'update version install download',
  notifications: 'push alerts notifications reminders',
  privacy: '2FA two factor biometric devices',
  security: 'security pin lock app lock biometric fingerprint face id protect',
  ai: 'ai model workspace default view',
  storage: 'cache backup storage cloud',
};

export const SETTINGS_CATEGORIES = [
  {
    id: 'general',
    title: 'General',
    subtitle: 'Language, startup screen, text size',
    icon: Globe,
    tileBgDark: 'rgba(16, 185, 129, 0.15)',
    tileBgLight: '#ECFDF5',
    iconDark: '#34D399',
    iconLight: '#047857',
  },
  {
    id: 'appearance',
    title: 'Appearance',
    subtitle: 'Dark mode, theme, accent color',
    icon: Moon,
    tileBgDark: 'rgba(99, 102, 241, 0.15)',
    tileBgLight: '#EEF2FF',
    iconDark: '#6366F1',
    iconLight: '#4338CA',
  },
  {
    id: 'updates',
    title: 'Updates',
    subtitle: 'App version and auto-update',
    icon: Download,
    tileBgDark: 'rgba(59, 130, 246, 0.15)',
    tileBgLight: '#EFF6FF',
    iconDark: '#3B82F6',
    iconLight: '#2563EB',
  },
  {
    id: 'notifications',
    title: 'Notifications',
    subtitle: 'Push alerts and reminders',
    icon: Bell,
    tileBgDark: 'rgba(234, 179, 8, 0.15)',
    tileBgLight: '#FFFBEB',
    iconDark: '#CA8A04',
    iconLight: '#A16207',
  },
  {
    id: 'privacy',
    title: 'Privacy',
    subtitle: '2FA and linked devices',
    icon: Lock,
    tileBgDark: 'rgba(239, 68, 68, 0.15)',
    tileBgLight: '#FEF2F2',
    iconDark: '#EF4444',
    iconLight: '#B91C1C',
  },
  {
    id: 'security',
    title: 'Security',
    subtitle: 'PIN lock, biometrics & app lock',
    icon: Lock,
    tileBgDark: 'rgba(16, 185, 129, 0.15)',
    tileBgLight: '#ECFDF5',
    iconDark: '#10B981',
    iconLight: '#047857',
  },
  {
    id: 'ai',
    title: 'AI',
    subtitle: 'Default model and workspace view',
    icon: Laptop,
    tileBgDark: 'rgba(139, 92, 246, 0.15)',
    tileBgLight: '#F5F3FF',
    iconDark: '#8B5CF6',
    iconLight: '#6D28D9',
  },
  {
    id: 'storage',
    title: 'Storage',
    subtitle: 'Cache and cloud backup',
    icon: HardDrive,
    tileBgDark: 'rgba(16, 185, 129, 0.15)',
    tileBgLight: '#ECFDF5',
    iconDark: '#10B981',
    iconLight: '#059669',
  },
];

export const getThemeColors = (settings: SettingsState, isDarkOverride?: boolean): ThemeColors => {
  const isDark = isDarkOverride !== undefined ? isDarkOverride : settings.colorMode === 'dark';
  const accent = (ACCENT_OPTIONS[settings.accentColor] || ACCENT_OPTIONS.indigo).accentText;
  return {
    isDark,
    canvas: isDark ? '#090B10' : '#F4F6FA',
    headerBg: isDark ? 'rgba(9, 11, 16, 0.9)' : 'rgba(244, 246, 250, 0.9)',
    divider: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0',
    heading: isDark ? '#F1F5F9' : '#0F172A',
    subtext: isDark ? '#94A3B8' : '#475569',
    label: isDark ? '#CBD5E1' : '#334155',
    accent,
    accentSoft: (ACCENT_OPTIONS[settings.accentColor] || ACCENT_OPTIONS.indigo).accentSoft,
    accentText: accent,
    subtleBorder: isDark ? 'rgba(255,255,255,0.06)' : '#CBD5E1',
    border: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0',
    card: isDark ? '#0F172A' : '#FFFFFF',
    cardBorder: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0',
    segmentedTrack: isDark ? '#1E293B' : '#F1F5F9',
    segmentedActive: accent,
    subtleBox: isDark ? '#111827' : '#F8FAFC',
  };
};
