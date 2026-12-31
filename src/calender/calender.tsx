import React, { useState, useMemo, useEffect, Component } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  StatusBar,
  Platform,
  KeyboardAvoidingView,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../dashboard/theme/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';

// ==========================================
// ERROR BOUNDARY (Guarantees no crash screen)
// ==========================================
class ErrorBoundary extends Component<any, { hasError: boolean; message: string }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: any) {
    return {
      hasError: true,
      message: error ? String(error.message || error) : 'Unexpected rendering error',
    };
  }

  componentDidCatch(error: any) {
    console.error('Calendar App Error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.errorContainer}>
          <View style={styles.errorCard}>
            <View style={styles.errorIconBox}>
              <Text style={styles.errorIconText}>!</Text>
            </View>
            <Text style={styles.errorTitle}>Something went wrong</Text>
            <Text style={styles.errorMessage}>{this.state.message}</Text>
            <TouchableOpacity
              onPress={() => this.setState({ hasError: false, message: '' })}
              style={styles.errorButton}
            >
              <Text style={styles.errorButtonText}>Reload Calendar</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }
    return this.props.children;
  }
}

// ==========================================
// SVG ICONS (react-native-svg)
// ==========================================
const IconChevronLeft = ({ size = 20, color = '#0f172a' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M15 18l-6-6 6-6" />
  </Svg>
);

const IconChevronRight = ({ size = 20, color = '#0f172a' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M9 18l6-6-6-6" />
  </Svg>
);

const IconPlus = ({ size = 24, color = '#ffffff' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 5v14M5 12h14" />
  </Svg>
);

const IconCalendar = ({ size = 20, color = '#0f172a' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Rect x={3} y={4} width={18} height={18} rx={3} />
    <Path d="M16 2v4M8 2v4M3 10h18" />
  </Svg>
);

const IconList = ({ size = 20, color = '#0f172a' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
  </Svg>
);

const IconSearch = ({ size = 20, color = '#0f172a' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx={11} cy={11} r={7} />
    <Path d="M21 21l-4.35-4.35" />
  </Svg>
);

const IconClock = ({ size = 14, color = '#64748b' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx={12} cy={12} r={9} />
    <Path d="M12 7v5l3 2" />
  </Svg>
);

const IconX = ({ size = 18, color = '#64748b' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M18 6L6 18M6 6l12 12" />
  </Svg>
);

const IconEdit = ({ size = 16, color = '#ffffff' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
    <Path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
  </Svg>
);

const IconTrash = ({ size = 16, color = '#e11d48' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
    <Path d="M10 11v6M14 11v6" />
  </Svg>
);

const IconLock = ({ size = 12, color = '#f97316' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <Rect x={3} y={11} width={18} height={11} rx={2} ry={2} />
    <Path d="M7 11V7a5 5 0 0110 0v4" />
  </Svg>
);

const IconMoon = ({ size = 20, color = '#0f172a' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
  </Svg>
);

const IconSunrise = ({ size = 16, color = '#b45309' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 2v8M4.93 10.93l1.41 1.41M2 18h2M20 18h2M19.07 10.93l1.41 1.41M22 22H2M8 6l4-4 4 4M16 18a4 4 0 00-8 0" />
  </Svg>
);

const IconSunset = ({ size = 16, color = '#c2410c' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 10V2M4.93 10.93l1.41 1.41M2 18h2M20 18h2M19.07 10.93l1.41 1.41M22 22H2M16 6l-4 4-4-4M16 18a4 4 0 00-8 0" />
  </Svg>
);

const IconShieldAlert = ({ size = 16, color = '#e11d48' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <Path d="M12 8v4M12 16h.01" />
  </Svg>
);

const IconCheckCircle = ({ size = 16, color = '#059669' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx={12} cy={12} r={10} />
    <Path d="M9 12l2 2 4-4" />
  </Svg>
);

// ==========================================
// SAFE DATE & MATH UTILITIES
// ==========================================
function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function positiveMod(val: number, mod: number) {
  return ((val % mod) + mod) % mod;
}

function toDateKey(year: number, monthIndex0: number, day: number) {
  return `${year}-${pad2(monthIndex0 + 1)}-${pad2(day)}`;
}

function dateObjToKey(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function parseDateKey(dateKey: string) {
  if (!dateKey || typeof dateKey !== 'string') return new Date();
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return new Date();
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function getOffsetDateKey(offsetDays: number) {
  const d = new Date();
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate() + offsetDays);
  return dateObjToKey(target);
}

function isAllDay(evt: any) {
  return evt && evt.startTime === '00:00' && evt.endTime === '23:59';
}

function formatTime12h(time24: string) {
  if (!time24 || typeof time24 !== 'string') return '';
  const parts = time24.split(':').map(Number);
  if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return time24;
  const h = parts[0];
  const m = parts[1];
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad2(m)} ${suffix}`;
}

function formatMinutesTo12h(totalMins: number) {
  const m = positiveMod(Math.round(totalMins), 1440);
  const hrs = Math.floor(m / 60);
  const mins = m % 60;
  const suffix = hrs >= 12 ? 'PM' : 'AM';
  const h12 = hrs % 12 === 0 ? 12 : hrs % 12;
  return `${h12}:${pad2(mins)} ${suffix}`;
}

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatFriendlyDate(dateKey: string) {
  const d = parseDateKey(dateKey);
  return `${WEEKDAYS_SHORT[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

// ==========================================
// CATEGORIES & REGION TOKENS (Hex Colors)
// ==========================================
const CATEGORIES: Record<string, any> = {
  work: {
    id: 'work',
    label: 'Work',
    dot: '#6366f1',
    accentBorder: '#6366f1',
    pillBg: '#eef2ff',
    pillText: '#4338ca',
    pillBorder: '#c7d2fe',
    darkPillBg: 'rgba(99, 102, 241, 0.15)',
    darkPillText: '#a5b4fc',
    darkPillBorder: 'rgba(99, 102, 241, 0.3)',
  },
  personal: {
    id: 'personal',
    label: 'Personal',
    dot: '#10b981',
    accentBorder: '#10b981',
    pillBg: '#ecfdf5',
    pillText: '#047857',
    pillBorder: '#a7f3d0',
    darkPillBg: 'rgba(16, 185, 129, 0.15)',
    darkPillText: '#6ee7b7',
    darkPillBorder: 'rgba(16, 185, 129, 0.3)',
  },
  health: {
    id: 'health',
    label: 'Health',
    dot: '#f43f5e',
    accentBorder: '#f43f5e',
    pillBg: '#fff1f2',
    pillText: '#be123c',
    pillBorder: '#fecdd3',
    darkPillBg: 'rgba(244, 63, 94, 0.15)',
    darkPillText: '#fda4af',
    darkPillBorder: 'rgba(244, 63, 94, 0.3)',
  },
  social: {
    id: 'social',
    label: 'Social',
    dot: '#f59e0b',
    accentBorder: '#f59e0b',
    pillBg: '#fffbeb',
    pillText: '#b45309',
    pillBorder: '#fde68a',
    darkPillBg: 'rgba(245, 158, 11, 0.15)',
    darkPillText: '#fcd34d',
    darkPillBorder: 'rgba(245, 158, 11, 0.3)',
  },
  festival: {
    id: 'festival',
    label: 'Festival',
    dot: '#f97316',
    accentBorder: '#f97316',
    pillBg: '#fff7ed',
    pillText: '#c2410c',
    pillBorder: '#fed7aa',
    darkPillBg: 'rgba(249, 115, 22, 0.15)',
    darkPillText: '#fdba74',
    darkPillBorder: 'rgba(249, 115, 22, 0.3)',
  },
};

function getCategoryStyle(categoryId: string) {
  return CATEGORIES[categoryId] || CATEGORIES.personal;
}

const USER_CATEGORIES = Object.values(CATEGORIES).filter((c) => c.id !== 'festival');
const YEARS_2020_2050 = Array.from({ length: 31 }, (_, i) => 2020 + i);

const REGION_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'north', label: 'North' },
  { id: 'south', label: 'South' },
  { id: 'east', label: 'East' },
  { id: 'west', label: 'West' },
];

const REGION_LABELS: Record<string, string> = {
  all: 'All India',
  north: 'North',
  south: 'South',
  east: 'East',
  west: 'West',
};

// ==========================================
// 2020–2050 INDIAN FESTIVALS (Read-Only)
// ==========================================
const FIXED_HOLIDAYS = [
  { md: '01-01', title: "New Year's Day", festivalType: 'Cultural', regions: ['all'], note: 'First day of the Gregorian calendar year.' },
  { md: '01-13', title: 'Lohri', festivalType: 'Cultural', regions: ['north'], note: 'Winter bonfire festival celebrated across Punjab and North India.' },
  { md: '01-14', title: 'Makar Sankranti / Pongal', festivalType: 'Cultural', regions: ['all', 'north', 'south', 'west'], note: "Harvest festival marking the sun's transition into Capricorn (Makara)." },
  { md: '01-26', title: 'Republic Day', festivalType: 'National Holiday', regions: ['all'], note: 'Commemorates the Constitution of India coming into effect in 1950.' },
  { md: '04-14', title: 'Ambedkar Jayanti / Baisakhi', festivalType: 'National Holiday', regions: ['all', 'north'], note: 'Birth anniversary of Dr. B. R. Ambedkar & spring harvest festival.' },
  { md: '08-15', title: 'Independence Day', festivalType: 'National Holiday', regions: ['all'], note: "Celebrates India's independence from British rule in 1947." },
  { md: '10-02', title: 'Gandhi Jayanti', festivalType: 'National Holiday', regions: ['all'], note: 'Honors the birthday of Mahatma Gandhi, Father of the Nation.' },
  { md: '12-25', title: 'Christmas', festivalType: 'National Holiday', regions: ['all'], note: 'Celebrates the birth of Jesus Christ.' },
];

const EXTRA_REGIONAL_FESTIVALS = [
  { md: '03-30', title: 'Ugadi / Gudi Padwa', festivalType: 'Cultural', regions: ['south', 'west'], note: 'Traditional New Year celebrated in Maharashtra, Karnataka, Andhra Pradesh & Telangana.' },
  { md: '08-29', title: 'Onam', festivalType: 'Cultural', regions: ['south'], note: 'Harvest festival of Kerala celebrating the homecoming of King Mahabali.' },
  { md: '10-18', title: 'Durga Ashtami', festivalType: 'Religious Festival', regions: ['east', 'north'], note: 'Eighth day of Durga Puja celebrated with grand pandals and Pushpanjali.' },
];

const LUNAR_FESTIVAL_META = [
  { key: 'shivaratri', title: 'Maha Shivaratri', festivalType: 'Religious Festival', regions: ['all', 'north', 'south'], note: 'The Great Night of Shiva, observed with fasting and night-long prayers.' },
  { key: 'holi', title: 'Holi', festivalType: 'Cultural', regions: ['all', 'north', 'west'], note: 'The vibrant Festival of Colors celebrating spring, love, and new beginnings.' },
  { key: 'ramnavami', title: 'Ram Navami', festivalType: 'Religious Festival', regions: ['all', 'north'], note: 'Celebrates the birth of Lord Rama, the seventh avatar of Lord Vishnu.' },
  { key: 'hanuman', title: 'Hanuman Jayanti', festivalType: 'Religious Festival', regions: ['all', 'north', 'west'], note: 'Celebrates the birth of Lord Hanuman.' },
  { key: 'eidfitr', title: 'Eid-ul-Fitr', festivalType: 'Religious Festival', regions: ['all'], note: 'Festival of Breaking the Fast marking the end of Ramadan (date subject to moon sighting).' },
  { key: 'buddha', title: 'Buddha Purnima', festivalType: 'Religious Festival', regions: ['all', 'east'], note: 'Celebrates the birth, enlightenment, and Mahaparinirvana of Gautama Buddha.' },
  { key: 'eidadha', title: 'Eid-ul-Adha', festivalType: 'Religious Festival', regions: ['all'], note: 'Festival of Sacrifice honoring Prophet Ibrahim (date subject to moon sighting).' },
  { key: 'rakhi', title: 'Raksha Bandhan', festivalType: 'Cultural', regions: ['all', 'north', 'west'], note: 'Celebrates the bond between brothers and sisters with the tying of rakhi.' },
  { key: 'janmashtami', title: 'Janmashtami', festivalType: 'Religious Festival', regions: ['all', 'north', 'west'], note: 'Celebrates the birth of Lord Krishna with midnight prayers and Dahi Handi.' },
  { key: 'ganesh', title: 'Ganesh Chaturthi', festivalType: 'Religious Festival', regions: ['west', 'south'], note: 'Ten-day festival honoring Lord Ganesha, the remover of obstacles.' },
  { key: 'navratri', title: 'Navratri / Durga Puja Start', festivalType: 'Religious Festival', regions: ['all', 'north', 'east', 'west'], note: 'Beginning of nine nights dedicated to Goddess Durga.' },
  { key: 'dussehra', title: 'Dussehra / Vijayadashami', festivalType: 'Religious Festival', regions: ['all', 'north', 'east', 'south'], note: 'Marks the victory of Lord Rama over Ravana and Goddess Durga over Mahishasura.' },
  { key: 'karwa', title: 'Karwa Chauth', festivalType: 'Cultural', regions: ['north'], note: 'Day-long fast observed from sunrise to moonrise.' },
  { key: 'dhanteras', title: 'Dhanteras', festivalType: 'Cultural', regions: ['all', 'north', 'west'], note: 'Marks the beginning of Diwali festivities; auspicious for buying gold or utensils.' },
  { key: 'diwali', title: 'Diwali', festivalType: 'Religious Festival', regions: ['all', 'north', 'west', 'east', 'south'], note: 'The Festival of Lights celebrating the victory of light over darkness.' },
  { key: 'govardhan', title: 'Govardhan Puja', festivalType: 'Religious Festival', regions: ['north', 'west'], note: 'Dedicated to Lord Krishna lifting Mount Govardhan.' },
  { key: 'bhaidooj', title: 'Bhai Dooj', festivalType: 'Cultural', regions: ['north', 'west', 'east'], note: 'Celebrates the bond between brothers and sisters with tilak ceremonies.' },
  { key: 'chhath', title: 'Chhath Puja', festivalType: 'Religious Festival', regions: ['east', 'north'], note: 'Ancient festival dedicated to the Sun God (Surya) and Chhathi Maiya.' },
  { key: 'gurunanak', title: 'Guru Nanak Jayanti', festivalType: 'Religious Festival', regions: ['all', 'north'], note: 'Celebrates the birth of Guru Nanak Dev Ji, founder of Sikhism.' },
];

const LUNAR_FESTIVALS_BY_YEAR: Record<number, string[]> = {
  2020: ['02-21','03-10','04-02','04-08','05-24','05-07','07-31','08-03','08-12','08-22','10-17','10-25','11-04','11-13','11-14','11-15','11-16','11-20','11-30'],
  2021: ['03-11','03-29','04-21','04-27','05-14','05-26','07-21','08-22','08-30','09-10','10-07','10-15','10-24','11-02','11-04','11-05','11-06','11-10','11-19'],
  2022: ['03-01','03-18','04-10','04-16','05-03','05-16','07-10','08-11','08-19','08-31','09-26','10-05','10-13','10-23','10-24','10-25','10-26','10-30','11-08'],
  2023: ['02-18','03-08','03-30','04-06','04-22','05-05','06-29','08-30','09-07','09-19','10-15','10-24','11-01','11-10','11-12','11-13','11-14','11-19','11-27'],
  2024: ['03-08','03-25','04-17','04-23','04-11','05-23','06-17','08-19','08-26','09-07','10-03','10-12','10-20','10-29','10-31','11-02','11-03','11-07','11-15'],
  2025: ['02-26','03-14','04-06','04-12','03-31','05-12','06-07','08-09','08-16','08-27','09-22','10-02','10-10','10-18','10-20','10-22','10-23','10-27','11-05'],
  2026: ['02-15','03-04','03-26','04-02','03-20','05-01','05-27','08-28','09-04','09-14','10-11','10-20','10-29','11-06','11-08','11-09','11-11','11-15','11-24'],
  2027: ['03-06','03-22','04-15','04-20','03-10','05-20','05-17','08-17','08-25','09-04','09-30','10-09','10-18','10-27','10-29','10-30','10-31','11-04','11-14'],
  2028: ['02-23','03-11','04-03','04-09','02-27','05-08','05-05','08-05','08-13','08-23','09-19','09-28','10-07','10-15','10-17','10-18','10-19','10-23','11-02'],
  2029: ['02-12','03-01','03-23','03-29','02-15','04-27','04-24','08-23','09-01','09-11','10-07','10-17','10-25','11-03','11-05','11-06','11-07','11-11','11-21'],
  2030: ['03-02','03-19','04-11','04-18','02-05','05-17','04-14','08-13','08-21','09-01','09-27','10-06','10-15','10-24','10-26','10-27','10-28','11-01','11-10'],
  2031: ['02-20','03-09','04-01','04-07','01-25','05-06','04-03','08-02','08-10','08-21','09-16','09-25','10-04','10-13','10-15','10-16','10-17','10-21','10-30'],
  2032: ['03-10','03-27','04-19','04-25','01-14','05-24','03-22','08-20','08-28','09-08','10-04','10-13','10-22','10-31','11-02','11-03','11-04','11-08','11-17'],
  2033: ['02-27','03-16','04-08','04-14','01-03','05-14','03-12','08-10','08-17','08-28','09-24','10-03','10-11','10-20','10-22','10-23','10-24','10-28','11-06'],
  2034: ['02-17','03-05','03-29','04-04','12-23','05-03','03-01','08-28','09-05','09-16','10-12','10-21','10-30','11-08','11-10','11-11','11-12','11-16','11-25'],
  2035: ['03-07','03-24','04-16','04-22','12-12','05-22','02-18','08-18','08-26','09-06','10-02','10-11','10-20','10-28','10-30','10-31','11-01','11-05','11-15'],
  2036: ['02-25','03-12','04-05','04-11','12-01','05-10','02-08','08-06','08-14','08-25','09-20','09-29','10-08','10-17','10-19','10-20','10-21','10-25','11-03'],
  2037: ['02-13','03-02','03-25','03-31','11-19','04-30','01-27','08-25','09-02','09-13','10-09','10-18','10-27','11-05','11-07','11-08','11-09','11-13','11-22'],
  2038: ['03-04','03-21','04-13','04-19','11-09','05-18','01-17','08-14','08-22','09-02','09-28','10-08','10-16','10-25','10-27','10-28','10-29','11-02','11-11'],
  2039: ['02-22','03-10','04-02','04-08','10-29','05-08','01-06','08-04','08-12','08-23','09-18','09-27','10-06','10-15','10-17','10-18','10-19','10-23','11-01'],
  2040: ['03-11','03-28','04-20','04-26','10-18','05-26','12-25','08-22','08-30','09-10','10-06','10-15','10-24','11-02','11-04','11-05','11-06','11-10','11-19'],
  2041: ['03-01','03-18','04-09','04-16','10-07','05-15','12-14','08-11','08-19','08-30','09-25','10-04','10-13','10-22','10-24','10-25','10-26','10-30','11-08'],
  2042: ['02-18','03-07','03-30','04-05','09-26','05-05','12-03','08-30','09-07','09-18','10-14','10-23','11-01','11-10','11-12','11-13','11-14','11-18','11-27'],
  2043: ['03-09','03-26','04-18','04-24','09-15','05-23','11-22','08-19','08-27','09-07','10-03','10-12','10-21','10-30','11-01','11-02','11-03','11-07','11-16'],
  2044: ['02-26','03-14','04-06','04-12','09-04','05-12','11-11','08-08','08-16','08-27','09-22','10-01','10-10','10-19','10-21','10-22','10-23','10-27','11-05'],
  2045: ['02-15','03-03','03-27','04-02','08-24','05-01','10-31','08-27','09-04','09-15','10-11','10-20','10-29','11-07','11-09','11-10','11-11','11-15','11-24'],
  2046: ['03-06','03-22','04-15','04-21','08-13','05-20','10-20','08-16','08-24','09-04','09-30','10-09','10-18','10-27','10-29','10-30','10-31','11-04','11-13'],
  2047: ['02-23','03-12','04-04','04-10','08-03','05-10','10-10','08-05','08-13','08-24','09-19','09-28','10-07','10-16','10-18','10-19','10-20','10-24','11-02'],
  2048: ['03-12','03-29','04-21','04-27','07-22','05-27','09-28','08-23','08-31','09-11','10-07','10-16','10-25','11-03','11-05','11-06','11-07','11-11','11-20'],
  2049: ['03-02','03-19','04-11','04-17','07-12','05-17','09-18','08-13','08-21','09-01','09-27','10-06','10-15','10-23','10-25','10-26','10-27','10-31','11-09'],
  2050: ['02-19','03-08','03-31','04-06','07-01','05-06','09-07','08-02','08-10','08-21','09-16','09-25','10-04','10-13','10-15','10-16','10-17','10-21','10-30'],
};

function buildAllFestivals2020To2050() {
  const list: any[] = [];
  for (let year = 2020; year <= 2050; year++) {
    FIXED_HOLIDAYS.forEach((f, idx) => {
      list.push({
        id: `ind-fix-${year}-${idx}`,
        title: f.title,
        date: `${year}-${f.md}`,
        startTime: '00:00',
        endTime: '23:59',
        category: 'festival',
        festivalType: f.festivalType,
        regions: f.regions || ['all'],
        note: f.note,
        readOnly: true,
      });
    });

    const dates = LUNAR_FESTIVALS_BY_YEAR[year] || [];
    dates.forEach((md, idx) => {
      const meta = LUNAR_FESTIVAL_META[idx];
      if (!meta || !md) return;
      list.push({
        id: `ind-lun-${year}-${meta.key}`,
        title: meta.title,
        date: `${year}-${md}`,
        startTime: '00:00',
        endTime: '23:59',
        category: 'festival',
        festivalType: meta.festivalType,
        regions: meta.regions || ['all'],
        note: meta.note,
        readOnly: true,
      });
    });

    EXTRA_REGIONAL_FESTIVALS.forEach((f, idx) => {
      list.push({
        id: `ind-reg-${year}-${idx}`,
        title: f.title,
        date: `${year}-${f.md}`,
        startTime: '00:00',
        endTime: '23:59',
        category: 'festival',
        festivalType: f.festivalType,
        regions: f.regions || ['all'],
        note: f.note,
        readOnly: true,
      });
    });
  }
  return list;
}

const INDIAN_FESTIVALS = buildAllFestivals2020To2050();

function detectLongWeekends(festivalsList: any[]) {
  const map: Record<string, string> = {};
  festivalsList.forEach((f) => {
    if (f.category !== 'festival') return;
    if (
      f.festivalType !== 'National Holiday' &&
      f.title !== 'Diwali' &&
      f.title !== 'Holi' &&
      f.title !== 'Dussehra / Vijayadashami'
    ) {
      return;
    }
    const d = parseDateKey(f.date);
    const dow = d.getDay();

    const markDay = (offset: number, label: string) => {
      const target = new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset);
      const key = dateObjToKey(target);
      if (!map[key]) {
        map[key] = label;
      }
    };

    if (dow === 5) {
      markDay(0, `3-day Long Weekend (${f.title})`);
      markDay(1, `3-day Long Weekend (${f.title})`);
      markDay(2, `3-day Long Weekend (${f.title})`);
    } else if (dow === 1) {
      markDay(-2, `3-day Long Weekend (${f.title})`);
      markDay(-1, `3-day Long Weekend (${f.title})`);
      markDay(0, `3-day Long Weekend (${f.title})`);
    } else if (dow === 4) {
      markDay(0, `4-day Long Weekend (${f.title})`);
      markDay(1, `4-day Long Weekend bridge (${f.title})`);
      markDay(2, `4-day Long Weekend (${f.title})`);
      markDay(3, `4-day Long Weekend (${f.title})`);
    } else if (dow === 2) {
      markDay(-3, `4-day Long Weekend (${f.title})`);
      markDay(-2, `4-day Long Weekend (${f.title})`);
      markDay(-1, `4-day Long Weekend bridge (${f.title})`);
      markDay(0, `4-day Long Weekend (${f.title})`);
    }
  });
  return map;
}

const LONG_WEEKEND_MAP = detectLongWeekends(INDIAN_FESTIVALS);

const DEFAULT_CUSTOM_EVENTS = [
  {
    id: 'evt-1',
    title: 'Design Standup',
    date: getOffsetDateKey(0),
    startTime: '09:30',
    endTime: '10:00',
    category: 'work',
    note: 'Sync with product & engineering on mobile prototype polish.',
    readOnly: false,
  },
  {
    id: 'evt-2',
    title: 'Evening Run',
    date: getOffsetDateKey(0),
    startTime: '18:00',
    endTime: '18:45',
    category: 'health',
    note: '5K easy pace loop at the park.',
    readOnly: false,
  },
  {
    id: 'evt-3',
    title: 'Weekly Planning',
    date: getOffsetDateKey(1),
    startTime: '10:00',
    endTime: '11:00',
    category: 'personal',
    note: 'Set goals and priorities for the upcoming week.',
    readOnly: false,
  },
  {
    id: 'evt-4',
    title: 'Coffee Catch-up',
    date: getOffsetDateKey(3),
    startTime: '16:00',
    endTime: '17:00',
    category: 'social',
    note: 'Meet Arjun to discuss the side project.',
    readOnly: false,
  },
];

const CUSTOM_EVENTS_STORAGE_KEY = 'mobile_calendar_custom_events_v1';

// ==========================================
// DETERMINISTIC DAILY PANCHANG ENGINE (Hindi)
// ==========================================
const TITHI_NAMES = [
  'प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी',
  'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी',
  'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'पूर्णिमा',
];

const VAAR_NAMES = [
  'रविवार', 'सोमवार', 'मंगलवार',
  'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार',
];

const NAKSHATRA_NAMES = [
  'अश्विनी', 'भरणी', 'कृत्तिका', 'रोहिणी', 'मृगशिरा', 'आर्द्रा',
  'पुनर्वसु', 'पुष्य', 'आश्लेषा', 'मघा', 'पूर्वाफाल्गुनी', 'उत्तराफाल्गुनी',
  'हस्त', 'चित्रा', 'स्वाति', 'विशाखा', 'अनुराधा', 'ज्येष्ठा',
  'मूल', 'पूर्वाषाढ़ा', 'उत्तराषाढ़ा', 'श्रवण', 'धनिष्ठा',
  'शतभिषा', 'पूर्वाभाद्रपद', 'उत्तराभाद्रपद', 'रेवती',
];

const YOGA_NAMES = [
  'विष्कुम्भ', 'प्रीति', 'आयुष्मान', 'सौभाग्य', 'शोभन', 'अतिगण्ड',
  'सुकर्मा', 'धृति', 'शूल', 'गण्ड', 'वृद्धि', 'ध्रुव',
  'व्याघात', 'हर्षण', 'वज्र', 'सिद्धि', 'व्यतीपात', 'वरीयान',
  'परिघ', 'शिव', 'सिद्ध', 'साध्य', 'शुभ', 'शुक्ल',
  'ब्रह्म', 'इन्द्र', 'वैधृति',
];

const KARANA_REPEATING = ['बव', 'बालव', 'कौलव', 'तैतिल', 'गर', 'वणिज', 'विष्टि (भद्रा)'];

const MAAS_NAMES = [
  'चैत्र', 'वैशाख', 'ज्येष्ठ', 'आषाढ़',
  'श्रावण', 'भाद्रपद', 'आश्विन', 'कार्तिक',
  'मार्गशीर्ष', 'पौष', 'माघ', 'फाल्गुन',
];

const RAHU_KAAL_SLOTS = [
  'सायं 4:30 – 6:00',
  'प्रातः 7:30 – 9:00',
  'दोपहर 3:00 – 4:30',
  'दोपहर 12:00 – 1:30',
  'दोपहर 1:30 – 3:00',
  'प्रातः 10:30 – 12:00',
  'प्रातः 9:00 – 10:30',
];

const CHOGHADIYA_META: Record<string, any> = {
  उद्वेग: { quality: 'अशुभ', badgeBg: '#ffe4e6', badgeText: '#be123c', badgeBorder: '#fecdd3', darkBadgeBg: 'rgba(244,63,94,0.2)', darkBadgeText: '#fda4af', darkBadgeBorder: 'rgba(244,63,94,0.3)', rowBg: 'rgba(255,241,242,0.5)', darkRowBg: 'rgba(244,63,94,0.1)' },
  चर: { quality: 'सामान्य', badgeBg: '#e0f2fe', badgeText: '#0369a1', badgeBorder: '#bae6fd', darkBadgeBg: 'rgba(14,165,233,0.2)', darkBadgeText: '#7dd3fc', darkBadgeBorder: 'rgba(14,165,233,0.3)', rowBg: 'rgba(240,249,255,0.5)', darkRowBg: 'rgba(14,165,233,0.1)' },
  लाभ: { quality: 'शुभ', badgeBg: '#d1fae5', badgeText: '#047857', badgeBorder: '#a7f3d0', darkBadgeBg: 'rgba(16,185,129,0.2)', darkBadgeText: '#6ee7b7', darkBadgeBorder: 'rgba(16,185,129,0.3)', rowBg: 'rgba(236,253,245,0.5)', darkRowBg: 'rgba(16,185,129,0.1)' },
  अमृत: { quality: 'सर्वोत्तम', badgeBg: '#d1fae5', badgeText: '#065f46', badgeBorder: '#6ee7b7', darkBadgeBg: 'rgba(16,185,129,0.25)', darkBadgeText: '#a7f3d0', darkBadgeBorder: 'rgba(16,185,129,0.4)', rowBg: 'rgba(236,253,245,0.7)', darkRowBg: 'rgba(16,185,129,0.15)' },
  काल: { quality: 'अशुभ', badgeBg: '#ffe4e6', badgeText: '#be123c', badgeBorder: '#fecdd3', darkBadgeBg: 'rgba(244,63,94,0.2)', darkBadgeText: '#fda4af', darkBadgeBorder: 'rgba(244,63,94,0.3)', rowBg: 'rgba(255,241,242,0.5)', darkRowBg: 'rgba(244,63,94,0.1)' },
  शुभ: { quality: 'शुभ', badgeBg: '#d1fae5', badgeText: '#047857', badgeBorder: '#a7f3d0', darkBadgeBg: 'rgba(16,185,129,0.2)', darkBadgeText: '#6ee7b7', darkBadgeBorder: 'rgba(16,185,129,0.3)', rowBg: 'rgba(236,253,245,0.5)', darkRowBg: 'rgba(16,185,129,0.1)' },
  रोग: { quality: 'अशुभ', badgeBg: '#ffe4e6', badgeText: '#be123c', badgeBorder: '#fecdd3', darkBadgeBg: 'rgba(244,63,94,0.2)', darkBadgeText: '#fda4af', darkBadgeBorder: 'rgba(244,63,94,0.3)', rowBg: 'rgba(255,241,242,0.5)', darkRowBg: 'rgba(244,63,94,0.1)' },
};

const DAY_CHOGHADIYA_SEQ = [
  ['उद्वेग', 'चर', 'लाभ', 'अमृत', 'काल', 'शुभ', 'रोग', 'उद्वेग'],
  ['अमृत', 'काल', 'शुभ', 'रोग', 'उद्वेग', 'चर', 'लाभ', 'अमृत'],
  ['रोग', 'उद्वेग', 'चर', 'लाभ', 'अमृत', 'काल', 'शुभ', 'रोग'],
  ['लाभ', 'अमृत', 'काल', 'शुभ', 'रोग', 'उद्वेग', 'चर', 'लाभ'],
  ['शुभ', 'रोग', 'उद्वेग', 'चर', 'लाभ', 'अमृत', 'काल', 'शुभ'],
  ['चर', 'लाभ', 'अमृत', 'काल', 'शुभ', 'रोग', 'उद्वेग', 'चर'],
  ['काल', 'शुभ', 'रोग', 'उद्वेग', 'चर', 'लाभ', 'अमृत', 'काल'],
];

const NIGHT_CHOGHADIYA_SEQ = [
  ['शुभ', 'अमृत', 'चर', 'रोग', 'काल', 'लाभ', 'उद्वेग', 'शुभ'],
  ['चर', 'रोग', 'काल', 'लाभ', 'उद्वेग', 'शुभ', 'अमृत', 'चर'],
  ['काल', 'लाभ', 'उद्वेग', 'शुभ', 'अमृत', 'चर', 'रोग', 'काल'],
  ['उद्वेग', 'शुभ', 'अमृत', 'चर', 'रोग', 'काल', 'लाभ', 'उद्वेग'],
  ['अमृत', 'चर', 'रोग', 'काल', 'लाभ', 'उद्वेग', 'शुभ', 'अमृत'],
  ['रोग', 'काल', 'लाभ', 'उद्वेग', 'शुभ', 'अमृत', 'चर', 'रोग'],
  ['लाभ', 'उद्वेग', 'शुभ', 'अमृत', 'चर', 'रोग', 'काल', 'लाभ'],
];

const HORA_ORDER = ['सूर्य', 'शुक्र', 'बुध', 'चंद्र', 'शनि', 'गुरु', 'मंगल'];
const HORA_START_INDEX_BY_DOW = [0, 3, 6, 2, 5, 1, 4];
const HORA_META: Record<string, any> = {
  सूर्य: { quality: 'मध्यम', badgeBg: '#fef3c7', badgeText: '#92400e', badgeBorder: '#fde68a', darkBadgeBg: 'rgba(245,158,11,0.2)', darkBadgeText: '#fcd34d', darkBadgeBorder: 'rgba(245,158,11,0.3)' },
  शुक्र: { quality: 'शुभ', badgeBg: '#d1fae5', badgeText: '#047857', badgeBorder: '#a7f3d0', darkBadgeBg: 'rgba(16,185,129,0.2)', darkBadgeText: '#6ee7b7', darkBadgeBorder: 'rgba(16,185,129,0.3)' },
  बुध: { quality: 'शुभ', badgeBg: '#d1fae5', badgeText: '#047857', badgeBorder: '#a7f3d0', darkBadgeBg: 'rgba(16,185,129,0.2)', darkBadgeText: '#6ee7b7', darkBadgeBorder: 'rgba(16,185,129,0.3)' },
  चंद्र: { quality: 'शुभ', badgeBg: '#d1fae5', badgeText: '#047857', badgeBorder: '#a7f3d0', darkBadgeBg: 'rgba(16,185,129,0.2)', darkBadgeText: '#6ee7b7', darkBadgeBorder: 'rgba(16,185,129,0.3)' },
  शनि: { quality: 'अशुभ', badgeBg: '#ffe4e6', badgeText: '#be123c', badgeBorder: '#fecdd3', darkBadgeBg: 'rgba(244,63,94,0.2)', darkBadgeText: '#fda4af', darkBadgeBorder: 'rgba(244,63,94,0.3)' },
  गुरु: { quality: 'शुभ', badgeBg: '#d1fae5', badgeText: '#065f46', badgeBorder: '#6ee7b7', darkBadgeBg: 'rgba(16,185,129,0.25)', darkBadgeText: '#a7f3d0', darkBadgeBorder: 'rgba(16,185,129,0.4)' },
  मंगल: { quality: 'अशुभ', badgeBg: '#ffe4e6', badgeText: '#be123c', badgeBorder: '#fecdd3', darkBadgeBg: 'rgba(244,63,94,0.2)', darkBadgeText: '#fda4af', darkBadgeBorder: 'rgba(244,63,94,0.3)' },
};

const SYNODIC_MONTH = 29.53058867;
const SIDEREAL_MONTH = 27.321661;
const REF_NEW_MOON_JD = 2451550.09765;

function toJulianDay(year: number, month1to12: number, day: number, hourUtc: number) {
  let y = year;
  let m = month1to12;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + (hourUtc || 0.5) / 24 + B - 1524.5;
}

function getMoonEmoji(tithiNum: number) {
  if (tithiNum === 30) return '🌑';
  if (tithiNum >= 1 && tithiNum <= 5) return '🌒';
  if (tithiNum >= 6 && tithiNum <= 9) return '🌓';
  if (tithiNum >= 10 && tithiNum <= 14) return '🌔';
  if (tithiNum === 15) return '🌕';
  if (tithiNum >= 16 && tithiNum <= 20) return '🌖';
  if (tithiNum >= 21 && tithiNum <= 24) return '🌗';
  return '🌘';
}

function buildChoghadiyaPeriods(startMins: number, totalDurationMins: number, names: string[]) {
  const slotLen = totalDurationMins / 8;
  return names.map((name, i) => {
    const s = startMins + i * slotLen;
    const e = s + slotLen;
    const meta = CHOGHADIYA_META[name] || CHOGHADIYA_META.चर;
    return {
      id: `ch-${i}`,
      name,
      range: `${formatMinutesTo12h(s)} – ${formatMinutesTo12h(e)}`,
      ...meta,
    };
  });
}

function buildHoraPeriods(sunriseMins: number, dayDurationMins: number, dow: number) {
  const slotLen = dayDurationMins / 12;
  const startIdx = HORA_START_INDEX_BY_DOW[dow] || 0;
  return Array.from({ length: 12 }, (_, i) => {
    const planet = HORA_ORDER[positiveMod(startIdx + i, 7)];
    const meta = HORA_META[planet] || HORA_META.सूर्य;
    const s = sunriseMins + i * slotLen;
    const e = s + slotLen;
    return {
      id: `hora-${i}`,
      planet,
      range: `${formatMinutesTo12h(s)} – ${formatMinutesTo12h(e)}`,
      ...meta,
    };
  });
}

function getPanchangForDate(dateKey: string) {
  const d = parseDateKey(dateKey);
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const dow = positiveMod(d.getDay(), 7);

  const jd = toJulianDay(year, month, day, 0.5);
  const daysSinceRef = jd - REF_NEW_MOON_JD;

  const lunarAge = positiveMod(daysSinceRef, SYNODIC_MONTH);
  const cycleFraction = lunarAge / SYNODIC_MONTH;

  const tithiIndex = Math.floor(cycleFraction * 30);
  const tithiNum = tithiIndex + 1;
  const isShukla = tithiNum <= 15;
  const paksha = isShukla ? 'शुक्ल पक्ष' : 'कृष्ण पक्ष';
  const tithiInPaksha = isShukla ? tithiNum : tithiNum - 15;
  const tithiName =
    tithiNum === 30
      ? 'अमावस्या'
      : tithiNum === 15
      ? 'पूर्णिमा'
      : TITHI_NAMES[positiveMod(tithiInPaksha - 1, 15)] || 'प्रतिपदा';

  const illumination = Math.round(((1 - Math.cos(2 * Math.PI * cycleFraction)) / 2) * 100);

  const siderealFraction = positiveMod(daysSinceRef, SIDEREAL_MONTH) / SIDEREAL_MONTH;
  const nakshatraIndex = positiveMod(Math.floor(siderealFraction * 27), 27);
  const nakshatra = NAKSHATRA_NAMES[nakshatraIndex] || 'अश्विनी';

  const solarDayFraction = positiveMod((month - 1) * 30.437 + day - 104, 365.2422) / 365.2422;
  const yogaIndex = positiveMod(Math.floor(positiveMod(solarDayFraction + siderealFraction, 1) * 27), 27);
  const yoga = YOGA_NAMES[yogaIndex] || 'सिद्धि';

  const karanaHalf = Math.floor(cycleFraction * 60);
  let karana = 'बव';
  if (karanaHalf === 0) karana = 'किंस्तुघ्न';
  else if (karanaHalf === 57) karana = 'शकुनि';
  else if (karanaHalf === 58) karana = 'चतुष्पाद';
  else if (karanaHalf === 59) karana = 'नाग';
  else karana = KARANA_REPEATING[positiveMod(karanaHalf - 1, 7)] || 'बव';

  const maasIndex = positiveMod(Math.floor(positiveMod(solarDayFraction, 1) * 12), 12);
  const maas = MAAS_NAMES[maasIndex] || 'चैत्र';

  const startOfYear = new Date(year, 0, 1);
  const dayOfYear = Math.floor((d.getTime() - startOfYear.getTime()) / 86400000) + 1;
  const season = Math.cos(((dayOfYear - 172) / 365) * 2 * Math.PI);
  const sunriseMins = 372 - 52 * season;
  const sunsetMins = 1092 + 52 * season;
  const dayDuration = sunsetMins - sunriseMins;
  const nightDuration = 1440 - dayDuration;

  const dayChoghadiya = buildChoghadiyaPeriods(sunriseMins, dayDuration, DAY_CHOGHADIYA_SEQ[dow]);
  const nightChoghadiya = buildChoghadiyaPeriods(sunsetMins, nightDuration, NIGHT_CHOGHADIYA_SEQ[dow]);
  const horaList = buildHoraPeriods(sunriseMins, dayDuration, dow);

  const vrats: { id: string; label: string; desc: string }[] = [];
  if (tithiNum === 11 || tithiNum === 26) {
    vrats.push({ id: 'ekadashi', label: 'एकादशी व्रत', desc: 'भगवान विष्णु को समर्पित पावन उपवास एवं पूजन दिवस।' });
  }
  if (tithiNum === 15) {
    vrats.push({ id: 'purnima', label: 'पूर्णिमा', desc: 'सत्यनारायण पूजा, स्नान और दान के लिए अत्यंत शुभ दिवस।' });
  }
  if (tithiNum === 30) {
    vrats.push({ id: 'amavasya', label: 'अमावस्या', desc: 'पितृ तर्पण, स्नान और दान के लिए विशेष दिवस।' });
  }
  if (tithiNum === 13 || tithiNum === 28) {
    vrats.push({ id: 'pradosh', label: 'प्रदोष व्रत', desc: 'भगवान शिव को समर्पित संध्याकालीन त्रयोदशी व्रत।' });
  }
  if (tithiNum === 19) {
    vrats.push({ id: 'sankashti', label: 'संकष्टी चतुर्थी', desc: 'भगवान गणेश की आराधना के लिए कृष्ण पक्ष चतुर्थी व्रत।' });
  }

  return {
    dateKey,
    tithiNum,
    tithiName,
    paksha,
    isShukla,
    illumination,
    moonEmoji: getMoonEmoji(tithiNum),
    vaar: VAAR_NAMES[dow] || 'रविवार',
    nakshatra,
    yoga,
    karana,
    maas,
    rahuKaal: RAHU_KAAL_SLOTS[dow] || 'दोपहर 12:00 – 1:30',
    abhijitMuhurat: 'दोपहर 11:45 – 12:35',
    sunrise: formatMinutesTo12h(sunriseMins),
    sunset: formatMinutesTo12h(sunsetMins),
    dayChoghadiya,
    nightChoghadiya,
    horaList,
    vrats,
    isPurnima: tithiNum === 15,
    isAmavasya: tithiNum === 30,
    isEkadashi: tithiNum === 11 || tithiNum === 26,
  };
}

// ==========================================
// MAIN CALENDAR COMPONENT
// ==========================================
function CalendarApp() {
  const now = new Date();
  const todayKey = dateObjToKey(now);
  const initialYear = Math.min(2050, Math.max(2020, now.getFullYear()));

  const { isDark: darkMode } = useTheme();
  const [activeTab, setActiveTab] = useState<'month' | 'panchang' | 'agenda' | 'search'>('month');
  const [viewYear, setViewYear] = useState(initialYear);
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  const [customEvents, setCustomEvents] = useState<any[]>(DEFAULT_CUSTOM_EVENTS);
  const [regionFilter, setRegionFilter] = useState('all');
  const [panchangSubTab, setPanchangSubTab] = useState<'day' | 'night' | 'hora'>('day');
  const [agendaFilter, setAgendaFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [detailEvent, setDetailEvent] = useState<any>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState({
    title: '',
    date: todayKey,
    startTime: '09:00',
    endTime: '10:00',
    category: 'personal',
    note: '',
  });

  // Native Picker Visibility State
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<'month' | 'year' | null>(null);

  // Load persisted data on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const storedEvents = await AsyncStorage.getItem(CUSTOM_EVENTS_STORAGE_KEY);
        if (storedEvents) {
          const parsed = JSON.parse(storedEvents);
          if (Array.isArray(parsed)) setCustomEvents(parsed);
        }
      } catch (err) {
        // Fallback to defaults
      }
    };
    loadData();
  }, []);

  // Save custom events
  useEffect(() => {
    AsyncStorage.setItem(CUSTOM_EVENTS_STORAGE_KEY, JSON.stringify(customEvents)).catch(() => {});
  }, [customEvents]);

  const events = useMemo(() => [...customEvents, ...INDIAN_FESTIVALS], [customEvents]);

  const visibleEvents = useMemo(() => {
    return events.filter((e) => {
      if (e.category !== 'festival') return true;
      if (regionFilter === 'all') return true;
      const regs = e.regions || ['all'];
      return regs.includes('all') || regs.includes(regionFilter);
    });
  }, [events, regionFilter]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, any[]> = {};
    visibleEvents.forEach((evt) => {
      if (!map[evt.date]) map[evt.date] = [];
      map[evt.date].push(evt);
    });
    Object.keys(map).forEach((k) => {
      map[k].sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
    });
    return map;
  }, [visibleEvents]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: any[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ type: 'empty', key: `empty-${viewYear}-${viewMonth}-${i}` });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = toDateKey(viewYear, viewMonth, day);
      cells.push({ type: 'day', day, dateKey, key: dateKey });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const selectedDayEvents = eventsByDate[selectedDateKey] || [];
  const selectedLongWeekend = LONG_WEEKEND_MAP[selectedDateKey] || null;
  const selectedPanchang = useMemo(() => getPanchangForDate(selectedDateKey), [selectedDateKey]);

  const nextFestivalCountdown = useMemo(() => {
    const upcoming = INDIAN_FESTIVALS.filter((f) => {
      if (f.date < todayKey) return false;
      if (regionFilter === 'all') return true;
      const regs = f.regions || ['all'];
      return regs.includes('all') || regs.includes(regionFilter);
    }).sort((a, b) => a.date.localeCompare(b.date));
    const next = upcoming[0];
    if (!next) return null;
    const t0 = parseDateKey(todayKey);
    const t1 = parseDateKey(next.date);
    const diffDays = Math.max(0, Math.round((t1.getTime() - t0.getTime()) / 86400000));
    return { ...next, diffDays };
  }, [todayKey, regionFilter]);

  const agendaGroups = useMemo(() => {
    const q = agendaFilter.trim().toLowerCase();
    const future = visibleEvents
      .filter((e) => {
        if (e.date < todayKey) return false;
        if (!q) return true;
        const catLabel = getCategoryStyle(e.category).label.toLowerCase();
        return (
          e.title.toLowerCase().includes(q) ||
          (e.note && e.note.toLowerCase().includes(q)) ||
          (e.festivalType && e.festivalType.toLowerCase().includes(q)) ||
          catLabel.includes(q)
        );
      })
      .sort((a, b) => a.date.localeCompare(b.date) || (a.startTime || '').localeCompare(b.startTime || ''));

    const groups: { date: string; items: any[] }[] = [];
    let currentGroup: { date: string; items: any[] } | null = null;
    future.slice(0, 120).forEach((evt) => {
      if (!currentGroup || currentGroup.date !== evt.date) {
        currentGroup = { date: evt.date, items: [] };
        groups.push(currentGroup);
      }
      currentGroup.items.push(evt);
    });
    return groups;
  }, [visibleEvents, todayKey, agendaFilter]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return events
      .filter((evt) => {
        const catLabel = getCategoryStyle(evt.category).label.toLowerCase();
        return (
          evt.title.toLowerCase().includes(q) ||
          (evt.note && evt.note.toLowerCase().includes(q)) ||
          (evt.festivalType && evt.festivalType.toLowerCase().includes(q)) ||
          evt.date.includes(q) ||
          catLabel.includes(q)
        );
      })
      .sort((a, b) => a.date.localeCompare(b.date) || (a.startTime || '').localeCompare(b.startTime || ''))
      .slice(0, 100);
  }, [events, searchQuery]);

  // Navigation helpers
  const shiftSelectedDay = (deltaDays: number) => {
    const cur = parseDateKey(selectedDateKey);
    const next = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + deltaDays);
    if (next.getFullYear() < 2020 || next.getFullYear() > 2050) return;
    setSelectedDateKey(dateObjToKey(next));
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      if (viewYear > 2020) {
        setViewMonth(11);
        setViewYear((y) => y - 1);
      }
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      if (viewYear < 2050) {
        setViewMonth(0);
        setViewYear((y) => y + 1);
      }
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    const current = new Date();
    const safeYear = Math.min(2050, Math.max(2020, current.getFullYear()));
    setViewYear(safeYear);
    setViewMonth(current.getMonth());
    setSelectedDateKey(dateObjToKey(current));
    if (activeTab === 'search' || activeTab === 'agenda') {
      setActiveTab('month');
    }
  };

  // CRUD handlers
  const openCreateForm = () => {
    setEditingId(null);
    setDetailEvent(null);
    setFormState({
      title: '',
      date: selectedDateKey,
      startTime: '09:00',
      endTime: '10:00',
      category: 'personal',
      note: '',
    });
    setIsFormOpen(true);
  };

  const openEditForm = (evt: any) => {
    if (!evt || evt.readOnly || evt.category === 'festival') return;
    setEditingId(evt.id);
    setDetailEvent(null);
    setFormState({
      title: evt.title,
      date: evt.date,
      startTime: evt.startTime,
      endTime: evt.endTime,
      category: evt.category,
      note: evt.note || '',
    });
    setIsFormOpen(true);
  };

  const handleSaveEvent = () => {
    if (!formState.title.trim()) return;
    const safeCategory = formState.category === 'festival' ? 'personal' : formState.category;
    const payload = {
      title: formState.title.trim(),
      date: formState.date,
      startTime: formState.startTime || '09:00',
      endTime: formState.endTime || '10:00',
      category: safeCategory,
      note: formState.note.trim(),
      readOnly: false,
    };

    if (editingId) {
      setCustomEvents((prev) => prev.map((ev) => (ev.id === editingId ? { ...ev, ...payload } : ev)));
    } else {
      const newEvt = { id: `evt-${Date.now()}`, ...payload };
      setCustomEvents((prev) => [...prev, newEvt]);
    }

    setSelectedDateKey(payload.date);
    const d = parseDateKey(payload.date);
    if (d.getFullYear() >= 2020 && d.getFullYear() <= 2050) {
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
    }
    setIsFormOpen(false);
    setEditingId(null);
  };

  const handleDeleteEvent = (id: string) => {
    setCustomEvents((prev) => prev.filter((ev) => ev.id !== id));
    setDetailEvent(null);
  };

  const detailStyle = detailEvent ? getCategoryStyle(detailEvent.category) : null;

  // Dynamic Theme Palette
  const theme = {
    bg: darkMode ? '#000000' : '#f8fafc',
    surface: darkMode ? '#18181b' : '#ffffff',
    headerBg: darkMode ? '#09090b' : '#ffffff',
    border: darkMode ? '#27272a' : '#f1f5f9',
    borderStrong: darkMode ? '#3f3f46' : '#e2e8f0',
    textPrimary: darkMode ? '#f4f4f5' : '#0f172a',
    textSecondary: darkMode ? '#a1a1aa' : '#64748b',
    textMuted: darkMode ? '#71717a' : '#94a3b8',
    chipBg: darkMode ? '#18181b' : '#f1f5f9',
    inputBg: darkMode ? '#18181b' : '#ffffff',
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.headerBg }]}>
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} />
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        {/* TOP HEADER */}
        <View style={[styles.header, { backgroundColor: theme.headerBg, borderBottomColor: theme.border }]}>
          <View style={styles.headerTopRow}>
            <View>
              <Text style={styles.headerSub}>INDIA • {viewYear}</Text>
              <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
                {activeTab === 'month' && MONTHS[viewMonth]}
                {activeTab === 'panchang' && 'दैनिक पंचांग'}
                {activeTab === 'agenda' && 'Agenda'}
                {activeTab === 'search' && 'Search'}
              </Text>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity
                onPress={handleJumpToday}
                style={[styles.todayBtn, { backgroundColor: darkMode ? '#f97316' : '#0f172a' }]}
              >
                <Text style={styles.todayBtnText}>Today</Text>
              </TouchableOpacity>
            </View>
          </View>

          {activeTab === 'month' && (
            <>
              <View style={styles.monthControlsRow}>
                <View style={styles.rowGap6}>
                  <TouchableOpacity onPress={handlePrevMonth} style={[styles.navArrowBtn, { backgroundColor: theme.chipBg }]}>
                    <IconChevronLeft size={16} color={darkMode ? '#e4e4e7' : '#334155'} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={handleNextMonth} style={[styles.navArrowBtn, { backgroundColor: theme.chipBg }]}>
                    <IconChevronRight size={16} color={darkMode ? '#e4e4e7' : '#334155'} />
                  </TouchableOpacity>
                </View>

                <View style={styles.rowGap6}>
                  <TouchableOpacity
                    onPress={() => setPickerMode('month')}
                    style={[styles.dropdownBtn, { backgroundColor: theme.chipBg, borderColor: theme.borderStrong }]}
                  >
                    <Text style={[styles.dropdownBtnText, { color: theme.textPrimary }]}>{MONTHS_SHORT[viewMonth]}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setPickerMode('year')}
                    style={[styles.dropdownBtn, { backgroundColor: theme.chipBg, borderColor: theme.borderStrong }]}
                  >
                    <Text style={[styles.dropdownBtnText, { color: theme.textPrimary }]}>{viewYear}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.regionScroll} contentContainerStyle={styles.rowGap6}>
                {REGION_FILTERS.map((rf) => {
                  const active = regionFilter === rf.id;
                  return (
                    <TouchableOpacity
                      key={rf.id}
                      onPress={() => setRegionFilter(rf.id)}
                      style={[
                        styles.regionPill,
                        {
                          backgroundColor: active ? (darkMode ? '#f97316' : '#0f172a') : theme.chipBg,
                          borderColor: active ? (darkMode ? '#f97316' : '#0f172a') : theme.borderStrong,
                        },
                      ]}
                    >
                      <Text style={[styles.regionPillText, { color: active ? '#ffffff' : theme.textSecondary }]}>
                        {rf.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </>
          )}
        </View>

        {/* MAIN SCROLLABLE CONTENT */}
        <ScrollView style={styles.flex1} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* ==================== MONTH VIEW ==================== */}
          {activeTab === 'month' && (
            <View>
              {/* Calendar Grid */}
              <View style={[styles.gridCard, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
                <View style={styles.weekRow}>
                  {WEEKDAYS_SHORT.map((day) => (
                    <Text key={day} style={[styles.weekLabel, { color: theme.textMuted }]}>
                      {day}
                    </Text>
                  ))}
                </View>

                <View style={styles.daysGrid}>
                  {calendarCells.map((cell) => {
                    if (cell.type === 'empty') {
                      return <View key={cell.key} style={styles.dayCell} />;
                    }
                    const isSelected = cell.dateKey === selectedDateKey;
                    const isToday = cell.dateKey === todayKey;
                    const dayEvts = eventsByDate[cell.dateKey] || [];
                    const dots = dayEvts.slice(0, 3);
                    const cellPanchang = getPanchangForDate(cell.dateKey);
                    const isLongWknd = Boolean(LONG_WEEKEND_MAP[cell.dateKey]);

                    return (
                      <TouchableOpacity
                        key={cell.key}
                        onPress={() => setSelectedDateKey(cell.dateKey)}
                        style={styles.dayCell}
                      >
                        {isLongWknd && <View style={styles.longWeekendDot} />}
                        {(cellPanchang.isPurnima || cellPanchang.isAmavasya || cellPanchang.isEkadashi) && (
                          <View
                            style={[
                              styles.tithiDot,
                              {
                                backgroundColor: cellPanchang.isPurnima
                                  ? '#fcd34d'
                                  : cellPanchang.isAmavasya
                                  ? darkMode ? '#71717a' : '#1e293b'
                                  : '#fb923c',
                              },
                            ]}
                          />
                        )}
                        <View
                          style={[
                            styles.dayNumCircle,
                            isSelected && { backgroundColor: darkMode ? '#f97316' : '#0f172a' },
                            !isSelected && isToday && { backgroundColor: darkMode ? 'rgba(249,115,22,0.2)' : '#ffedd5' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.dayNumText,
                              {
                                color: isSelected
                                  ? '#ffffff'
                                  : isToday
                                  ? darkMode ? '#fdba74' : '#c2410c'
                                  : theme.textPrimary,
                              },
                            ]}
                          >
                            {cell.day}
                          </Text>
                        </View>
                        <View style={styles.eventDotsRow}>
                          {dots.map((evt) => (
                            <View
                              key={evt.id}
                              style={[styles.eventDot, { backgroundColor: getCategoryStyle(evt.category).dot }]}
                            />
                          ))}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Long Weekend Banner & Daily Panchang Card */}
              <View style={styles.sectionPad}>
                {selectedLongWeekend && (
                  <View
                    style={[
                      styles.longWeekendBanner,
                      {
                        backgroundColor: darkMode ? 'rgba(20,184,166,0.12)' : '#f0fdfa',
                        borderColor: darkMode ? 'rgba(20,184,166,0.3)' : '#99f6e4',
                      },
                    ]}
                  >
                    <View style={styles.tealDot} />
                    <Text
                      numberOfLines={1}
                      style={[styles.longWeekendText, { color: darkMode ? '#5eead4' : '#115e59' }]}
                    >
                      {selectedLongWeekend}
                    </Text>
                  </View>
                )}

                <View
                  style={[
                    styles.compactPanchangCard,
                    {
                      backgroundColor: darkMode ? 'rgba(249,115,22,0.12)' : '#fff7ed',
                      borderColor: darkMode ? 'rgba(249,115,22,0.3)' : '#fed7aa',
                    },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <View style={styles.compactPanchangLeft}>
                      <View
                        style={[
                          styles.moonBox,
                          { backgroundColor: darkMode ? '#18181b' : '#ffffff', borderColor: darkMode ? 'rgba(249,115,22,0.3)' : '#ffedd5' },
                        ]}
                      >
                        <Text style={styles.moonEmoji}>{selectedPanchang.moonEmoji}</Text>
                      </View>
                      <View style={styles.flex1}>
                        <Text style={[styles.compactPanchangSub, { color: darkMode ? '#fb923c' : '#ea580c' }]}>
                          आज का पंचांग • {selectedPanchang.maas} ({selectedPanchang.paksha})
                        </Text>
                        <Text numberOfLines={1} style={[styles.compactPanchangTitle, { color: theme.textPrimary }]}>
                          {selectedPanchang.tithiName} • {selectedPanchang.nakshatra}
                        </Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      onPress={() => setActiveTab('panchang')}
                      style={[
                        styles.fullPanchangBtn,
                        { backgroundColor: darkMode ? '#18181b' : '#ffffff', borderColor: darkMode ? 'rgba(249,115,22,0.3)' : '#fed7aa' },
                      ]}
                    >
                      <Text style={[styles.fullPanchangBtnText, { color: darkMode ? '#fdba74' : '#c2410c' }]}>पूर्ण पंचांग</Text>
                    </TouchableOpacity>
                  </View>

                  {selectedPanchang.vrats.length > 0 && (
                    <View style={styles.vratRow}>
                      {selectedPanchang.vrats.map((v) => (
                        <View
                          key={v.id}
                          style={[
                            styles.vratPill,
                            {
                              backgroundColor: darkMode ? 'rgba(249,115,22,0.2)' : '#ffedd5',
                              borderColor: darkMode ? 'rgba(249,115,22,0.3)' : '#fed7aa',
                            },
                          ]}
                        >
                          <Text style={[styles.vratPillText, { color: darkMode ? '#fed7aa' : '#9a3412' }]}>{v.label}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>

                {/* Selected Day Events List */}
                <View style={styles.dayEventsHeader}>
                  <Text style={[styles.dayEventsTitle, { color: theme.textPrimary }]}>
                    {formatFriendlyDate(selectedDateKey)}
                  </Text>
                  <Text style={[styles.dayEventsCount, { color: theme.textSecondary }]}>
                    {selectedDayEvents.length} {selectedDayEvents.length === 1 ? 'event' : 'events'}
                  </Text>
                </View>

                {selectedDayEvents.length === 0 ? (
                  <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}>
                    <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No events for this day</Text>
                    <TouchableOpacity onPress={openCreateForm}>
                      <Text style={styles.emptyAddBtn}>+ Add an event</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.gap10}>
                    {selectedDayEvents.map((evt) => {
                      const cat = getCategoryStyle(evt.category);
                      return (
                        <TouchableOpacity
                          key={evt.id}
                          onPress={() => setDetailEvent(evt)}
                          style={[
                            styles.eventCard,
                            {
                              backgroundColor: theme.surface,
                              borderColor: theme.border,
                              borderLeftColor: cat.accentBorder,
                            },
                          ]}
                        >
                          <View style={styles.rowBetweenStart}>
                            <Text style={[styles.eventTitle, { color: theme.textPrimary }]}>{evt.title}</Text>
                            <View
                              style={[
                                styles.catBadge,
                                {
                                  backgroundColor: darkMode ? cat.darkPillBg : cat.pillBg,
                                  borderColor: darkMode ? cat.darkPillBorder : cat.pillBorder,
                                },
                              ]}
                            >
                              <Text style={[styles.catBadgeText, { color: darkMode ? cat.darkPillText : cat.pillText }]}>
                                {evt.festivalType || cat.label}
                              </Text>
                            </View>
                          </View>
                          <View style={styles.eventMetaRow}>
                            <View style={styles.rowGap4}>
                              <IconClock size={13} color={theme.textSecondary} />
                              <Text style={[styles.eventTimeText, { color: theme.textSecondary }]}>
                                {isAllDay(evt) ? 'All day' : `${formatTime12h(evt.startTime)} – ${formatTime12h(evt.endTime)}`}
                              </Text>
                            </View>
                            {(evt.readOnly || evt.category === 'festival') && (
                              <View style={styles.rowGap4}>
                                <IconLock size={11} color="#f97316" />
                                <Text style={styles.readOnlyText}>Read-only</Text>
                              </View>
                            )}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>
            </View>
          )}

          {/* ==================== PANCHANG VIEW ==================== */}
          {activeTab === 'panchang' && (
            <View style={[styles.sectionPad, styles.gap12]}>
              {/* Day Navigation */}
              <View style={[styles.panchangNavCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <TouchableOpacity onPress={() => shiftSelectedDay(-1)} style={[styles.navArrowBtn, { backgroundColor: theme.chipBg }]}>
                  <IconChevronLeft size={16} color={darkMode ? '#e4e4e7' : '#334155'} />
                </TouchableOpacity>
                <View style={styles.alignCenter}>
                  <Text style={[styles.panchangNavDate, { color: theme.textPrimary }]}>{formatFriendlyDate(selectedDateKey)}</Text>
                  <Text style={[styles.panchangNavSub, { color: theme.textSecondary }]}>
                    {selectedPanchang.vaar} • {selectedDateKey}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => shiftSelectedDay(1)} style={[styles.navArrowBtn, { backgroundColor: theme.chipBg }]}>
                  <IconChevronRight size={16} color={darkMode ? '#e4e4e7' : '#334155'} />
                </TouchableOpacity>
              </View>

              {/* Hero Tithi Card */}
              <View style={styles.heroCard}>
                <View style={styles.rowBetweenStart}>
                  <View style={styles.flex1}>
                    <Text style={styles.heroSub}>
                      {selectedPanchang.maas} मास • {selectedPanchang.paksha}
                    </Text>
                    <Text style={styles.heroTitle}>{selectedPanchang.tithiName}</Text>
                    <Text style={styles.heroDesc}>चन्द्र कला (प्रकाश): {selectedPanchang.illumination}%</Text>
                  </View>
                  <View style={styles.heroMoonBox}>
                    <Text style={styles.heroMoonEmoji}>{selectedPanchang.moonEmoji}</Text>
                  </View>
                </View>

                {selectedPanchang.vrats.length > 0 && (
                  <View style={styles.vratRow}>
                    {selectedPanchang.vrats.map((v) => (
                      <View key={v.id} style={styles.heroVratPill}>
                        <Text style={styles.heroVratText}>{v.label}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              {/* Core Elements Grid */}
              <View style={styles.panchangGrid}>
                {[
                  { label: 'वार', value: selectedPanchang.vaar },
                  { label: 'नक्षत्र', value: selectedPanchang.nakshatra },
                  { label: 'योग', value: selectedPanchang.yoga },
                  { label: 'करण', value: selectedPanchang.karana },
                ].map((item) => (
                  <View key={item.label} style={[styles.panchangGridItem, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    <Text style={[styles.panchangItemLabel, { color: theme.textSecondary }]}>{item.label}</Text>
                    <Text style={[styles.panchangItemValue, { color: theme.textPrimary }]}>{item.value}</Text>
                  </View>
                ))}
              </View>

              {/* Sunrise / Sunset */}
              <View style={[styles.cardBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.cardBoxTitle, { color: theme.textSecondary }]}>सूर्योदय एवं सूर्यास्त (अनुमानित IST)</Text>
                <View style={styles.rowGap10}>
                  <View
                    style={[
                      styles.sunBox,
                      {
                        backgroundColor: darkMode ? 'rgba(245,158,11,0.1)' : '#fffbeb',
                        borderColor: darkMode ? 'rgba(245,158,11,0.25)' : '#fef3c7',
                      },
                    ]}
                  >
                    <View style={[styles.sunIconWrap, { backgroundColor: darkMode ? 'rgba(245,158,11,0.2)' : '#fef3c7' }]}>
                      <IconSunrise size={16} color={darkMode ? '#fcd34d' : '#b45309'} />
                    </View>
                    <View>
                      <Text style={[styles.sunLabel, { color: darkMode ? '#fcd34d' : '#b45309' }]}>सूर्योदय</Text>
                      <Text style={[styles.sunValue, { color: theme.textPrimary }]}>{selectedPanchang.sunrise}</Text>
                    </View>
                  </View>
                  <View
                    style={[
                      styles.sunBox,
                      {
                        backgroundColor: darkMode ? 'rgba(249,115,22,0.1)' : '#fff7ed',
                        borderColor: darkMode ? 'rgba(249,115,22,0.25)' : '#ffedd5',
                      },
                    ]}
                  >
                    <View style={[styles.sunIconWrap, { backgroundColor: darkMode ? 'rgba(249,115,22,0.2)' : '#ffedd5' }]}>
                      <IconSunset size={16} color={darkMode ? '#fdba74' : '#c2410c'} />
                    </View>
                    <View>
                      <Text style={[styles.sunLabel, { color: darkMode ? '#fdba74' : '#c2410c' }]}>सूर्यास्त</Text>
                      <Text style={[styles.sunValue, { color: theme.textPrimary }]}>{selectedPanchang.sunset}</Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Abhijit Muhurat & Rahu Kaal */}
              <View style={[styles.cardBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.cardBoxTitle, { color: theme.textSecondary }]}>शुभ एवं अशुभ मुहूर्त</Text>
                <View
                  style={[
                    styles.muhuratRow,
                    {
                      backgroundColor: darkMode ? 'rgba(16,185,129,0.1)' : '#ecfdf5',
                      borderColor: darkMode ? 'rgba(16,185,129,0.3)' : '#a7f3d0',
                    },
                  ]}
                >
                  <View style={styles.rowGap6}>
                    <IconCheckCircle size={16} color={darkMode ? '#34d399' : '#059669'} />
                    <Text style={[styles.muhuratLabel, { color: darkMode ? '#6ee7b7' : '#064e3b' }]}>अभिजीत मुहूर्त (शुभ)</Text>
                  </View>
                  <Text style={[styles.muhuratTime, { color: darkMode ? '#a7f3d0' : '#065f46' }]}>
                    {selectedPanchang.abhijitMuhurat}
                  </Text>
                </View>
                <View
                  style={[
                    styles.muhuratRow,
                    {
                      marginTop: 8,
                      backgroundColor: darkMode ? 'rgba(244,63,94,0.1)' : '#fff1f2',
                      borderColor: darkMode ? 'rgba(244,63,94,0.3)' : '#fecdd3',
                    },
                  ]}
                >
                  <View style={styles.rowGap6}>
                    <IconShieldAlert size={16} color={darkMode ? '#fb7185' : '#e11d48'} />
                    <Text style={[styles.muhuratLabel, { color: darkMode ? '#fda4af' : '#881337' }]}>राहुकाल (अशुभ)</Text>
                  </View>
                  <Text style={[styles.muhuratTime, { color: darkMode ? '#fecdd3' : '#9f1239' }]}>
                    {selectedPanchang.rahuKaal}
                  </Text>
                </View>
              </View>

              {/* Choghadiya & Hora */}
              <View style={[styles.cardBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.cardBoxTitle, { color: theme.textSecondary }]}>चौघड़िया एवं होरा मुहूर्त</Text>
                <View style={[styles.subTabBar, { backgroundColor: darkMode ? '#09090b' : '#f1f5f9' }]}>
                  {[
                    { id: 'day', label: 'दिन का चौघड़िया' },
                    { id: 'night', label: 'रात का चौघड़िया' },
                    { id: 'hora', label: 'होरा' },
                  ].map((tab) => {
                    const active = panchangSubTab === tab.id;
                    return (
                      <TouchableOpacity
                        key={tab.id}
                        onPress={() => setPanchangSubTab(tab.id as any)}
                        style={[
                          styles.subTabBtn,
                          active && { backgroundColor: darkMode ? '#27272a' : '#ffffff' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.subTabText,
                            { color: active ? (darkMode ? '#fdba74' : '#c2410c') : theme.textMuted },
                          ]}
                        >
                          {tab.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.gap6}>
                  {(panchangSubTab === 'day'
                    ? selectedPanchang.dayChoghadiya
                    : panchangSubTab === 'night'
                    ? selectedPanchang.nightChoghadiya
                    : selectedPanchang.horaList
                  ).map((item: any) => (
                    <View
                      key={item.id}
                      style={[
                        styles.choghadiyaRow,
                        {
                          backgroundColor: panchangSubTab === 'hora'
                            ? darkMode ? 'rgba(9,9,11,0.6)' : '#f8fafc'
                            : darkMode ? item.darkRowBg : item.rowBg,
                          borderColor: darkMode ? '#27272a' : '#f1f5f9',
                        },
                      ]}
                    >
                      <View style={styles.rowGap6}>
                        <Text style={[styles.choghadiyaName, { color: theme.textPrimary }]}>
                          {panchangSubTab === 'hora' ? `${item.planet} होरा` : item.name}
                        </Text>
                        <View
                          style={[
                            styles.choghadiyaBadge,
                            {
                              backgroundColor: darkMode ? item.darkBadgeBg : item.badgeBg,
                              borderColor: darkMode ? item.darkBadgeBorder : item.badgeBorder,
                            },
                          ]}
                        >
                          <Text style={[styles.choghadiyaBadgeText, { color: darkMode ? item.darkBadgeText : item.badgeText }]}>
                            {item.quality}
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.choghadiyaRange, { color: theme.textSecondary }]}>{item.range}</Text>
                    </View>
                  ))}
                </View>
              </View>

              <Text style={[styles.footerNote, { color: theme.textMuted }]}>
                2020–2050 के लिए अनुमानित भारतीय मानक समय (IST) गणना
              </Text>
            </View>
          )}

          {/* ==================== AGENDA VIEW ==================== */}
          {activeTab === 'agenda' && (
            <View style={[styles.sectionPad, styles.gap12]}>
              {nextFestivalCountdown && (
                <TouchableOpacity
                  onPress={() => {
                    const d = parseDateKey(nextFestivalCountdown.date);
                    setSelectedDateKey(nextFestivalCountdown.date);
                    setViewYear(Math.min(2050, Math.max(2020, d.getFullYear())));
                    setViewMonth(d.getMonth());
                    setActiveTab('month');
                  }}
                  style={styles.heroCard}
                >
                  <View style={styles.rowBetweenStart}>
                    <View style={styles.flex1}>
                      <Text style={styles.heroSub}>UPCOMING FESTIVAL</Text>
                      <Text style={styles.heroTitle}>{nextFestivalCountdown.title}</Text>
                      <Text style={styles.heroDesc}>
                        {nextFestivalCountdown.date} • {nextFestivalCountdown.festivalType}
                      </Text>
                    </View>
                    <View style={styles.countdownBadge}>
                      <Text style={styles.countdownText}>
                        {nextFestivalCountdown.diffDays === 0
                          ? 'Today!'
                          : `In ${nextFestivalCountdown.diffDays} ${nextFestivalCountdown.diffDays === 1 ? 'day' : 'days'}`}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.vratRow}>
                    {(nextFestivalCountdown.regions || ['all']).map((r: string) => (
                      <View key={r} style={styles.heroRegionPill}>
                        <Text style={styles.heroRegionText}>{REGION_LABELS[r] || r}</Text>
                      </View>
                    ))}
                  </View>
                </TouchableOpacity>
              )}

              <View style={[styles.searchInputWrap, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong }]}>
                <IconSearch size={16} color={theme.textMuted} />
                <TextInput
                  value={agendaFilter}
                  onChangeText={setAgendaFilter}
                  placeholder="Filter upcoming..."
                  placeholderTextColor={theme.textMuted}
                  style={[styles.searchInput, { color: theme.textPrimary }]}
                />
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rowGap6}>
                {REGION_FILTERS.map((rf) => {
                  const active = regionFilter === rf.id;
                  return (
                    <TouchableOpacity
                      key={rf.id}
                      onPress={() => setRegionFilter(rf.id)}
                      style={[
                        styles.regionPill,
                        {
                          backgroundColor: active ? (darkMode ? '#f97316' : '#0f172a') : theme.surface,
                          borderColor: active ? (darkMode ? '#f97316' : '#0f172a') : theme.borderStrong,
                        },
                      ]}
                    >
                      <Text style={[styles.regionPillText, { color: active ? '#ffffff' : theme.textSecondary }]}>
                        {rf.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {agendaGroups.length === 0 ? (
                <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.borderStrong }]}>
                  <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No upcoming events found</Text>
                </View>
              ) : (
                agendaGroups.map((group) => {
                  const lwLabel = LONG_WEEKEND_MAP[group.date];
                  return (
                    <View key={group.date} style={styles.gap8}>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.agendaDateHeading, { color: theme.textSecondary }]}>
                          {formatFriendlyDate(group.date).toUpperCase()} • {group.date}
                        </Text>
                        {lwLabel && (
                          <View
                            style={[
                              styles.lwBadge,
                              {
                                backgroundColor: darkMode ? 'rgba(20,184,166,0.15)' : '#f0fdfa',
                                borderColor: darkMode ? 'rgba(20,184,166,0.3)' : '#99f6e4',
                              },
                            ]}
                          >
                            <Text style={[styles.lwBadgeText, { color: darkMode ? '#5eead4' : '#0f766e' }]}>Long Weekend</Text>
                          </View>
                        )}
                      </View>
                      {group.items.map((evt) => {
                        const cat = getCategoryStyle(evt.category);
                        return (
                          <TouchableOpacity
                            key={evt.id}
                            onPress={() => setDetailEvent(evt)}
                            style={[
                              styles.eventCard,
                              {
                                backgroundColor: theme.surface,
                                borderColor: theme.border,
                                borderLeftColor: cat.accentBorder,
                              },
                            ]}
                          >
                            <View style={styles.rowBetweenStart}>
                              <Text style={[styles.eventTitle, { color: theme.textPrimary }]}>{evt.title}</Text>
                              <View
                                style={[
                                  styles.catBadge,
                                  {
                                    backgroundColor: darkMode ? cat.darkPillBg : cat.pillBg,
                                    borderColor: darkMode ? cat.darkPillBorder : cat.pillBorder,
                                  },
                                ]}
                              >
                                <Text style={[styles.catBadgeText, { color: darkMode ? cat.darkPillText : cat.pillText }]}>
                                  {evt.festivalType || cat.label}
                                </Text>
                              </View>
                            </View>
                            <Text style={[styles.eventTimeText, { color: theme.textSecondary, marginTop: 4 }]}>
                              {isAllDay(evt) ? 'All day' : `${formatTime12h(evt.startTime)} – ${formatTime12h(evt.endTime)}`}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  );
                })
              )}
            </View>
          )}

          {/* ==================== SEARCH VIEW ==================== */}
          {activeTab === 'search' && (
            <View style={[styles.sectionPad, styles.gap12]}>
              <View style={[styles.searchInputWrap, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong }]}>
                <IconSearch size={18} color={theme.textMuted} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search events, festivals, years (2020–2050)..."
                  placeholderTextColor={theme.textMuted}
                  style={[styles.searchInput, { color: theme.textPrimary, fontSize: 14 }]}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <IconX size={16} color={theme.textMuted} />
                  </TouchableOpacity>
                )}
              </View>

              {!searchQuery.trim() ? (
                <Text style={[styles.searchHint, { color: theme.textSecondary }]}>
                  Try searching “Diwali”, “Holi”, “2030”, or “National Holiday”
                </Text>
              ) : searchResults.length === 0 ? (
                <Text style={[styles.searchHint, { color: theme.textSecondary }]}>
                  No matches for “{searchQuery}”
                </Text>
              ) : (
                searchResults.map((evt) => {
                  const cat = getCategoryStyle(evt.category);
                  return (
                    <TouchableOpacity
                      key={evt.id}
                      onPress={() => setDetailEvent(evt)}
                      style={[
                        styles.eventCard,
                        {
                          backgroundColor: theme.surface,
                          borderColor: theme.border,
                          borderLeftColor: cat.accentBorder,
                        },
                      ]}
                    >
                      <View style={styles.rowBetweenStart}>
                        <Text style={[styles.eventTitle, { color: theme.textPrimary }]}>{evt.title}</Text>
                        <View
                          style={[
                            styles.catBadge,
                            {
                              backgroundColor: darkMode ? cat.darkPillBg : cat.pillBg,
                              borderColor: darkMode ? cat.darkPillBorder : cat.pillBorder,
                            },
                          ]}
                        >
                          <Text style={[styles.catBadgeText, { color: darkMode ? cat.darkPillText : cat.pillText }]}>
                            {evt.festivalType || cat.label}
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.eventTimeText, { color: theme.textSecondary, marginTop: 4 }]}>
                        {formatFriendlyDate(evt.date)} ({evt.date})
                      </Text>
                    </TouchableOpacity>
                  );
                })
              )}
            </View>
          )}
        </ScrollView>

        {/* FLOATING ACTION BUTTON */}
        <TouchableOpacity
          onPress={openCreateForm}
          style={[styles.fab, { backgroundColor: darkMode ? '#f97316' : '#0f172a' }]}
        >
          <IconPlus size={24} color="#ffffff" />
        </TouchableOpacity>

        {/* BOTTOM NAVIGATION BAR */}
        <View style={[styles.bottomNav, { backgroundColor: theme.headerBg, borderTopColor: theme.border }]}>
          {[
            { id: 'month', label: 'Month', Icon: IconCalendar },
            { id: 'panchang', label: 'पंचांग', Icon: IconMoon },
            { id: 'agenda', label: 'Agenda', Icon: IconList },
            { id: 'search', label: 'Search', Icon: IconSearch },
          ].map(({ id, label, Icon }) => {
            const active = activeTab === id;
            const tint = active ? '#f97316' : theme.textMuted;
            return (
              <TouchableOpacity key={id} onPress={() => setActiveTab(id as any)} style={styles.navItem}>
                <Icon size={20} color={tint} />
                <Text style={[styles.navLabel, { color: tint }]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ==================== MONTH / YEAR PICKER MODAL ==================== */}
        <Modal visible={pickerMode !== null} transparent animationType="fade" onRequestClose={() => setPickerMode(null)}>
          <Pressable style={styles.modalBackdrop} onPress={() => setPickerMode(null)}>
            <View style={[styles.pickerModalCard, { backgroundColor: theme.surface }]}>
              <Text style={[styles.pickerModalTitle, { color: theme.textPrimary }]}>
                Select {pickerMode === 'month' ? 'Month' : 'Year'}
              </Text>
              <Picker
                selectedValue={pickerMode === 'month' ? viewMonth : viewYear}
                onValueChange={(val) => {
                  if (pickerMode === 'month') setViewMonth(Number(val));
                  else setViewYear(Number(val));
                }}
                style={{ color: theme.textPrimary }}
              >
                {pickerMode === 'month'
                  ? MONTHS.map((m, idx) => <Picker.Item key={m} label={m} value={idx} />)
                  : YEARS_2020_2050.map((yr) => <Picker.Item key={yr} label={String(yr)} value={yr} />)}
              </Picker>
              <TouchableOpacity
                onPress={() => setPickerMode(null)}
                style={[styles.primaryBtn, { backgroundColor: darkMode ? '#f97316' : '#0f172a' }]}
              >
                <Text style={styles.primaryBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Modal>

        {/* ==================== EVENT DETAIL BOTTOM SHEET ==================== */}
        <Modal visible={Boolean(detailEvent)} transparent animationType="slide" onRequestClose={() => setDetailEvent(null)}>
          <Pressable style={styles.sheetBackdrop} onPress={() => setDetailEvent(null)}>
            {detailEvent && detailStyle && (
              <Pressable style={[styles.sheetCard, { backgroundColor: theme.surface, borderTopColor: theme.border }]}>
                <View style={[styles.sheetHandle, { backgroundColor: theme.borderStrong }]} />
                <View style={styles.rowBetweenStart}>
                  <View style={styles.flex1}>
                    <View style={[styles.rowGap6, { marginBottom: 8, flexWrap: 'wrap' }]}>
                      <View
                        style={[
                          styles.catBadge,
                          {
                            backgroundColor: darkMode ? detailStyle.darkPillBg : detailStyle.pillBg,
                            borderColor: darkMode ? detailStyle.darkPillBorder : detailStyle.pillBorder,
                          },
                        ]}
                      >
                        <Text style={[styles.catBadgeText, { color: darkMode ? detailStyle.darkPillText : detailStyle.pillText }]}>
                          {detailStyle.label}
                        </Text>
                      </View>
                      {detailEvent.festivalType && (
                        <View style={[styles.catBadge, { backgroundColor: theme.chipBg, borderColor: theme.borderStrong }]}>
                          <Text style={[styles.catBadgeText, { color: theme.textSecondary }]}>{detailEvent.festivalType}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.detailTitle, { color: theme.textPrimary }]}>{detailEvent.title}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setDetailEvent(null)}
                    style={[styles.iconCircleBtn, { backgroundColor: theme.chipBg, borderColor: theme.borderStrong }]}
                  >
                    <IconX size={16} color={theme.textSecondary} />
                  </TouchableOpacity>
                </View>

                <View style={[styles.gap8, { marginVertical: 16 }]}>
                  <View style={styles.rowGap8}>
                    <IconCalendar size={16} color={theme.textMuted} />
                    <Text style={[styles.detailMetaText, { color: theme.textSecondary }]}>
                      {formatFriendlyDate(detailEvent.date)} ({detailEvent.date})
                    </Text>
                  </View>
                  <View style={styles.rowGap8}>
                    <IconClock size={16} color={theme.textMuted} />
                    <Text style={[styles.detailMetaText, { color: theme.textSecondary }]}>
                      {isAllDay(detailEvent)
                        ? 'All day'
                        : `${formatTime12h(detailEvent.startTime)} – ${formatTime12h(detailEvent.endTime)}`}
                    </Text>
                  </View>
                  {detailEvent.note ? (
                    <View style={[styles.detailNoteBox, { backgroundColor: darkMode ? '#09090b' : '#f8fafc', borderColor: theme.border }]}>
                      <Text style={[styles.detailNoteText, { color: theme.textSecondary }]}>{detailEvent.note}</Text>
                    </View>
                  ) : null}
                </View>

                {detailEvent.readOnly || detailEvent.category === 'festival' ? (
                  <View style={styles.gap10}>
                    <View
                      style={[
                        styles.readOnlyBanner,
                        {
                          backgroundColor: darkMode ? 'rgba(249,115,22,0.15)' : '#fff7ed',
                          borderColor: darkMode ? 'rgba(249,115,22,0.3)' : '#fed7aa',
                        },
                      ]}
                    >
                      <IconLock size={14} color="#f97316" />
                      <Text style={[styles.readOnlyBannerText, { color: darkMode ? '#fdba74' : '#c2410c' }]}>
                        Read-only • Official Holiday / Festival
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => setDetailEvent(null)}
                      style={[styles.primaryBtn, { backgroundColor: darkMode ? '#f97316' : '#0f172a' }]}
                    >
                      <Text style={styles.primaryBtnText}>Close</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.rowGap10}>
                    <TouchableOpacity
                      onPress={() => openEditForm(detailEvent)}
                      style={[styles.flex1, styles.actionBtn, { backgroundColor: darkMode ? '#f97316' : '#0f172a' }]}
                    >
                      <IconEdit size={16} color="#ffffff" />
                      <Text style={styles.actionBtnText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDeleteEvent(detailEvent.id)}
                      style={[
                        styles.flex1,
                        styles.actionBtn,
                        {
                          backgroundColor: darkMode ? 'rgba(244,63,94,0.15)' : '#fff1f2',
                          borderWidth: 1,
                          borderColor: darkMode ? 'rgba(244,63,94,0.3)' : '#fecdd3',
                        },
                      ]}
                    >
                      <IconTrash size={16} color={darkMode ? '#fda4af' : '#e11d48'} />
                      <Text style={[styles.actionBtnText, { color: darkMode ? '#fda4af' : '#e11d48' }]}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </Pressable>
            )}
          </Pressable>
        </Modal>

        {/* ==================== CREATE / EDIT FORM BOTTOM SHEET ==================== */}
        <Modal visible={isFormOpen} transparent animationType="slide" onRequestClose={() => setIsFormOpen(false)}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex1}>
            <Pressable style={styles.sheetBackdrop} onPress={() => setIsFormOpen(false)}>
              <Pressable style={[styles.sheetCard, { backgroundColor: theme.surface, borderTopColor: theme.border, maxHeight: '88%' }]}>
                <View style={[styles.sheetHandle, { backgroundColor: theme.borderStrong }]} />
                <View style={[styles.rowBetween, { marginBottom: 14 }]}>
                  <Text style={[styles.formTitle, { color: theme.textPrimary }]}>
                    {editingId ? 'Edit Event' : 'New Event'}
                  </Text>
                  <TouchableOpacity
                    onPress={() => setIsFormOpen(false)}
                    style={[styles.iconCircleBtn, { backgroundColor: theme.chipBg, borderColor: theme.borderStrong }]}
                  >
                    <IconX size={16} color={theme.textSecondary} />
                  </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>
                  <View style={styles.gap12}>
                    <View>
                      <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Title</Text>
                      <TextInput
                        value={formState.title}
                        onChangeText={(title) => setFormState({ ...formState, title })}
                        placeholder="Event title"
                        placeholderTextColor={theme.textMuted}
                        style={[styles.textInput, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong, color: theme.textPrimary }]}
                      />
                    </View>

                    <View>
                      <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Date</Text>
                      <TouchableOpacity
                        onPress={() => setShowDatePicker(true)}
                        style={[styles.textInput, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong }]}
                      >
                        <Text style={{ color: theme.textPrimary, fontSize: 14 }}>{formState.date}</Text>
                      </TouchableOpacity>
                    </View>

                    <View style={styles.rowGap10}>
                      <View style={styles.flex1}>
                        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Start</Text>
                        <TouchableOpacity
                          onPress={() => setShowStartPicker(true)}
                          style={[styles.textInput, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong }]}
                        >
                          <Text style={{ color: theme.textPrimary, fontSize: 14 }}>{formState.startTime}</Text>
                        </TouchableOpacity>
                      </View>
                      <View style={styles.flex1}>
                        <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>End</Text>
                        <TouchableOpacity
                          onPress={() => setShowEndPicker(true)}
                          style={[styles.textInput, { backgroundColor: theme.inputBg, borderColor: theme.borderStrong }]}
                        >
                          <Text style={{ color: theme.textPrimary, fontSize: 14 }}>{formState.endTime}</Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    <View>
                      <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Category</Text>
                      <View style={styles.catSelectorRow}>
                        {USER_CATEGORIES.map((cat) => {
                          const active = formState.category === cat.id;
                          return (
                            <TouchableOpacity
                              key={cat.id}
                              onPress={() => setFormState({ ...formState, category: cat.id })}
                              style={[
                                styles.catSelectorPill,
                                {
                                  backgroundColor: active ? (darkMode ? cat.darkPillBg : cat.pillBg) : theme.inputBg,
                                  borderColor: active ? (darkMode ? '#f97316' : cat.accentBorder) : theme.borderStrong,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.catSelectorText,
                                  { color: active ? (darkMode ? cat.darkPillText : cat.pillText) : theme.textSecondary },
                                ]}
                              >
                                {cat.label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>

                    <View>
                      <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Notes</Text>
                      <TextInput
                        value={formState.note}
                        onChangeText={(note) => setFormState({ ...formState, note })}
                        placeholder="Optional details..."
                        placeholderTextColor={theme.textMuted}
                        multiline
                        numberOfLines={3}
                        style={[
                          styles.textInput,
                          {
                            height: 74,
                            textAlignVertical: 'top',
                            backgroundColor: theme.inputBg,
                            borderColor: theme.borderStrong,
                            color: theme.textPrimary,
                          },
                        ]}
                      />
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={handleSaveEvent}
                    style={[styles.primaryBtn, { marginTop: 20, backgroundColor: darkMode ? '#f97316' : '#0f172a' }]}
                  >
                    <Text style={styles.primaryBtnText}>{editingId ? 'Save Changes' : 'Create Event'}</Text>
                  </TouchableOpacity>
                </ScrollView>

                {showDatePicker && (
                  <DateTimePicker
                    value={parseDateKey(formState.date)}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={(_, selected) => {
                      setShowDatePicker(false);
                      if (selected) setFormState({ ...formState, date: dateObjToKey(selected) });
                    }}
                  />
                )}
                {showStartPicker && (
                  <DateTimePicker
                    value={new Date()}
                    mode="time"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={(_, selected) => {
                      setShowStartPicker(false);
                      if (selected) {
                        setFormState({ ...formState, startTime: `${pad2(selected.getHours())}:${pad2(selected.getMinutes())}` });
                      }
                    }}
                  />
                )}
                {showEndPicker && (
                  <DateTimePicker
                    value={new Date()}
                    mode="time"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={(_, selected) => {
                      setShowEndPicker(false);
                      if (selected) {
                        setFormState({ ...formState, endTime: `${pad2(selected.getHours())}:${pad2(selected.getMinutes())}` });
                      }
                    }}
                  />
                )}
              </Pressable>
            </Pressable>
          </KeyboardAvoidingView>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

// ==========================================
// STYLESHEET
// ==========================================
const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1 },
  flex1: { flex: 1 },
  scrollContent: { paddingBottom: 110 },
  sectionPad: { padding: 16 },
  rowGap4: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rowGap6: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowGap8: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowGap10: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowBetweenStart: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  alignCenter: { alignItems: 'center' },
  gap6: { gap: 6 },
  gap8: { gap: 8 },
  gap10: { gap: 10 },
  gap12: { gap: 12 },

  // Error Boundary
  errorContainer: { flex: 1, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center', padding: 24 },
  errorCard: { width: '100%', maxWidth: 340, backgroundColor: '#ffffff', borderRadius: 24, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: '#e2e8f0' },
  errorIconBox: { width: 48, height: 48, borderRadius: 16, backgroundColor: '#ffe4e6', justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  errorIconText: { color: '#e11d48', fontSize: 22, fontWeight: '700' },
  errorTitle: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  errorMessage: { fontSize: 12, color: '#64748b', marginTop: 6, textAlign: 'center' },
  errorButton: { marginTop: 16, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12, backgroundColor: '#0f172a' },
  errorButtonText: { color: '#ffffff', fontSize: 14, fontWeight: '600' },

  // Header
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, borderBottomWidth: 1 },
  headerTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerSub: { fontSize: 11, fontWeight: '700', color: '#f97316', letterSpacing: 0.8 },
  headerTitle: { fontSize: 24, fontWeight: '700', marginTop: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconCircleBtn: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  todayBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20 },
  todayBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
  monthControlsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  navArrowBtn: { padding: 8, borderRadius: 18 },
  dropdownBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 18, borderWidth: 1 },
  dropdownBtnText: { fontSize: 12, fontWeight: '700' },
  regionScroll: { marginTop: 10 },
  regionPill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 16, borderWidth: 1 },
  regionPillText: { fontSize: 11, fontWeight: '600' },

  // Calendar Grid
  gridCard: { paddingHorizontal: 10, paddingTop: 12, paddingBottom: 14, borderBottomWidth: 1 },
  weekRow: { flexDirection: 'row', marginBottom: 8 },
  weekLabel: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '600', textTransform: 'uppercase' },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.2857%', height: 50, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  longWeekendDot: { position: 'absolute', top: 4, left: 6, width: 7, height: 7, borderRadius: 4, backgroundColor: '#2dd4bf' },
  tithiDot: { position: 'absolute', top: 4, right: 6, width: 7, height: 7, borderRadius: 4 },
  dayNumCircle: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  dayNumText: { fontSize: 14, fontWeight: '600' },
  eventDotsRow: { flexDirection: 'row', gap: 2, marginTop: 3, height: 6 },
  eventDot: { width: 5, height: 5, borderRadius: 3 },

  // Banners & Compact Panchang
  longWeekendBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, borderWidth: 1, marginBottom: 10 },
  tealDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#2dd4bf' },
  longWeekendText: { fontSize: 12, fontWeight: '700', flex: 1 },
  compactPanchangCard: { borderRadius: 18, padding: 14, borderWidth: 1, marginBottom: 16 },
  compactPanchangLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  moonBox: { width: 38, height: 38, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  moonEmoji: { fontSize: 20 },
  compactPanchangSub: { fontSize: 10, fontWeight: '700' },
  compactPanchangTitle: { fontSize: 14, fontWeight: '700', marginTop: 1 },
  fullPanchangBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, borderWidth: 1 },
  fullPanchangBtnText: { fontSize: 11, fontWeight: '700' },
  vratRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  vratPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, borderWidth: 1 },
  vratPillText: { fontSize: 10, fontWeight: '700' },

  // Event Cards
  dayEventsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  dayEventsTitle: { fontSize: 15, fontWeight: '700' },
  dayEventsCount: { fontSize: 11, fontWeight: '600' },
  emptyCard: { borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', padding: 24, alignItems: 'center' },
  emptyText: { fontSize: 14, fontWeight: '500' },
  emptyAddBtn: { marginTop: 8, fontSize: 12, fontWeight: '700', color: '#f97316' },
  eventCard: { borderRadius: 16, padding: 14, borderWidth: 1, borderLeftWidth: 4 },
  eventTitle: { fontSize: 14, fontWeight: '700', flex: 1 },
  catBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, borderWidth: 1 },
  catBadgeText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  eventMetaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  eventTimeText: { fontSize: 12 },
  readOnlyText: { fontSize: 10, fontWeight: '600', color: '#f97316' },

  // Panchang Tab
  panchangNavCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 8, borderRadius: 16, borderWidth: 1 },
  panchangNavDate: { fontSize: 14, fontWeight: '700' },
  panchangNavSub: { fontSize: 11, fontWeight: '600', marginTop: 1 },
  heroCard: { backgroundColor: '#f97316', borderRadius: 22, padding: 18 },
  heroSub: { fontSize: 11, fontWeight: '700', color: '#fef3c7' },
  heroTitle: { fontSize: 22, fontWeight: '700', color: '#ffffff', marginTop: 2 },
  heroDesc: { fontSize: 12, color: '#fffbeb', marginTop: 2 },
  heroMoonBox: { width: 54, height: 54, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' },
  heroMoonEmoji: { fontSize: 28 },
  heroVratPill: { backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 14 },
  heroVratText: { fontSize: 11, fontWeight: '700', color: '#ffffff' },
  heroRegionPill: { backgroundColor: 'rgba(0,0,0,0.18)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  heroRegionText: { fontSize: 10, fontWeight: '600', color: '#fffbeb' },
  countdownBadge: { backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 18 },
  countdownText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },

  panchangGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  panchangGridItem: { width: '48.4%', borderRadius: 16, borderWidth: 1, padding: 14 },
  panchangItemLabel: { fontSize: 10, fontWeight: '700' },
  panchangItemValue: { fontSize: 14, fontWeight: '700', marginTop: 4 },

  cardBox: { borderRadius: 16, borderWidth: 1, padding: 14 },
  cardBoxTitle: { fontSize: 12, fontWeight: '700', marginBottom: 10 },
  sunBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, borderWidth: 1, padding: 10 },
  sunIconWrap: { padding: 7, borderRadius: 8 },
  sunLabel: { fontSize: 10, fontWeight: '600' },
  sunValue: { fontSize: 13, fontWeight: '700' },
  muhuratRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  muhuratLabel: { fontSize: 12, fontWeight: '700' },
  muhuratTime: { fontSize: 12, fontWeight: '700' },

  subTabBar: { flexDirection: 'row', padding: 4, borderRadius: 12, marginBottom: 10 },
  subTabBtn: { flex: 1, paddingVertical: 6, alignItems: 'center', borderRadius: 8 },
  subTabText: { fontSize: 10, fontWeight: '700' },
  choghadiyaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1 },
  choghadiyaName: { fontSize: 12, fontWeight: '700' },
  choghadiyaBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 10, borderWidth: 1 },
  choghadiyaBadgeText: { fontSize: 10, fontWeight: '700' },
  choghadiyaRange: { fontSize: 11, fontWeight: '600' },
  footerNote: { textAlign: 'center', fontSize: 11, paddingVertical: 8 },

  // Agenda & Search
  searchInputWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, borderWidth: 1 },
  searchInput: { flex: 1, fontSize: 13, paddingVertical: 2 },
  agendaDateHeading: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6 },
  lwBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, borderWidth: 1 },
  lwBadgeText: { fontSize: 10, fontWeight: '700' },
  searchHint: { textAlign: 'center', fontSize: 14, paddingVertical: 40 },

  // FAB & Bottom Nav
  fab: { position: 'absolute', bottom: 82, right: 20, width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', elevation: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25, shadowRadius: 4 },
  bottomNav: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1 },
  navItem: { alignItems: 'center', gap: 3, paddingHorizontal: 12 },
  navLabel: { fontSize: 11, fontWeight: '600' },

  // Modals & Bottom Sheets
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  pickerModalCard: { width: '100%', maxWidth: 320, borderRadius: 20, padding: 18 },
  pickerModalTitle: { fontSize: 16, fontWeight: '700', marginBottom: 6, textAlign: 'center' },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheetCard: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, borderTopWidth: 1 },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 14 },
  detailTitle: { fontSize: 20, fontWeight: '700' },
  detailMetaText: { fontSize: 14 },
  detailNoteBox: { padding: 12, borderRadius: 12, borderWidth: 1, marginTop: 4 },
  detailNoteText: { fontSize: 13, lineHeight: 20 },
  readOnlyBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  readOnlyBannerText: { fontSize: 12, fontWeight: '600' },
  primaryBtn: { width: '100%', paddingVertical: 13, borderRadius: 14, alignItems: 'center' },
  primaryBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  actionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: 12 },
  actionBtnText: { color: '#ffffff', fontSize: 14, fontWeight: '600' },

  // Form
  formTitle: { fontSize: 18, fontWeight: '700' },
  fieldLabel: { fontSize: 12, fontWeight: '600', marginBottom: 5 },
  textInput: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  catSelectorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catSelectorPill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 18, borderWidth: 1 },
  catSelectorText: { fontSize: 12, fontWeight: '600' },
});

export default function App() {
  return (
    <ErrorBoundary>
      <CalendarApp />
    </ErrorBoundary>
  );
}

// Data shared with the dashboard home widget (today's panchang, festivals & custom events).
export { INDIAN_FESTIVALS, DEFAULT_CUSTOM_EVENTS, CUSTOM_EVENTS_STORAGE_KEY, getPanchangForDate };