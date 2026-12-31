import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  Share,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../dashboard/theme/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Home,
  ShieldCheck,
  Plus,
  Bell,
  CheckCircle2,
} from 'lucide-react-native';
import {
  STORAGE_KEY,
  PREFS_STORAGE_KEY,
  CADENCE_OPTIONS,
  getTodayStr,
  calculateExpirationDate,
  getWarrantyMetrics,
  formatDisplayDate,
  getTheme,
} from './warrantyData';
import { styles } from './warrantyStyles';
import {
  ErrorBoundary,
  HomeView,
  VaultView,
  AlertsView,
  WarrantyDetailModal,
  AddEditModal,
  ClaimSupportModal,
} from './warrantyComponents';

// ============================================================================
// Types
// ============================================================================

export type WarrantyCategory =
  | 'Electronics'
  | 'Appliances'
  | 'Home & Living'
  | 'Automotive'
  | 'Tools';

export type WarrantyStatus = 'Active' | 'Expiring Soon' | 'Expired';

export type CoverageType = 'Standard Manufacturer' | 'Extended / AMC';

export interface ClaimEntry {
  id: string;
  date: string;
  ticketId: string;
  status: string;
  note: string;
}

export interface WarrantyItem {
  id: string;
  name: string;
  brand: string;
  serialNumber?: string;
  modelNumber?: string;
  category: WarrantyCategory;
  purchaseDate: string;
  durationMonths: number;
  expirationDate: string;
  coverageType: CoverageType;
  price: string | number;
  isClaimed: boolean;
  claims: ClaimEntry[];
  returnWindowDays?: number;
}

export interface WarrantyPrefs {
  reminderCadenceDays: number;
}

export type WarrantyUiState = {
  activeTab: 'home' | 'vault' | 'alerts';
  selectedWarrantyId: string | null;
  isFormOpen: boolean;
  editingWarranty: WarrantyItem | null;
  claimSheetWarrantyId: string | null;
  searchQuery: string;
  selectedCategory: 'All' | WarrantyCategory;
  selectedStatus: 'All' | WarrantyStatus | 'Claimed';
  toastMessage: string | null;
  copiedSerialId: string | null;
};

export type WarrantyEvent =
  | { type: 'NAVIGATE_TAB'; tab: 'home' | 'vault' | 'alerts' }
  | { type: 'OPEN_DETAIL'; id: string }
  | { type: 'CLOSE_DETAIL' }
  | { type: 'OPEN_ADD_FORM' }
  | { type: 'OPEN_EDIT_FORM'; item: WarrantyItem }
  | { type: 'CLOSE_FORM' }
  | { type: 'SAVE_WARRANTY'; payload: Omit<WarrantyItem, 'id' | 'expirationDate' | 'claims'> & { purchaseDate: string; durationMonths: number } }
  | { type: 'DELETE_WARRANTY'; id: string }
  | { type: 'TOGGLE_CLAIMED'; id: string }
  | { type: 'TOGGLE_COVERAGE_TYPE'; id: string }
  | { type: 'ADD_CLAIM_ENTRY'; warrantyId: string; entry: Partial<ClaimEntry> }
  | { type: 'DELETE_CLAIM_ENTRY'; warrantyId: string; claimId: string }
  | { type: 'OPEN_CLAIM_SHEET'; id: string }
  | { type: 'CLOSE_CLAIM_SHEET' }
  | { type: 'SET_SEARCH'; query: string }
  | { type: 'SET_CATEGORY'; category: 'All' | WarrantyCategory }
  | { type: 'SET_STATUS'; status: 'All' | WarrantyStatus | 'Claimed' }
  | { type: 'RESET_FILTERS' }
  | { type: 'SET_CADENCE'; days: number }
  | { type: 'COPY_SERIAL'; serial: string; id: string }
  | { type: 'SHARE_WARRANTY'; item: WarrantyItem };

// ============================================================================
// Main App
// ============================================================================

