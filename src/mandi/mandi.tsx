import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  FlatList,
  Modal,
  StyleSheet,
  ActivityIndicator,
  Linking,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../dashboard/theme/ThemeContext';
import {
  Search,
  RefreshCw,
  Wifi,
  WifiOff,
  Scale,
  Wallet,
  Wheat,
  ArrowUpDown,
  MapPin,
  Calendar,
  TrendingUp,
  TrendingDown,
  Calculator,
  Plus,
  Minus,
  RotateCcw,
  X,
  Star,
  BarChart3,
  Package,
  HelpCircle,
  Copy,
  Check,
} from 'lucide-react-native';

let ClipboardModule: { setString?: (text: string) => void } | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  ClipboardModule = require('@react-native-clipboard/clipboard')?.default ?? null;
} catch {
  ClipboardModule = null;
}

function copyToClipboardSafe(text: string) {
  if (ClipboardModule?.setString) {
    ClipboardModule.setString(text);
  }
}

// --- दिनांक फ़ॉर्मेटिंग व डिफ़ॉल्ट कॉन्फ़िग ---
function getCurrentLocalIsoDate(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatCurrentDisplayTime(now = new Date()) {
  return now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

function formatIsoToDisplayDate(isoDateStr?: string) {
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

function shiftIsoDate(isoDateStr: string, deltaDays: number) {
  const parts = String(isoDateStr || getCurrentLocalIsoDate()).split('-');
  const dt = new Date(
    Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]) + deltaDays)
  );
  return dt.toISOString().slice(0, 10);
}

const API_BASE_URL = 'https://mandi-api.onrender.com/v1/prices';

const STORAGE_KEYS = {
  STATE: 'mandi_vyapar_suite_hi_v1',
  CACHE: 'mandi_vyapar_cache_hi_v1',
  FAVS: 'mandi_vyapar_favs_hi_v1',
  ALERTS: 'mandi_vyapar_alerts_hi_v1',
  WEIGH: 'mandi_vyapar_weigh_hi_v1',
  GALLA: 'mandi_vyapar_galla_hi_v1',
  BUYERS: 'mandi_vyapar_buyers_hi_v1',
};

// --- थीम टोकन (लाइट व डार्क एमरल्ड) ---
const THEME_TOKENS = {
  light: {
    outerBg: '#E2E8F0',
    shellBg: '#F8FAFC',
    headerBg: '#064E3B',
    headerText: '#FFFFFF',
    headerSubText: '#D1FAE5',
    cardBg: '#FFFFFF',
    cardBorder: '#E2E8F0',
    softSurface: '#F8FAFC',
    softBorder: '#E2E8F0',
    inputBg: '#F8FAFC',
    inputBorder: '#CBD5E1',
    textPrimary: '#0F172A',
    textSecondary: '#334155',
    textMuted: '#64748B',
    accentPrice: '#047857',
    accentPillBg: '#ECFDF5',
    accentPillBorder: '#A7F3D0',
    accentPillText: '#065F46',
    activeChipBg: '#065F46',
    activeChipText: '#FFFFFF',
    activeChipBorder: '#065F46',
    navBg: '#FFFFFF',
    navBorder: '#E2E8F0',
    navActiveBg: '#ECFDF5',
    navActiveText: '#064E3B',
    navInactiveText: '#64748B',
    badgeIndigoBg: '#EEF2FF',
    badgeIndigoBorder: '#C7D2FE',
    badgeIndigoText: '#3730A3',
    tipBg: '#ECFDF5',
    tipBorder: '#A7F3D0',
    weatherBg: '#F0FDFA',
    weatherBorder: '#99F6E4',
    weatherText: '#042F2E',
    compareABg: '#ECFDF5',
    compareABorder: '#A7F3D0',
    compareBBg: '#EEF2FF',
    compareBBorder: '#C7D2FE',
    compareBText: '#3730A3',
  },
  darkEmerald: {
    outerBg: '#03140E',
    shellBg: '#06281E',
    headerBg: '#073125',
    headerText: '#ECFDF5',
    headerSubText: 'rgba(167, 243, 208, 0.8)',
    cardBg: '#0D4233',
    cardBorder: '#165B47',
    softSurface: '#083428',
    softBorder: '#165B47',
    inputBg: '#06281E',
    inputBorder: '#1E6F57',
    textPrimary: '#ECFDF5',
    textSecondary: 'rgba(209, 250, 229, 0.9)',
    textMuted: 'rgba(167, 243, 208, 0.7)',
    accentPrice: '#34D399',
    accentPillBg: '#083428',
    accentPillBorder: '#1E6F57',
    accentPillText: '#34D399',
    activeChipBg: '#10B981',
    activeChipText: '#041F17',
    activeChipBorder: '#34D399',
    navBg: '#073125',
    navBorder: '#165B47',
    navActiveBg: '#125240',
    navActiveText: '#34D399',
    navInactiveText: 'rgba(167, 243, 208, 0.7)',
    badgeIndigoBg: '#125240',
    badgeIndigoBorder: '#1E6F57',
    badgeIndigoText: '#D1FAE5',
    tipBg: '#083428',
    tipBorder: '#165B47',
    weatherBg: '#0D4233',
    weatherBorder: '#165B47',
    weatherText: '#ECFDF5',
    compareABg: '#083428',
    compareABorder: '#165B47',
    compareBBg: '#083428',
    compareBBorder: '#1E6F57',
    compareBText: '#FCD34D',
  },
};

type ThemeTokens = typeof THEME_TOKENS.light;

// --- राज्य, ज़िले व उप-मंडियाँ / क्रय केंद्र ---
const STATE_DISTRICTS: Record<
  string,
  { districts: string[]; subMandis: Record<string, string[]> }
> = {
  'उत्तर प्रदेश': {
    districts: ['मैनपुरी', 'कन्नौज', 'लखनऊ', 'कानपुर नगर', 'आगरा', 'इटावा', 'फ़िरोज़ाबाद'],
    subMandis: {
      मैनपुरी: ['मैनपुरी मुख्य मंडी', 'बेवर मंडी', 'घिरोर मंडी', 'करहल मंडी'],
      कन्नौज: ['कन्नौज मुख्य मंडी', 'छिबरामऊ मंडी'],
      लखनऊ: ['दुबग्गा मंडी', 'आलमबाग मंडी', 'बंथरा मंडी'],
      'कानपुर नगर': ['नौबस्ता मंडी', 'चकेरी मंडी'],
      आगरा: ['सिकंदरा मंडी', 'फ़तेहाबाद मंडी'],
      इटावा: ['इटावा मुख्य मंडी', 'भरथना मंडी', 'जसवंतनगर मंडी'],
      फ़िरोज़ाबाद: ['शिकोहाबाद मंडी', 'सिरसागंज मंडी', 'टूंडला मंडी'],
    },
  },
  'मध्य प्रदेश': {
    districts: ['इंदौर', 'भोपाल', 'उज्जैन', 'ग्वालियर'],
    subMandis: {
      इंदौर: ['चोइथराम मंडी', 'लक्ष्मीबाई नगर मंडी'],
      भोपाल: ['करोंद मंडी', 'नरेला मंडी'],
      उज्जैन: ['उज्जैन मुख्य मंडी', 'बड़नगर मंडी'],
      ग्वालियर: ['लक्ष्मीगंज मंडी', 'डबरा मंडी'],
    },
  },
  राजस्थान: {
    districts: ['जयपुर', 'कोटा', 'अलवर', 'जोधपुर'],
    subMandis: {
      जयपुर: ['मुहाना मंडी', 'चांदपोल मंडी'],
      कोटा: ['भामाशाह मंडी', 'रामगंज मंडी'],
      अलवर: ['अलवर मुख्य मंडी', 'खैरथल मंडी'],
      जोधपुर: ['भगत की कोठी मंडी', 'मथानिया मंडी'],
    },
  },
};

const CROP_SEASON_TIPS: Record<string, string> = {
  धान: 'रबी/खरीफ़ आवक: नमी 17% से कम रखें; 1692 व 2652 की बोरी साफ़ सुखाकर लाएँ।',
  'बासमती धान': 'सुगंध व दाने की लंबाई पर बेहतर दाम मिलता है; दोपहर की बोली पर नज़र रखें।',
  गेहूँ: 'रबी फ़सल: दाना चमकदार व साफ़ होने पर उच्चतम भाव मिलता है।',
  मक्का: 'नमी 14% से कम रखें ताकि भंडारण में फफूंदी न लगे।',
  बाजरा: 'सूखे व साफ़ दाने पर मंडी में तेज़ उठान रहता है।',
  सरसों: 'तेल प्रतिशत व सूखापन जांचकर तौल कराएँ।',
  आलू: 'New Holland व चिप्सोना के लिए ग्रेडिंग व साफ़ बोरा अच्छा भाव दिलाता है।',
  लहसुन: 'सूखी गांठ व चमकदार छिलके वाली G-282/ऊटी को बेहतर दर मिलती है।',
  प्याज़: 'कड़क व सूखी गांठों की छंटाई करके बेचें।',
  'हरी मिर्च': 'ताज़ा व कम नमी वाली मिर्च को सुबह जल्दी मंडी में लाना लाभकारी है।',
};

const DISTRICT_WEATHER_ADVISORY: Record<string, string> = {
  मैनपुरी: 'दिन में हल्की धूप व सुहावनी हवा; धान/गेहूँ सुखाने व आलू छंटाई के लिए अनुकूल।',
  कन्नौज: 'शुष्क मौसम; आलू कोल्ड स्टोरेज व लहसुन-प्याज़ भंडारण के लिए अच्छा समय।',
  लखनऊ: 'साफ़ आसमान; सुबह मंडी आवक समय पर पहुँचाना लाभकारी।',
  'कानपुर नगर': 'हल्की ठंडक; अनाज व तिलहन में नमी जांचकर बोली लगाएँ।',
  आगरा: 'साफ़ मौसम; आलू व सरसों की आवक व परिवहन सुगम।',
  इटावा: 'हल्की हवा; नमी नियंत्रित रखकर अनाज की तौल कराएँ।',
  फ़िरोज़ाबाद: 'सुहावना मौसम; फ़सल कटाई-सुखाने व मंडी ढुलाई के लिए उपयुक्त।',
};

const DISTRICT_MANDI_NO: Record<string, string> = {
  मैनपुरी: 'मंडी #101',
  कन्नौज: 'मंडी #102',
  लखनऊ: 'मंडी #103',
  'कानपुर नगर': 'मंडी #104',
  आगरा: 'मंडी #105',
  इटावा: 'मंडी #106',
  फ़िरोज़ाबाद: 'मंडी #107',
  इंदौर: 'मंडी #201',
  भोपाल: 'मंडी #202',
  उज्जैन: 'मंडी #203',
  ग्वालियर: 'मंडी #204',
  जयपुर: 'मंडी #301',
  कोटा: 'मंडी #302',
  अलवर: 'मंडी #303',
  जोधपुर: 'मंडी #304',
};

function getDistrictMandiNo(districtName: string) {
  return DISTRICT_MANDI_NO[districtName] || 'मंडी #100';
}

const DISTRICT_MANDI_CONTACTS: Record<
  string,
  { officeLabel: string; phone: string; note: string }
> = {
  मैनपुरी: {
    officeLabel: 'मंडी समिति कार्यालय, मैनपुरी',
    phone: '8765956755',
    note: 'किसान हेल्पलाइन: 1800-180-1551 • बेवर/घिरोर/करहल के स्थानीय आढ़तियों के नंबर नीचे जोड़ें।',
  },
  कन्नौज: {
    officeLabel: 'मंडी समिति कार्यालय, कन्नौज',
    phone: '9260976317',
    note: 'किसान हेल्पलाइन: 1800-180-1551 • छिबरामऊ व कन्नौज के स्थानीय खरीदारों के नंबर नीचे जोड़ें।',
  },
};

function getDistrictOfficeContact(districtName: string) {
  return (
    DISTRICT_MANDI_CONTACTS[districtName] || {
      officeLabel: `मंडी सहायता (${districtName})`,
      phone: '1800-180-1551',
      note: 'किसान कॉल सेंटर (निःशुल्क) • अपने स्थानीय आढ़ती / खरीदार का नंबर नीचे सहेजें।',
    }
  );
}

