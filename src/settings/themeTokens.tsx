import {
  SlidersHorizontal,
  Palette,
  RefreshCw,
  Bell,
  Shield,
  Sparkles,
  Database
} from 'lucide-react-native';

export const STORAGE_KEY = 'sutradhaar_settings_rn_v1';

export const ACCENT_OPTIONS: Record<
  string,
  { name: string; hex: string; softLight: string; softDark: string; textDark: string }
> = {
  indigo: {
    name: 'Indigo',
    hex: '#4F46E5',
    softLight: '#EEF2FF',
    softDark: 'rgba(49, 46, 129, 0.55)',
    textDark: '#A5B4FC'
  },
  terracotta: {
    name: 'Terracotta',
    hex: '#C2410C',
    softLight: '#FFF7ED',
    softDark: 'rgba(124, 45, 18, 0.55)',
    textDark: '#FDBA74'
  },
  emerald: {
    name: 'Emerald',
    hex: '#059669',
    softLight: '#ECFDF5',
    softDark: 'rgba(6, 78, 59, 0.55)',
    textDark: '#6EE7B7'
  },
  slate: {
    name: 'Slate',
    hex: '#475569',
    softLight: '#F1F5F9',
    softDark: '#1E293B',
    textDark: '#E2E8F0'
  }
};

export const INITIAL_DEVICES = [
  {
    id: 'dev-1',
    name: 'Pixel 9 Pro • Sutradhaar Mobile',
    location: 'Lucknow, IN • Current device',
    current: true
  },
  {
    id: 'dev-2',
    name: 'MacBook Pro 14" • Chrome',
    location: 'New Delhi, IN • Active 2h ago',
    current: false
  },
  {
    id: 'dev-3',
    name: 'iPad Air • Safari',
    location: 'Bengaluru, IN • Active 3d ago',
    current: false
  }
];

export const ALL_RELEASES = [
  {
    version: 'v2.6.0-beta.1',
    tag: 'Beta',
    date: 'Dec 30, 2026',
    size: '44.5 MB',
    highlights: [
      'Early preview of multi-thread voice dictation',
      'Adaptive AI tone presets for Sutradhaar Pro',
      'Experimental split-screen canvas support'
    ]
  },
  {
    version: 'v2.5.0',
    tag: 'Latest',
    date: 'Dec 28, 2026',
    size: '42.0 MB',
    highlights: [
      'Enhanced Sutradhaar AI thread synthesis with faster streaming',
      'Smoother Light/Dark mode transitions and OLED contrast tuning',
      'Offline draft conflict resolution & background sync fixes',
      'Reduced memory footprint on large workspaces'
    ]
  },
  {
    version: 'v2.4.0',
    tag: 'Stable',
    date: 'Nov 14, 2026',
    size: '38.4 MB',
    highlights: [
      'Added Dark Mode with Midnight Slate, Pure OLED & Deep Indigo presets',
      'Improved Sutradhaar AI inline smart citations',
      'Better offline draft auto-save reliability',
      'Bug fixes & overall performance improvements'
    ]
  },
  {
    version: 'v2.3.2',
    tag: 'Patch',
    date: 'Oct 02, 2026',
    size: '14.2 MB',
    highlights: [
      'Fixed quiet hours notification scheduling on Android 15',
      'Resolved occasional haptic lag on toggle switches',
      'Minor accessibility & contrast improvements'
    ]
  },
  {
    version: 'v2.2.0',
    tag: 'Feature',
    date: 'Aug 19, 2026',
    size: '35.8 MB',
    highlights: [
      'Introduced Workspace Default View switcher (Canvas, Outline, Board)',
      'Added JSON workspace export and encrypted backup restore',
      'New Marathi and Hindi localization support'
    ]
  },
  {
    version: 'v2.0.0',
    tag: 'Major',
    date: 'May 05, 2026',
    size: '56.1 MB',
    highlights: [
      'Redesigned Sutradhaar mobile experience with tactile controls',
      'Launched Sutradhaar Pro AI engine integration',
      'End-to-end encrypted cloud auto-backup and 2FA session management'
    ]
  }
];

export const CATEGORY_KEYWORDS: Record<string, string> = {
  general: 'language english hindi marathi region clock 24 hour startup drafts haptic sound',
  appearance: 'dark mode light mode theme surface oled midnight paper contrast accent indigo emerald terracotta slate text size font compact',
  updates: 'update version download install beta channel release notes wifi changelog v2.5.0 v2.6.0',
  notifications: 'push alerts thread replies ai task digest quiet hours mute schedule',
  privacy: '2fa two factor biometric fingerprint face id lock analytics devices sessions revoke',
  ai: 'sutradhaar pro fast balanced summarize threads citations canvas outline board workspace',
  storage: 'cache clear backup export json import reset storage mb gb help'
};

export const INITIAL_SETTINGS = {
  // General
  language: 'English (India)',
  region: 'India (IST)',
  use24HourClock: false,
  startupScreen: 'Workspace',
  autoSaveDrafts: true,
  hapticFeedback: true,
  soundEffects: false,
  // Appearance
  colorMode: 'light',
  surfaceTheme: 'crisp',
  darkSurfaceTheme: 'midnight',
  accentColor: 'indigo',
  textSize: 'default',
  compactDensity: false,
  // App Update
  autoDownloadUpdates: true,
  betaReleaseChannel: false,
  downloadNetwork: 'Wi-Fi Only',
  // Notifications
  pushNotifications: true,
  threadReplies: true,
  aiTaskCompletions: true,
  dailyDigest: true,
  quietHoursEnabled: true,
  quietHoursRange: '10:00 PM – 7:00 AM',
  // Privacy & Security
  twoFactorAuth: true,
  biometricLock: true,
  analyticsTelemetry: false,
  // Sutradhaar AI & Workspace
  defaultAiModel: 'Sutradhaar Pro',
  autoSummarizeThreads: true,
  smartCitations: true,
  workspaceDefaultView: 'Canvas',
  // Storage & Data
  cloudAutoBackup: true,
  cacheMB: 64
};

