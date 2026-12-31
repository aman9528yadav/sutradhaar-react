import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  StyleSheet,
  Dimensions,
  Vibration,
  Animated,
  Platform,
  StatusBar,
  KeyboardAvoidingView,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Path } from 'react-native-svg';
import { useHistoryStore } from '../history/HistoryStore';
import { useRestoreHistoryItem } from '../history/restore';
import { styles } from './styles';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const CURRENCY_CACHE_KEY = 'sutradhaar_unit_currency_rates_v1';

// ============================================================================
// 2. SELF-CONTAINED SVG ICONS (react-native-svg)
// ============================================================================

const ICON_PATHS = {
  arrowLeft: ['M19 12H5', 'M12 19l-7-7 7-7'],
  swap: ['M7 16V4m0 0L3 8m4-4l4 4', 'M17 8v12m0 0l4-4m-4 4l-4-4'],
  upDown: ['M7 3v18M7 3L3 7m4-4l4 4', 'M17 21V3m0 18l4-4m-4 4l-4-4'],
  star: [
    'M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z',
  ],
  sliders: [
    'M4 21v-7',
    'M4 10V3',
    'M12 21v-9',
    'M12 8V3',
    'M20 21v-5',
    'M20 12V3',
    'M1 14h6',
    'M9 8h6',
    'M17 16h6',
  ],
  chevronDown: ['M6 9l6 6 6-6'],
  copy: [
    'M8 4H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-2',
    'M16 4h2a2 2 0 012 2v6a2 2 0 01-2 2h-6a2 2 0 01-2-2V6a2 2 0 012-2h4z',
  ],
  check: ['M20 6L9 17l-5-5'],
  info: [
    'M12 16v-4',
    'M12 8h.01',
    'M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z',
  ],
  grid: ['M3 3h7v7H3z', 'M14 3h7v7h-7z', 'M14 14h7v7h-7z', 'M3 14h7v7H3z'],
  history: [
    'M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8',
    'M3 3v5h5',
    'M12 7v5l4 2',
  ],
  eye: [
    'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z',
    'M12 9a3 3 0 100 6 3 3 0 000-6z',
  ],
  calculator: [
    'M4 2h16a2 2 0 012 2v16a2 2 0 01-2 2H4a2 2 0 01-2-2V4a2 2 0 012-2z',
    'M8 6h8v4H8z',
    'M8 14h.01',
    'M12 14h.01',
    'M16 14h.01',
    'M8 18h.01',
    'M12 18h.01',
    'M16 18h.01',
  ],
  table: ['M3 3h18v18H3z', 'M3 9h18', 'M3 15h18', 'M9 3v18', 'M15 3v18'],
  ruler: [
    'M21.3 15.3a2.4 2.4 0 010 3.4l-2.6 2.6a2.4 2.4 0 01-3.4 0L2.7 8.7a2.41 2.41 0 010-3.4l2.6-2.6a2.41 2.41 0 013.4 0Z',
    'M14.5 12.5l2-2',
    'M11.5 9.5l2-2',
    'M8.5 6.5l2-2',
    'M17.5 15.5l2-2',
  ],
  scale: ['M12 3v18', 'M5 7h14', 'M3 14l3-7 3 7H3z', 'M15 14l3-7 3 7h-6z'],
  thermometer: ['M14 14.76V3.5a2.5 2.5 0 00-5 0v11.26a4.5 4.5 0 105 0z'],
  clock: ['M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z', 'M12 6v6l4 2'],
  utensils: [
    'M3 2v7c0 1.1.9 2 2 2h4a2 2 0 002-2V2',
    'M7 2v20',
    'M21 15V2v0a5 5 0 00-5 5v6c0 1.1.9 2 2 2h3zm0 0v7',
  ],
  fuel: [
    'M3 22h12',
    'M4 9h10',
    'M14 22V4a2 2 0 00-2-2H6a2 2 0 00-2 2v18',
    'M14 13h2a2 2 0 012 2v2a2 2 0 004 0V9.83a2 2 0 00-.59-1.42L18 5',
  ],
  activity: ['M22 12h-4l-3 9L9 3l-3 9H2'],
  hardDrive: [
    'M22 12H2',
    'M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z',
    'M6 16h.01',
    'M10 16h.01',
  ],
  gauge: ['M12 14l4-4', 'M3.34 19a10 10 0 1117.32 0'],
  coins: [
    'M8 9a6 3 0 1012 0 6 3 0 10-12 0',
    'M4 14v3a8 3 0 0016 0v-3',
    'M4 10v4a8 3 0 0016 0v-4',
  ],
  maximize: ['M15 3h6v6', 'M9 21H3v-6', 'M21 3l-7 7', 'M3 21l7-7'],
  search: ['M11 19a8 8 0 100-16 8 8 0 000 16z', 'M21 21l-4.35-4.35'],
  x: ['M18 6L6 18', 'M6 6l12 12'],
  rotateCcw: ['M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8', 'M3 3v5h5'],
  mapPin: [
    'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z',
    'M12 13a3 3 0 100-6 3 3 0 000 6z',
  ],
  layers: ['M12 2L2 7l10 5 10-5-10-5z', 'M2 17l10 5 10-5', 'M2 12l10 5 10-5'],
  plus: ['M12 5v14', 'M5 12h14'],
  paste: [
    'M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2',
    'M9 2h6a1 1 0 011 1v2a1 1 0 01-1 1H9a1 1 0 01-1-1V3a1 1 0 011-1z',
  ],
  edit: [
    'M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7',
    'M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z',
  ],
  trash: [
    'M3 6h18',
    'M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2',
  ],
  sun: [
    'M12 3v2',
    'M12 19v2',
    'M4.22 4.22l1.42 1.42',
    'M18.36 18.36l1.42 1.42',
    'M1 12h2',
    'M21 12h2',
    'M4.22 19.78l1.42-1.42',
    'M18.36 5.64l1.42-1.42',
    'M12 17a5 5 0 100-10 5 5 0 000 10z',
  ],
  moon: ['M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z'],
  wifi: [
    'M5 12.55a11 11 0 0114.08 0',
    'M1.42 9a16 16 0 0121.16 0',
    'M8.53 16.11a6 6 0 016.95 0',
    'M12 20h.01',
  ],
  refreshCw: [
    'M23 4v6h-6',
    'M1 20v-6h6',
    'M3.51 9a9 9 0 0114.85-3.36L23 10',
    'M1 14l4.64 4.36A9 9 0 0020.49 15',
  ],
  sparkles: [
    'M12 3l1.912 5.813a2 2 0 001.275 1.275L21 12l-5.813 1.912a2 2 0 00-1.275 1.275L12 21l-1.912-5.813a2 2 0 00-1.275-1.275L3 12l5.813-1.912a2 2 0 001.275-1.275L12 3z',
  ],
  gem: ['M6 3h12l4 6-10 13L2 9z', 'M11 3L8 9l4 13 4-13-3-6', 'M2 9h20'],
  hash: ['M4 9h16', 'M4 15h16', 'M10 3L8 21', 'M16 3l-2 18'],
  keyboard: [
    'M2 6a2 2 0 012-2h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6z',
    'M6 8h.01',
    'M10 8h.01',
    'M14 8h.01',
    'M18 8h.01',
    'M6 12h.01',
    'M10 12h.01',
    'M14 12h.01',
    'M18 12h.01',
    'M8 16h8',
  ],
  compass: [
    'M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z',
    'M16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z',
  ],
};

function SvgIcon({ name, size = 16, color = '#059669', filled = false }) {
  const paths = ICON_PATHS[name] || ICON_PATHS.info;
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? color : 'none'}
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths.map((d, idx) => (
        <Path key={idx} d={d} />
      ))}
    </Svg>
  );
}

// ============================================================================
// 3. COLOR PALETTES (EXACT HEX VALUES FOR LIGHT & DARK MODES)
// ============================================================================

import { THEME_PALETTES, getThemeColors } from './theme';
import { CATEGORIES, SYSTEMS, INDIAN_STATES, GOLD_KARATS, COOKING_INGREDIENTS, UNITS_DATA, CURRENCY_CODE_TO_ID, UNIT_ALIASES } from './unitsData';
import { triggerHaptic, formatSyncTime, parseMathExpressionWithStatus, evaluateMathExpression, convertValue, formatConvertedNumber, formatIndianWords, getCompoundOutput, getRealWorldScaleCue, parseNaturalLanguageConversion } from './converterMath';