function WarrantyVaultApp() {
  const { isDark: darkMode } = useTheme();
  const [warranties, setWarranties] = useState<WarrantyItem[]>([]);
  const [prefs, setPrefs] = useState<WarrantyPrefs>({ reminderCadenceDays: 30 });
  const [hydrated, setHydrated] = useState(false);

  const [uiState, setUiState] = useState<WarrantyUiState>({
    activeTab: 'home',
    selectedWarrantyId: null,
    isFormOpen: false,
    editingWarranty: null,
    claimSheetWarrantyId: null,
    searchQuery: '',
    selectedCategory: 'All',
    selectedStatus: 'All',
    toastMessage: null,
    copiedSerialId: null,
  });

  const toastAnim = useRef(new Animated.Value(0)).current;
  const theme = getTheme(darkMode);

  // Load persisted data (starts empty if nothing saved)
  useEffect(() => {
    (async () => {
      try {
        const [savedItems, savedPrefs] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEY),
          AsyncStorage.getItem(PREFS_STORAGE_KEY),
        ]);
        if (savedItems) {
          const parsed = JSON.parse(savedItems);
          if (Array.isArray(parsed)) setWarranties(parsed);
        }
        if (savedPrefs) {
          const parsedPrefs = JSON.parse(savedPrefs);
          setPrefs({
            reminderCadenceDays: CADENCE_OPTIONS.includes(Number(parsedPrefs.reminderCadenceDays))
              ? Number(parsedPrefs.reminderCadenceDays)
              : 30,
          });
        }
      } catch (e) {
        console.warn('Storage load error:', e);
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(warranties)).catch(() => {});
  }, [warranties, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs)).catch(() => {});
  }, [prefs, hydrated]);

  // Toast animation
  useEffect(() => {
    if (!uiState.toastMessage) return;
    Animated.timing(toastAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    const t = setTimeout(() => {
      Animated.timing(toastAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => {
        setUiState((p) => ({ ...p, toastMessage: null }));
      });
    }, 2200);
    return () => clearTimeout(t);
  }, [uiState.toastMessage, toastAnim]);

  const showToast = (msg: string) => setUiState((p) => ({ ...p, toastMessage: msg }));

  // Unidirectional event dispatcher
  const onEvent = async (event: WarrantyEvent) => {
    switch (event.type) {
      case 'NAVIGATE_TAB':
        setUiState((p) => ({ ...p, activeTab: event.tab }));
        break;
      case 'OPEN_DETAIL':
        setUiState((p) => ({ ...p, selectedWarrantyId: event.id }));
        break;
      case 'CLOSE_DETAIL':
        setUiState((p) => ({ ...p, selectedWarrantyId: null }));
        break;
      case 'OPEN_ADD_FORM':
        setUiState((p) => ({ ...p, isFormOpen: true, editingWarranty: null }));
        break;
      case 'OPEN_EDIT_FORM':
        setUiState((p) => ({
          ...p,
          isFormOpen: true,
          editingWarranty: event.item,
          selectedWarrantyId: null,
        }));
        break;
      case 'CLOSE_FORM':
        setUiState((p) => ({ ...p, isFormOpen: false, editingWarranty: null }));
        break;
      case 'SAVE_WARRANTY': {
        const exp = calculateExpirationDate(
          event.payload.purchaseDate,
          event.payload.durationMonths
        );
        if (uiState.editingWarranty) {
          const editingId = uiState.editingWarranty.id;
          setWarranties((prev) =>
            prev.map((item) =>
              item.id === editingId
                ? { ...item, ...event.payload, expirationDate: exp }
                : item
            )
          );
          showToast('Warranty updated');
        } else {
          setWarranties((prev) => [
            { ...event.payload, id: `wv-${Date.now()}`, expirationDate: exp, claims: [] },
            ...prev,
          ]);
          showToast('Warranty added to Vault');
        }
        setUiState((p) => ({ ...p, isFormOpen: false, editingWarranty: null }));
        break;
      }
      case 'DELETE_WARRANTY':
        setWarranties((prev) => prev.filter((item) => item.id !== event.id));
        setUiState((p) => ({
          ...p,
          selectedWarrantyId: p.selectedWarrantyId === event.id ? null : p.selectedWarrantyId,
          toastMessage: 'Warranty removed',
        }));
        break;
      case 'TOGGLE_CLAIMED': {
        let nextVal = false;
        setWarranties((prev) =>
          prev.map((item) => {
            if (item.id === event.id) {
              nextVal = !item.isClaimed;
              return { ...item, isClaimed: nextVal };
            }
            return item;
          })
        );
        showToast(nextVal ? 'Marked as Claimed' : 'Unmarked Claimed');
        break;
      }
      case 'TOGGLE_COVERAGE_TYPE':
        setWarranties((prev) =>
          prev.map((item) =>
            item.id === event.id
              ? {
                  ...item,
                  coverageType:
                    item.coverageType === 'Extended / AMC'
                      ? 'Standard Manufacturer'
                      : 'Extended / AMC',
                }
              : item
          )
        );
        showToast('Coverage plan switched');
        break;
      case 'ADD_CLAIM_ENTRY': {
        const entry: ClaimEntry = {
          id: `clm-${Date.now()}`,
          date: event.entry.date || getTodayStr(),
          ticketId:
            (event.entry.ticketId || '').trim() ||
            `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
          status: event.entry.status || 'Open',
          note: (event.entry.note || '').trim() || 'Service / claim logged',
        };
        setWarranties((prev) =>
          prev.map((item) =>
            item.id === event.warrantyId
              ? { ...item, isClaimed: true, claims: [entry, ...(item.claims || [])] }
              : item
          )
        );
        showToast(`Claim ${entry.ticketId} logged`);
        break;
      }
      case 'DELETE_CLAIM_ENTRY':
        setWarranties((prev) =>
          prev.map((item) =>
            item.id === event.warrantyId
              ? { ...item, claims: (item.claims || []).filter((c) => c.id !== event.claimId) }
              : item
          )
        );
        showToast('Claim entry deleted');
        break;
      case 'OPEN_CLAIM_SHEET':
        setUiState((p) => ({ ...p, claimSheetWarrantyId: event.id }));
        break;
      case 'CLOSE_CLAIM_SHEET':
        setUiState((p) => ({ ...p, claimSheetWarrantyId: null }));
        break;
      case 'SET_SEARCH':
        setUiState((p) => ({ ...p, searchQuery: event.query }));
        break;
      case 'SET_CATEGORY':
        setUiState((p) => ({ ...p, selectedCategory: event.category }));
        break;
      case 'SET_STATUS':
        setUiState((p) => ({ ...p, selectedStatus: event.status }));
        break;
      case 'RESET_FILTERS':
        setUiState((p) => ({
          ...p,
          searchQuery: '',
          selectedCategory: 'All',
          selectedStatus: 'All',
        }));
        break;
      case 'SET_CADENCE':
        setPrefs((p) => ({ ...p, reminderCadenceDays: Number(event.days) }));
        showToast(`Alert window set to ${event.days} days`);
        break;
      case 'COPY_SERIAL':
        if (event.serial) {
          await Clipboard.setStringAsync(event.serial);
          setUiState((p) => ({ ...p, copiedSerialId: event.id, toastMessage: 'Serial copied' }));
          setTimeout(() => {
            setUiState((p) => (p.copiedSerialId === event.id ? { ...p, copiedSerialId: null } : p));
          }, 1800);
        }
        break;
      case 'SHARE_WARRANTY': {
        const w = event.item;
        const msg = `${w.name} (${w.brand})\nS/N: ${w.serialNumber || 'N/A'}\nExpires: ${formatDisplayDate(w.expirationDate)}\nPlan: ${w.coverageType}`;
        try {
          await Share.share({ message: msg, title: w.name });
        } catch {
          await Clipboard.setStringAsync(msg);
          showToast('Warranty summary copied');
        }
        break;
      }
      default:
        break;
    }
  };

  // Derived selectors
  const enriched = useMemo(
    () =>
      warranties.map((w) => ({
        ...w,
        metrics: getWarrantyMetrics(w, prefs.reminderCadenceDays),
      })),
    [warranties, prefs.reminderCadenceDays]
  );

  const summary = useMemo(() => {
    const totalValue = enriched
      .filter((w) => w.metrics.status !== 'Expired')
      .reduce((acc, w) => acc + (Number(w.price) || 0), 0);
    const activeCount = enriched.filter(
      (w) => w.metrics.status === 'Active' || w.metrics.status === 'Expiring Soon'
    ).length;
    const expiringCount = enriched.filter((w) => w.metrics.status === 'Expiring Soon').length;
    const expiredCount = enriched.filter((w) => w.metrics.status === 'Expired').length;
    return { totalValue, activeCount, expiringCount, expiredCount };
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = uiState.searchQuery.trim().toLowerCase();
    return enriched.filter((w) => {
      const catOk =
        uiState.selectedCategory === 'All' || w.category === uiState.selectedCategory;
      const stOk =
        uiState.selectedStatus === 'All'
          ? true
          : uiState.selectedStatus === 'Claimed'
            ? Boolean(w.isClaimed)
            : w.metrics.status === uiState.selectedStatus;
      const qOk =
        !q ||
        w.name.toLowerCase().includes(q) ||
        (w.brand || '').toLowerCase().includes(q) ||
        (w.serialNumber || '').toLowerCase().includes(q) ||
        (w.modelNumber || '').toLowerCase().includes(q);
      return catOk && stOk && qOk;
    });
  }, [enriched, uiState.selectedCategory, uiState.selectedStatus, uiState.searchQuery]);

  const alerts = useMemo(() => {
    const urgent = enriched
      .filter((w) => w.metrics.status === 'Expiring Soon')
      .sort((a, b) => a.metrics.remainingDays - b.metrics.remainingDays);
    const upcoming60 = enriched
      .filter(
        (w) =>
          w.metrics.status === 'Active' &&
          w.metrics.remainingDays > prefs.reminderCadenceDays &&
          w.metrics.remainingDays <= 60
      )
      .sort((a, b) => a.metrics.remainingDays - b.metrics.remainingDays);
    const expired = enriched
      .filter((w) => w.metrics.status === 'Expired')
      .sort((a, b) => b.metrics.remainingDays - a.metrics.remainingDays);
    return { urgent, upcoming60, expired };
  }, [enriched, prefs.reminderCadenceDays]);

  const selectedWarranty = useMemo(
    () => enriched.find((w) => w.id === uiState.selectedWarrantyId) || null,
    [enriched, uiState.selectedWarrantyId]
  );

  const claimSheetWarranty = useMemo(
    () => enriched.find((w) => w.id === uiState.claimSheetWarrantyId) || null,
    [enriched, uiState.claimSheetWarrantyId]
  );

  const alertBadgeCount = alerts.urgent.length + alerts.expired.length;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} />

      {/* Main Content */}
      <View style={styles.flex1}>
        {uiState.activeTab === 'home' && (
          <HomeView
            theme={theme}
            darkMode={darkMode}
            summary={summary}
            items={enriched}
            cadence={prefs.reminderCadenceDays}
            onEvent={onEvent}
          />
        )}
        {uiState.activeTab === 'vault' && (
          <VaultView
            theme={theme}
            items={filtered}
            totalCount={enriched.length}
            searchQuery={uiState.searchQuery}
            selectedCategory={uiState.selectedCategory}
            selectedStatus={uiState.selectedStatus}
            onEvent={onEvent}
          />
        )}
        {uiState.activeTab === 'alerts' && (
          <AlertsView
            theme={theme}
            alerts={alerts}
            cadence={prefs.reminderCadenceDays}
            onEvent={onEvent}
          />
        )}
      </View>

      {/* Floating Toast */}
      {uiState.toastMessage && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.toast,
            {
              opacity: toastAnim,
              transform: [
                {
                  translateY: toastAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-16, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <CheckCircle2 size={15} color="#34d399" />
          <Text style={styles.toastText}>{uiState.toastMessage}</Text>
        </Animated.View>
      )}

      {/* Bottom Navigation Bar */}
      <View style={[styles.bottomNav, { backgroundColor: theme.navBg, borderTopColor: theme.border }]}>
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => onEvent({ type: 'NAVIGATE_TAB', tab: 'home' })}
        >
          <Home
            size={21}
            color={uiState.activeTab === 'home' ? theme.primary : theme.textMuted}
          />
          <Text
            style={[
              styles.navLabel,
              { color: uiState.activeTab === 'home' ? theme.primary : theme.textMuted },
            ]}
          >
            Home
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => onEvent({ type: 'NAVIGATE_TAB', tab: 'vault' })}
        >
          <ShieldCheck
            size={21}
            color={uiState.activeTab === 'vault' ? theme.primary : theme.textMuted}
          />
          <Text
            style={[
              styles.navLabel,
              { color: uiState.activeTab === 'vault' ? theme.primary : theme.textMuted },
            ]}
          >
            Vault
          </Text>
        </TouchableOpacity>

        {/* Center Add FAB */}
        <TouchableOpacity
          style={styles.fabWrapper}
          onPress={() => onEvent({ type: 'OPEN_ADD_FORM' })}
          activeOpacity={0.85}
        >
          <LinearGradient colors={['#059669', '#14b8a6']} style={styles.fab}>
            <Plus size={24} color="#fff" strokeWidth={2.5} />
          </LinearGradient>
          <Text style={[styles.navLabel, { color: theme.primary, fontWeight: '700', marginTop: 2 }]}>
            Add
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => onEvent({ type: 'NAVIGATE_TAB', tab: 'alerts' })}
        >
          <View>
            <Bell
              size={21}
              color={uiState.activeTab === 'alerts' ? theme.primary : theme.textMuted}
            />
            {alertBadgeCount > 0 && (
              <View style={styles.navBadge}>
                <Text style={styles.navBadgeText}>{alertBadgeCount}</Text>
              </View>
            )}
          </View>
          <Text
            style={[
              styles.navLabel,
              { color: uiState.activeTab === 'alerts' ? theme.primary : theme.textMuted },
            ]}
          >
            Alerts
          </Text>
        </TouchableOpacity>
      </View>

      {/* Modals / Bottom Sheets */}
      <WarrantyDetailModal
        visible={Boolean(selectedWarranty)}
        item={selectedWarranty}
        theme={theme}
        copiedSerialId={uiState.copiedSerialId}
        onEvent={onEvent}
      />

      <AddEditModal
        visible={uiState.isFormOpen}
        initialItem={uiState.editingWarranty}
        theme={theme}
        onEvent={onEvent}
      />

      <ClaimSupportModal
        visible={Boolean(claimSheetWarranty)}
        item={claimSheetWarranty}
        theme={theme}
        onEvent={onEvent}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <ErrorBoundary onError={(error: Error, errorInfo: React.ErrorInfo) => {
      console.error('[Warranty ErrorBoundary]', error, errorInfo);
    }}>
      <WarrantyVaultApp />
    </ErrorBoundary>
  );
}
