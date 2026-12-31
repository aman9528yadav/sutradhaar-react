export const COLORS = {
  emerald: '#059669',
  emeraldDark: '#047857',
  emeraldLight: '#10B981',
  amber: '#F59E0B',
  amberDark: '#D97706',
  rose: '#F43F5E',
  roseDark: '#E11D48',
  sky: '#0284C7',
};

export interface ThemeTokens {
  darkMode: boolean;
  bgPage: string;
  bgCard: string;
  bgTile: string;
  border: string;
  borderTile: string;
  textPrimary: string;
  textSub: string;
  dockBg: string;
  dockBorder: string;
  ringTrack: string;
  accent: string;
  accentText: string;
  swHeroBg: string;
  swHeroBorder: string;
  swHeroText: string;
  swHeroSub: string;
  swHeroDivider: string;
}

export function getTheme(darkMode: boolean): ThemeTokens {
  if (darkMode) {
    return {
      darkMode: true,
      bgPage: '#020617',
      bgCard: '#0F172A',
      bgTile: '#1E293B',
      border: '#1E293B',
      borderTile: '#334155',
      textPrimary: '#F1F5F9',
      textSub: '#94A3B8',
      dockBg: 'rgba(2, 6, 23, 0.94)',
      dockBorder: '#1E293B',
      ringTrack: '#1E293B',
      accent: COLORS.emerald,
      accentText: '#10B981',
      swHeroBg: '#0F172A',
      swHeroBorder: '#1E293B',
      swHeroText: '#FFFFFF',
      swHeroSub: '#CBD5E1',
      swHeroDivider: 'rgba(255,255,255,0.1)',
    };
  }

  return {
    darkMode: false,
    bgPage: '#F8FAFC',
    bgCard: '#FFFFFF',
    bgTile: '#F8FAFC',
    border: '#E2E8F0',
    borderTile: '#E2E8F0',
    textPrimary: '#0F172A',
    textSub: '#64748B',
    dockBg: 'rgba(255, 255, 255, 0.94)',
    dockBorder: '#E2E8F0',
    ringTrack: '#E2E8F0',
    accent: COLORS.emerald,
    accentText: COLORS.emerald,
    swHeroBg: '#FFFFFF',
    swHeroBorder: '#E2E8F0',
    swHeroText: '#0F172A',
    swHeroSub: '#475569',
    swHeroDivider: '#E2E8F0',
  };
}
