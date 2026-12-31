import React from 'react';
import {
  CheckCircle2,
  Droplets,
  Footprints,
  BookMarked,
  Dumbbell,
  Brain,
  Coffee,
  MoonStar,
  HeartPulse,
  Briefcase,
  Wallet,
  Sprout,
  Target,
  Sunrise,
  Sunset,
  Smile,
  Zap,
  ShieldCheck,
  Music,
  Laptop,
  Award,
} from 'lucide-react-native';

export const THEME_ORDER = ['emerald', 'rose', 'indigo', 'amber', 'slate'] as const;

export const THEMES: Record<string, any> = {
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    primary: '#10b981',
    darkShellBg: '#061a14',
    darkCardBg: '#0b261e',
    darkCardBorder: '#153b30',
    darkSubTileBg: '#0e3127',
    lightShellBg: '#f3fbf7',
    lightCardBg: '#ffffff',
    lightCardBorder: '#cdeadd',
    lightSubTileBg: '#e8f7f0',
  },
  rose: {
    id: 'rose',
    label: 'Rose',
    primary: '#f43f5e',
    darkShellBg: '#1c070d',
    darkCardBg: '#2b0b15',
    darkCardBorder: '#471323',
    darkSubTileBg: '#370e1b',
    lightShellBg: '#fdf5f7',
    lightCardBg: '#ffffff',
    lightCardBorder: '#f7d2dc',
    lightSubTileBg: '#fbe8ee',
  },
  indigo: {
    id: 'indigo',
    label: 'Indigo',
    primary: '#6366f1',
    darkShellBg: '#090b1e',
    darkCardBg: '#101433',
    darkCardBorder: '#1d2459',
    darkSubTileBg: '#151a42',
    lightShellBg: '#f5f6fe',
    lightCardBg: '#ffffff',
    lightCardBorder: '#d7dbfb',
    lightSubTileBg: '#e9ecfc',
  },
  amber: {
    id: 'amber',
    label: 'Amber',
    primary: '#f59e0b',
    darkShellBg: '#1b1105',
    darkCardBg: '#291a08',
    darkCardBorder: '#452c0e',
    darkSubTileBg: '#36220a',
    lightShellBg: '#fef9f0',
    lightCardBg: '#ffffff',
    lightCardBorder: '#f8e2b8',
    lightSubTileBg: '#fdf0d5',
  },
  slate: {
    id: 'slate',
    label: 'Slate',
    primary: '#0ea5e9',
    darkShellBg: '#07131d',
    darkCardBg: '#0d2030',
    darkCardBorder: '#18364f',
    darkSubTileBg: '#11293e',
    lightShellBg: '#f2f8fc',
    lightCardBg: '#ffffff',
    lightCardBorder: '#cce4f6',
    lightSubTileBg: '#e3f1fb',
  },
};

export const ICON_MAP: Record<string, any> = {
  droplets: Droplets,
  footprints: Footprints,
  yoga: Sprout,
  book: BookMarked,
  dumbbell: Dumbbell,
  brain: Brain,
  coffee: Coffee,
  moon: MoonStar,
  heart: HeartPulse,
  briefcase: Briefcase,
  wallet: Wallet,
  target: Target,
  check: CheckCircle2,
  sunrise: Sunrise,
  sunset: Sunset,
  smile: Smile,
  zap: Zap,
  shield: ShieldCheck,
  music: Music,
  laptop: Laptop,
  award: Award,
};

export function HabitIcon({ iconKey = 'target', size = 16, color = '#18181b' }: any) {
  const Comp = ICON_MAP[iconKey] || Target;
  return <Comp size={size} color={color} strokeWidth={2.2} />;
}

export const CATEGORIES = [
  'Health',
  'Fitness',
  'Mindfulness',
  'Study',
  'Productivity',
  'Personal Growth',
  'Finance',
  'Lifestyle',
];

export const ROUTINE_PACKS = [
  {
    id: 'morning-reset',
    title: 'Morning Reset',
    subtitle: 'Hydrate, stretch & focus early',
    habits: [
      {
        title: 'Drink Water',
        category: 'Health',
        routine: 'morning',
        icon: 'droplets',
        trackingType: 'counter',
        targetValue: 10,
        unit: 'glasses',
        quickIncrements: [1, 2],
        reminderMode: 'off',
        reminderTimes: [],
      },
      {
        title: 'Morning Yoga',
        category: 'Mindfulness',
        routine: 'morning',
        icon: 'yoga',
        trackingType: 'timer',
        targetValue: 10,
        unit: 'mins',
        quickIncrements: [5, 10],
        reminderMode: 'off',
        reminderTimes: [],
      },
    ],
  },
];

export function createInitialData(todayKey: string) {
  const starterHabits = ROUTINE_PACKS[0].habits.map((item, idx) => ({
    ...item,
    id: `starter-morning-${idx + 1}`,
    isStarterPackHabit: true,
    scheduleType: 'daily',
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    intervalDays: 1,
    startDate: todayKey,
    status: 'active',
    notes: ROUTINE_PACKS[0].subtitle,
    subSteps: [] as string[],
  }));

  return {
    habits: starterHabits,
    logs: {} as Record<string, Record<string, any[]>>,
    restDays: {} as Record<string, Record<string, boolean>>,
    checkedSubSteps: {} as Record<string, Record<string, number[]>>,
    journals: {} as Record<string, { mood: string; reflection: string; updatedAt: string }>,
    settings: {
      darkMode: false,
      themeId: 'emerald',
      notificationsEnabled: true,
      soundEnabled: true,
      hapticsEnabled: true,
      use24h: false,
    },
  };
}
