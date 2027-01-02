import { Platform, TextStyle } from 'react-native';

export const FONTS = {
  sans: 'PlusJakartaSans_400Regular',
  sansMedium: 'PlusJakartaSans_500Medium',
  sansSemiBold: 'PlusJakartaSans_600SemiBold',
  sansBold: 'PlusJakartaSans_700Bold',
  sansExtraBold: 'PlusJakartaSans_800ExtraBold',
  mono: 'JetBrainsMono_500Medium',
  monoSemiBold: 'JetBrainsMono_600SemiBold',
  monoBold: 'JetBrainsMono_700Bold',
  monoExtraBold: 'JetBrainsMono_800ExtraBold',
} as const;

export const monoText = (extra?: TextStyle): TextStyle => ({
  fontFamily: FONTS.monoBold,
  fontVariant: ['tabular-nums'],
  ...extra,
});

export interface ThemePalette {
  isDark: boolean;
  appBg: string;
  screenBg: string;
  headerBg: string;
  dockBg: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  border: string;
  borderStrong: string;
  cardGradient: readonly [string, string];
  cardBorder: string;
  heroGradient: readonly [string, string];
  heroBorder: string;
  limeText: string;
  limeBg: string;
  limeBorder: string;
  skyText: string;
  skyBg: string;
  skyBorder: string;
  amberText: string;
  amberBg: string;
  amberBorder: string;
  orangeText: string;
  orangeBg: string;
  orangeBorder: string;
  roseText: string;
  roseBg: string;
  roseBorder: string;
  emeraldText: string;
  surfaceSubtle: string;
  surfaceHover: string;
  inputBg: string;
  ringTrack: string;
  dockIndicator: string;
  shadowColor: string;
}

export const DARK_THEME: ThemePalette = {
  isDark: true,
  appBg: '#040508',
  screenBg: '#090B10',
  headerBg: 'rgba(9, 11, 16, 0.85)',
  dockBg: 'rgba(9, 11, 16, 0.90)',
  text: '#F1F5F9',
  textMuted: '#94A3B8',
  textSubtle: '#64748B',
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.14)',
  cardGradient: ['rgba(22, 27, 40, 0.88)', 'rgba(13, 16, 25, 0.96)'],
  cardBorder: 'rgba(255, 255, 255, 0.08)',
  heroGradient: ['#151A28', '#0B0E17'],
  heroBorder: 'rgba(255, 255, 255, 0.08)',
  limeText: '#A3E635',
  limeBg: 'rgba(255, 255, 255, 0.03)',
  limeBorder: 'rgba(255, 255, 255, 0.08)',
  skyText: '#38BDF8',
  skyBg: 'rgba(255, 255, 255, 0.03)',
  skyBorder: 'rgba(255, 255, 255, 0.08)',
  amberText: '#FBBF24',
  amberBg: 'rgba(255, 255, 255, 0.03)',
  amberBorder: 'rgba(255, 255, 255, 0.08)',
  orangeText: '#FDBA74',
  orangeBg: 'rgba(255, 255, 255, 0.03)',
  orangeBorder: 'rgba(255, 255, 255, 0.08)',
  roseText: '#FB7185',
  roseBg: 'rgba(255, 255, 255, 0.03)',
  roseBorder: 'rgba(255, 255, 255, 0.08)',
  emeraldText: '#34D399',
  surfaceSubtle: 'rgba(255, 255, 255, 0.03)',
  surfaceHover: 'rgba(255, 255, 255, 0.06)',
  inputBg: 'rgba(9, 11, 16, 0.90)',
  ringTrack: 'rgba(255, 255, 255, 0.06)',
  dockIndicator: 'rgba(255, 255, 255, 0.08)',
  shadowColor: '#000000',
};

export const LIGHT_THEME: ThemePalette = {
  isDark: false,
  appBg: '#E2E8F0',
  screenBg: '#F4F6FA',
  headerBg: 'rgba(244, 246, 250, 0.90)',
  dockBg: 'rgba(255, 255, 255, 0.95)',
  text: '#0F172A',
  textMuted: '#475569',
  textSubtle: '#64748B',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  cardGradient: ['rgba(255, 255, 255, 0.98)', 'rgba(255, 255, 255, 0.92)'],
  cardBorder: '#FFFFFF',
  heroGradient: ['#FFFFFF', '#FFFFFF'],
  heroBorder: '#FFFFFF',
  limeText: '#4D7C0F',
  limeBg: '#FFFFFF',
  limeBorder: '#E2E8F0',
  skyText: '#0369A1',
  skyBg: '#FFFFFF',
  skyBorder: '#E2E8F0',
  amberText: '#92400E',
  amberBg: '#FFFFFF',
  amberBorder: '#E2E8F0',
  orangeText: '#9A3412',
  orangeBg: '#FFFFFF',
  orangeBorder: '#E2E8F0',
  roseText: '#BE123C',
  roseBg: '#FFFFFF',
  roseBorder: '#E2E8F0',
  emeraldText: '#047857',
  surfaceSubtle: '#FFFFFF',
  surfaceHover: '#F1F5F9',
  inputBg: '#FFFFFF',
  ringTrack: '#E2E8F0',
  dockIndicator: '#E2E8F0',
  shadowColor: '#0F172A',
};

export const RADII = {
  hero: 26,
  card: 24,
  cardSm: 22,
  ticker: 20,
  control: 16,
  badge: 16,
  pill: 999,
} as const;

export const CARD_SHADOW = (isDark: boolean) =>
  Platform.select({
    ios: {
      shadowColor: isDark ? '#000000' : '#0F172A',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: isDark ? 0.55 : 0.08,
      shadowRadius: isDark ? 20 : 16,
    },
    android: {
      elevation: isDark ? 10 : 4,
    },
  });

export const LIME_BUTTON_GRADIENT = ['#FFFFFF', '#F1F5F9'] as const;

export const TOOL_GRADIENTS: Record<string, readonly [string, string, ...string[]]> = {
  calculator: ['#FBBF24', '#EA580C'],
  calendar: ['#38BDF8', '#2563EB'],
  converter: ['#22D3EE', '#0D9488'],
  budget: ['#A3E635', '#059669'],
  timer: ['#FB7185', '#DB2777'],
  stopwatch: ['#A78BFA', '#4F46E5'],
  khata: ['#34D399', '#15803D'],
  vault: ['#FBBF24', '#CA8A04'],
  emi: ['#3B82F6', '#4338CA'],
  discount: ['#EC4899', '#E11D48'],
  split: ['#2DD4BF', '#0891B2'],
  warranty: ['#FB923C', '#DC2626'],
  mandi: ['#84CC16', '#16A34A'],
  qr: ['#A855F7', '#4F46E5'],
  datecalc: ['#0EA5E9', '#0891B2'],
  history: ['#94A3B8', '#475569'],
  notes: ['#FACC15', '#D97706'],
  habit: ['#10B981', '#059669'],
  todo: ['#4F46E5', '#9333EA'],
  docvault: ['#60A5FA', '#1D4ED8'],
  copilot: ['#A3E635', '#22D3EE', '#6366F1'],
};
