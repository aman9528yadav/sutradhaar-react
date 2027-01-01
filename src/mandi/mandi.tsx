import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '../dashboard/theme/ThemeContext';
import {
  Search,
  RefreshCw,
  Wifi,
  WifiOff,
  Scale,
  Wallet,
  Wheat,
  Calculator,
  Plus,
  Minus,
  RotateCcw,
  X,
  BarChart3,
  Package,
  HelpCircle,
  Copy,
  Check,
} from 'lucide-react-native';
import { styles } from './styles';
import { MandiCompareTabView, LooseRateCalculatorView, GallaShiftTallyView } from './components/MandiSecondaryTabs';
import { API_BASE_URL, STATE_DISTRICTS, STORAGE_KEYS, THEME_TOKENS } from './constants';
import type { LocalBuyer, MandiRecord } from './types';
import {
  copyToClipboardSafe,
  formatCurrentDisplayTime,
  formatINR,
  formatIsoToDisplayDate,
  formatRateValue,
  getCurrentLocalIsoDate,
  readStorage,
  shiftIsoDate,
  writeStorage,
} from './utils';
import {
  buildDistrictMandiRecords,
  getDistrictMandiNo,
  getDistrictOfficeContact,
  getLatestAvailableIsoDate,
  mergeLiveWithBaseline,
  normalizeApiRecords,
} from './data';
import { LiveTimestamp } from './components/LiveTimestamp';
import { BottomTabButton } from './components/BottomTabButton';
import { SelectChipRow } from './components/SelectChipRow';
import { HowToUseModal } from './components/HowToUseModal';
import { MandiRatesTabView } from './components/MandiRatesTab';

export type { MandiRecord, LocalBuyer } from './types';
export { STORAGE_KEYS } from './constants';
export { copyToClipboardSafe, formatINR, formatRateValue, readStorage, writeStorage } from './utils';
export { SelectChipRow } from './components/SelectChipRow';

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