/** @param {{ onBack?: () => void; isDark?: boolean }} [props] */
export default function App({ onBack, isDark } = {}) {
  const { addHistoryItem } = useHistoryStore();
  const { restoreItem, clearRestore } = useRestoreHistoryItem();

  // Theme State
  const [palette, setPalette] = useState('emerald');
  const darkTheme = Boolean(isDark);

  // Core Navigation
  const [system, setSystem] = useState('international');
  const [indianState, setIndianState] = useState('up');
  const [category, setCategory] = useState('length');
  const [mode, setMode] = useState('single'); // 'single' | 'bulk'
  const [compoundMode, setCompoundMode] = useState(false);
  const [showKeypadBar, setShowKeypadBar] = useState(false);
  const [ingredientId, setIngredientId] = useState('water');
  const [currencyBase, setCurrencyBase] = useState('inr');

  // Quick Parse
  const [quickQuery, setQuickQuery] = useState('');

  // Gold & Fuel Calculators
  const [showGoldCalculator, setShowGoldCalculator] = useState(false);
  const [goldKarat, setGoldKarat] = useState('22k');
  const [goldRate24kPer10g, setGoldRate24kPer10g] = useState('78500');
  const [tripDistanceKm, setTripDistanceKm] = useState('120');
  const [fuelPricePerLiter, setFuelPricePerLiter] = useState('96.5');

  // Swap animation
  const spinAnim = useRef(new Animated.Value(0)).current;
  const spinCountRef = useRef(0);

  // Unit & Value States
  const [fromUnitId, setFromUnitId] = useState('m');
  const [toUnitId, setToUnitId] = useState('km');
  const [activeSide, setActiveSide] = useState('from');
  const [rawInput, setRawInput] = useState('1');
  const [toRawInput, setToRawInput] = useState('0.001');
  const [compMajor, setCompMajor] = useState('5');
  const [compMinor, setCompMinor] = useState('9');
  const [bulkInput, setBulkInput] = useState('1\n10\n25.5\n100');

  // Drawers & Modals
  const [showFormula, setShowFormula] = useState(false);
  const [showAllConversions, setShowAllConversions] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [compareScale, setCompareScale] = useState('log');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [categorySheetOpen, setCategorySheetOpen] = useState(false);
  const [systemSheetOpen, setSystemSheetOpen] = useState(false);
  const [unitModalTarget, setUnitModalTarget] = useState(null);
  const [unitSearch, setUnitSearch] = useState('');

  // Formatting
  const [precision, setPrecision] = useState('auto');
  const [scientificMode, setScientificMode] = useState(false);
  const [numberLocale, setNumberLocale] = useState('en-IN');

  // Custom Units & Currency Rates
  const [customUnitsByCat, setCustomUnitsByCat] = useState({});
  const [customCurrencyRates, setCustomCurrencyRates] = useState({});
  const [liveCurrencyRates, setLiveCurrencyRates] = useState({});
  const [lastRateSync, setLastRateSync] = useState(null);
  const [rateProviderName, setRateProviderName] = useState('');
  const [isFetchingRates, setIsFetchingRates] = useState(false);
  const [extraTargetIds, setExtraTargetIds] = useState([]);

  // Custom Unit Form
  const [showCustomUnitModal, setShowCustomUnitModal] = useState(false);
  const [editingCustomUnitId, setEditingCustomUnitId] = useState(null);
  const [newUnitName, setNewUnitName] = useState('');
  const [newUnitSymbol, setNewUnitSymbol] = useState('');
  const [newUnitBaseId, setNewUnitBaseId] = useState('');
  const [newUnitRatio, setNewUnitRatio] = useState('');
  const [editingRateUnitId, setEditingRateUnitId] = useState(null);
  const [editingRateValue, setEditingRateValue] = useState('');

  // Recent, Favorites, History
  const [recentUnitIds, setRecentUnitIds] = useState(['m', 'km', 'ft', 'in', 'sqft', 'bigha']);
  const [favorites, setFavorites] = useState([
    { id: 'length:m:km', category: 'length', from: 'm', to: 'km', label: 'm → km' },
    { id: 'area:bigha:sqft', category: 'area', from: 'bigha', to: 'sqft', label: 'Bigha → sq ft' },
  ]);
  const [history, setHistory] = useState([]);

  // Toast
  const [toastMessage, setToastMessage] = useState(null);
  const toastTimerRef = useRef(null);

  const ui = useMemo(() => getThemeColors(palette, darkTheme), [palette, darkTheme]);

  const triggerToast = useCallback((msg) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 2200);
  }, []);

  useEffect(() => {
    if (!restoreItem) return;
    const st = (restoreItem.toolState ?? {}) && typeof restoreItem.toolState === 'object' ? restoreItem.toolState : {};
    const asString = (key, fallback) => (typeof st[key] === 'string' && st[key] ? st[key] : fallback);
    const matchedCategory = CATEGORIES.find(
      (c) => c.id === st.category || c.name === restoreItem.category || c.id === restoreItem.category
    );
    const nextCategory = matchedCategory ? matchedCategory.id : 'length';
    const fallbackUnits = UNITS_DATA[nextCategory] || [];
    setCategory(nextCategory);
    const fromFallback = fallbackUnits.find((u) => u.symbol === restoreItem.fromUnit)?.id || fallbackUnits[0]?.id || 'm';
    const toFallback = fallbackUnits.find((u) => u.symbol === restoreItem.toUnit)?.id || fallbackUnits[1]?.id || fallbackUnits[0]?.id || 'km';
    setFromUnitId(asString('fromUnitId', fromFallback));
    setToUnitId(asString('toUnitId', toFallback));
    setRawInput(asString('rawInput', restoreItem.fromValue || '1'));
    setToRawInput(asString('toRawInput', restoreItem.toValue || ''));
    setActiveSide(asString('activeSide', 'from'));
    setCompoundMode(st.compoundMode === true);
    setCompMajor(asString('compMajor', '5'));
    setCompMinor(asString('compMinor', '9'));
    if (typeof st.system === 'string' && SYSTEMS.some((s) => s.id === st.system)) setSystem(st.system);
    if (typeof st.indianState === 'string' && INDIAN_STATES.some((s) => s.id === st.indianState)) setIndianState(st.indianState);
    if (typeof st.currencyBase === 'string') setCurrencyBase(st.currencyBase);
    if (typeof st.palette === 'string' && THEME_PALETTES.some((p) => p.id === st.palette)) setPalette(st.palette);
    if (typeof st.precision === 'string') setPrecision(st.precision);
    if (typeof st.numberLocale === 'string') setNumberLocale(st.numberLocale);
    if (typeof st.scientificMode === 'boolean') setScientificMode(st.scientificMode);
    clearRestore();
    triggerToast('Loaded conversion from history');
  }, [restoreItem, clearRestore, triggerToast]);

  const copyToClipboard = (text, label = 'Copied to clipboard') => {
    triggerHaptic(10);
    Clipboard.setStringAsync(String(text)).catch(() => {});
    triggerToast(label);
  };

  // Live currency fetch
  const syncLiveCurrencyRates = useCallback(async ({ silent = false } = {}) => {
    setIsFetchingRates(true);
    const parseInrRatesMap = (ratesObj) => {
      if (!ratesObj || typeof ratesObj !== 'object') return null;
      const mapped = { inr: 1 };
      let count = 0;
      Object.entries(CURRENCY_CODE_TO_ID).forEach(([code, id]) => {
        if (code === 'INR') return;
        const perInr = Number(ratesObj[code]);
        if (Number.isFinite(perInr) && perInr > 0) {
          mapped[id] = Number((1 / perInr).toFixed(6));
          count += 1;
        }
      });
      return count >= 3 ? mapped : null;
    };

    try {
      const res = await fetch('https://open.er-api.com/v6/latest/INR');
      const data = await res.json();
      const parsed = parseInrRatesMap(data?.rates);
      if (parsed) {
        const syncedAt = Date.now();
        setLiveCurrencyRates(parsed);
        setLastRateSync(syncedAt);
        setRateProviderName('ExchangeRate-API');
        AsyncStorage.setItem(
          CURRENCY_CACHE_KEY,
          JSON.stringify({ rates: parsed, syncedAt, provider: 'ExchangeRate-API' })
        ).catch(() => {});
        if (!silent) triggerToast('Synced live rates via ExchangeRate-API');
      }
    } catch {
      if (!silent) triggerToast('Using offline cached rates');
    } finally {
      setIsFetchingRates(false);
    }
  }, [triggerToast]);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(CURRENCY_CACHE_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        const cached = JSON.parse(raw);
        if (cached?.rates && typeof cached.rates === 'object') {
          setLiveCurrencyRates(cached.rates);
          if (cached.syncedAt) setLastRateSync(cached.syncedAt);
          if (cached.provider) setRateProviderName(cached.provider);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (category === 'currency' && !lastRateSync) {
      syncLiveCurrencyRates({ silent: true });
    }
  }, [category, lastRateSync, syncLiveCurrencyRates]);

  const activeIngredient = useMemo(
    () => COOKING_INGREDIENTS.find((i) => i.id === ingredientId) || COOKING_INGREDIENTS[0],
    [ingredientId]
  );

  const allCategoryUnits = useMemo(() => {
    const baseList = UNITS_DATA[category] || UNITS_DATA.length;
    const customList = customUnitsByCat[category] || [];
    const combined = [...baseList, ...customList];

    if (category === 'currency') {
      const overrides = combined.map((u) => {
        if (customCurrencyRates[u.id] > 0) return { ...u, factor: customCurrencyRates[u.id] };
        if (liveCurrencyRates[u.id] > 0) return { ...u, factor: liveCurrencyRates[u.id] };
        return u;
      });
      const baseUnitObj = overrides.find((u) => u.id === currencyBase);
      if (baseUnitObj && baseUnitObj.id !== 'inr') {
        const baseInInr = baseUnitObj.factor || 1;
        return overrides.map((u) => ({ ...u, factor: (u.factor || 1) / baseInInr }));
      }
      return overrides;
    }

    if (category !== 'area') return combined;
    const st = INDIAN_STATES.find((s) => s.id === indianState) || INDIAN_STATES[0];
    return combined.map((u) => {
      if (u.id === 'bigha') return { ...u, name: `Bigha (${st.id.toUpperCase()})`, factor: st.bighaSqm };
      if (u.id === 'biswa') return { ...u, name: `Biswa (${st.id.toUpperCase()})`, factor: st.biswaSqm };
      if (u.id === 'katha') return { ...u, name: `Katha (${st.id.toUpperCase()})`, factor: st.kathaSqm };
      if (u.id === 'marla') return { ...u, name: `Marla (${st.id.toUpperCase()})`, factor: st.marlaSqm };
      if (u.id === 'kanal') return { ...u, name: `Kanal (${st.id.toUpperCase()})`, factor: st.kanalSqm };
      if (u.id === 'ground') return { ...u, name: `Ground (${st.id.toUpperCase()})`, factor: st.groundSqm };
      if (u.id === 'ankanam') return { ...u, name: `Ankanam (${st.id.toUpperCase()})`, factor: st.ankanamSqm };
      if (u.id === 'lecha') return { ...u, name: `Lecha (${st.id.toUpperCase()})`, factor: st.lechaSqm };
      return u;
    });
  }, [category, indianState, customUnitsByCat, customCurrencyRates, liveCurrencyRates, currencyBase]);

  const fromUnit = useMemo(() => allCategoryUnits.find((u) => u.id === fromUnitId) || allCategoryUnits[0], [allCategoryUnits, fromUnitId]);
  const toUnit = useMemo(() => allCategoryUnits.find((u) => u.id === toUnitId) || allCategoryUnits[1] || allCategoryUnits[0], [allCategoryUnits, toUnitId]);
  const ActiveCategoryObj = useMemo(() => CATEGORIES.find((c) => c.id === category) || CATEGORIES[0], [category]);
  const ActiveSystemObj = useMemo(() => SYSTEMS.find((s) => s.id === system) || SYSTEMS[0], [system]);
  const supportsCompound = category === 'length' || category === 'weight' || category === 'time';

  const handleSystemChange = (newSys) => {
    setSystem(newSys);
    setSystemSheetOpen(false);
    setActiveSide('from');
    if (newSys === 'indian') {
      setNumberLocale('en-IN');
      setScientificMode(false);
    } else if (newSys === 'scientific') {
      setNumberLocale('en-US');
      setScientificMode(true);
    } else {
      setNumberLocale('en-US');
      setScientificMode(false);
    }
    const validUnits = allCategoryUnits.filter((u) => u.systems?.includes(newSys));
    if (validUnits.length >= 2) {
      if (!validUnits.some((u) => u.id === fromUnitId)) setFromUnitId(validUnits[0].id);
      if (!validUnits.some((u) => u.id === toUnitId)) setToUnitId(validUnits[1].id);
    }
  };

  const handleCategoryChange = (newCat) => {
    setCategory(newCat);
    setCategorySheetOpen(false);
    setActiveSide('from');
    setCompoundMode(false);
    setExtraTargetIds([]);
    const poolAll = [...(UNITS_DATA[newCat] || []), ...(customUnitsByCat[newCat] || [])];
    const sysPool = poolAll.filter((u) => u.systems?.includes(system));
    const pool = sysPool.length >= 2 ? sysPool : poolAll;
    if (pool[0]) setFromUnitId(pool[0].id);
    if (pool[1]) setToUnitId(pool[1].id);
    else if (pool[0]) setToUnitId(pool[0].id);
  };

  const { effectiveFromVal, numericResult, displayFromStr, displayToStr, mathStatus } = useMemo(() => {
    const density = activeIngredient?.densityGPerMl || 1.0;
    const safeFromFactor = fromUnit?.factor || 1;

    if (compoundMode && supportsCompound) {
      const maj = parseFloat(compMajor) || 0;
      const min = parseFloat(compMinor) || 0;
      let valInFrom = 0;
      if (category === 'length') valInFrom = (maj * 0.3048 + min * 0.0254) / safeFromFactor;
      else if (category === 'weight') valInFrom = (maj * 1000 + min) / safeFromFactor;
      else valInFrom = (maj * 3600 + min * 60) / safeFromFactor;
      const res = convertValue(valInFrom, fromUnit, toUnit, category, density);
      return {
        effectiveFromVal: valInFrom,
        numericResult: res,
        mathStatus: 'valid',
        displayFromStr: formatConvertedNumber(valInFrom, { precision: 'auto', scientific: false, locale: numberLocale }),
        displayToStr: formatConvertedNumber(res, { precision, scientific: scientificMode, locale: numberLocale }),
      };
    }

    if (activeSide === 'to') {
      const parsed = parseMathExpressionWithStatus(toRawInput);
      const revFrom = convertValue(parsed.value, toUnit, fromUnit, category, density);
      return {
        effectiveFromVal: revFrom,
        numericResult: parsed.value,
        mathStatus: parsed.status,
        displayFromStr: formatConvertedNumber(revFrom, { precision, scientific: scientificMode, locale: numberLocale }),
        displayToStr: toRawInput,
      };
    }

    const parsed = parseMathExpressionWithStatus(rawInput);
    const res = convertValue(parsed.value, fromUnit, toUnit, category, density);
    return {
      effectiveFromVal: parsed.value,
      numericResult: res,
      mathStatus: parsed.status,
      displayFromStr: rawInput,
      displayToStr: formatConvertedNumber(res, { precision, scientific: scientificMode, locale: numberLocale }),
    };
  }, [compoundMode, supportsCompound, compMajor, compMinor, category, fromUnit, toUnit, activeSide, rawInput, toRawInput, precision, scientificMode, numberLocale, activeIngredient]);

  const compoundBreakdown = useMemo(() => getCompoundOutput(effectiveFromVal, fromUnit, category), [effectiveFromVal, fromUnit, category]);
  const indianWordsText = useMemo(() => (numberLocale === 'en-IN' ? formatIndianWords(numericResult) : null), [numericResult, numberLocale]);
  const realWorldScaleCue = useMemo(() => getRealWorldScaleCue(effectiveFromVal, fromUnit, category), [effectiveFromVal, fromUnit, category]);

  const goldPurityStats = useMemo(() => {
    if (category !== 'weight' || !fromUnit) return null;
    const val = Number.isFinite(effectiveFromVal) && effectiveFromVal > 0 ? effectiveFromVal : 0;
    const grossGrams = val * (fromUnit.factor || 1);
    const karatObj = GOLD_KARATS.find((k) => k.id === goldKarat) || GOLD_KARATS[1];
    const fineGrams = grossGrams * karatObj.purity;
    return { karatObj, grossGrams, fineGrams, fineTolas: fineGrams / 11.6638038, estimatedInr: fineGrams * ((parseFloat(goldRate24kPer10g) || 0) / 10) };
  }, [category, fromUnit, effectiveFromVal, goldKarat, goldRate24kPer10g]);

  const fuelTripStats = useMemo(() => {
    if (category !== 'fuel' || !fromUnit) return null;
    const kmlUnit = allCategoryUnits.find((u) => u.id === 'kml') || { id: 'kml', symbol: 'km/L' };
    const kmlVal = convertValue(effectiveFromVal, fromUnit, kmlUnit, 'fuel');
    const dist = parseFloat(tripDistanceKm) || 0;
    const price = parseFloat(fuelPricePerLiter) || 0;
    if (!Number.isFinite(kmlVal) || kmlVal <= 0 || dist <= 0) return { kmlVal: 0, litersNeeded: 0, totalCost: 0 };
    const litersNeeded = dist / kmlVal;
    return { kmlVal, litersNeeded, totalCost: litersNeeded * price };
  }, [category, fromUnit, allCategoryUnits, effectiveFromVal, tripDistanceKm, fuelPricePerLiter]);

  const currencyCrossRateText = useMemo(() => {
    if (category !== 'currency' || !fromUnit || !toUnit || fromUnit.id === toUnit.id) return null;
    const forward = (fromUnit.factor || 1) / (toUnit.factor || 1);
    if (!Number.isFinite(forward)) return null;
    return `1 ${fromUnit.symbol} = ${Number(forward.toPrecision(5))} ${toUnit.symbol}  •  1 ${toUnit.symbol} = ${Number((1 / forward).toPrecision(5))} ${fromUnit.symbol}`;
  }, [category, fromUnit, toUnit]);

  const formulaText = useMemo(() => {
    if (!fromUnit || !toUnit) return '';
    if (fromUnit.id === toUnit.id) return 'Same unit — multiply by 1';
    if (category === 'temperature') {
      if (fromUnit.id === 'c' && toUnit.id === 'f') return '(°C × 9/5) + 32';
      if (fromUnit.id === 'f' && toUnit.id === 'c') return '(°F − 32) × 5/9';
      if (fromUnit.id === 'c' && toUnit.id === 'k') return '°C + 273.15';
      if (fromUnit.id === 'k' && toUnit.id === 'c') return 'K − 273.15';
      if (fromUnit.id === 'f' && toUnit.id === 'k') return '(°F − 32) × 5/9 + 273.15';
      if (fromUnit.id === 'k' && toUnit.id === 'f') return '(K − 273.15) × 9/5 + 32';
    }
    if (category === 'fuel' && ((fromUnit.id === 'kml' && toUnit.id === 'l100km') || (fromUnit.id === 'l100km' && toUnit.id === 'kml'))) {
      return '100 ÷ input value';
    }
    const ratio = (fromUnit.factor || 1) / (toUnit.factor || 1);
    if (ratio >= 1) return `Multiply by ${Number(ratio.toPrecision(8))}`;
    return `Multiply by ${Number(ratio.toPrecision(8))} (or ÷ ${Number((1 / ratio).toPrecision(8))})`;
  }, [fromUnit, toUnit, category]);

  const allConversionsList = useMemo(() => {
    const val = Number.isFinite(effectiveFromVal) ? effectiveFromVal : 0;
    const density = activeIngredient?.densityGPerMl || 1.0;
    return allCategoryUnits.map((u) => {
      const converted = convertValue(val, fromUnit, u, category, density);
      return {
        unit: u,
        numeric: converted,
        formatted: formatConvertedNumber(converted, { precision, scientific: scientificMode, locale: numberLocale }),
      };
    });
  }, [allCategoryUnits, effectiveFromVal, fromUnit, category, precision, scientificMode, numberLocale, activeIngredient]);

  const bulkResults = useMemo(() => {
    const density = activeIngredient?.densityGPerMl || 1.0;
    const tokens = String(bulkInput || '').split(/[\n,;]+/).map((t) => t.trim()).filter(Boolean);
    return tokens.map((token) => {
      const num = evaluateMathExpression(token);
      const out = convertValue(num, fromUnit, toUnit, category, density);
      return { rawToken: token, formatted: formatConvertedNumber(out, { precision, scientific: scientificMode, locale: numberLocale }) };
    });
  }, [bulkInput, fromUnit, toUnit, category, precision, scientificMode, numberLocale, activeIngredient]);

  const handleQuickParseSubmit = (queryOverride) => {
    const q = typeof queryOverride === 'string' ? queryOverride : quickQuery;
    const parsed = parseNaturalLanguageConversion(q, customUnitsByCat);
    if (!parsed) {
      triggerToast('Try e.g. "5ft 10in to cm" or "250 usd in inr"');
      return;
    }
    triggerHaptic(12);
    setCategory(parsed.category);
    setFromUnitId(parsed.fromUnitId);
    setToUnitId(parsed.toUnitId);
    setActiveSide('from');
    if (parsed.compound) {
      setCompoundMode(true);
      setCompMajor(parsed.compound.major);
      setCompMinor(parsed.compound.minor);
    } else {
      setCompoundMode(false);
      setRawInput(parsed.rawInput);
    }
    setQuickQuery('');
    triggerToast(`Parsed: ${q.trim()}`);
  };

  const handleSwapUnits = () => {
    if (!fromUnit || !toUnit) return;
    triggerHaptic(12);
    spinCountRef.current += 1;
    Animated.spring(spinAnim, {
      toValue: spinCountRef.current,
      useNativeDriver: true,
    }).start();
    setFromUnitId(toUnit.id);
    setToUnitId(fromUnit.id);
    setActiveSide('from');
    setCompoundMode(false);
    if (Number.isFinite(numericResult)) {
      setRawInput(String(Number(numericResult.toPrecision(10))));
    }
  };

  const spinInterpolate = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const pairKey = `${category}:${fromUnit?.id}:${toUnit?.id}`;
  const isCurrentPinned = favorites.some((f) => f.id === pairKey);

  const togglePinCurrentPair = () => {
    if (!fromUnit || !toUnit) return;
    if (isCurrentPinned) {
      setFavorites((prev) => prev.filter((f) => f.id !== pairKey));
      triggerToast('Removed from pinned pairs');
    } else {
      setFavorites((prev) => [
        { id: pairKey, category, from: fromUnit.id, to: toUnit.id, label: `${fromUnit.symbol} → ${toUnit.symbol}` },
        ...prev.slice(0, 7),
      ]);
      triggerToast(`Pinned ${fromUnit.symbol} → ${toUnit.symbol}`);
    }
  };

  const handleSaveToHistory = () => {
    if (!Number.isFinite(effectiveFromVal) || !fromUnit || !toUnit) {
      triggerToast('Enter a valid number first');
      return;
    }
    const cleanFrom = formatConvertedNumber(effectiveFromVal, { precision: 'auto', scientific: false, locale: numberLocale });
    const entryKey = `${category}:${fromUnit.id}:${toUnit.id}:${cleanFrom}`;
    setHistory((prev) => [
      { key: entryKey, fromVal: cleanFrom, fromSymbol: fromUnit.symbol, toVal: displayToStr, toName: toUnit.name, toSymbol: toUnit.symbol, category, fromId: fromUnit.id, toId: toUnit.id },
      ...prev.filter((item) => item.key !== entryKey),
    ].slice(0, 10));
    addHistoryItem({
      type: 'converter',
      category: ActiveCategoryObj.name,
      fromValue: cleanFrom,
      toValue: displayToStr,
      fromUnit: fromUnit.symbol,
      toUnit: toUnit.symbol,
      rateInfo: formulaText,
      label: `${cleanFrom} ${fromUnit.symbol} = ${displayToStr} ${toUnit.symbol}`,
      toolState: {
        category,
        fromUnitId: fromUnit.id,
        toUnitId: toUnit.id,
        rawInput,
        toRawInput,
        activeSide,
        compoundMode,
        compMajor,
        compMinor,
        system,
        indianState,
        currencyBase,
        palette,
        precision,
        numberLocale,
        scientificMode,
      },
    });
    triggerToast('Saved to recent history');
  };

  const handleKeypadInsert = (token) => {
    triggerHaptic(8);
    setCompoundMode(false);
    setActiveSide('from');
    if (token === 'C') return setRawInput('');
    if (token === '⌫') return setRawInput((prev) => prev.slice(0, -1));
    const opMap = { '×': '*', '÷': '/' };
    setRawInput((prev) => `${prev}${opMap[token] || token}`);
  };

  const handleSaveCustomUnit = () => {
    const ratioNum = parseFloat(newUnitRatio);
    if (!newUnitName.trim() || !newUnitSymbol.trim() || !Number.isFinite(ratioNum) || ratioNum <= 0) {
      triggerToast('Enter valid name, symbol, and positive value');
      return;
    }
    const baseUnit = allCategoryUnits.find((u) => u.id === newUnitBaseId) || allCategoryUnits[0];
    const computedFactor = (baseUnit?.factor || 1) * ratioNum;

    if (editingCustomUnitId) {
      setCustomUnitsByCat((prev) => ({
        ...prev,
        [category]: (prev[category] || []).map((u) =>
          u.id === editingCustomUnitId ? { ...u, name: newUnitName.trim(), symbol: newUnitSymbol.trim(), factor: computedFactor } : u
        ),
      }));
      triggerToast(`Updated ${newUnitName.trim()}`);
    } else {
      const newId = `custom_${Date.now()}`;
      const newUnitObj = {
        id: newId, name: newUnitName.trim(), symbol: newUnitSymbol.trim(), factor: computedFactor,
        systems: ['international', 'indian', 'scientific'], isCustom: true,
      };
      setCustomUnitsByCat((prev) => ({ ...prev, [category]: [...(prev[category] || []), newUnitObj] }));
      if (unitModalTarget === 'from') setFromUnitId(newId);
      else if (unitModalTarget === 'extra') setExtraTargetIds((prev) => [...prev, newId].slice(0, 2));
      else setToUnitId(newId);
      triggerToast(`Created ${newUnitObj.name}`);
    }
    setShowCustomUnitModal(false);
    setEditingCustomUnitId(null);
    setUnitModalTarget(null);
  };

  const filteredModalUnits = useMemo(() => {
    const q = unitSearch.trim().toLowerCase();
    if (!q) return allCategoryUnits;
    return allCategoryUnits.filter((u) => u.name.toLowerCase().includes(q) || u.symbol.toLowerCase().includes(q));
  }, [allCategoryUnits, unitSearch]);

  const selectUnitFromModal = (u) => {
    if (unitModalTarget === 'from') setFromUnitId(u.id);
    else if (unitModalTarget === 'extra') {
      if (!extraTargetIds.includes(u.id) && u.id !== toUnit?.id) setExtraTargetIds((prev) => [...prev, u.id].slice(0, 2));
    } else setToUnitId(u.id);
    setRecentUnitIds((prev) => [u.id, ...prev.filter((id) => id !== u.id)].slice(0, 8));
    setUnitModalTarget(null);
  };

  const compareSortedItems = useMemo(() => {
    return allConversionsList
      .filter((it) => it.unit.id !== fromUnit?.id && Number.isFinite(it.numeric))
      .sort((a, b) => Math.abs(a.numeric) - Math.abs(b.numeric));
  }, [allConversionsList, fromUnit]);

  const majorTag = category === 'length' ? 'ft' : category === 'weight' ? 'kg' : 'hr';
  const minorTag = category === 'length' ? 'in' : category === 'weight' ? 'g' : 'min';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: ui.pageBg }]}>
      <StatusBar barStyle={darkTheme ? 'light-content' : 'dark-content'} backgroundColor={ui.pageBg} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {/* 1. HEADER */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => {
                if (onBack) onBack();
                else triggerToast('Returning to Sutradhaar Hub');
              }}
              style={[styles.hubBtn, { backgroundColor: ui.pillIdleBg, borderColor: ui.pillIdleBorder }]}
            >
              <SvgIcon name="arrowLeft" size={14} color={ui.mutedText} />
              <Text style={[styles.hubBtnText, { color: ui.pillIdleText }]}>Hub</Text>
            </TouchableOpacity>

            <View style={styles.headerTitleWrap}>
              <View style={[styles.headerBadge, { backgroundColor: ui.accentSoftBg, borderColor: ui.accentSoftBorder }]}>
                <SvgIcon name="swap" size={14} color={ui.accentSoftText} />
              </View>
              <Text style={[styles.headerTitle, { color: ui.headingText }]}>Converter</Text>
            </View>

            <View style={styles.headerActions}>
              <TouchableOpacity onPress={() => setShowThemeModal(true)} style={styles.iconBtn}>
                <View style={[styles.swatchDot, { backgroundColor: (THEME_PALETTES.find((p) => p.id === palette) || THEME_PALETTES[0]).swatch }]} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowSettingsModal(true)} style={styles.iconBtn}>
                <SvgIcon name="sliders" size={17} color={ui.faintText} />
              </TouchableOpacity>
            </View>
          </View>

          {/* 1B. QUICK PARSE BAR */}
          <View style={[styles.quickParseWrap, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
            <SvgIcon name="sparkles" size={14} color={ui.accentText} />
            <TextInput
              value={quickQuery}
              onChangeText={setQuickQuery}
              onSubmitEditing={() => handleQuickParseSubmit()}
              placeholder='Quick parse: "5ft 10in to cm"'
              placeholderTextColor={ui.faintText}
              style={[styles.quickParseInput, { color: ui.headingText }]}
              returnKeyType="go"
            />
            {quickQuery ? (
              <TouchableOpacity onPress={() => handleQuickParseSubmit()} style={[styles.goBtn, { backgroundColor: ui.accentSolidBg }]}>
                <Text style={styles.goBtnText}>Go</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={() => handleQuickParseSubmit('100 usd in inr')} style={[styles.exChip, { backgroundColor: ui.softBg }]}>
                <Text style={[styles.exChipText, { color: ui.mutedText }]}>100 usd→inr</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* 1C. PINNED PAIRS */}
          {favorites.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pinnedScroll} contentContainerStyle={styles.pinnedContent}>
              <Text style={[styles.pinnedLabel, { color: ui.faintText }]}>PINNED:</Text>
              {favorites.map((fav) => {
                const isAct = fav.category === category && fav.from === fromUnitId && fav.to === toUnitId;
                return (
                  <View
                    key={fav.id}
                    style={[
                      styles.favChip,
                      isAct
                        ? { backgroundColor: ui.accentSolidBg, borderColor: ui.accentSolidBg }
                        : { backgroundColor: ui.pillIdleBg, borderColor: ui.pillIdleBorder },
                    ]}
                  >
                    <TouchableOpacity
                      style={styles.rowCenter}
                      onPress={() => {
                        setCategory(fav.category);
                        setFromUnitId(fav.from);
                        setToUnitId(fav.to);
                        setActiveSide('from');
                      }}
                    >
                      <SvgIcon name="star" size={10} color={isAct ? '#FFF' : ui.accentText} filled />
                      <Text style={[styles.favChipText, { color: isAct ? '#FFF' : ui.pillIdleText }]}>{fav.label}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        setFavorites((prev) => prev.filter((item) => item.id !== fav.id));
                        triggerToast(`Unpinned ${fav.label}`);
                      }}
                      style={{ marginLeft: 4 }}
                    >
                      <SvgIcon name="x" size={10} color={isAct ? '#FFF' : ui.faintText} />
                    </TouchableOpacity>
                  </View>
                );
              })}
            </ScrollView>
          )}

          {/* 2. SYSTEM & CATEGORY */}
          <View style={styles.rowGap}>
            <TouchableOpacity
              onPress={() => setSystemSheetOpen(true)}
              style={[styles.selectorBtn, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}
            >
              <Text numberOfLines={1} style={[styles.selectorBtnText, { color: ui.bodyText }]}>{ActiveSystemObj.name}</Text>
              <SvgIcon name="chevronDown" size={16} color={ui.faintText} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setCategorySheetOpen(true)}
              style={[styles.selectorBtn, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}
            >
              <View style={[styles.rowCenter, { flex: 1 }]}>
                <View style={[styles.catMiniIcon, { backgroundColor: ui.accentSoftBg }]}>
                  <SvgIcon name={ActiveCategoryObj.icon} size={13} color={ui.accentSoftText} />
                </View>
                <Text numberOfLines={1} style={[styles.selectorBtnText, { color: ui.bodyText, flex: 1 }]}>{ActiveCategoryObj.name}</Text>
              </View>
              <SvgIcon name="chevronDown" size={16} color={ui.faintText} />
            </TouchableOpacity>
          </View>

          {/* 2B. INDIAN STATE SELECTOR */}
          {system === 'indian' && category === 'area' && (
            <View style={[styles.subCard, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}>
              <View style={[styles.rowCenter, { marginBottom: 6 }]}>
                <SvgIcon name="mapPin" size={14} color="#D97706" />
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#92400E', marginLeft: 4 }}>State Land Standard:</Text>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {INDIAN_STATES.map((st) => (
                  <TouchableOpacity
                    key={st.id}
                    onPress={() => setIndianState(st.id)}
                    style={[
                      styles.smallPill,
                      { backgroundColor: indianState === st.id ? ui.accentSolidBg : '#FFFFFF' },
                    ]}
                  >
                    <Text style={{ fontSize: 10.5, fontWeight: '700', color: indianState === st.id ? '#FFF' : '#92400E' }}>
                      {st.id.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* 2C. COOKING INGREDIENT */}
          {category === 'cooking' && (
            <View style={[styles.subCard, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
              <View style={styles.spaceBetween}>
                <Text style={[styles.subCardTitle, { color: ui.headingText }]}>Ingredient Density</Text>
                <Text style={{ fontSize: 10.5, fontWeight: '600', color: ui.accentText }}>{activeIngredient.note}</Text>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6 }}>
                {COOKING_INGREDIENTS.map((ing) => (
                  <TouchableOpacity
                    key={ing.id}
                    onPress={() => setIngredientId(ing.id)}
                    style={[styles.smallPill, { backgroundColor: ingredientId === ing.id ? ui.accentSolidBg : ui.softBg }]}
                  >
                    <Text style={{ fontSize: 10.5, fontWeight: '700', color: ingredientId === ing.id ? '#FFF' : ui.mutedText }}>
                      {ing.name.split('/')[0].trim()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* 2D. CURRENCY LIVE SYNC */}
          {category === 'currency' && (
            <View style={[styles.subCard, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
              <View style={styles.spaceBetween}>
                <View style={styles.rowCenter}>
                  <View style={[styles.badge, { backgroundColor: ui.accentSoftBg }]}>
                    <SvgIcon name="wifi" size={11} color={ui.accentSoftText} />
                    <Text style={{ fontSize: 10, fontWeight: '700', color: ui.accentSoftText, marginLeft: 4 }}>
                      {lastRateSync ? 'Live Online' : 'Offline Cached'}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 10.5, color: ui.faintText, marginLeft: 6 }}>
                    {lastRateSync ? formatSyncTime(lastRateSync) : 'Built-in rates'}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => syncLiveCurrencyRates({ silent: false })}
                  style={[styles.smallPill, { backgroundColor: ui.softBg, flexDirection: 'row', alignItems: 'center' }]}
                >
                  <SvgIcon name="refreshCw" size={11} color={ui.bodyText} />
                  <Text style={{ fontSize: 10.5, fontWeight: '700', color: ui.bodyText, marginLeft: 4 }}>
                    {isFetchingRates ? 'Syncing...' : 'Refresh'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* 2E. GOLD KARAT CALCULATOR */}
          {category === 'weight' && (
            <View style={[styles.subCard, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
              <View style={styles.spaceBetween}>
                <View style={styles.rowCenter}>
                  <SvgIcon name="gem" size={14} color="#F59E0B" />
                  <Text style={[styles.subCardTitle, { color: ui.headingText, marginLeft: 6 }]}>Gold Karat Purity</Text>
                </View>
                <TouchableOpacity
                  onPress={() => setShowGoldCalculator((p) => !p)}
                  style={[styles.smallPill, { backgroundColor: showGoldCalculator ? ui.accentSolidBg : ui.softBg }]}
                >
                  <Text style={{ fontSize: 10.5, fontWeight: '700', color: showGoldCalculator ? '#FFF' : ui.mutedText }}>
                    {showGoldCalculator ? 'Hide' : '24K / 22K / 18K'}
                  </Text>
                </TouchableOpacity>
              </View>
              {showGoldCalculator && goldPurityStats && (
                <View style={{ marginTop: 8 }}>
                  <View style={styles.rowGap}>
                    {GOLD_KARATS.map((k) => (
                      <TouchableOpacity
                        key={k.id}
                        onPress={() => setGoldKarat(k.id)}
                        style={[styles.karatBtn, { backgroundColor: goldKarat === k.id ? ui.accentSolidBg : ui.softBg }]}
                      >
                        <Text style={{ fontSize: 10.5, fontWeight: '700', color: goldKarat === k.id ? '#FFF' : ui.mutedText }}>{k.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <View style={[styles.goldBox, { backgroundColor: ui.softBg, borderColor: ui.softBorder }]}>
                    <View>
                      <Text style={{ fontSize: 10, color: ui.faintText }}>Pure 24K ({goldPurityStats.karatObj.note})</Text>
                      <Text style={{ fontSize: 12, fontWeight: '800', color: ui.headingText }}>
                        {goldPurityStats.fineGrams.toFixed(3)} g · {goldPurityStats.fineTolas.toFixed(3)} tola
                      </Text>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: ui.accentText }}>
                        Est. ₹{Math.round(goldPurityStats.estimatedInr).toLocaleString('en-IN')}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ fontSize: 9.5, color: ui.faintText }}>24K (₹/10g)</Text>
                      <TextInput
                        value={goldRate24kPer10g}
                        onChangeText={setGoldRate24kPer10g}
                        keyboardType="numeric"
                        style={[styles.miniInput, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.headingText }]}
                      />
                    </View>
                  </View>
                </View>
              )}
            </View>
          )}

          {/* 2F. FUEL TRIP ESTIMATOR */}
          {category === 'fuel' && fuelTripStats && (
            <View style={[styles.subCard, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
              <View style={styles.spaceBetween}>
                <Text style={[styles.subCardTitle, { color: ui.headingText }]}>Trip Fuel & Cost Estimator</Text>
                <Text style={{ fontSize: 10.5, fontWeight: '700', color: ui.accentText }}>
                  @ {fuelTripStats.kmlVal > 0 ? `${fuelTripStats.kmlVal.toFixed(2)} km/L` : '—'}
                </Text>
              </View>
              <View style={[styles.rowGap, { marginTop: 8 }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 9.5, color: ui.faintText, marginBottom: 2 }}>Distance (km)</Text>
                  <TextInput value={tripDistanceKm} onChangeText={setTripDistanceKm} keyboardType="numeric" style={[styles.miniInput, { width: '100%', backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.headingText }]} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 9.5, color: ui.faintText, marginBottom: 2 }}>Fuel (₹/L)</Text>
                  <TextInput value={fuelPricePerLiter} onChangeText={setFuelPricePerLiter} keyboardType="numeric" style={[styles.miniInput, { width: '100%', backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.headingText }]} />
                </View>
                <View style={{ flex: 1, backgroundColor: ui.softBg, borderRadius: 10, padding: 6, alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: 10, color: ui.mutedText }}>{fuelTripStats.litersNeeded.toFixed(2)} L</Text>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: ui.accentText }}>₹{Math.round(fuelTripStats.totalCost).toLocaleString('en-IN')}</Text>
                </View>
              </View>
            </View>
          )}

          {/* 3. SINGLE / BULK TOGGLE */}
          <View style={[styles.segmented, { backgroundColor: ui.softBg, borderColor: ui.softBorder }]}>
            <TouchableOpacity onPress={() => setMode('single')} style={[styles.segBtn, mode === 'single' && { backgroundColor: ui.cardBg }]}>
              <SvgIcon name="calculator" size={14} color={mode === 'single' ? ui.headingText : ui.mutedText} />
              <Text style={[styles.segText, { color: mode === 'single' ? ui.headingText : ui.mutedText }]}>Single</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setMode('bulk')} style={[styles.segBtn, mode === 'bulk' && { backgroundColor: ui.cardBg }]}>
              <SvgIcon name="table" size={14} color={mode === 'bulk' ? ui.headingText : ui.mutedText} />
              <Text style={[styles.segText, { color: mode === 'bulk' ? ui.headingText : ui.mutedText }]}>Bulk</Text>
            </TouchableOpacity>
          </View>

          {/* 4. MAIN CONVERTER CARDS */}
          {mode === 'single' ? (
            <View>
              {/* FROM CARD */}
              <View style={[styles.mainCard, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
                <View style={styles.spaceBetween}>
                  <Text style={[styles.cardLabel, { color: ui.faintText }]}>FROM</Text>
                  <View style={styles.rowCenter}>
                    {supportsCompound && (
                      <TouchableOpacity
                        onPress={() => { setCompoundMode((p) => !p); setActiveSide('from'); }}
                        style={[styles.badge, { backgroundColor: compoundMode ? ui.accentSolidBg : ui.softBg, marginRight: 6 }]}
                      >
                        <SvgIcon name="layers" size={11} color={compoundMode ? '#FFF' : ui.mutedText} />
                        <Text style={{ fontSize: 10.5, fontWeight: '700', color: compoundMode ? '#FFF' : ui.mutedText, marginLeft: 4 }}>
                          {majorTag} + {minorTag}
                        </Text>
                      </TouchableOpacity>
                    )}
                    <View style={[styles.badge, { backgroundColor: ui.accentSoftBg }]}>
                      <SvgIcon name="info" size={11} color={ui.accentSoftText} />
                      <Text style={{ fontSize: 10.5, fontWeight: '700', color: ui.accentSoftText, marginLeft: 4 }}>Standard</Text>
                    </View>
                  </View>
                </View>

                {compoundMode && supportsCompound ? (
                  <View style={[styles.rowGap, { marginVertical: 8 }]}>
                    <View style={[styles.compBox, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder }]}>
                      <TextInput value={compMajor} onChangeText={setCompMajor} keyboardType="numeric" style={[styles.compInput, { color: ui.headingText }]} />
                      <Text style={{ color: ui.faintText, fontWeight: '700' }}>{majorTag}</Text>
                    </View>
                    <View style={[styles.compBox, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder }]}>
                      <TextInput value={compMinor} onChangeText={setCompMinor} keyboardType="numeric" style={[styles.compInput, { color: ui.headingText }]} />
                      <Text style={{ color: ui.faintText, fontWeight: '700' }}>{minorTag}</Text>
                    </View>
                  </View>
                ) : (
                  <View style={styles.inputRow}>
                    <TextInput
                      value={displayFromStr}
                      onFocus={() => {
                        if (activeSide === 'to') {
                          setRawInput(Number.isFinite(effectiveFromVal) ? String(Number(effectiveFromVal.toPrecision(10))) : '');
                          setActiveSide('from');
                        }
                      }}
                      onChangeText={(t) => { setActiveSide('from'); setRawInput(t); }}
                      placeholder="Enter value or math"
                      placeholderTextColor={ui.faintText}
                      style={[styles.bigInput, { color: ui.headingText }]}
                    />
                    {displayFromStr ? (
                      <TouchableOpacity onPress={() => { setActiveSide('from'); setRawInput(''); }} style={{ padding: 6 }}>
                        <SvgIcon name="x" size={16} color={ui.faintText} />
                      </TouchableOpacity>
                    ) : null}
                  </View>
                )}

                {(mathStatus === 'incomplete' || mathStatus === 'invalid') && (
                  <Text style={{ fontSize: 11, fontWeight: '600', color: '#D97706', marginBottom: 6 }}>
                    {mathStatus === 'incomplete' ? 'Incomplete math expression' : 'Invalid characters in expression'}
                  </Text>
                )}

                {/* Preset Chips */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 8 }}>
                  {['1', '10', '50', '100', '1000', '×2', '+10'].map((chip) => (
                    <TouchableOpacity
                      key={chip}
                      onPress={() => {
                        triggerHaptic(8);
                        setCompoundMode(false);
                        setActiveSide('from');
                        const cur = Number.isFinite(effectiveFromVal) ? effectiveFromVal : 1;
                        if (chip === '×2') setRawInput(String(Number((cur * 2).toPrecision(10))));
                        else if (chip === '+10') setRawInput(String(Number((cur + 10).toPrecision(10))));
                        else setRawInput(chip);
                      }}
                      style={[styles.smallPill, { backgroundColor: rawInput === chip ? ui.accentSolidBg : ui.softBg }]}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '700', color: rawInput === chip ? '#FFF' : ui.mutedText }}>{chip}</Text>
                    </TouchableOpacity>
                  ))}
                  <TouchableOpacity
                    onPress={() => setShowKeypadBar((p) => !p)}
                    style={[styles.smallPill, { backgroundColor: showKeypadBar ? ui.accentSolidBg : ui.pillIdleBg, borderWidth: 1, borderColor: ui.pillIdleBorder, flexDirection: 'row', alignItems: 'center' }]}
                  >
                    <SvgIcon name="keyboard" size={12} color={showKeypadBar ? '#FFF' : ui.mutedText} />
                    <Text style={{ fontSize: 11, fontWeight: '700', color: showKeypadBar ? '#FFF' : ui.mutedText, marginLeft: 4 }}>Numpad</Text>
                  </TouchableOpacity>
                </ScrollView>

                {/* In-App Numpad */}
                {showKeypadBar && (
                  <View style={[styles.numpadGrid, { backgroundColor: ui.softBg, borderColor: ui.softBorder }]}>
                    {['7','8','9','÷','4','5','6','×','1','2','3','-','.','0','(','+',')','^','⌫','C'].map((k) => {
                      const isOp = ['÷','×','-','+','^','(',')'].includes(k);
                      return (
                        <TouchableOpacity
                          key={k}
                          onPress={() => handleKeypadInsert(k)}
                          style={[
                            styles.numpadKey,
                            { backgroundColor: k === 'C' ? 'rgba(244,63,94,0.15)' : k === '⌫' ? 'rgba(245,158,11,0.15)' : isOp ? ui.accentSoftBg : ui.cardBg },
                          ]}
                        >
                          <Text style={{ fontSize: 13, fontWeight: '800', color: k === 'C' ? '#E11D48' : k === '⌫' ? '#B45309' : isOp ? ui.accentSoftText : ui.headingText }}>{k}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                <TouchableOpacity
                  onPress={() => { setUnitSearch(''); setUnitModalTarget('from'); }}
                  style={[styles.unitSelectBtn, { backgroundColor: ui.softBg, borderColor: ui.softBorder }]}
                >
                  <Text style={[styles.unitSelectText, { color: ui.bodyText }]}>{fromUnit?.name} ({fromUnit?.symbol})</Text>
                  <SvgIcon name="chevronDown" size={16} color={ui.mutedText} />
                </TouchableOpacity>
              </View>

              {/* SWAP BUTTON */}
              <View style={styles.swapWrap}>
                <TouchableOpacity
                  onPress={handleSwapUnits}
                  activeOpacity={0.85}
                  style={[styles.swapBtn, { backgroundColor: ui.accentSolidBg, borderColor: ui.swapRing }]}
                >
                  <Animated.View style={{ transform: [{ rotate: spinInterpolate }] }}>
                    <SvgIcon name="swap" size={18} color="#FFFFFF" />
                  </Animated.View>
                </TouchableOpacity>
              </View>

              {/* TO CARD */}
              <View style={[styles.mainCard, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
                <View style={styles.spaceBetween}>
                  <Text style={[styles.cardLabel, { color: ui.faintText }]}>TO</Text>
                  <View style={styles.rowCenter}>
                    <TouchableOpacity onPress={() => copyToClipboard(`${displayToStr} ${toUnit?.symbol}`, `Copied ${displayToStr} ${toUnit?.symbol}`)} style={styles.iconBtn}>
                      <SvgIcon name="copy" size={15} color={ui.faintText} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={togglePinCurrentPair} style={styles.iconBtn}>
                      <SvgIcon name="star" size={15} color={isCurrentPinned ? '#F59E0B' : ui.faintText} filled={isCurrentPinned} />
                    </TouchableOpacity>
                  </View>
                </View>

                <TextInput
                  value={displayToStr}
                  onFocus={() => {
                    if (activeSide === 'from') {
                      setToRawInput(Number.isFinite(numericResult) ? String(Number(numericResult.toPrecision(10))) : '');
                      setActiveSide('to');
                      setCompoundMode(false);
                    }
                  }}
                  onChangeText={(t) => { setActiveSide('to'); setCompoundMode(false); setToRawInput(t); }}
                  style={[styles.bigInput, { color: activeSide === 'to' ? ui.accentText : ui.headingText }]}
                />

                {indianWordsText && <Text style={{ fontSize: 11, fontWeight: '600', color: ui.accentText, marginBottom: 3 }}>≈ {indianWordsText} {toUnit?.symbol}</Text>}
                {compoundBreakdown && <Text style={{ fontSize: 11, fontWeight: '600', color: ui.accentText, marginBottom: 3 }}>≈ {compoundBreakdown}</Text>}
                {currencyCrossRateText && <Text style={{ fontSize: 10.5, fontWeight: '600', color: ui.mutedText, marginBottom: 3 }}>{currencyCrossRateText}</Text>}
                {realWorldScaleCue && (
                  <View style={[styles.rowCenter, { marginBottom: 6 }]}>
                    <SvgIcon name="compass" size={12} color={ui.accentText} />
                    <Text style={{ fontSize: 10.5, fontWeight: '600', color: ui.mutedText, marginLeft: 4 }}>{realWorldScaleCue}</Text>
                  </View>
                )}

                <TouchableOpacity
                  onPress={() => { setUnitSearch(''); setUnitModalTarget('to'); }}
                  style={[styles.unitSelectBtn, { backgroundColor: ui.softBg, borderColor: ui.softBorder, marginTop: 4 }]}
                >
                  <Text style={[styles.unitSelectText, { color: ui.bodyText }]}>{toUnit?.name} ({toUnit?.symbol})</Text>
                  <SvgIcon name="chevronDown" size={16} color={ui.mutedText} />
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            /* BULK MODE */
            <View style={[styles.mainCard, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
              <View style={styles.spaceBetween}>
                <Text style={[styles.cardLabel, { color: ui.faintText }]}>BULK ({fromUnit?.symbol} → {toUnit?.symbol})</Text>
                <TouchableOpacity onPress={handleSwapUnits} style={[styles.smallPill, { backgroundColor: ui.softBg }]}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: ui.bodyText }}>Swap</Text>
                </TouchableOpacity>
              </View>
              <TextInput
                multiline
                numberOfLines={4}
                value={bulkInput}
                onChangeText={setBulkInput}
                style={[styles.bulkInput, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.headingText }]}
              />
              {bulkResults.map((row, i) => (
                <TouchableOpacity
                  key={i}
                  onPress={() => copyToClipboard(`${row.formatted} ${toUnit?.symbol}`)}
                  style={[styles.spaceBetween, { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: ui.divider }]}
                >
                  <Text style={{ fontSize: 12, color: ui.mutedText }}>{row.rawToken} {fromUnit?.symbol}</Text>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: ui.headingText }}>{row.formatted} {toUnit?.symbol}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* 5. ACTION BAR */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 14 }}>
            <TouchableOpacity onPress={() => setShowFormula((p) => !p)} style={[styles.actionBtn, { backgroundColor: showFormula ? ui.accentSolidBg : ui.pillIdleBg, borderColor: ui.pillIdleBorder }]}>
              <SvgIcon name="info" size={14} color={showFormula ? '#FFF' : ui.pillIdleText} />
              <Text style={[styles.actionBtnText, { color: showFormula ? '#FFF' : ui.pillIdleText }]}>Formula</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setShowAllConversions((p) => !p)} style={[styles.actionBtn, { backgroundColor: showAllConversions ? ui.accentSolidBg : ui.pillIdleBg, borderColor: ui.pillIdleBorder }]}>
              <SvgIcon name="grid" size={14} color={showAllConversions ? '#FFF' : ui.pillIdleText} />
              <Text style={[styles.actionBtnText, { color: showAllConversions ? '#FFF' : ui.pillIdleText }]}>All</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSaveToHistory} style={[styles.actionBtn, { backgroundColor: ui.pillIdleBg, borderColor: ui.pillIdleBorder }]}>
              <SvgIcon name="history" size={14} color={ui.pillIdleText} />
              <Text style={[styles.actionBtnText, { color: ui.pillIdleText }]}>Save</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setShowCompare(true)} style={[styles.actionBtn, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}>
              <SvgIcon name="eye" size={14} color="#B45309" />
              <Text style={[styles.actionBtnText, { color: '#B45309' }]}>Compare</Text>
            </TouchableOpacity>
          </ScrollView>

          {/* 6. FORMULA DRAWER */}
          {showFormula && (
            <View style={[styles.subCard, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}>
              <View style={styles.spaceBetween}>
                <Text style={{ fontSize: 10.5, fontWeight: '800', color: ui.accentText }}>CONVERSION FORMULA</Text>
                <TouchableOpacity onPress={() => copyToClipboard(`${displayFromStr} ${fromUnit?.symbol} = ${displayToStr} ${toUnit?.symbol} | ${formulaText}`)}>
                  <Text style={{ fontSize: 10.5, fontWeight: '700', color: ui.accentText }}>Copy</Text>
                </TouchableOpacity>
              </View>
              <Text style={{ fontSize: 12, fontWeight: '600', color: ui.bodyText, marginTop: 4 }}>{formulaText}</Text>
            </View>
          )}

          {/* 7. ALL CONVERSIONS GRID */}
          {showAllConversions && (
            <View style={[styles.mainCard, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder, marginBottom: 14 }]}>
              <View style={[styles.spaceBetween, { marginBottom: 10 }]}>
                <Text style={[styles.cardLabel, { color: ui.faintText }]}>ALL CONVERSIONS</Text>
                <TouchableOpacity onPress={() => copyToClipboard(allConversionsList.map((i) => `${i.unit.name}: ${i.formatted}`).join('\n'))}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: ui.accentText }}>Copy All</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.gridWrap}>
                {allConversionsList.map((item) => (
                  <TouchableOpacity
                    key={item.unit.id}
                    onPress={() => copyToClipboard(`${item.formatted} ${item.unit.symbol}`)}
                    style={[styles.gridTile, { backgroundColor: item.unit.id === toUnit?.id ? ui.accentSoftBg : ui.softBg, borderColor: ui.softBorder }]}
                  >
                    <Text numberOfLines={1} style={{ fontSize: 10.5, color: ui.mutedText }}>{item.unit.name}</Text>
                    <Text numberOfLines={1} style={{ fontSize: 13.5, fontWeight: '800', color: ui.headingText, marginVertical: 2 }}>{item.formatted}</Text>
                    <Text style={{ fontSize: 10, color: ui.faintText }}>{item.unit.symbol}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* 8. HISTORY */}
          {history.length > 0 && (
            <View style={{ marginBottom: 12 }}>
              <View style={[styles.spaceBetween, { marginBottom: 6 }]}>
                <Text style={[styles.cardLabel, { color: ui.faintText }]}>RECENT HISTORY</Text>
                <TouchableOpacity onPress={() => setHistory([])}>
                  <Text style={{ fontSize: 11, color: ui.faintText }}>Clear</Text>
                </TouchableOpacity>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {history.map((h) => (
                  <TouchableOpacity
                    key={h.key}
                    onPress={() => { setCategory(h.category); setFromUnitId(h.fromId); setToUnitId(h.toId); setRawInput(h.fromVal); }}
                    style={[styles.historyChip, { backgroundColor: ui.cardBg, borderColor: ui.cardBorder }]}
                  >
                    <Text style={{ fontSize: 11.5, color: ui.mutedText }}>{h.fromVal} {h.fromSymbol} → </Text>
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: ui.headingText }}>{h.toVal} {h.toSymbol}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* BOTTOM THUMB-ZONE DOCK */}
      <View style={[styles.bottomDock, { backgroundColor: ui.cardBg, borderTopColor: ui.cardBorder }]}>
        <TouchableOpacity onPress={() => setCategorySheetOpen(true)} style={[styles.dockCatBtn, { backgroundColor: ui.accentSoftBg }]}>
          <SvgIcon name={ActiveCategoryObj.icon} size={13} color={ui.accentSoftText} />
          <Text numberOfLines={1} style={{ fontSize: 11.5, fontWeight: '700', color: ui.accentSoftText, marginLeft: 4, maxWidth: 85 }}>
            {ActiveCategoryObj.name}
          </Text>
        </TouchableOpacity>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: 6 }}>
          {['length', 'area', 'weight', 'currency', 'numbering'].map((id) => {
            const cat = CATEGORIES.find((c) => c.id === id);
            const act = category === id;
            return (
              <TouchableOpacity
                key={id}
                onPress={() => handleCategoryChange(id)}
                style={[styles.dockQuickPill, { backgroundColor: act ? ui.accentSolidBg : ui.softBg }]}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: act ? '#FFF' : ui.mutedText }}>
                  {id === 'numbering' ? 'Lakh/Cr' : cat.name.split('/')[0].trim()}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        <TouchableOpacity onPress={() => setShowKeypadBar((p) => !p)} style={[styles.dockKeyBtn, { backgroundColor: showKeypadBar ? ui.accentSolidBg : ui.softBg }]}>
          <SvgIcon name="keyboard" size={14} color={showKeypadBar ? '#FFF' : ui.mutedText} />
        </TouchableOpacity>
      </View>

      {/* TOAST */}
      {toastMessage && (
        <View style={[styles.toast, { backgroundColor: ui.toastBg, borderColor: ui.toastBorder }]}>
          <SvgIcon name="check" size={14} color={ui.toastIcon} />
          <Text style={{ color: ui.toastText, fontSize: 12, fontWeight: '600', marginLeft: 6 }}>{toastMessage}</Text>
        </View>
      )}

      {/* MODALS: THEME, SETTINGS, SYSTEM, CATEGORY, UNIT SELECTOR, CUSTOM UNIT, COMPARE */}
      <Modal visible={showThemeModal} transparent animationType="fade" onRequestClose={() => setShowThemeModal(false)}>
        <TouchableOpacity style={[styles.modalBackdrop, { backgroundColor: ui.backdrop }]} activeOpacity={1} onPress={() => setShowThemeModal(false)}>
          <View style={[styles.sheetCard, { backgroundColor: ui.modalBg, borderColor: ui.cardBorder }]}>
            <View style={styles.spaceBetween}>
              <Text style={[styles.modalTitle, { color: ui.headingText }]}>Theme Palette</Text>
            </View>
            {THEME_PALETTES.map((pal) => (
              <TouchableOpacity
                key={pal.id}
                onPress={() => { setPalette(pal.id); setShowThemeModal(false); }}
                style={[styles.listRow, { backgroundColor: palette === pal.id ? ui.accentSoftBg : ui.softBg }]}
              >
                <View style={styles.rowCenter}>
                  <View style={[styles.swatchDot, { backgroundColor: pal.swatch, marginRight: 10 }]} />
                  <Text style={{ fontSize: 13, fontWeight: '700', color: ui.headingText }}>{pal.name}</Text>
                </View>
                {palette === pal.id && <SvgIcon name="check" size={16} color={ui.accentText} />}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={showSettingsModal} transparent animationType="fade" onRequestClose={() => setShowSettingsModal(false)}>
        <TouchableOpacity style={[styles.modalBackdrop, { backgroundColor: ui.backdrop }]} activeOpacity={1} onPress={() => setShowSettingsModal(false)}>
          <View style={[styles.sheetCard, { backgroundColor: ui.modalBg, borderColor: ui.cardBorder }]}>
            <Text style={[styles.modalTitle, { color: ui.headingText, marginBottom: 12 }]}>Formatting Settings</Text>
            <View style={[styles.spaceBetween, { marginBottom: 12 }]}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: ui.bodyText }}>Comma Grouping</Text>
              <View style={styles.rowCenter}>
                <TouchableOpacity onPress={() => setNumberLocale('en-IN')} style={[styles.smallPill, { backgroundColor: numberLocale === 'en-IN' ? ui.accentSolidBg : ui.softBg }]}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: numberLocale === 'en-IN' ? '#FFF' : ui.mutedText }}>Indian</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setNumberLocale('en-US')} style={[styles.smallPill, { backgroundColor: numberLocale === 'en-US' ? ui.accentSolidBg : ui.softBg }]}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: numberLocale === 'en-US' ? '#FFF' : ui.mutedText }}>Intl</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.spaceBetween}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: ui.bodyText }}>Scientific Notation (10ⁿ)</Text>
              <Switch value={scientificMode} onValueChange={setScientificMode} trackColor={{ true: ui.accentSolidBg }} />
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={systemSheetOpen} transparent animationType="slide" onRequestClose={() => setSystemSheetOpen(false)}>
        <TouchableOpacity style={[styles.modalBackdropBottom, { backgroundColor: ui.backdrop }]} activeOpacity={1} onPress={() => setSystemSheetOpen(false)}>
          <View style={[styles.bottomSheet, { backgroundColor: ui.modalBg }]}>
            <Text style={[styles.modalTitle, { color: ui.headingText, marginBottom: 12 }]}>Measurement System</Text>
            {SYSTEMS.map((sys) => (
              <TouchableOpacity
                key={sys.id}
                onPress={() => handleSystemChange(sys.id)}
                style={[styles.listRow, { backgroundColor: system === sys.id ? ui.accentSoftBg : ui.softBg }]}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: ui.headingText }}>{sys.name}</Text>
                {system === sys.id && <SvgIcon name="check" size={16} color={ui.accentText} />}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={categorySheetOpen} transparent animationType="slide" onRequestClose={() => setCategorySheetOpen(false)}>
        <TouchableOpacity style={[styles.modalBackdropBottom, { backgroundColor: ui.backdrop }]} activeOpacity={1} onPress={() => setCategorySheetOpen(false)}>
          <View style={[styles.bottomSheet, { backgroundColor: ui.modalBg, maxHeight: '80%' }]}>
            <Text style={[styles.modalTitle, { color: ui.headingText, marginBottom: 12 }]}>Select Category</Text>
            <ScrollView contentContainerStyle={styles.gridWrap}>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => handleCategoryChange(cat.id)}
                  style={[styles.catTile, { backgroundColor: category === cat.id ? ui.accentSoftBg : ui.softBg }]}
                >
                  <SvgIcon name={cat.icon} size={15} color={category === cat.id ? ui.accentSoftText : ui.mutedText} />
                  <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '700', color: ui.headingText, marginLeft: 8, flex: 1 }}>{cat.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={!!unitModalTarget} transparent animationType="slide" onRequestClose={() => setUnitModalTarget(null)}>
        <TouchableOpacity style={[styles.modalBackdropBottom, { backgroundColor: ui.backdrop }]} activeOpacity={1} onPress={() => setUnitModalTarget(null)}>
          <View style={[styles.bottomSheet, { backgroundColor: ui.modalBg, maxHeight: '82%' }]}>
            <View style={[styles.spaceBetween, { marginBottom: 10 }]}>
              <Text style={[styles.modalTitle, { color: ui.headingText }]}>Select Unit</Text>
              <TouchableOpacity onPress={() => setUnitModalTarget(null)}>
                <SvgIcon name="x" size={18} color={ui.mutedText} />
              </TouchableOpacity>
            </View>
            <TextInput
              value={unitSearch}
              onChangeText={setUnitSearch}
              placeholder="Search unit name or symbol..."
              placeholderTextColor={ui.faintText}
              style={[styles.searchInput, { backgroundColor: ui.inputBg, borderColor: ui.inputBorder, color: ui.headingText }]}
            />
            <ScrollView>
              {filteredModalUnits.map((u) => (
                <TouchableOpacity
                  key={u.id}
                  onPress={() => selectUnitFromModal(u)}
                  style={[styles.unitRow, { borderBottomColor: ui.divider }]}
                >
                  <View>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: ui.bodyText }}>{u.name}</Text>
                    <Text style={{ fontSize: 11, color: ui.faintText }}>{u.symbol}</Text>
                  </View>
                  {((unitModalTarget === 'from' && u.id === fromUnit?.id) || (unitModalTarget === 'to' && u.id === toUnit?.id)) && (
                    <SvgIcon name="check" size={16} color={ui.accentText} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={showCompare} transparent animationType="fade" onRequestClose={() => setShowCompare(false)}>
        <TouchableOpacity style={[styles.modalBackdrop, { backgroundColor: ui.backdrop }]} activeOpacity={1} onPress={() => setShowCompare(false)}>
          <View style={[styles.sheetCard, { backgroundColor: ui.modalBg, borderColor: ui.cardBorder, maxHeight: '85%' }]}>
            <View style={styles.spaceBetween}>
              <Text style={[styles.modalTitle, { color: ui.headingText }]}>Conversion Comparison</Text>
              <TouchableOpacity onPress={() => setShowCompare(false)}>
                <SvgIcon name="x" size={18} color={ui.mutedText} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ marginVertical: 10 }}>
              {compareSortedItems.map((it) => (
                <TouchableOpacity
                  key={it.unit.id}
                  onPress={() => copyToClipboard(`${it.formatted} ${it.unit.symbol}`)}
                  style={[styles.listRow, { backgroundColor: ui.softBg }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: ui.headingText }}>{it.unit.name} ({it.unit.symbol})</Text>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: ui.accentText }}>{it.formatted}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

// ============================================================================
// 7. STYLESHEET
// ============================================================================