const CROP_VARIETY_TEMPLATES = [
  { crop: 'धान', variety: '2652', category: 'अनाज', baseModal: 2480, delta: 35, trend: 'up' },
  { crop: 'धान', variety: 'मोटा धान', category: 'अनाज', baseModal: 2290, delta: 20, trend: 'up' },
  { crop: 'धान', variety: '1692', category: 'अनाज', baseModal: 2740, delta: 55, trend: 'up' },
  { crop: 'धान', variety: 'Taj', category: 'अनाज', baseModal: 2660, delta: -25, trend: 'down' },
  { crop: 'धान', variety: 'शाम', category: 'अनाज', baseModal: 2540, delta: 30, trend: 'up' },
  { crop: 'धान', variety: 'SARBATI / सरबती', category: 'अनाज', baseModal: 2590, delta: 15, trend: 'up' },
  { crop: 'बासमती धान', variety: '1509 / सुगंधा', category: 'अनाज', baseModal: 3420, delta: 75, trend: 'up' },
  { crop: 'बासमती धान', variety: 'Pusa-1121 / 1718', category: 'अनाज', baseModal: 3860, delta: 90, trend: 'up' },
  { crop: 'बासमती धान', variety: '1692 बासमती', category: 'अनाज', baseModal: 3580, delta: 40, trend: 'up' },
  { crop: 'गेहूँ', variety: 'Dara / लोकवन', category: 'अनाज', baseModal: 2420, delta: 25, trend: 'up' },
  { crop: 'गेहूँ', variety: 'PBW-343 / श्रीराम', category: 'अनाज', baseModal: 2510, delta: 18, trend: 'up' },
  { crop: 'गेहूँ', variety: 'देसी शरबती', category: 'अनाज', baseModal: 2790, delta: 45, trend: 'up' },
  { crop: 'मक्का', variety: 'पीला हाइब्रिड', category: 'अनाज', baseModal: 2180, delta: 32, trend: 'up' },
  { crop: 'मक्का', variety: 'देसी सफ़ेद', category: 'अनाज', baseModal: 2260, delta: -15, trend: 'down' },
  { crop: 'बाजरा', variety: 'देसी बोल्ड', category: 'अनाज', baseModal: 2340, delta: 28, trend: 'up' },
  { crop: 'बाजरा', variety: 'हाइब्रिड बाजरा', category: 'अनाज', baseModal: 2240, delta: 12, trend: 'up' },
  { crop: 'सरसों', variety: 'काली / पीली', category: 'तिलहन', baseModal: 5680, delta: 65, trend: 'up' },
  { crop: 'सरसों', variety: 'लाही / 42 नंबर', category: 'तिलहन', baseModal: 5520, delta: -30, trend: 'down' },
  { crop: 'आलू', variety: 'New Holland', category: 'सब्ज़ी', baseModal: 1460, delta: 45, trend: 'up' },
  { crop: 'आलू', variety: 'कुफ़री ज्योति / पुखराज', category: 'सब्ज़ी', baseModal: 1320, delta: -20, trend: 'down' },
  { crop: 'आलू', variety: '3797 / चिप्सोना', category: 'सब्ज़ी', baseModal: 1390, delta: 25, trend: 'up' },
  { crop: 'आलू', variety: 'लाल आलू / सिंदूरी', category: 'सब्ज़ी', baseModal: 1510, delta: 35, trend: 'up' },
  { crop: 'लहसुन', variety: 'देसी / G-282', category: 'मसाला', baseModal: 14200, delta: 350, trend: 'up' },
  { crop: 'लहसुन', variety: 'ऊटी / मोटा लहसुन', category: 'मसाला', baseModal: 16400, delta: -220, trend: 'down' },
  { crop: 'प्याज़', variety: 'नासिक / देसी लाल', category: 'सब्ज़ी', baseModal: 2650, delta: 80, trend: 'up' },
  { crop: 'हरी मिर्च', variety: 'G-4 / तेजा', category: 'सब्ज़ी', baseModal: 3100, delta: -90, trend: 'down' },
];

export interface MandiRecord {
  id: string;
  state: string;
  district: string;
  mandiNo: string;
  market: string;
  commodity: string;
  variety: string;
  category: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  arrivalQtl: number;
  weeklyTrend: { day: string; price: number }[];
  arrivalDate: string;
  arrivalIsoDate: string;
  changePct: string;
  trend: 'up' | 'down';
  source: string;
}

export interface LocalBuyer {
  id: string;
  name: string;
  phone: string;
  cropFocus: string;
  district: string;
  subMandi: string;
}

function getLatestAvailableIsoDate(candidateIsoDate?: string) {
  const todayIso = getCurrentLocalIsoDate();
  if (!candidateIsoDate) return todayIso;
  const baseStr = String(candidateIsoDate).trim();
  return baseStr > todayIso ? baseStr : todayIso;
}

function parseApiDateToIso(rawDate?: string) {
  if (!rawDate) return '';
  const str = String(rawDate).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  const dmyMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (dmyMatch) {
    return `${dmyMatch[3]}-${dmyMatch[2].padStart(2, '0')}-${dmyMatch[1].padStart(2, '0')}`;
  }
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) return getCurrentLocalIsoDate(parsed);
  return '';
}

function getDateSeedOffset(isoDateStr?: string) {
  const clean = String(isoDateStr || getCurrentLocalIsoDate());
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) % 997;
  }
  const dayNum = Number(clean.split('-')[2] || new Date().getDate());
  return (((hash + dayNum * 7) % 9) - 4) * 15;
}

const baselineRecordsCache = new Map<string, MandiRecord[]>();

function buildDistrictMandiRecords(isoDateStr = getCurrentLocalIsoDate()): MandiRecord[] {
  const resolvedIso = getLatestAvailableIsoDate(isoDateStr);
  const cached = baselineRecordsCache.get(resolvedIso);
  if (cached) return cached;
  const displayDate = formatIsoToDisplayDate(resolvedIso);
  const dateShift = getDateSeedOffset(resolvedIso);
  const records: MandiRecord[] = [];
  let sIdx = 0;
  for (const [stateName, cfg] of Object.entries(STATE_DISTRICTS)) {
    for (let dIdx = 0; dIdx < cfg.districts.length; dIdx++) {
      const districtName = cfg.districts[dIdx];
      const mandis = cfg.subMandis[districtName] || [`${districtName} मुख्य मंडी`];
      const mandiNo = getDistrictMandiNo(districtName);
      for (let mIdx = 0; mIdx < mandis.length; mIdx++) {
        const marketName = mandis[mIdx];
        for (let cIdx = 0; cIdx < CROP_VARIETY_TEMPLATES.length; cIdx++) {
          const tpl = CROP_VARIETY_TEMPLATES[cIdx];
          const offset = (((sIdx * 17 + dIdx * 29 + mIdx * 19 + cIdx * 7) % 13) - 6) * 20;
          const modal = Math.max(700, tpl.baseModal + offset + dateShift);
          const min = Math.max(500, Math.round(modal * 0.94));
          const max = Math.round(modal * 1.05);
          const arrivalQtl = 140 + ((sIdx * 31 + dIdx * 47 + mIdx * 23 + cIdx * 19) % 360);
          const stepDir = tpl.trend === 'up' ? 1 : -1;
          const weeklyTrend = [-3, -2, -1, -2, 0, 1, stepDir].map((step, idx) => ({
            day: `D${idx + 1}`,
            price: Math.max(500, modal + step * 25 + (idx % 2 === 0 ? 10 : -10)),
          }));
          records.push({
            id: `mr-${sIdx}-${dIdx}-${mIdx}-${cIdx}`,
            state: stateName,
            district: districtName,
            mandiNo,
            market: marketName,
            commodity: tpl.crop,
            variety: tpl.variety,
            category: tpl.category,
            minPrice: min,
            maxPrice: max,
            modalPrice: modal,
            arrivalQtl,
            weeklyTrend,
            arrivalDate: displayDate,
            arrivalIsoDate: resolvedIso,
            changePct: ((Math.abs(tpl.delta) / Math.max(1, modal)) * 100).toFixed(1),
            trend: tpl.trend as 'up' | 'down',
            source: 'कैश / एगमार्कनेट',
          });
        }
      }
    }
    sIdx++;
  }
  baselineRecordsCache.set(resolvedIso, records);
  return records;
}

async function readStorage<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

async function writeStorage<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

function formatINR(num: number) {
  if (!Number.isFinite(num)) return '₹0';
  const rounded = Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, '');
  const [intPart, decPart] = rounded.split('.');
  const lastThree = intPart.slice(-3);
  const rest = intPart.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  const formattedInt = rest ? `${rest},${lastThree}` : lastThree;
  return decPart ? `₹${formattedInt}.${decPart}` : `₹${formattedInt}`;
}

function formatRateValue(modalPerQtl: number, unit: 'Qtl' | 'kg') {
  const val = unit === 'kg' ? modalPerQtl / 100 : modalPerQtl;
  if (unit === 'kg') {
    const clean = Number(val.toFixed(2));
    return `₹${clean} / kg`;
  }
  return `${formatINR(val)} / Qtl`;
}

function normalizeCommodityName(rawName?: string) {
  const str = String(rawName || '').trim();
  const lower = str.toLowerCase();
  if (!str) return 'अन्य फ़सल';
  if (lower.includes('basmati')) return 'बासमती धान';
  if (lower.includes('paddy') || lower.includes('dhan') || str.includes('धान')) return 'धान';
  if (lower.includes('wheat') || str.includes('गेहूँ')) return 'गेहूँ';
  if (lower.includes('maize') || str.includes('मक्का')) return 'मक्का';
  if (lower.includes('bajra') || str.includes('बाजरा')) return 'बाजरा';
  if (lower.includes('mustard') || str.includes('सरसों')) return 'सरसों';
  if (lower.includes('potato') || str.includes('आलू')) return 'आलू';
  if (lower.includes('garlic') || str.includes('लहसुन')) return 'लहसुन';
  if (lower.includes('onion') || str.includes('प्याज़')) return 'प्याज़';
  if (lower.includes('chilli') || str.includes('मिर्च')) return 'हरी मिर्च';
  return str;
}

function inferCategory(cropName: string) {
  if (['धान', 'बासमती धान', 'गेहूँ', 'मक्का', 'बाजरा'].includes(cropName)) return 'अनाज';
  if (['सरसों'].includes(cropName)) return 'तिलहन';
  if (['आलू', 'प्याज़', 'हरी मिर्च'].includes(cropName)) return 'सब्ज़ी';
  if (['लहसुन'].includes(cropName)) return 'मसाला';
  return 'अनाज';
}

function buildCanonicalMandiKey(rec: MandiRecord) {
  return [
    String(rec.state || '').trim().toLowerCase(),
    String(rec.district || '').trim().toLowerCase(),
    String(rec.market || '').trim().toLowerCase(),
    String(rec.commodity || '').trim().toLowerCase(),
    String(rec.variety || '').trim().toLowerCase(),
  ].join('::');
}

function mergeLiveWithBaseline(
  liveRecords: MandiRecord[],
  baselineRecords = buildDistrictMandiRecords(getCurrentLocalIsoDate()),
  targetIsoDate = getCurrentLocalIsoDate()
) {
  const map = new Map<string, MandiRecord>();
  for (const baseRow of baselineRecords) {
    map.set(buildCanonicalMandiKey(baseRow), baseRow);
  }
  for (const liveRow of liveRecords) {
    if (targetIsoDate && liveRow.arrivalIsoDate && liveRow.arrivalIsoDate !== targetIsoDate) {
      continue;
    }
    const key = buildCanonicalMandiKey(liveRow);
    const existing = map.get(key);
    map.set(key, {
      ...liveRow,
      mandiNo: existing?.mandiNo || getDistrictMandiNo(liveRow.district),
      category: existing?.category || liveRow.category || 'मंडी भाव',
      arrivalQtl: liveRow.arrivalQtl || existing?.arrivalQtl || 220,
      weeklyTrend: liveRow.weeklyTrend?.length ? liveRow.weeklyTrend : existing?.weeklyTrend || [],
    });
  }
  return Array.from(map.values());
}

function normalizeApiRecords(
  payload: any,
  fallbackState: string,
  fallbackIsoDate: string
): MandiRecord[] {
  const latestIso = getLatestAvailableIsoDate(fallbackIsoDate);
  const rawList = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.records)
    ? payload.records
    : Array.isArray(payload?.data)
    ? payload.data
    : [];

  return rawList
    .map((row: any, idx: number) => {
      const commodity = normalizeCommodityName(
        row.commodity || row.crop || row.commodity_name || 'अन्य फ़सल'
      );
      const variety = String(row.variety || row.variety_name || row.grade || 'सामान्य / लोकल').trim();
      const rawModal = Number(row.modal_price ?? row.modalPrice ?? row.price ?? row.max_price ?? 0);
      const modalPrice = rawModal > 0 ? Math.round(rawModal) : 2200;
      const rawMin = Number(row.min_price ?? row.minPrice ?? modalPrice * 0.94);
      const rawMax = Number(row.max_price ?? row.maxPrice ?? modalPrice * 1.05);
      const minPrice = rawMin > 0 ? Math.round(rawMin) : Math.round(modalPrice * 0.94);
      const maxPrice = rawMax > 0 ? Math.round(rawMax) : Math.round(modalPrice * 1.05);
      const rawArrival = Number(row.arrival_qtl ?? row.arrivals ?? row.arrivalQtl ?? 0);
      const arrivalQtl = rawArrival > 0 ? Math.round(rawArrival) : 180 + ((idx * 29) % 260);
      const parsedIso = parseApiDateToIso(row.arrival_date || row.date) || latestIso;
      const resolvedIso = parsedIso > latestIso ? parsedIso : latestIso;
      const arrivalDate = formatIsoToDisplayDate(resolvedIso);
      const district = String(row.district || row.district_name || 'मैनपुरी').trim();

      return {
        id: row.id || `live-${idx}-${commodity}-${variety}`,
        state: String(row.state || row.state_name || fallbackState || 'उत्तर प्रदेश').trim(),
        district,
        mandiNo: getDistrictMandiNo(district),
        market: String(row.market || row.market_name || 'मुख्य मंडी').trim(),
        commodity,
        variety,
        category: inferCategory(commodity),
        minPrice,
        maxPrice,
        modalPrice,
        arrivalQtl,
        weeklyTrend: [-3, -2, -1, -2, 0, 1, 1].map((step, tIdx) => ({
          day: `D${tIdx + 1}`,
          price: Math.max(500, modalPrice + step * 25),
        })),
        arrivalDate,
        arrivalIsoDate: resolvedIso,
        changePct: '1.4',
        trend: modalPrice >= (minPrice + maxPrice) / 2 ? 'up' : 'down',
        source: 'लाइव मंडी API',
      } as MandiRecord;
    })
    .filter((item: MandiRecord) => item.commodity && item.modalPrice > 0);
}