export type SettingsState = typeof INITIAL_SETTINGS;

export const SETTINGS_CATEGORIES = [
  {
    id: 'general',
    title: 'General',
    subtitle: 'Language, region, startup & haptics',
    icon: SlidersHorizontal,
    tileBgLight: '#EEF2FF',
    tileBgDark: 'rgba(49, 46, 129, 0.55)',
    iconLight: '#4F46E5',
    iconDark: '#A5B4FC'
  },
  {
    id: 'appearance',
    title: 'Appearance & Theme',
    subtitle: 'Light/Dark mode, surfaces & accent',
    icon: Palette,
    tileBgLight: '#FFF7ED',
    tileBgDark: 'rgba(124, 45, 18, 0.55)',
    iconLight: '#C2410C',
    iconDark: '#FDBA74'
  },
  {
    id: 'updates',
    title: 'App Update',
    subtitle: 'Version info, updates & release notes',
    icon: RefreshCw,
    tileBgLight: '#ECFDF5',
    tileBgDark: 'rgba(6, 78, 59, 0.55)',
    iconLight: '#059669',
    iconDark: '#6EE7B7'
  },
  {
    id: 'notifications',
    title: 'Notifications & Alerts',
    subtitle: 'Push alerts, digest & quiet hours',
    icon: Bell,
    tileBgLight: '#FEFCE8',
    tileBgDark: 'rgba(120, 53, 15, 0.55)',
    iconLight: '#D97706',
    iconDark: '#FCD34D'
  },
  {
    id: 'privacy',
    title: 'Privacy & Security',
    subtitle: '2FA, biometric lock & active devices',
    icon: Shield,
    tileBgLight: '#F0F9FF',
    tileBgDark: 'rgba(12, 74, 110, 0.55)',
    iconLight: '#0284C7',
    iconDark: '#7DD3FC'
  },
  {
    id: 'ai',
    title: 'Sutradhaar AI & Workspace',
    subtitle: 'AI models, summaries & default view',
    icon: Sparkles,
    tileBgLight: '#F5F3FF',
    tileBgDark: 'rgba(76, 29, 149, 0.55)',
    iconLight: '#7C3AED',
    iconDark: '#C4B5FD'
  },
  {
    id: 'storage',
    title: 'Storage, Data & Support',
    subtitle: 'Cache, cloud backup, export & reset',
    icon: Database,
    tileBgLight: '#F1F5F9',
    tileBgDark: '#1E293B',
    iconLight: '#334155',
    iconDark: '#CBD5E1'
  }
];

export function getThemeColors(settings: SettingsState) {
  const isDark = settings.colorMode === 'dark';
  const rawAccent = ACCENT_OPTIONS[settings.accentColor] || ACCENT_OPTIONS.indigo;

  let canvas = '#F8F9FA';
  let card = '#FFFFFF';
  let cardBorder = '#F1F5F9';
  let headerBg = '#F8F9FA';

  if (isDark) {
    if (settings.darkSurfaceTheme === 'oled') {
      canvas = '#000000';
      card = '#0C0E12';
      cardBorder = '#1E293B';
      headerBg = '#000000';
    } else if (settings.darkSurfaceTheme === 'deepIndigo') {
      canvas = '#0D1021';
      card = '#151A33';
      cardBorder = 'rgba(49, 46, 129, 0.55)';
      headerBg = '#0D1021';
    } else {
      canvas = '#0B0F17';
      card = '#131926';
      cardBorder = '#1E293B';
      headerBg = '#0B0F17';
    }
  } else if (settings.surfaceTheme === 'paper') {
    canvas = '#F7F4EF';
    card = '#FFFDF9';
    cardBorder = '#E7E2D8';
    headerBg = '#F7F4EF';
  } else if (settings.surfaceTheme === 'contrast') {
    canvas = '#FFFFFF';
    card = '#FFFFFF';
    cardBorder = '#CBD5E1';
    headerBg = '#FFFFFF';
  }

  return {
    isDark,
    canvas,
    card,
    cardBorder,
    headerBg,
    heading: isDark ? '#F1F5F9' : '#0F172A',
    subtext: isDark ? '#94A3B8' : '#64748B',
    label: isDark ? '#CBD5E1' : '#334155',
    divider: isDark ? '#1E293B' : '#F1F5F9',
    subtleBox: isDark ? '#0F172A' : '#F8FAFC',
    subtleBorder: isDark ? '#1E293B' : '#E2E8F0',
    segmentedTrack: isDark ? '#0F172A' : '#F1F5F9',
    segmentedActive: isDark ? '#1E293B' : '#FFFFFF',
    accent: rawAccent.hex,
    accentSoft: isDark ? rawAccent.softDark : rawAccent.softLight,
    accentText: isDark ? rawAccent.textDark : rawAccent.hex
  };
}

export type ThemeColors = ReturnType<typeof getThemeColors>;