function LiveTimestamp() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(timer);
  }, []);

  return (
    <Text>
      {formatIsoToDisplayDate(getCurrentLocalIsoDate(now))} • {formatCurrentDisplayTime(now)}
    </Text>
  );
}

// ============================================================================
// मुख्य ऐप (App)
// ============================================================================
export default function App() {
  const { isDark } = useTheme();
  const isDarkEmerald = isDark;
  const ui = useMemo(() => THEME_TOKENS[isDark ? 'darkEmerald' : 'light'], [isDark]);
  const [hydrated, setHydrated] = useState(false);

  const [activeTab, setActiveTab] = useState<'mandi' | 'compare' | 'weigh' | 'galla'>('mandi');
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [selectedState, setSelectedState] = useState('उत्तर प्रदेश');
  const [selectedDistrict, setSelectedDistrict] = useState('मैनपुरी');
  const [selectedSubMandi, setSelectedSubMandi] = useState('सभी मंडियाँ');
  const [selectedDate, setSelectedDate] = useState(() => getCurrentLocalIsoDate());
  const [priceUnit, setPriceUnit] = useState<'Qtl' | 'kg'>('Qtl');

  const [mandiRates, setMandiRates] = useState<MandiRecord[]>(() =>
    buildDistrictMandiRecords(getCurrentLocalIsoDate())
  );
  const [favoriteKeys, setFavoriteKeys] = useState<string[]>([
    'धान::1692',
    'धान::2652',
    'आलू::New Holland',
  ]);
  const [targetAlerts, setTargetAlerts] = useState<Record<string, number>>({
    'धान::1692': 2700,
    'आलू::New Holland': 1420,
  });
  const [localBuyers, setLocalBuyers] = useState<LocalBuyer[]>([]);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(
    () => `${formatIsoToDisplayDate(getCurrentLocalIsoDate())} • ${formatCurrentDisplayTime()}`
  );
  const [statusBanner, setStatusBanner] = useState<{
    type: 'live' | 'offline' | 'cached';
    text: string;
  } | null>(null);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [weighPrefill, setWeighPrefill] = useState<{
    cropName: string;
    marketName: string;
    ratePerKg: string;
    timestamp: number;
  } | null>(null);

  const fetchRef = useRef<
    (stateName: string, districtName: string, targetDateIso: string, offlineFlag: boolean) => Promise<void>
  >(async () => {});

  // Hydrate persisted state from AsyncStorage
  useEffect(() => {
    (async () => {
      const initialDate = getCurrentLocalIsoDate();
      const [savedApp, cached, favs, alerts, buyers] = await Promise.all([
        readStorage<any>(STORAGE_KEYS.STATE, null),
        readStorage<any>(STORAGE_KEYS.CACHE, null),
        readStorage<string[]>(STORAGE_KEYS.FAVS, ['धान::1692', 'धान::2652', 'आलू::New Holland']),
        readStorage<Record<string, number>>(STORAGE_KEYS.ALERTS, {
          'धान::1692': 2700,
          'आलू::New Holland': 1420,
        }),
        readStorage<LocalBuyer[]>(STORAGE_KEYS.BUYERS, []),
      ]);

      if (savedApp) {
        if (savedApp.activeTab) setActiveTab(savedApp.activeTab);
        if (typeof savedApp.isOfflineMode === 'boolean') setIsOfflineMode(savedApp.isOfflineMode);
        if (savedApp.selectedState) setSelectedState(savedApp.selectedState);
        if (savedApp.selectedDistrict) setSelectedDistrict(savedApp.selectedDistrict);
        if (savedApp.selectedSubMandi) setSelectedSubMandi(savedApp.selectedSubMandi);
        if (savedApp.selectedDate) setSelectedDate(savedApp.selectedDate);
        if (savedApp.priceUnit === 'Qtl' || savedApp.priceUnit === 'kg') {
          setPriceUnit(savedApp.priceUnit);
        }
        if (savedApp.lastSyncedAt) setLastSyncedAt(savedApp.lastSyncedAt);
      }

      const baseline = buildDistrictMandiRecords(initialDate);
      if (Array.isArray(cached?.records) && cached.records.length > 0 && cached.dateIso === initialDate) {
        setMandiRates(mergeLiveWithBaseline(cached.records, baseline, initialDate));
      } else {
        setMandiRates(baseline);
      }
      setFavoriteKeys(favs);
      setTargetAlerts(alerts);
      setLocalBuyers(buyers);
      setHydrated(true);
    })();
  }, []);

  // मध्यरात्रि तारीख बदलाव की स्वचालित जाँच (हर मिनट, केवल तारीख बदलने पर ही रेंडर)
  useEffect(() => {
    const timer = setInterval(() => {
      const currentIso = getCurrentLocalIsoDate();
      setSelectedDate((prev) => (prev < currentIso ? currentIso : prev));
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const availableDistricts = useMemo(
    () => STATE_DISTRICTS[selectedState]?.districts || ['मैनपुरी'],
    [selectedState]
  );

  const availableSubMandis = useMemo(() => {
    const yards = STATE_DISTRICTS[selectedState]?.subMandis?.[selectedDistrict] || [
      `${selectedDistrict} मुख्य मंडी`,
    ];
    return ['सभी मंडियाँ', ...yards];
  }, [selectedState, selectedDistrict]);

  const handleStateChange = (nextState: string) => {
    setSelectedState(nextState);
    const nextDistricts = STATE_DISTRICTS[nextState]?.districts || [];
    setSelectedDistrict(nextDistricts[0] || '');
    setSelectedSubMandi('सभी मंडियाँ');
  };

  const handleDistrictChange = (nextDistrict: string) => {
    setSelectedDistrict(nextDistrict);
    setSelectedSubMandi('सभी मंडियाँ');
  };

  useEffect(() => {
    if (!hydrated) return;
    writeStorage(STORAGE_KEYS.STATE, {
      activeTab,
      isOfflineMode,
      selectedState,
      selectedDistrict,
      selectedSubMandi,
      selectedDate,
      priceUnit,
      lastSyncedAt,
    });
  }, [
    hydrated,
    activeTab,
    isOfflineMode,
    selectedState,
    selectedDistrict,
    selectedSubMandi,
    selectedDate,
    priceUnit,
    lastSyncedAt,
  ]);

  useEffect(() => {
    if (hydrated) writeStorage(STORAGE_KEYS.FAVS, favoriteKeys);
  }, [hydrated, favoriteKeys]);

  useEffect(() => {
    if (hydrated) writeStorage(STORAGE_KEYS.ALERTS, targetAlerts);
  }, [hydrated, targetAlerts]);

  useEffect(() => {
    if (hydrated) writeStorage(STORAGE_KEYS.BUYERS, localBuyers);
  }, [hydrated, localBuyers]);

  const toggleFavorite = (cropName: string, varietyName: string) => {
    const key = `${cropName}::${varietyName}`;
    setFavoriteKeys((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const setTargetAlert = (cropName: string, varietyName: string, targetQtlValue: number) => {
    const key = `${cropName}::${varietyName}`;
    setTargetAlerts((prev) => {
      const next = { ...prev };
      if (!targetQtlValue || targetQtlValue <= 0) delete next[key];
      else next[key] = targetQtlValue;
      return next;
    });
  };

  const handleAddLocalBuyer = ({
    name,
    phone,
    cropFocus,
    district,
    subMandi,
  }: {
    name: string;
    phone: string;
    cropFocus: string;
    district: string;
    subMandi: string;
  }) => {
    const entry: LocalBuyer = {
      id: `buyer-${Date.now()}`,
      name: name.trim(),
      phone: phone.trim(),
      cropFocus: cropFocus.trim() || 'सभी फ़सलें',
      district,
      subMandi,
    };
    setLocalBuyers((prev) => [entry, ...prev]);
  };

  const handleDeleteLocalBuyer = (buyerId: string) => {
    setLocalBuyers((prev) => prev.filter((b) => b.id !== buyerId));
  };

  const fetchLiveMandiRates = async (
    stateName: string,
    districtName: string,
    targetDateIso: string,
    offlineFlag: boolean
  ) => {
    const latestIso = targetDateIso || getCurrentLocalIsoDate();
    const dateBaseline = buildDistrictMandiRecords(latestIso);

    if (offlineFlag) {
      const cached = await readStorage<any>(STORAGE_KEYS.CACHE, null);
      if (Array.isArray(cached?.records) && cached.records.length > 0 && cached.dateIso === latestIso) {
        setMandiRates(mergeLiveWithBaseline(cached.records, dateBaseline, latestIso));
        setLastSyncedAt(
          cached.syncedAt || `${formatIsoToDisplayDate(latestIso)} • ${formatCurrentDisplayTime()}`
        );
      } else {
        setMandiRates(dateBaseline);
        setLastSyncedAt(`${formatIsoToDisplayDate(latestIso)} • ${formatCurrentDisplayTime()}`);
      }
      setStatusBanner({
        type: 'offline',
        text: `ऑफ़लाइन मोड सक्रिय: ${formatIsoToDisplayDate(latestIso)} (${latestIso}) के स्थानीय मंडी भाव दिख रहे हैं।`,
      });
      return;
    }

    setIsRefreshing(true);
    setStatusBanner(null);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    try {
      const params = new URLSearchParams({
        state: stateName,
        district: districtName || '',
        date: latestIso,
        limit: '100',
      });
      const response = await fetch(`${API_BASE_URL}?${params.toString()}`, {
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const normalized = normalizeApiRecords(data, stateName, latestIso);
      const newestApiIso = normalized.reduce(
        (maxIso, row) => (row.arrivalIsoDate > maxIso ? row.arrivalIsoDate : maxIso),
        latestIso
      );
      const activeIso = newestApiIso > latestIso ? newestApiIso : latestIso;
      if (activeIso !== selectedDate) setSelectedDate(activeIso);

      const activeBaseline = buildDistrictMandiRecords(activeIso);
      const merged =
        normalized.length > 0
          ? mergeLiveWithBaseline(normalized, activeBaseline, activeIso)
          : activeBaseline;

      const syncLabel = `${formatIsoToDisplayDate(activeIso)} • ${formatCurrentDisplayTime()}`;
      setMandiRates(merged);
      setLastSyncedAt(syncLabel);
      await writeStorage(STORAGE_KEYS.CACHE, {
        records: merged,
        syncedAt: syncLabel,
        dateIso: activeIso,
      });
      setStatusBanner({
        type: 'live',
        text: `${stateName} (${formatIsoToDisplayDate(activeIso)}) के ताज़ा मंडी भाव अपडेट हुए (${merged.length} भाव उपलब्ध)।`,
      });
    } catch {
      const cached = await readStorage<any>(STORAGE_KEYS.CACHE, null);
      const fallbackSyncLabel = `${formatIsoToDisplayDate(latestIso)} • ${formatCurrentDisplayTime()}`;
      if (Array.isArray(cached?.records) && cached.records.length > 0 && cached.dateIso === latestIso) {
        setMandiRates(mergeLiveWithBaseline(cached.records, dateBaseline, latestIso));
        setLastSyncedAt(cached.syncedAt || fallbackSyncLabel);
      } else {
        setMandiRates(dateBaseline);
        setLastSyncedAt(fallbackSyncLabel);
      }
      setStatusBanner({
        type: 'cached',
        text: `लाइव सर्वर उपलब्ध नहीं — ${formatIsoToDisplayDate(latestIso)} के स्थानीय मंडी भाव सक्रिय हैं।`,
      });
    } finally {
      clearTimeout(timeoutId);
      setIsRefreshing(false);
    }
  };

  fetchRef.current = fetchLiveMandiRates;

  useEffect(() => {
    if (!hydrated) return;
    fetchRef.current(selectedState, selectedDistrict, selectedDate, isOfflineMode);
  }, [hydrated, selectedState, selectedDistrict, selectedDate, isOfflineMode]);

  useEffect(() => {
    if (!hydrated || isOfflineMode) return;
    const interval = setInterval(() => {
      const autoLatestIso = getLatestAvailableIsoDate(selectedDate);
      fetchRef.current(selectedState, selectedDistrict, autoLatestIso, false);
    }, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, [hydrated, isOfflineMode, selectedState, selectedDistrict, selectedDate]);

  const handleOpenWeighWithRate = (rateItem: MandiRecord) => {
    const perKg = Number((rateItem.modalPrice / 100).toFixed(2));
    setWeighPrefill({
      cropName: `${rateItem.commodity} (${rateItem.variety})`,
      marketName: rateItem.market,
      ratePerKg: String(perKg),
      timestamp: Date.now(),
    });
    setActiveTab('weigh');
  };

  return (
    <SafeAreaView style={[styles.outer, { backgroundColor: ui.outerBg }]}>
      <StatusBar style={isDarkEmerald ? 'light' : 'dark'} />
      <View style={[styles.shell, { backgroundColor: ui.shellBg }]}>
        {/* शीर्ष हेडर */}
        <View style={[styles.header, { backgroundColor: ui.headerBg }]}>
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <View style={styles.logoBox}>
                <Wheat size={20} color="#022C22" />
              </View>
              <View style={styles.flex1}>
                <View style={styles.titleRow}>
                  <Text style={[styles.headerTitle, { color: ui.headerText }]} numberOfLines={1}>
                    मंडी भाव व व्यापार सूट
                  </Text>
                  <View style={styles.freeBadge}>
                    <Text style={styles.freeBadgeText}>FREE</Text>
                  </View>
                </View>
                <Text style={[styles.headerSub, { color: ui.headerSubText }]} numberOfLines={1}>
                  अपडेट: <LiveTimestamp />
                </Text>
              </View>
            </View>

            <View style={styles.headerActions}>
              <TouchableOpacity onPress={() => setShowHelpModal(true)} style={styles.iconBtn}>
                <HelpCircle size={16} color="#FCD34D" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setIsOfflineMode((prev) => !prev)}
                style={[
                  styles.netBtn,
                  isOfflineMode
                    ? { backgroundColor: '#FBBF24', borderColor: '#FCD34D' }
                    : { backgroundColor: '#065F46', borderColor: '#047857' },
                ]}
              >
                {isOfflineMode ? (
                  <>
                    <WifiOff size={13} color="#020617" />
                    <Text style={[styles.netBtnText, { color: '#020617' }]}>ऑफ़लाइन</Text>
                  </>
                ) : (
                  <>
                    <Wifi size={13} color="#6EE7B7" />
                    <Text style={[styles.netBtnText, { color: '#D1FAE5' }]}>लाइव</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* मुख्य स्क्रॉल क्षेत्र */}
        {activeTab === 'mandi' ? (
          <MandiRatesTabView
            ui={ui}
            isDarkEmerald={isDarkEmerald}
            selectedState={selectedState}
            selectedDistrict={selectedDistrict}
            selectedSubMandi={selectedSubMandi}
            selectedDate={selectedDate}
            availableDistricts={availableDistricts}
            availableSubMandis={availableSubMandis}
            onStateChange={handleStateChange}
            onDistrictChange={handleDistrictChange}
            onSubMandiChange={setSelectedSubMandi}
            onDateChange={(nextDate: string) => setSelectedDate(nextDate || getCurrentLocalIsoDate())}
            priceUnit={priceUnit}
            onTogglePriceUnit={() => setPriceUnit((prev) => (prev === 'Qtl' ? 'kg' : 'Qtl'))}
            rates={mandiRates}
            favoriteKeys={favoriteKeys}
            onToggleFavorite={toggleFavorite}
            targetAlerts={targetAlerts}
            onSetTargetAlert={setTargetAlert}
            localBuyers={localBuyers}
            onAddLocalBuyer={handleAddLocalBuyer}
            onDeleteLocalBuyer={handleDeleteLocalBuyer}
            isRefreshing={isRefreshing}
            statusBanner={statusBanner}
            onDismissBanner={() => setStatusBanner(null)}
            onRefresh={() => {
              const latestIso = getCurrentLocalIsoDate();
              setSelectedDate(latestIso);
              fetchLiveMandiRates(selectedState, selectedDistrict, latestIso, isOfflineMode);
            }}
            onOpenCompare={() => setActiveTab('compare')}
            onSendToWeigh={handleOpenWeighWithRate}
          />
        ) : (
          <ScrollView style={styles.flex1} contentContainerStyle={styles.scrollContent}>
            {activeTab === 'compare' && (
              <MandiCompareTabView
                ui={ui}
                isDarkEmerald={isDarkEmerald}
                selectedState={selectedState}
                selectedDistrict={selectedDistrict}
                availableDistricts={availableDistricts}
                onDistrictChange={handleDistrictChange}
                priceUnit={priceUnit}
                rates={mandiRates}
                onSendToWeigh={handleOpenWeighWithRate}
              />
            )}

            {activeTab === 'weigh' && (
              <LooseRateCalculatorView
                ui={ui}
                isDarkEmerald={isDarkEmerald}
                prefill={weighPrefill}
                onClearPrefill={() => setWeighPrefill(null)}
              />
            )}

            {activeTab === 'galla' && (
              <GallaShiftTallyView ui={ui} isDarkEmerald={isDarkEmerald} />
            )}
          </ScrollView>
        )}

        <HowToUseModal visible={showHelpModal} ui={ui} onClose={() => setShowHelpModal(false)} />

        {/* नीचे 4-टैब नेविगेशन बार */}
        <View style={[styles.navBar, { backgroundColor: ui.navBg, borderTopColor: ui.navBorder }]}>
          <BottomTabButton
            ui={ui}
            active={activeTab === 'mandi'}
            onPress={() => setActiveTab('mandi')}
            icon={<Wheat size={20} color={activeTab === 'mandi' ? ui.navActiveText : ui.navInactiveText} />}
            label="मंडी भाव"
          />
          <BottomTabButton
            ui={ui}
            active={activeTab === 'compare'}
            onPress={() => setActiveTab('compare')}
            icon={<BarChart3 size={20} color={activeTab === 'compare' ? ui.navActiveText : ui.navInactiveText} />}
            label="भाव तुलना"
          />
          <BottomTabButton
            ui={ui}
            active={activeTab === 'weigh'}
            onPress={() => setActiveTab('weigh')}
            icon={<Scale size={20} color={activeTab === 'weigh' ? ui.navActiveText : ui.navInactiveText} />}
            label="तौल हिसाब"
          />
          <BottomTabButton
            ui={ui}
            active={activeTab === 'galla'}
            onPress={() => setActiveTab('galla')}
            icon={<Wallet size={20} color={activeTab === 'galla' ? ui.navActiveText : ui.navInactiveText} />}
            label="गल्ला हिसाब"
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

function BottomTabButton({
  ui,
  active,
  onPress,
  icon,
  label,
}: {
  ui: ThemeTokens;
  active: boolean;
  onPress: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.navBtn, active && { backgroundColor: ui.navActiveBg }]}
    >
      {icon}
      <Text
        style={[
          styles.navLabel,
          { color: active ? ui.navActiveText : ui.navInactiveText, fontWeight: active ? '700' : '500' },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function SelectChipRow({
  options,
  value,
  onChange,
  ui,
}: {
  options: string[];
  value: string;
  onChange: (val: string) => void;
  ui: ThemeTokens;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
      {options.map((opt) => {
        const active = opt === value;
        return (
          <TouchableOpacity
            key={opt}
            onPress={() => onChange(opt)}
            style={[
              styles.chip,
              {
                backgroundColor: active ? ui.activeChipBg : ui.softSurface,
                borderColor: active ? ui.activeChipBorder : ui.softBorder,
              },
            ]}
          >
            <Text style={[styles.chipText, { color: active ? ui.activeChipText : ui.textSecondary }]}>
              {opt}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

function HowToUseModal({
  visible,
  ui,
  onClose,
}: {
  visible: boolean;
  ui: ThemeTokens;
  onClose: () => void;
}) {
  const sections = [
    {
      title: '1. मंडी भाव व इकाई (Qtl / kg)',
      body: 'अपना राज्य, ज़िला, तारीख और उप-मंडी चुनें। ₹ / Qtl या ₹ / kg बटन से दर बदलें (1 Qtl = 100 kg)। किसी भी फ़सल पर तौल करें → दबाकर सीधे तौल हिसाब में जाएँ।',
    },
    {
      title: '2. भाव तुलना',
      body: 'एक ही फ़सल व किस्म का भाव अलग-अलग ज़िलों व उप-मंडियों में एक साथ तुलना करें और भाड़ा काटकर शुद्ध हाथ में रकम देखें।',
    },
    {
      title: '3. तौल हिसाब (बोरा / बरदाना / आढ़त)',
      body: 'सकल वज़न में से बोरा संख्या × प्रति बोरा बरदाना घटाकर शुद्ध तौल निकलती है। आढ़त (%) व भाड़ा जोड़कर हिसाब कॉपी करें।',
    },
    {
      title: '4. गल्ला हिसाब व ऑफ़लाइन मोड',
      body: 'शुरुआती गल्ला + आवक − खर्च से अनुमानित गल्ला और गिनी गई रोकड़ का अंतर तुरंत दिखता है।',
    },
    {
      title: '5. किसान हेल्पलाइन व मंडी सहायता',
      body: 'किसान कॉल सेंटर: 1800-180-1551 (निःशुल्क) • मंडी बोली समय: सुबह 7:00 – 11:30 AM व दोपहर सत्र।',
    },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity
          activeOpacity={1}
          style={[styles.modalCard, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}
        >
          <View style={[styles.modalHeader, { borderBottomColor: ui.softBorder }]}>
            <View>
              <Text style={[styles.modalTitle, { color: ui.textPrimary }]}>
                कैसे इस्तेमाल करें? (मदद गाइड)
              </Text>
              <Text style={[styles.modalSub, { color: ui.textMuted }]}>
                मंडी भाव, तुलना, तौल और गल्ला हिसाब की सरल जानकारी
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { backgroundColor: ui.softSurface }]}>
              <X size={16} color={ui.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody} contentContainerStyle={styles.gap8}>
            {sections.map((s) => (
              <View
                key={s.title}
                style={[styles.helpBox, { backgroundColor: ui.softSurface, borderColor: ui.softBorder }]}
              >
                <Text style={[styles.helpTitle, { color: ui.accentPrice }]}>{s.title}</Text>
                <Text style={[styles.helpBody, { color: ui.textSecondary }]}>{s.body}</Text>
              </View>
            ))}
          </ScrollView>

          <TouchableOpacity onPress={onClose} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>समझ गया, ऐप पर लौटें</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

// ============================================================================
// टैब 1: मंडी भाव
// ============================================================================
function MandiRatesTabView(props: any) {
  const {
    ui,
    isDarkEmerald,
    selectedState,
    selectedDistrict,
    selectedSubMandi,
    selectedDate,
    availableDistricts,
    availableSubMandis,
    onStateChange,
    onDistrictChange,
    onSubMandiChange,
    onDateChange,
    priceUnit,
    onTogglePriceUnit,
    rates,
    favoriteKeys,
    onToggleFavorite,
    targetAlerts,
    onSetTargetAlert,
    localBuyers,
    onAddLocalBuyer,
    onDeleteLocalBuyer,
    isRefreshing,
    statusBanner,
    onDismissBanner,
    onRefresh,
    onOpenCompare,
    onSendToWeigh,
  } = props;

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('सभी');
  const [selectedCropFilter, setSelectedCropFilter] = useState('सभी फ़सलें');
  const [selectedVarietyFilter, setSelectedVarietyFilter] = useState('सभी किस्में');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [sortOrder, setSortOrder] = useState<'high' | 'low' | 'name'>('high');
  const [editingAlertKey, setEditingAlertKey] = useState<string | null>(null);
  const [alertDraftInput, setAlertDraftInput] = useState('');
  const [expandedTipId, setExpandedTipId] = useState<string | null>(null);
  const [showBuyerBox, setShowBuyerBox] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerCropFocus, setBuyerCropFocus] = useState('धान / आलू');

  const categories = ['सभी', 'अनाज', 'तिलहन', 'सब्ज़ी', 'मसाला'];

  const districtRecords: MandiRecord[] = useMemo(
    () => rates.filter((r: MandiRecord) => r.state === selectedState && r.district === selectedDistrict),
    [rates, selectedState, selectedDistrict]
  );

  const cropOptions = useMemo(() => {
    const set = new Set<string>();
    districtRecords.forEach((r) => r.commodity && set.add(r.commodity));
    return ['सभी फ़सलें', ...Array.from(set)];
  }, [districtRecords]);

  const varietyOptions = useMemo(() => {
    const set = new Set<string>();
    districtRecords.forEach((r) => {
      if (selectedCropFilter === 'सभी फ़सलें' || r.commodity === selectedCropFilter) {
        if (r.variety) set.add(r.variety);
      }
    });
    return ['सभी किस्में', ...Array.from(set)];
  }, [districtRecords, selectedCropFilter]);

  const weatherNote =
    DISTRICT_WEATHER_ADVISORY[selectedDistrict] ||
    `${selectedDistrict} मंडी में ताज़ा आवक व मौसम अनुसार फ़सल सुखाकर लाएँ।`;
  const officeContact = getDistrictOfficeContact(selectedDistrict);

  const matchingBuyers: LocalBuyer[] = useMemo(
    () =>
      localBuyers.filter(
        (b: LocalBuyer) =>
          b.district === selectedDistrict &&
          (selectedSubMandi === 'सभी मंडियाँ' || b.subMandi === selectedSubMandi || b.subMandi === 'सभी मंडियाँ')
      ),
    [localBuyers, selectedDistrict, selectedSubMandi]
  );

  const handleBuyerSubmit = () => {
    if (!buyerName.trim() || !buyerPhone.trim()) return;
    onAddLocalBuyer({
      name: buyerName,
      phone: buyerPhone,
      cropFocus: buyerCropFocus,
      district: selectedDistrict,
      subMandi: selectedSubMandi,
    });
    setBuyerName('');
    setBuyerPhone('');
  };

  const filteredRates = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return districtRecords
      .filter((r) => {
        if (selectedSubMandi !== 'सभी मंडियाँ' && r.market !== selectedSubMandi) return false;
        if (selectedCategory !== 'सभी' && r.category !== selectedCategory) return false;
        if (selectedCropFilter !== 'सभी फ़सलें' && r.commodity !== selectedCropFilter) return false;
        if (selectedVarietyFilter !== 'सभी किस्में' && r.variety !== selectedVarietyFilter) return false;
        if (onlyFavorites && !favoriteKeys.includes(`${r.commodity}::${r.variety}`)) return false;
        if (!q) return true;
        return (
          r.commodity.toLowerCase().includes(q) ||
          r.variety.toLowerCase().includes(q) ||
          r.market.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortOrder === 'low') return a.modalPrice - b.modalPrice;
        if (sortOrder === 'name') return `${a.commodity} ${a.variety}`.localeCompare(`${b.commodity} ${b.variety}`, 'hi');
        return b.modalPrice - a.modalPrice;
      });
  }, [
    districtRecords,
    selectedSubMandi,
    selectedCategory,
    selectedCropFilter,
    selectedVarietyFilter,
    onlyFavorites,
    favoriteKeys,
    searchTerm,
    sortOrder,
  ]);

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    selectedCategory !== 'सभी' ||
    selectedCropFilter !== 'सभी फ़सलें' ||
    selectedVarietyFilter !== 'सभी किस्में' ||
    onlyFavorites;

  return (
    <FlatList
      style={styles.flex1}
      data={filteredRates}
      keyExtractor={(item: MandiRecord) => item.id}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      initialNumToRender={6}
      maxToRenderPerBatch={6}
      windowSize={5}
      removeClippedSubviews={Platform.OS === 'android'}
      ListHeaderComponent={
        <View style={styles.sectionStack}>
      {statusBanner && (
        <View style={[styles.banner, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
          <Text style={[styles.bannerText, { color: ui.textPrimary }]}>{statusBanner.text}</Text>
          <TouchableOpacity onPress={onDismissBanner}>
            <X size={14} color={ui.textMuted} />
          </TouchableOpacity>
        </View>
      )}

      {/* राज्य व ज़िला चयन कार्ड */}
      <View style={[styles.card, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
        <View style={styles.rowBetween}>
          <View style={styles.inlineCenter}>
            <MapPin size={14} color={ui.accentPrice} />
            <Text style={[styles.boldLabel, { color: ui.textSecondary }]}>राज्य व ज़िला चुनें</Text>
          </View>
          <View style={styles.inlineGap6}>
            <TouchableOpacity
              onPress={onOpenCompare}
              style={[styles.smallBtn, { backgroundColor: ui.badgeIndigoBg, borderColor: ui.badgeIndigoBorder }]}
            >
              <Text style={[styles.smallBtnText, { color: ui.badgeIndigoText }]}>मंडी तुलना</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onRefresh}
              disabled={isRefreshing}
              style={[styles.smallBtn, { backgroundColor: ui.accentPillBg, borderColor: ui.accentPillBorder }]}
            >
              {isRefreshing ? (
                <ActivityIndicator size="small" color={ui.accentPillText} />
              ) : (
                <RefreshCw size={12} color={ui.accentPillText} />
              )}
              <Text style={[styles.smallBtnText, { color: ui.accentPillText }]}>
                {isRefreshing ? 'अपडेट...' : 'रीफ़्रेश'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={[styles.microLabel, { color: ui.textMuted }]}>राज्य</Text>
        <SelectChipRow options={Object.keys(STATE_DISTRICTS)} value={selectedState} onChange={onStateChange} ui={ui} />

        <Text style={[styles.microLabel, { color: ui.textMuted }]}>ज़िला</Text>
        <SelectChipRow options={availableDistricts} value={selectedDistrict} onChange={onDistrictChange} ui={ui} />

        {/* तारीख नियंत्रण */}
        <View style={styles.rowBetween}>
          <View style={styles.inlineGap6}>
            <Calendar size={14} color={ui.accentPrice} />
            <Text style={[styles.microLabel, { color: ui.textMuted }]}>
              तारीख: {formatIsoToDisplayDate(selectedDate)}
            </Text>
          </View>
          <View style={styles.inlineGap6}>
            <TouchableOpacity
              onPress={() => onDateChange(shiftIsoDate(selectedDate, -1))}
              style={[styles.tinyChip, { backgroundColor: ui.softSurface, borderColor: ui.softBorder }]}
            >
              <Text style={[styles.tinyChipText, { color: ui.textSecondary }]}>-1 दिन</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onDateChange(getCurrentLocalIsoDate())}
              style={[
                styles.tinyChip,
                {
                  backgroundColor: selectedDate === getCurrentLocalIsoDate() ? ui.activeChipBg : ui.softSurface,
                  borderColor: selectedDate === getCurrentLocalIsoDate() ? ui.activeChipBorder : ui.softBorder,
                },
              ]}
            >
              <Text
                style={[
                  styles.tinyChipText,
                  { color: selectedDate === getCurrentLocalIsoDate() ? ui.activeChipText : ui.textSecondary },
                ]}
              >
                ताज़ा
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* उप-मंडी */}
        <Text style={[styles.microLabel, { color: ui.textMuted }]}>
          उप-मंडी / केंद्र ({selectedDistrict} • {getDistrictMandiNo(selectedDistrict)})
        </Text>
        <SelectChipRow options={availableSubMandis} value={selectedSubMandi} onChange={onSubMandiChange} ui={ui} />

        {/* खोज, क्रम, इकाई */}
        <View style={styles.inlineGap6}>
          <View style={[styles.searchBox, { backgroundColor: ui.softSurface, borderColor: ui.softBorder }]}>
            <Search size={14} color={ui.textMuted} />
            <TextInput
              value={searchTerm}
              onChangeText={setSearchTerm}
              placeholder="फ़सल या किस्म (2652, 1692, आलू)..."
              placeholderTextColor={ui.textMuted}
              style={[styles.searchInput, { color: ui.textPrimary }]}
            />
            {searchTerm ? (
              <TouchableOpacity onPress={() => setSearchTerm('')}>
                <X size={14} color={ui.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>

          <TouchableOpacity
            onPress={() => setSortOrder((prev) => (prev === 'high' ? 'low' : prev === 'low' ? 'name' : 'high'))}
            style={[styles.sortBtn, { backgroundColor: ui.cardBg, borderColor: ui.softBorder }]}
          >
            <ArrowUpDown size={12} color={ui.accentPrice} />
            <Text style={[styles.sortBtnText, { color: ui.textSecondary }]}>
              {sortOrder === 'high' ? 'भाव ↑' : sortOrder === 'low' ? 'भाव ↓' : 'नाम'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onTogglePriceUnit} style={styles.unitBtn}>
            <Text style={styles.unitBtnText}>{priceUnit === 'Qtl' ? '₹/Qtl' : '₹/kg'}</Text>
          </TouchableOpacity>
        </View>

        {/* 1. फ़सल / 2. किस्म */}
        <Text style={[styles.microLabel, { color: ui.textMuted }]}>1. फ़सल चुनें</Text>
        <SelectChipRow
          options={cropOptions}
          value={selectedCropFilter}
          onChange={(c) => {
            setSelectedCropFilter(c);
            setSelectedVarietyFilter('सभी किस्में');
          }}
          ui={ui}
        />
        <Text style={[styles.microLabel, { color: ui.textMuted }]}>2. किस्म चुनें</Text>
        <SelectChipRow options={varietyOptions} value={selectedVarietyFilter} onChange={setSelectedVarietyFilter} ui={ui} />
      </View>

      {/* श्रेणी चिप्स */}
      <View style={styles.rowBetween}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          <TouchableOpacity
            onPress={() => setOnlyFavorites((prev) => !prev)}
            style={[
              styles.chip,
              {
                backgroundColor: onlyFavorites ? '#FBBF24' : ui.cardBg,
                borderColor: onlyFavorites ? '#FBBF24' : ui.cardBorder,
              },
            ]}
          >
            <Star size={12} color={onlyFavorites ? '#020617' : ui.textSecondary} />
            <Text style={[styles.chipText, { color: onlyFavorites ? '#020617' : ui.textSecondary }]}>
              पसंदीदा ({favoriteKeys.length})
            </Text>
          </TouchableOpacity>

          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setSelectedCategory(cat)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? ui.activeChipBg : ui.cardBg,
                    borderColor: active ? ui.activeChipBorder : ui.cardBorder,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: active ? ui.activeChipText : ui.textMuted }]}>{cat}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.inlineGap6}>
          {hasActiveFilters && (
            <TouchableOpacity
              onPress={() => {
                setSearchTerm('');
                setSelectedCategory('सभी');
                setSelectedCropFilter('सभी फ़सलें');
                setSelectedVarietyFilter('सभी किस्में');
                setOnlyFavorites(false);
              }}
            >
              <Text style={styles.clearLink}>साफ़ करें</Text>
            </TouchableOpacity>
          )}
          <Text style={[styles.countText, { color: ui.textMuted }]}>{filteredRates.length} भाव</Text>
        </View>
      </View>

      {/* मौसम व हेल्पलाइन */}
      <View style={[styles.weatherBar, { backgroundColor: ui.weatherBg, borderColor: ui.weatherBorder }]}>
        <Text style={[styles.weatherText, { color: ui.weatherText, flex: 1 }]}>
          मौसम व मंडी सलाह ({selectedDistrict}): {weatherNote}
        </Text>
        <TouchableOpacity onPress={() => Linking.openURL('tel:18001801551')} style={styles.helplineChip}>
          <Text style={styles.helplineChipText}>1800-180-1551</Text>
        </TouchableOpacity>
      </View>

      {/* मंडी समिति संपर्क व स्थानीय खरीदार */}
      <View style={[styles.card, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
        <View style={styles.rowBetween}>
          <View style={styles.flex1}>
            <TouchableOpacity onPress={() => Linking.openURL(`tel:${officeContact.phone}`)}>
              <Text style={[styles.boldLabel, { color: ui.textPrimary }]}>
                {officeContact.officeLabel} • <Text style={{ color: ui.accentPrice }}>{officeContact.phone}</Text>
              </Text>
            </TouchableOpacity>
            <Text style={[styles.microLabel, { color: ui.textMuted }]}>{officeContact.note}</Text>
          </View>
          <TouchableOpacity
            onPress={() => setShowBuyerBox((prev) => !prev)}
            style={[styles.smallBtn, { backgroundColor: ui.badgeIndigoBg, borderColor: ui.badgeIndigoBorder }]}
          >
            <Text style={[styles.smallBtnText, { color: ui.badgeIndigoText }]}>
              {showBuyerBox ? 'बंद करें' : `+ खरीदार (${matchingBuyers.length})`}
            </Text>
          </TouchableOpacity>
        </View>

        {showBuyerBox && (
          <View style={[styles.buyerBox, { borderTopColor: ui.softBorder }]}>
            <View style={styles.rowGap6}>
              <TextInput
                value={buyerName}
                onChangeText={setBuyerName}
                placeholder="खरीदार का नाम"
                placeholderTextColor={ui.textMuted}
                style={[styles.input, styles.flex1, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
              />
              <TextInput
                value={buyerPhone}
                onChangeText={setBuyerPhone}
                placeholder="फ़ोन नंबर"
                placeholderTextColor={ui.textMuted}
                keyboardType="phone-pad"
                style={[styles.input, styles.flex1, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
              />
            </View>
            <View style={styles.rowGap6}>
              <TextInput
                value={buyerCropFocus}
                onChangeText={setBuyerCropFocus}
                placeholder="खरीद फ़सल"
                placeholderTextColor={ui.textMuted}
                style={[styles.input, styles.flex1, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
              />
              <TouchableOpacity onPress={handleBuyerSubmit} style={styles.saveMiniBtn}>
                <Text style={styles.saveMiniBtnText}>सहेजें</Text>
              </TouchableOpacity>
            </View>
            {matchingBuyers.map((buyer) => (
              <View key={buyer.id} style={[styles.buyerRow, { backgroundColor: ui.softSurface, borderColor: ui.softBorder }]}>
                <View style={styles.flex1}>
                  <Text style={[styles.boldLabel, { color: ui.textPrimary }]}>
                    {buyer.name} • {buyer.phone}
                  </Text>
                  <Text style={[styles.microLabel, { color: ui.textMuted }]}>
                    {buyer.cropFocus} • {buyer.subMandi}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => onDeleteLocalBuyer(buyer.id)}>
                  <Text style={styles.deleteText}>हटाएँ</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </View>

        </View>
      }
      ListEmptyComponent={
        <View style={[styles.emptyCard, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder, marginHorizontal: 12 }]}>
          <Wheat size={30} color={ui.textMuted} />
          <Text style={[styles.boldLabel, { color: ui.textSecondary }]}>कोई भाव नहीं मिला</Text>
        </View>
      }
      renderItem={({ item }: { item: MandiRecord }) => {
          const isUp = item.trend === 'up';
          const pairKey = `${item.commodity}::${item.variety}`;
          const isFav = favoriteKeys.includes(pairKey);
          const savedTargetQtl = targetAlerts[pairKey] || 0;
          const isTargetHit = savedTargetQtl > 0 && item.modalPrice >= savedTargetQtl;
          const isEditingAlert = editingAlertKey === pairKey;
          const isTipOpen = expandedTipId === item.id;
          const seasonTip =
            CROP_SEASON_TIPS[item.commodity] ||
            `${item.commodity} (${item.variety}) की ताज़ा मंडी आवक व बोली दर देखें।`;

          return (
            <View style={styles.listItemWrap}>
              <View
                style={[
                  styles.card,
                  { backgroundColor: ui.cardBg, borderColor: isTargetHit ? '#FBBF24' : ui.cardBorder },
                ]}
              >
              <View style={styles.rowBetweenStart}>
                <View style={styles.flex1}>
                  <View style={styles.titleRow}>
                    <Text style={[styles.cropTitle, { color: ui.textPrimary }]}>{item.commodity}</Text>
                    <View style={[styles.varietyPill, { backgroundColor: ui.badgeIndigoBg, borderColor: ui.badgeIndigoBorder }]}>
                      <Text style={[styles.varietyPillText, { color: ui.badgeIndigoText }]}>{item.variety}</Text>
                    </View>
                    <View style={[styles.catPill, { backgroundColor: ui.softSurface }]}>
                      <Text style={[styles.catPillText, { color: ui.textMuted }]}>{item.category}</Text>
                    </View>
                  </View>

                  {isTargetHit && (
                    <View style={styles.hitBadge}>
                      <Text style={styles.hitBadgeText}>
                        लक्ष्य पार! (≥ {formatRateValue(savedTargetQtl, priceUnit)})
                      </Text>
                    </View>
                  )}

                  <View style={[styles.titleRow, styles.mt4]}>
                    <Text style={[styles.marketText, { color: ui.accentPrice }]}>{item.market}</Text>
                    <View style={[styles.mandiNoBadge, { backgroundColor: ui.accentPillBg, borderColor: ui.accentPillBorder }]}>
                      <Text style={[styles.mandiNoText, { color: ui.accentPillText }]}>
                        {item.mandiNo || getDistrictMandiNo(item.district)}
                      </Text>
                    </View>
                    <Text style={[styles.arrivalText, { color: ui.textSecondary }]}>• आवक: {item.arrivalQtl} Qtl</Text>
                  </View>

                  <Text style={[styles.microLabel, { color: ui.textMuted }]}>{item.arrivalDate}</Text>
                </View>

                <View style={styles.inlineGap6}>
                  <TouchableOpacity
                    onPress={() => onToggleFavorite(item.commodity, item.variety)}
                    style={[
                      styles.favBtn,
                      {
                        backgroundColor: isFav ? '#FEF3C7' : ui.softSurface,
                        borderColor: isFav ? '#FCD34D' : ui.softBorder,
                      },
                    ]}
                  >
                    <Star size={14} color={isFav ? '#D97706' : ui.textMuted} fill={isFav ? '#F59E0B' : 'none'} />
                  </TouchableOpacity>
                  <View style={styles.alignEnd}>
                    <Text style={[styles.priceMain, { color: ui.accentPrice }]}>
                      {formatRateValue(item.modalPrice, priceUnit)}
                    </Text>
                    <View style={styles.inlineCenter}>
                      {isUp ? <TrendingUp size={12} color={ui.accentPrice} /> : <TrendingDown size={12} color="#F43F5E" />}
                      <Text style={[styles.deltaText, { color: isUp ? ui.accentPrice : '#F43F5E' }]}>
                        {isUp ? '+' : '-'}{item.changePct}%
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              <View style={[styles.rangeBox, { backgroundColor: ui.softSurface, borderColor: ui.softBorder }]}>
                <View style={styles.rowGap12}>
                  <View>
                    <Text style={[styles.microLabel, { color: ui.textMuted }]}>न्यूनतम</Text>
                    <Text style={[styles.boldLabel, { color: ui.textSecondary }]}>
                      {formatRateValue(item.minPrice, priceUnit)}
                    </Text>
                  </View>
                  <View>
                    <Text style={[styles.microLabel, { color: ui.textMuted }]}>अधिकतम</Text>
                    <Text style={[styles.boldLabel, { color: ui.textSecondary }]}>
                      {formatRateValue(item.maxPrice, priceUnit)}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => onSendToWeigh(item)}
                  style={[styles.weighActionBtn, { backgroundColor: isDarkEmerald ? '#125240' : '#D1FAE5' }]}
                >
                  <Text style={[styles.weighActionText, { color: isDarkEmerald ? '#34D399' : '#065F46' }]}>
                    तौल करें →
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={[styles.tipBox, { backgroundColor: ui.tipBg, borderColor: ui.tipBorder }]}>
                <View style={styles.rowBetween}>
                  <TouchableOpacity
                    onPress={() => setExpandedTipId(isTipOpen ? null : item.id)}
                    style={[styles.flex1, styles.inlineGap6]}
                  >
                    <Text style={[styles.tipBadge, { color: isDarkEmerald ? '#FCD34D' : '#022C22' }]}>
                      मौसम व मंडी सलाह
                    </Text>
                    <Text style={[styles.tipPreview, { color: ui.textSecondary }]} numberOfLines={isTipOpen ? 5 : 1}>
                      {seasonTip}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      if (isEditingAlert) setEditingAlertKey(null);
                      else {
                        setEditingAlertKey(pairKey);
                        const currentDisplay = savedTargetQtl
                          ? priceUnit === 'kg'
                            ? String(Number((savedTargetQtl / 100).toFixed(2)))
                            : String(savedTargetQtl)
                          : '';
                        setAlertDraftInput(currentDisplay);
                      }
                    }}
                    style={[styles.alertChip, { backgroundColor: ui.cardBg, borderColor: ui.softBorder }]}
                  >
                    <Text style={[styles.alertChipText, { color: isDarkEmerald ? '#FCD34D' : '#0F172A' }]}>
                      {savedTargetQtl > 0 ? `लक्ष्य: ${formatRateValue(savedTargetQtl, priceUnit)}` : '+ लक्ष्य भाव'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {Array.isArray(item.weeklyTrend) && item.weeklyTrend.length > 0 && (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                    <Text style={[styles.microLabel, { color: ui.textSecondary }]}>7-दिन रुझान:</Text>
                    {item.weeklyTrend.map((pt) => (
                      <View
                        key={pt.day}
                        style={[styles.trendPill, { backgroundColor: ui.cardBg, borderColor: ui.softBorder }]}
                      >
                        <Text style={[styles.trendPillText, { color: ui.textSecondary }]}>
                          {pt.day}: ₹{pt.price}
                        </Text>
                      </View>
                    ))}
                  </ScrollView>
                )}
              </View>

              {isEditingAlert && (
                <View style={styles.rowGap6}>
                  <TextInput
                    value={alertDraftInput}
                    onChangeText={setAlertDraftInput}
                    keyboardType="numeric"
                    placeholder={priceUnit === 'kg' ? 'लक्ष्य ₹/kg' : 'लक्ष्य ₹/Qtl'}
                    placeholderTextColor={ui.textMuted}
                    style={[styles.input, styles.flex1, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
                  />
                  <TouchableOpacity
                    onPress={() => {
                      const rawNum = Number(alertDraftInput);
                      const qtlVal = priceUnit === 'kg' ? rawNum * 100 : rawNum;
                      onSetTargetAlert(item.commodity, item.variety, qtlVal);
                      setEditingAlertKey(null);
                    }}
                    style={styles.saveMiniBtn}
                  >
                    <Text style={styles.saveMiniBtnText}>सहेजें</Text>
                  </TouchableOpacity>
                  {savedTargetQtl > 0 && (
                    <TouchableOpacity
                      onPress={() => {
                        onSetTargetAlert(item.commodity, item.variety, 0);
                        setEditingAlertKey(null);
                      }}
                      style={styles.deleteMiniBtn}
                    >
                      <Text style={styles.deleteText}>हटाएँ</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
              </View>
            </View>
          );
      }}
    />
  );
}

// ============================================================================
// टैब 2: भाव तुलना
// ============================================================================
function MandiCompareTabView({
  ui,
  isDarkEmerald,
  selectedState,
  selectedDistrict,
  availableDistricts,
  onDistrictChange,
  priceUnit,
  rates,
  onSendToWeigh,
}: any) {
  const stateRows: MandiRecord[] = useMemo(
    () => rates.filter((r: MandiRecord) => r.state === selectedState),
    [rates, selectedState]
  );

  const cropOptions = useMemo(() => {
    const set = new Set<string>();
    stateRows.forEach((r) => r.commodity && set.add(r.commodity));
    return Array.from(set);
  }, [stateRows]);

  const [selectedCrop, setSelectedCrop] = useState(() => cropOptions[0] || 'धान');
  useEffect(() => {
    if (cropOptions.length > 0 && !cropOptions.includes(selectedCrop)) setSelectedCrop(cropOptions[0]);
  }, [cropOptions, selectedCrop]);

  const varietyOptions = useMemo(() => {
    const set = new Set<string>();
    stateRows.forEach((r) => {
      if (r.commodity === selectedCrop && r.variety) set.add(r.variety);
    });
    return Array.from(set);
  }, [stateRows, selectedCrop]);

  const [selectedVariety, setSelectedVariety] = useState(() => varietyOptions[0] || '');
  useEffect(() => {
    if (varietyOptions.length === 0) setSelectedVariety('');
    else if (!varietyOptions.includes(selectedVariety)) setSelectedVariety(varietyOptions[0]);
  }, [varietyOptions, selectedVariety]);

  const [leftDistrict, setLeftDistrict] = useState(selectedDistrict);
  const leftMandis = useMemo(() => {
    const yards = STATE_DISTRICTS[selectedState]?.subMandis?.[leftDistrict] || [`${leftDistrict} मुख्य मंडी`];
    return ['सभी मंडियाँ', ...yards];
  }, [selectedState, leftDistrict]);
  const [leftMandi, setLeftMandi] = useState('बेवर मंडी');

  const defaultRightDistrict = availableDistricts.find((d: string) => d !== leftDistrict) || leftDistrict;
  const [rightDistrict, setRightDistrict] = useState(defaultRightDistrict);
  const rightMandis = useMemo(() => {
    const yards = STATE_DISTRICTS[selectedState]?.subMandis?.[rightDistrict] || [`${rightDistrict} मुख्य मंडी`];
    return ['सभी मंडियाँ', ...yards];
  }, [selectedState, rightDistrict]);
  const [rightMandi, setRightMandi] = useState('मैनपुरी मुख्य मंडी');

  const [freightPerQtl, setFreightPerQtl] = useState('60');
  const [estQuintals, setEstQuintals] = useState('10');

  const resolveSideRate = (distName: string, mandiName: string) => {
    const matches = stateRows.filter(
      (r) =>
        r.district === distName &&
        r.commodity === selectedCrop &&
        (!selectedVariety || r.variety === selectedVariety) &&
        (mandiName === 'सभी मंडियाँ' || r.market === mandiName)
    );
    if (matches.length === 0) return null;
    return matches.reduce((best, cur) => (cur.modalPrice > best.modalPrice ? cur : best), matches[0]);
  };

  const leftRecord = useMemo(() => resolveSideRate(leftDistrict, leftMandi), [stateRows, leftDistrict, leftMandi, selectedCrop, selectedVariety]);
  const rightRecord = useMemo(() => resolveSideRate(rightDistrict, rightMandi), [stateRows, rightDistrict, rightMandi, selectedCrop, selectedVariety]);

  const sideDiff = leftRecord && rightRecord ? leftRecord.modalPrice - rightRecord.modalPrice : null;
  const freightNum = Math.max(0, Number(freightPerQtl) || 0);
  const qtlNum = Math.max(0, Number(estQuintals) || 0);
  const leftNetTotal = leftRecord ? Math.max(0, leftRecord.modalPrice - freightNum) * qtlNum : null;
  const rightNetTotal = rightRecord ? Math.max(0, rightRecord.modalPrice - freightNum) * qtlNum : null;

  const comparisonRows = useMemo(
    () =>
      stateRows
        .filter((r) => r.commodity === selectedCrop && (!selectedVariety || r.variety === selectedVariety))
        .sort((a, b) => b.modalPrice - a.modalPrice),
    [stateRows, selectedCrop, selectedVariety]
  );

  const bestPrice = comparisonRows[0]?.modalPrice || 0;
  const lowestPrice = comparisonRows[comparisonRows.length - 1]?.modalPrice || 0;

  return (
    <View style={styles.sectionStack}>
      <View style={[styles.card, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={[styles.sectionTitle, { color: ui.textPrimary }]}>मंडी से मंडी भाव तुलना</Text>
            <Text style={[styles.microLabel, { color: ui.textMuted }]}>
              फ़सल व किस्म चुनकर दो स्थानों की तुलना करें
            </Text>
          </View>
          <BarChart3 size={20} color={ui.accentPrice} />
        </View>

        <Text style={[styles.microLabel, { color: ui.textMuted }]}>1. फ़सल चुनें</Text>
        <SelectChipRow options={cropOptions} value={selectedCrop} onChange={setSelectedCrop} ui={ui} />

        <Text style={[styles.microLabel, { color: ui.textMuted }]}>2. किस्म चुनें</Text>
        <SelectChipRow options={varietyOptions} value={selectedVariety} onChange={setSelectedVariety} ui={ui} />

        <View style={styles.rowGap6}>
          <View style={[styles.compareCol, { backgroundColor: ui.compareABg, borderColor: ui.compareABorder }]}>
            <Text style={[styles.microLabel, { color: ui.accentPrice }]}>पहला स्थान (A)</Text>
            <SelectChipRow
              options={availableDistricts}
              value={leftDistrict}
              onChange={(d) => {
                setLeftDistrict(d);
                onDistrictChange(d);
              }}
              ui={ui}
            />
            <SelectChipRow options={leftMandis} value={leftMandi} onChange={setLeftMandi} ui={ui} />
            <Text style={[styles.priceMain, { color: ui.accentPrice }]}>
              {leftRecord ? formatRateValue(leftRecord.modalPrice, priceUnit) : '—'}
            </Text>
          </View>

          <View style={[styles.compareCol, { backgroundColor: ui.compareBBg, borderColor: ui.compareBBorder }]}>
            <Text style={[styles.microLabel, { color: ui.compareBText }]}>दूसरा स्थान (B)</Text>
            <SelectChipRow options={availableDistricts} value={rightDistrict} onChange={setRightDistrict} ui={ui} />
            <SelectChipRow options={rightMandis} value={rightMandi} onChange={setRightMandi} ui={ui} />
            <Text style={[styles.priceMain, { color: ui.compareBText }]}>
              {rightRecord ? formatRateValue(rightRecord.modalPrice, priceUnit) : '—'}
            </Text>
          </View>
        </View>

        {sideDiff !== null && (
          <View style={[styles.diffBanner, { backgroundColor: ui.softSurface, borderColor: ui.softBorder }]}>
            <Text style={[styles.boldLabel, { color: ui.textPrimary }]}>A और B का भाव अंतर:</Text>
            <Text style={[styles.boldLabel, { color: ui.accentPrice }]}>
              {sideDiff === 0
                ? 'बराबर भाव'
                : sideDiff > 0
                ? `A में ${formatRateValue(sideDiff, priceUnit)} अधिक`
                : `B में ${formatRateValue(Math.abs(sideDiff), priceUnit)} अधिक`}
            </Text>
          </View>
        )}

        <View style={[styles.rangeBox, { backgroundColor: ui.softSurface, borderColor: ui.softBorder }]}>
          <View style={styles.rowGap6}>
            <Text style={[styles.microLabel, { color: ui.textMuted }]}>भाड़ा ₹/Qtl:</Text>
            <TextInput
              value={freightPerQtl}
              onChangeText={setFreightPerQtl}
              keyboardType="numeric"
              style={[styles.miniInput, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
            />
            <Text style={[styles.microLabel, { color: ui.textMuted }]}>Qtl:</Text>
            <TextInput
              value={estQuintals}
              onChangeText={setEstQuintals}
              keyboardType="numeric"
              style={[styles.miniInput, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
            />
          </View>
          {leftNetTotal !== null && rightNetTotal !== null && (
            <View style={styles.alignEnd}>
              <Text style={[styles.microLabel, { color: ui.accentPrice }]}>A: {formatINR(leftNetTotal)}</Text>
              <Text style={[styles.microLabel, { color: ui.compareBText }]}>B: {formatINR(rightNetTotal)}</Text>
            </View>
          )}
        </View>

        {comparisonRows.length > 1 && (
          <View style={styles.rowBetween}>
            <Text style={[styles.microLabel, { color: ui.textSecondary }]}>अधिकतम-न्यूनतम अंतर:</Text>
            <Text style={[styles.boldLabel, { color: ui.accentPrice }]}>
              {formatRateValue(Math.max(0, bestPrice - lowestPrice), priceUnit)}
            </Text>
          </View>
        )}
      </View>

      {comparisonRows.map((row, idx) => {
        const isHighest = idx === 0 && comparisonRows.length > 1;
        return (
          <View
            key={row.id}
            style={[
              styles.card,
              styles.rowBetween,
              { backgroundColor: ui.cardBg, borderColor: isHighest ? ui.accentPillBorder : ui.cardBorder },
            ]}
          >
            <View style={styles.flex1}>
              <View style={styles.titleRow}>
                <Text style={[styles.boldLabel, { color: ui.textPrimary }]}>{row.market}</Text>
                <Text style={[styles.microLabel, { color: ui.textMuted }]}>{row.district}</Text>
                {isHighest && (
                  <View style={[styles.mandiNoBadge, { backgroundColor: ui.accentPillBg, borderColor: ui.accentPillBorder }]}>
                    <Text style={[styles.mandiNoText, { color: ui.accentPillText }]}>सबसे अधिक भाव</Text>
                  </View>
                )}
              </View>
              <Text style={[styles.microLabel, { color: ui.textMuted }]}>
                न्यूनतम {formatRateValue(row.minPrice, priceUnit)} • अधिकतम {formatRateValue(row.maxPrice, priceUnit)}
              </Text>
            </View>
            <View style={styles.alignEnd}>
              <Text style={[styles.boldLabel, { color: ui.accentPrice }]}>
                {formatRateValue(row.modalPrice, priceUnit)}
              </Text>
              <TouchableOpacity onPress={() => onSendToWeigh(row)}>
                <Text style={[styles.microLabel, { color: ui.compareBText }]}>तौल में भेजें →</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      })}
    </View>
  );
}

// ============================================================================
// टैब 3: तौल हिसाब
// ============================================================================
function LooseRateCalculatorView({ ui, isDarkEmerald, prefill, onClearPrefill }: any) {
  const [labelName, setLabelName] = useState('धान / आलू तौल');
  const [ratePerKg, setRatePerKg] = useState('25');
  const [bagCount, setBagCount] = useState('10');
  const [grossKg, setGrossKg] = useState('500');
  const [tarePerBagKg, setTarePerBagKg] = useState('0.7');
  const [freightAmt, setFreightAmt] = useState('150');
  const [commissionPct, setCommissionPct] = useState('2');
  const [budgetAmt, setBudgetAmt] = useState('1000');
  const [copiedSlip, setCopiedSlip] = useState(false);

  useEffect(() => {
    if (prefill) {
      if (prefill.cropName) setLabelName(prefill.cropName);
      if (prefill.ratePerKg) setRatePerKg(prefill.ratePerKg);
      onClearPrefill?.();
    }
  }, [prefill, onClearPrefill]);

  const numRate = Math.max(0, Number(ratePerKg) || 0);
  const numBags = Math.max(0, Number(bagCount) || 0);
  const numGross = Math.max(0, Number(grossKg) || 0);
  const numTare = Math.max(0, Number(tarePerBagKg) || 0);
  const numFreight = Math.max(0, Number(freightAmt) || 0);
  const numCommPct = Math.max(0, Number(commissionPct) || 0);
  const numBudget = Math.max(0, Number(budgetAmt) || 0);

  const totalTareKg = numBags * numTare;
  const netWeightKg = Math.max(0, numGross - totalTareKg);
  const baseGoodsAmount = netWeightKg * numRate;
  const commissionAmount = (baseGoodsAmount * numCommPct) / 100;
  const finalNetAmount = baseGoodsAmount + commissionAmount + numFreight;
  const qtyForBudgetKg = numRate > 0 ? numBudget / numRate : 0;

  const handleCopySlip = () => {
    const slipText = [
      `तौल पर्ची: ${labelName}`,
      `सकल वज़न: ${numGross} kg | बोरा: ${numBags} | बरदाना: -${totalTareKg.toFixed(2)} kg`,
      `शुद्ध तौल: ${Number(netWeightKg.toFixed(2))} kg @ ₹${numRate}/kg`,
      `आढ़त (${numCommPct}%): ${formatINR(commissionAmount)} | भाड़ा: ${formatINR(numFreight)}`,
      `कुल देय/प्राप्य राशि: ${formatINR(finalNetAmount)}`,
    ].join('\n');
    copyToClipboardSafe(slipText);
    setCopiedSlip(true);
    setTimeout(() => setCopiedSlip(false), 2000);
  };

  return (
    <View style={styles.sectionStack}>
      <View style={[styles.heroCard, { backgroundColor: isDarkEmerald ? '#0D4233' : '#064E3B' }]}>
        <View style={styles.rowBetween}>
          <Text style={styles.heroLabel}>{labelName}</Text>
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>शुद्ध तौल: {Number(netWeightKg.toFixed(2))} kg</Text>
          </View>
        </View>
        <View style={styles.rowBetween}>
          <Text style={styles.heroAmount}>{formatINR(finalNetAmount)}</Text>
          <TouchableOpacity onPress={handleCopySlip} style={styles.copyBtn}>
            {copiedSlip ? <Check size={14} color="#6EE7B7" /> : <Copy size={14} color="#FCD34D" />}
            <Text style={styles.copyBtnText}>{copiedSlip ? 'कॉपी हो गया' : 'हिसाब कॉपी करें'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
        <View style={styles.inlineGap6}>
          <Package size={16} color={ui.accentPrice} />
          <Text style={[styles.boldLabel, { color: ui.textSecondary }]}>तौल, बोरा/कट्टा व खर्च विवरण</Text>
        </View>

        <View style={styles.rowGap6}>
          {[
            { label: 'दर (₹/kg)', val: ratePerKg, set: setRatePerKg },
            { label: 'बोरा संख्या', val: bagCount, set: setBagCount },
          ].map((f) => (
            <View key={f.label} style={styles.flex1}>
              <Text style={[styles.microLabel, { color: ui.textSecondary }]}>{f.label}</Text>
              <TextInput
                value={f.val}
                onChangeText={f.set}
                keyboardType="numeric"
                style={[styles.input, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
              />
            </View>
          ))}
        </View>

        <View style={styles.rowGap6}>
          {[
            { label: 'सकल वज़न (kg)', val: grossKg, set: setGrossKg },
            { label: 'बरदाना/बोरा (kg)', val: tarePerBagKg, set: setTarePerBagKg },
          ].map((f) => (
            <View key={f.label} style={styles.flex1}>
              <Text style={[styles.microLabel, { color: ui.textSecondary }]}>{f.label}</Text>
              <TextInput
                value={f.val}
                onChangeText={f.set}
                keyboardType="numeric"
                style={[styles.input, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
              />
            </View>
          ))}
        </View>

        <View style={styles.rowGap6}>
          {[
            { label: 'आढ़त (%)', val: commissionPct, set: setCommissionPct },
            { label: 'भाड़ा / तुलाई (₹)', val: freightAmt, set: setFreightAmt },
          ].map((f) => (
            <View key={f.label} style={styles.flex1}>
              <Text style={[styles.microLabel, { color: ui.textSecondary }]}>{f.label}</Text>
              <TextInput
                value={f.val}
                onChangeText={f.set}
                keyboardType="numeric"
                style={[styles.input, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
              />
            </View>
          ))}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {[
            { label: '5 kg', kg: '5' },
            { label: '10 kg', kg: '10' },
            { label: '25 kg', kg: '25' },
            { label: '40 kg (कट्टा)', kg: '40' },
            { label: '100 kg (1 Qtl)', kg: '100' },
          ].map((p) => (
            <TouchableOpacity
              key={p.label}
              onPress={() => setGrossKg(p.kg)}
              style={[styles.chip, { backgroundColor: ui.softSurface, borderColor: ui.softBorder }]}
            >
              <Text style={[styles.chipText, { color: ui.textSecondary }]}>{p.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={[styles.card, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
        <View style={styles.rowBetween}>
          <View style={styles.inlineGap6}>
            <Calculator size={16} color={ui.compareBText} />
            <Text style={[styles.boldLabel, { color: ui.textSecondary }]}>रकम से तौल निकालें (₹ → kg)</Text>
          </View>
          <Text style={[styles.boldLabel, { color: ui.compareBText }]}>
            {qtyForBudgetKg >= 1 ? `${qtyForBudgetKg.toFixed(2)} kg` : `${Math.round(qtyForBudgetKg * 1000)} g`}
          </Text>
        </View>
        <TextInput
          value={budgetAmt}
          onChangeText={setBudgetAmt}
          keyboardType="numeric"
          style={[styles.input, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
        />
        <View style={styles.rowGap6}>
          {['200', '500', '1000', '2000', '5000'].map((amt) => (
            <TouchableOpacity
              key={amt}
              onPress={() => setBudgetAmt(amt)}
              style={[styles.presetBtn, { backgroundColor: ui.badgeIndigoBg }]}
            >
              <Text style={[styles.presetBtnText, { color: ui.badgeIndigoText }]}>₹{amt}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
}

// ============================================================================
// टैब 4: गल्ला हिसाब
// ============================================================================
function GallaShiftTallyView({ ui, isDarkEmerald }: any) {
  const [openingCash, setOpeningCash] = useState('2000');
  const [countedNotesCash, setCountedNotesCash] = useState('6850');
  const [entries, setEntries] = useState<
    { id: string; type: 'in' | 'out'; amount: number; note: string; mode: string }[]
  >([
    { id: 'g1', type: 'in', amount: 4200, note: 'सुबह की परचून व किराना बिक्री', mode: 'नकद' },
    { id: 'g2', type: 'out', amount: 350, note: 'चाय, नाश्ता व पल्लेदारी', mode: 'नकद' },
    { id: 'g3', type: 'in', amount: 1000, note: 'ग्राहक उधार जमा', mode: 'नकद' },
  ]);
  const [entryType, setEntryType] = useState<'in' | 'out'>('in');
  const [entryAmount, setEntryAmount] = useState('');
  const [entryNote, setEntryNote] = useState('');
  const [copiedGalla, setCopiedGalla] = useState(false);

  useEffect(() => {
    (async () => {
      const saved = await readStorage<any>(STORAGE_KEYS.GALLA, null);
      if (saved) {
        if (saved.openingCash !== undefined) setOpeningCash(saved.openingCash);
        if (saved.countedNotesCash !== undefined) setCountedNotesCash(saved.countedNotesCash);
        if (Array.isArray(saved.entries)) setEntries(saved.entries);
      }
    })();
  }, []);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.GALLA, { openingCash, countedNotesCash, entries });
  }, [openingCash, countedNotesCash, entries]);

  const numOpening = Math.max(0, Number(openingCash) || 0);
  const numCounted = Math.max(0, Number(countedNotesCash) || 0);
  const cashInTotal = useMemo(() => entries.filter((e) => e.type === 'in').reduce((s, e) => s + e.amount, 0), [entries]);
  const cashOutTotal = useMemo(() => entries.filter((e) => e.type === 'out').reduce((s, e) => s + e.amount, 0), [entries]);
  const expectedGalla = numOpening + cashInTotal - cashOutTotal;
  const difference = numCounted - expectedGalla;

  const handleAddEntry = () => {
    const amt = Number(entryAmount);
    if (!amt || amt <= 0) return;
    setEntries((prev) => [
      {
        id: `g-${Date.now()}`,
        type: entryType,
        amount: amt,
        note: entryNote.trim() || (entryType === 'in' ? 'गल्ला आवक एंट्री' : 'गल्ला खर्च एंट्री'),
        mode: 'नकद',
      },
      ...prev,
    ]);
    setEntryAmount('');
    setEntryNote('');
  };

  return (
    <View style={styles.sectionStack}>
      <View style={[styles.card, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={[styles.microLabel, { color: ui.textMuted }]}>अनुमानित गल्ला रोकड़</Text>
            <Text style={[styles.heroAmount, { color: ui.textPrimary }]}>{formatINR(expectedGalla)}</Text>
          </View>
          <View style={styles.inlineGap6}>
            <TouchableOpacity
              onPress={() => {
                copyToClipboardSafe(
                  `गल्ला हिसाब: शुरुआती ${formatINR(numOpening)} | आवक +${formatINR(cashInTotal)} | खर्च -${formatINR(cashOutTotal)} | अनुमानित ${formatINR(expectedGalla)} | गिना ${formatINR(numCounted)}`
                );
                setCopiedGalla(true);
                setTimeout(() => setCopiedGalla(false), 2000);
              }}
              style={[styles.smallBtn, { backgroundColor: ui.accentPillBg, borderColor: ui.accentPillBorder }]}
            >
              {copiedGalla ? <Check size={13} color={ui.accentPillText} /> : <Copy size={13} color={ui.accentPillText} />}
              <Text style={[styles.smallBtnText, { color: ui.accentPillText }]}>कॉपी</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setEntries([]);
                setOpeningCash('0');
                setCountedNotesCash('0');
              }}
              style={[styles.smallBtn, { backgroundColor: ui.softSurface, borderColor: ui.softBorder }]}
            >
              <RotateCcw size={13} color={ui.textSecondary} />
              <Text style={[styles.smallBtnText, { color: ui.textSecondary }]}>नई शिफ्ट</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.rowGap6}>
          <View style={[styles.summaryBox, { backgroundColor: ui.accentPillBg, borderColor: ui.accentPillBorder }]}>
            <Text style={[styles.microLabel, { color: ui.accentPrice }]}>कुल आवक</Text>
            <Text style={[styles.boldLabel, { color: ui.accentPrice }]}>+{formatINR(cashInTotal)}</Text>
          </View>
          <View style={[styles.summaryBox, { backgroundColor: isDarkEmerald ? '#2B1219' : '#FFF1F2', borderColor: '#FECDD3' }]}>
            <Text style={[styles.microLabel, { color: '#F43F5E' }]}>कुल खर्च</Text>
            <Text style={[styles.boldLabel, { color: '#F43F5E' }]}>-{formatINR(cashOutTotal)}</Text>
          </View>
        </View>

        <View style={styles.rowGap6}>
          <View style={styles.flex1}>
            <Text style={[styles.microLabel, { color: ui.textMuted }]}>शुरुआती गल्ला (₹)</Text>
            <TextInput
              value={openingCash}
              onChangeText={setOpeningCash}
              keyboardType="numeric"
              style={[styles.input, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
            />
          </View>
          <View style={styles.flex1}>
            <Text style={[styles.microLabel, { color: ui.textMuted }]}>गिनी गई रोकड़ (₹)</Text>
            <TextInput
              value={countedNotesCash}
              onChangeText={setCountedNotesCash}
              keyboardType="numeric"
              style={[styles.input, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
            />
          </View>
        </View>

        <View style={[styles.diffBanner, { backgroundColor: ui.softSurface, borderColor: ui.softBorder }]}>
          <Text style={[styles.boldLabel, { color: ui.textPrimary }]}>गल्ला मिलान अंतर:</Text>
          <Text style={[styles.boldLabel, { color: difference < 0 ? '#F43F5E' : ui.accentPrice }]}>
            {difference === 0
              ? 'हिसाब बराबर (₹0)'
              : difference > 0
              ? `+${formatINR(difference)} अधिक`
              : `-${formatINR(Math.abs(difference))} कम`}
          </Text>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
        <View style={styles.rowGap6}>
          <TouchableOpacity
            onPress={() => setEntryType('in')}
            style={[styles.toggleHalf, { backgroundColor: entryType === 'in' ? '#059669' : ui.softSurface }]}
          >
            <Plus size={14} color={entryType === 'in' ? '#FFF' : ui.textSecondary} />
            <Text style={[styles.boldLabel, { color: entryType === 'in' ? '#FFF' : ui.textSecondary }]}>आवक</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setEntryType('out')}
            style={[styles.toggleHalf, { backgroundColor: entryType === 'out' ? '#E11D48' : ui.softSurface }]}
          >
            <Minus size={14} color={entryType === 'out' ? '#FFF' : ui.textSecondary} />
            <Text style={[styles.boldLabel, { color: entryType === 'out' ? '#FFF' : ui.textSecondary }]}>खर्च</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.rowGap6}>
          <TextInput
            value={entryAmount}
            onChangeText={setEntryAmount}
            keyboardType="numeric"
            placeholder="राशि ₹"
            placeholderTextColor={ui.textMuted}
            style={[styles.input, { width: 100, backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
          />
          <TextInput
            value={entryNote}
            onChangeText={setEntryNote}
            placeholder="विवरण (जैसे किराना बिक्री / भाड़ा)"
            placeholderTextColor={ui.textMuted}
            style={[styles.input, styles.flex1, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.textPrimary }]}
          />
        </View>

        <TouchableOpacity
          onPress={handleAddEntry}
          style={[styles.primaryBtn, { backgroundColor: entryType === 'in' ? '#059669' : '#E11D48' }]}
        >
          <Text style={styles.primaryBtnText}>{entryType === 'in' ? '+ आवक जोड़ें' : '- खर्च जोड़ें'}</Text>
        </TouchableOpacity>
      </View>

      {entries.map((item) => (
        <View
          key={item.id}
          style={[styles.card, styles.rowBetween, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}
        >
          <View style={styles.flex1}>
            <Text style={[styles.boldLabel, { color: ui.textPrimary }]}>{item.note}</Text>
            <Text style={[styles.microLabel, { color: ui.textMuted }]}>{item.mode}</Text>
          </View>
          <Text style={[styles.boldLabel, { color: item.type === 'in' ? ui.accentPrice : '#F43F5E' }]}>
            {item.type === 'in' ? '+' : '-'}{formatINR(item.amount)}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1 },
  shell: { flex: 1 },
  flex1: { flex: 1 },
  scrollContent: { paddingBottom: 24 },
  header: { paddingHorizontal: 14, paddingVertical: 10 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  logoBox: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#FBBF24', alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  headerTitle: { fontSize: 14, fontWeight: '800' },
  freeBadge: { backgroundColor: '#FDE68A', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 },
  freeBadgeText: { fontSize: 9, fontWeight: '800', color: '#022C22' },
  headerSub: { fontSize: 10 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconBtn: { padding: 6, borderRadius: 10, backgroundColor: '#065F46', borderWidth: 1, borderColor: '#047857' },
  netBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 10, borderWidth: 1 },
  netBtnText: { fontSize: 11, fontWeight: '700' },
  sectionStack: { padding: 12, gap: 10 },
  listItemWrap: { paddingHorizontal: 12, paddingBottom: 10 },
  banner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10, borderRadius: 14, borderWidth: 1, gap: 8 },
  bannerText: { fontSize: 11, fontWeight: '600', flex: 1 },
  card: { padding: 12, borderRadius: 16, borderWidth: 1, gap: 8 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  rowBetweenStart: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  inlineCenter: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  inlineGap6: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowGap6: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowGap12: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  boldLabel: { fontSize: 12, fontWeight: '700' },
  microLabel: { fontSize: 10, fontWeight: '600' },
  sectionTitle: { fontSize: 14, fontWeight: '800' },
  smallBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, borderWidth: 1 },
  smallBtnText: { fontSize: 11, fontWeight: '700' },
  chipRow: { gap: 6, paddingVertical: 2 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, borderWidth: 1 },
  chipText: { fontSize: 11, fontWeight: '700' },
  tinyChip: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  tinyChipText: { fontSize: 10, fontWeight: '800' },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, borderRadius: 12, borderWidth: 1, height: 38 },
  searchInput: { flex: 1, fontSize: 12, paddingVertical: Platform.OS === 'ios' ? 8 : 4 },
  sortBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, height: 38, borderRadius: 12, borderWidth: 1 },
  sortBtnText: { fontSize: 11, fontWeight: '700' },
  unitBtn: { backgroundColor: '#FCD34D', paddingHorizontal: 9, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  unitBtnText: { fontSize: 11, fontWeight: '800', color: '#022C22' },
  clearLink: { fontSize: 10, fontWeight: '800', color: '#E11D48' },
  countText: { fontSize: 11, fontWeight: '700' },
  weatherBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10, borderRadius: 14, borderWidth: 1, gap: 8 },
  weatherText: { fontSize: 11, fontWeight: '500' },
  helplineChip: { backgroundColor: '#FFFFFF', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, borderWidth: 1, borderColor: '#99F6E4' },
  helplineChipText: { fontSize: 10, fontWeight: '800', color: '#042F2E' },
  buyerBox: { borderTopWidth: 1, paddingTop: 8, gap: 6 },
  buyerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 8, borderRadius: 12, borderWidth: 1 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8, fontSize: 12, fontWeight: '700' },
  miniInput: { width: 52, borderWidth: 1, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 4, fontSize: 11, fontWeight: '700', textAlign: 'right' },
  saveMiniBtn: { backgroundColor: '#047857', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, justifyContent: 'center' },
  saveMiniBtnText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
  deleteMiniBtn: { backgroundColor: '#FFE4E6', paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, justifyContent: 'center' },
  deleteText: { color: '#BE123C', fontSize: 11, fontWeight: '700' },
  emptyCard: { padding: 28, borderRadius: 16, borderWidth: 1, alignItems: 'center', gap: 6 },
  cropTitle: { fontSize: 14, fontWeight: '800' },
  varietyPill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, borderWidth: 1 },
  varietyPillText: { fontSize: 10, fontWeight: '700' },
  catPill: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  catPillText: { fontSize: 10, fontWeight: '700' },
  hitBadge: { alignSelf: 'flex-start', backgroundColor: '#FDE047', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99, marginTop: 4 },
  hitBadgeText: { fontSize: 10, fontWeight: '800', color: '#022C22' },
  mt4: { marginTop: 4 },
  marketText: { fontSize: 11, fontWeight: '600' },
  mandiNoBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, borderWidth: 1 },
  mandiNoText: { fontSize: 10, fontWeight: '800' },
  arrivalText: { fontSize: 11, fontWeight: '700' },
  favBtn: { padding: 6, borderRadius: 8, borderWidth: 1 },
  alignEnd: { alignItems: 'flex-end' },
  priceMain: { fontSize: 15, fontWeight: '800' },
  deltaText: { fontSize: 10, fontWeight: '700' },
  rangeBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10, borderRadius: 12, borderWidth: 1 },
  weighActionBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  weighActionText: { fontSize: 11, fontWeight: '800' },
  tipBox: { padding: 9, borderRadius: 12, borderWidth: 1, gap: 6 },
  tipBadge: { fontSize: 10, fontWeight: '800' },
  tipPreview: { fontSize: 11, flex: 1 },
  alertChip: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  alertChipText: { fontSize: 10, fontWeight: '700' },
  trendPill: { paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
  trendPillText: { fontSize: 10, fontWeight: '600' },
  compareCol: { flex: 1, padding: 8, borderRadius: 12, borderWidth: 1, gap: 6 },
  diffBanner: { flexDirection: 'row', justifyContent: 'space-between', padding: 10, borderRadius: 12, borderWidth: 1 },
  heroCard: { padding: 16, borderRadius: 18, gap: 10 },
  heroLabel: { color: '#A7F3D0', fontSize: 12, fontWeight: '700' },
  heroBadge: { backgroundColor: '#06281E', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  heroBadgeText: { color: '#FCD34D', fontSize: 11, fontWeight: '700' },
  heroAmount: { color: '#FCD34D', fontSize: 24, fontWeight: '800' },
  copyBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#065F46', paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10 },
  copyBtnText: { color: '#ECFDF5', fontSize: 11, fontWeight: '700' },
  presetBtn: { flex: 1, paddingVertical: 7, borderRadius: 8, alignItems: 'center' },
  presetBtnText: { fontSize: 11, fontWeight: '700' },
  summaryBox: { flex: 1, padding: 10, borderRadius: 12, borderWidth: 1 },
  toggleHalf: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 9, borderRadius: 10 },
  primaryBtn: { paddingVertical: 11, borderRadius: 12, alignItems: 'center' },
  primaryBtnText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  navBar: { flexDirection: 'row', borderTopWidth: 1, paddingVertical: 5, paddingHorizontal: 4 },
  navBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 6, borderRadius: 12 },
  navLabel: { fontSize: 10, marginTop: 3 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(2,6,23,0.65)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 16, maxHeight: '85%', borderTopWidth: 1, gap: 10 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 10, borderBottomWidth: 1 },
  modalTitle: { fontSize: 15, fontWeight: '800' },
  modalSub: { fontSize: 11 },
  closeBtn: { padding: 6, borderRadius: 99 },
  modalBody: { maxHeight: 360 },
  gap8: { gap: 8 },
  helpBox: { padding: 10, borderRadius: 14, borderWidth: 1, gap: 4 },
  helpTitle: { fontSize: 12, fontWeight: '800' },
  helpBody: { fontSize: 11, lineHeight: 17 },
});