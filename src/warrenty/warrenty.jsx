import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  FlatList,
  Modal,
  Animated,
  PanResponder,
  Image,
  Linking,
  Share,
  SafeAreaView,
  StatusBar,
  Platform,
  Alert,
  KeyboardAvoidingView,
  Pressable,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../dashboard/theme/ThemeContext';
import * as ImagePicker from 'expo-image-picker';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Home,
  ShieldCheck,
  Plus,
  Bell,
  Search,
  ChevronRight,
  Copy,
  Check,
  FileText,
  PhoneCall,
  Mail,
  Trash2,
  Edit3,
  X,
  Calendar,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Smartphone,
  Tv,
  Wind,
  Headphones,
  Wrench,
  Car,
  Sofa,
  Camera,
  ExternalLink,
  Share2,
  History,
  Tag,
} from 'lucide-react-native';

// ============================================================================
// Constants & Helpers
// ============================================================================
const STORAGE_KEY = 'warranty_vault_items_v3';
const PREFS_STORAGE_KEY = 'warranty_vault_prefs_v2';

const CATEGORIES = [
  'All',
  'Electronics',
  'Appliances',
  'Home & Living',
  'Automotive',
  'Tools',
];

const FORM_CATEGORIES = [
  'Electronics',
  'Appliances',
  'Home & Living',
  'Automotive',
  'Tools',
];

const DURATIONS_MONTHS = [6, 12, 18, 24, 36, 60];
const CADENCE_OPTIONS = [90, 30, 7];

function getTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function calculateExpirationDate(purchaseDateStr, durationMonths) {
  try {
    if (!purchaseDateStr) return '';
    const parts = purchaseDateStr.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return '';
    const [year, month, day] = parts;
    const targetMonthIndex = month - 1 + Number(durationMonths || 12);
    const targetYear = year + Math.floor(targetMonthIndex / 12);
    const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
    const maxDay = new Date(targetYear, normalizedMonth + 1, 0).getDate();
    const clampedDay = Math.min(day, maxDay);
    return `${String(targetYear).padStart(4, '0')}-${String(
      normalizedMonth + 1
    ).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
  } catch {
    return purchaseDateStr;
  }
}

function getWarrantyMetrics(item, cadenceDays = 30) {
  const todayStr = getTodayStr();
  const start = new Date(`${item.purchaseDate}T00:00:00`);
  const end = new Date(`${item.expirationDate}T00:00:00`);
  const now = new Date(`${todayStr}T00:00:00`);

  const msPerDay = 1000 * 60 * 60 * 24;
  const totalDays = Math.max(1, Math.round((end - start) / msPerDay));
  const remainingDays = Math.round((end - now) / msPerDay);
  const elapsedDays = totalDays - remainingDays;
  const progressPercent = Math.min(100, Math.max(0, (elapsedDays / totalDays) * 100));

  const elapsedSincePurchase = Math.max(0, Math.round((now - start) / msPerDay));
  const returnWindowDays = Number(item.returnWindowDays) || 0;
  const returnDaysLeft = returnWindowDays - elapsedSincePurchase;

  let status = 'Active';
  if (remainingDays < 0) status = 'Expired';
  else if (remainingDays <= cadenceDays) status = 'Expiring Soon';

  return {
    totalDays,
    remainingDays,
    progressPercent,
    status,
    returnDaysLeft,
    hasActiveReturnWindow: returnWindowDays > 0 && returnDaysLeft >= 0,
  };
}

function formatDisplayDate(dateStr) {
  if (!dateStr) return '—';
  try {
    const d = new Date(`${dateStr}T00:00:00`);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

function formatINR(amount) {
  const num = Number(amount) || 0;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(num);
  } catch {
    return `₹${Math.round(num).toLocaleString('en-IN')}`;
  }
}

function getItemIcon(item) {
  const lower = (item.name || '').toLowerCase();
  if (lower.includes('iphone') || lower.includes('phone') || lower.includes('pixel')) {
    return Smartphone;
  }
  if (lower.includes('headphone') || lower.includes('xm5') || lower.includes('buds')) {
    return Headphones;
  }
  if (lower.includes('tv') || lower.includes('oled')) return Tv;
  if (lower.includes('fridge') || lower.includes('refrigerator') || lower.includes('vacuum') || lower.includes('dyson')) {
    return Wind;
  }
  switch (item.category) {
    case 'Appliances':
      return Wind;
    case 'Home & Living':
      return Sofa;
    case 'Automotive':
      return Car;
    case 'Tools':
      return Wrench;
    default:
      return ShieldCheck;
  }
}

// ============================================================================
// Theme Tokens
// ============================================================================
function getTheme(darkMode) {
  return darkMode
    ? {
        bg: '#020617',
        surface: '#0f172a',
        surfaceAlt: '#1e293b',
        border: '#1e293b',
        text: '#f8fafc',
        textMuted: '#94a3b8',
        primary: '#10b981',
        primaryDark: '#059669',
        primarySoft: 'rgba(16,185,129,0.16)',
        amber: '#f59e0b',
        amberSoft: 'rgba(245,158,11,0.16)',
        rose: '#f43f5e',
        roseSoft: 'rgba(244,63,94,0.16)',
        navBg: '#0f172a',
      }
    : {
        bg: '#f8faf9',
        surface: '#ffffff',
        surfaceAlt: '#f1f5f9',
        border: '#e2e8f0',
        text: '#0f172a',
        textMuted: '#64748b',
        primary: '#059669',
        primaryDark: '#047857',
        primarySoft: '#ecfdf5',
        amber: '#d97706',
        amberSoft: '#fffbeb',
        rose: '#e11d48',
        roseSoft: '#fff1f2',
        navBg: '#ffffff',
      };
}

// ============================================================================
// Error Boundary
// ============================================================================
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView style={styles.errorContainer}>
          <Text style={styles.errorTitle}>Something went wrong</Text>
          <Text style={styles.errorText}>{this.state.message}</Text>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => this.setState({ hasError: false, message: '' })}
          >
            <Text style={styles.primaryBtnText}>Try Again</Text>
          </TouchableOpacity>
        </SafeAreaView>
      );
    }
    return this.props.children;
  }
}

// ============================================================================
// Status Badge
// ============================================================================
function StatusBadge({ status, theme }) {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (status === 'Expiring Soon') {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 0.35, duration: 700, useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        ])
      );
      loop.start();
      return () => loop.stop();
    }
  }, [status, pulse]);

  const bg =
    status === 'Active'
      ? theme.primarySoft
      : status === 'Expiring Soon'
        ? theme.amberSoft
        : theme.roseSoft;
  const color =
    status === 'Active'
      ? theme.primary
      : status === 'Expiring Soon'
        ? theme.amber
        : theme.rose;

  return (
    <View style={[styles.badge, { backgroundColor: bg, borderColor: color + '33' }]}>
      <Animated.View
        style={[
          styles.badgeDot,
          { backgroundColor: color, opacity: status === 'Expiring Soon' ? pulse : 1 },
        ]}
      />
      <Text style={[styles.badgeText, { color }]}>{status}</Text>
    </View>
  );
}

// ============================================================================
// Main App
// ============================================================================
function WarrantyVaultApp() {
  const { isDark: darkMode } = useTheme();
  const [warranties, setWarranties] = useState([]);
  const [prefs, setPrefs] = useState({ reminderCadenceDays: 30 });
  const [hydrated, setHydrated] = useState(false);

  const [uiState, setUiState] = useState({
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

  const showToast = (msg) => setUiState((p) => ({ ...p, toastMessage: msg }));

  // Unidirectional event dispatcher
  const onEvent = async (event) => {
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
          setWarranties((prev) =>
            prev.map((item) =>
              item.id === uiState.editingWarranty.id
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
        const entry = {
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

// ============================================================================
// 1. HOME VIEW
// ============================================================================
function HomeView({ theme, darkMode, summary, items, cadence, onEvent }) {
  const spotlight = useMemo(() => {
    const exp = items.filter((i) => i.metrics.status === 'Expiring Soon');
    const act = items
      .filter((i) => i.metrics.status === 'Active')
      .sort((a, b) => (b.purchaseDate || '').localeCompare(a.purchaseDate || ''));
    const old = items.filter((i) => i.metrics.status === 'Expired');
    return [...exp, ...act, ...old].slice(0, 4);
  }, [items]);

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.rowCenter}>
          <LinearGradient colors={['#059669', '#14b8a6']} style={styles.brandIcon}>
            <ShieldCheck size={20} color="#fff" />
          </LinearGradient>
          <View style={{ marginLeft: 10 }}>
            <Text style={[styles.brandTitle, { color: theme.text }]}>WarrantyVault</Text>
            <Text style={[styles.brandSub, { color: theme.textMuted }]}>
              Protected purchases • {formatDisplayDate(getTodayStr())}
            </Text>
          </View>
        </View>
      </View>

      {/* Hero Summary Card */}
      <LinearGradient
        colors={darkMode ? ['#0f172a', '#064e3b', '#134e4a'] : ['#047857', '#059669', '#0d9488']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroCard}
      >
        <View style={styles.rowBetween}>
          <Text style={styles.heroLabel}>Total Protected Value</Text>
          <View style={styles.heroPill}>
            <Text style={styles.heroPillText}>Alert: {cadence}d</Text>
          </View>
        </View>
        <Text style={styles.heroValue}>{formatINR(summary.totalValue)}</Text>
        <Text style={styles.heroSub}>
          Active & upcoming coverage across {summary.activeCount} items
        </Text>

        <View style={styles.heroGrid}>
          <TouchableOpacity
            style={styles.heroStatBox}
            onPress={() => {
              onEvent({ type: 'RESET_FILTERS' });
              onEvent({ type: 'NAVIGATE_TAB', tab: 'vault' });
            }}
          >
            <View style={styles.rowBetween}>
              <Text style={styles.heroStatLabel}>Active Cover</Text>
              <CheckCircle2 size={14} color="#a7f3d0" />
            </View>
            <Text style={styles.heroStatNum}>{summary.activeCount}</Text>
            <Text style={styles.heroStatFoot}>{summary.expiredCount} expired archived</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.heroStatBox, styles.heroStatAmber]}
            onPress={() => {
              onEvent({ type: 'SET_STATUS', status: 'Expiring Soon' });
              onEvent({ type: 'NAVIGATE_TAB', tab: 'vault' });
            }}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.heroStatLabel, { color: '#fef3c7' }]}>
                Expiring &lt;= {cadence}d
              </Text>
              <AlertTriangle size={14} color="#fde68a" />
            </View>
            <Text style={[styles.heroStatNum, { color: '#fef3c7' }]}>{summary.expiringCount}</Text>
            <Text style={[styles.heroStatFoot, { color: '#fde68a' }]}>Tap to review</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Priority Banner */}
      {summary.expiringCount > 0 && (
        <TouchableOpacity
          style={[
            styles.alertBanner,
            { backgroundColor: theme.amberSoft, borderColor: theme.amber + '55' },
          ]}
          onPress={() => {
            onEvent({ type: 'SET_STATUS', status: 'Expiring Soon' });
            onEvent({ type: 'NAVIGATE_TAB', tab: 'vault' });
          }}
        >
          <View style={styles.alertBannerIcon}>
            <Clock size={16} color={theme.amber} />
          </View>
          <View style={styles.flex1}>
            <Text style={[styles.alertBannerTitle, { color: theme.text }]}>
              {summary.expiringCount}{' '}
              {summary.expiringCount === 1 ? 'warranty expires' : 'warranties expire'} within{' '}
              {cadence} days
            </Text>
            <Text style={[styles.alertBannerSub, { color: theme.textMuted }]}>
              Swipe right to mark Claimed or tap to inspect
            </Text>
          </View>
          <ChevronRight size={18} color={theme.amber} />
        </TouchableOpacity>
      )}

      {/* Spotlight Items */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Priority & Recent Items</Text>
        <TouchableOpacity
          style={styles.rowCenter}
          onPress={() => {
            onEvent({ type: 'RESET_FILTERS' });
            onEvent({ type: 'NAVIGATE_TAB', tab: 'vault' });
          }}
        >
          <Text style={[styles.linkText, { color: theme.primary }]}>View Vault</Text>
          <ChevronRight size={14} color={theme.primary} />
        </TouchableOpacity>
      </View>

      {spotlight.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={[styles.emptyIconBox, { backgroundColor: theme.primarySoft }]}>
            <ShieldCheck size={26} color={theme.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>No warranties yet</Text>
          <Text style={[styles.emptySub, { color: theme.textMuted }]}>
            Add your first purchase receipt and warranty to start tracking coverage and expiry alerts.
          </Text>
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: theme.primary, marginTop: 10 }]}
            onPress={() => onEvent({ type: 'OPEN_ADD_FORM' })}
          >
            <Plus size={15} color="#fff" />
            <Text style={styles.primaryBtnText}>Add Warranty</Text>
          </TouchableOpacity>
        </View>
      ) : (
        spotlight.map((item) => (
          <SwipeableWarrantyCard key={item.id} item={item} theme={theme} onEvent={onEvent} />
        ))
      )}
    </ScrollView>
  );
}

// ============================================================================
// 2. VAULT VIEW
// ============================================================================
function VaultView({
  theme,
  items,
  totalCount,
  searchQuery,
  selectedCategory,
  selectedStatus,
  onEvent,
}) {
  const statusFilters = ['All', 'Active', 'Expiring Soon', 'Expired', 'Claimed'];

  return (
    <View style={styles.flex1}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={[styles.pageTitle, { color: theme.text }]}>Warranty Vault</Text>
            <Text style={[styles.brandSub, { color: theme.textMuted }]}>
              Showing {items.length} of {totalCount}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.smallAddBtn, { backgroundColor: theme.primary }]}
            onPress={() => onEvent({ type: 'OPEN_ADD_FORM' })}
          >
            <Plus size={15} color="#fff" />
            <Text style={styles.smallAddBtnText}>Add New</Text>
          </TouchableOpacity>
        </View>

        {/* Search Input */}
        <View style={[styles.searchBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Search size={16} color={theme.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            value={searchQuery}
            onChangeText={(q) => onEvent({ type: 'SET_SEARCH', query: q })}
            placeholder="Search item, brand, serial, model..."
            placeholderTextColor={theme.textMuted}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => onEvent({ type: 'SET_SEARCH', query: '' })}>
              <X size={16} color={theme.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Category Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? theme.primary : theme.surface,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
                onPress={() => onEvent({ type: 'SET_CATEGORY', category: cat })}
              >
                <Text style={[styles.chipText, { color: active ? '#fff' : theme.textMuted }]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Status Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
          {statusFilters.map((st) => {
            const active = selectedStatus === st;
            return (
              <TouchableOpacity
                key={st}
                style={[
                  styles.statusChip,
                  { backgroundColor: active ? theme.primaryDark : theme.surfaceAlt },
                ]}
                onPress={() => onEvent({ type: 'SET_STATUS', status: st })}
              >
                <Text style={[styles.chipText, { color: active ? '#fff' : theme.text }]}>
                  {st}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* List / Empty State */}
        {items.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={[styles.emptyIconBox, { backgroundColor: theme.primarySoft }]}>
              <ShieldCheck size={26} color={theme.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              {totalCount === 0 ? 'Your vault is empty' : 'No matching warranties'}
            </Text>
            <Text style={[styles.emptySub, { color: theme.textMuted }]}>
              {totalCount === 0
                ? 'Tap Add Warranty to store your first item.'
                : 'Try clearing your search or changing filters.'}
            </Text>
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                {
                  backgroundColor: totalCount === 0 ? theme.primary : theme.primarySoft,
                  marginTop: 10,
                },
              ]}
              onPress={() =>
                onEvent(totalCount === 0 ? { type: 'OPEN_ADD_FORM' } : { type: 'RESET_FILTERS' })
              }
            >
              <Text
                style={[
                  styles.primaryBtnText,
                  { color: totalCount === 0 ? '#fff' : theme.primary },
                ]}
              >
                {totalCount === 0 ? 'Add Warranty' : 'Reset Filters'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          items.map((item) => (
            <SwipeableWarrantyCard key={item.id} item={item} theme={theme} onEvent={onEvent} />
          ))
        )}
      </ScrollView>
    </View>
  );
}

// ============================================================================
// 3. ALERTS VIEW
// ============================================================================
function AlertsView({ theme, alerts, cadence, onEvent }) {
  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.rowBetween}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.pageTitle, { color: theme.text }]}>Alerts & Claims</Text>
          <Text style={[styles.brandSub, { color: theme.textMuted }]}>
            Threshold: {cadence} days before expiry
          </Text>
        </View>
        <View style={styles.rowCenter}>
          {CADENCE_OPTIONS.map((d) => (
            <TouchableOpacity
              key={d}
              style={[
                styles.cadenceBtn,
                { backgroundColor: cadence === d ? theme.primary : theme.surfaceAlt },
              ]}
              onPress={() => onEvent({ type: 'SET_CADENCE', days: d })}
            >
              <Text style={[styles.cadenceText, { color: cadence === d ? '#fff' : theme.text }]}>
                {d}d
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <Text style={[styles.groupLabel, { color: theme.amber }]}>
        EXPIRING WITHIN {cadence} DAYS ({alerts.urgent.length})
      </Text>
      {alerts.urgent.length === 0 ? (
        <View style={[styles.miniEmpty, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={{ color: theme.textMuted, fontSize: 12 }}>
            No warranties expiring within {cadence} days.
          </Text>
        </View>
      ) : (
        alerts.urgent.map((item) => (
          <View
            key={item.id}
            style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.amber + '55' }]}
          >
            <TouchableOpacity onPress={() => onEvent({ type: 'OPEN_DETAIL', id: item.id })}>
              <View style={styles.rowBetween}>
                <Text style={[styles.urgentPill, { color: theme.amber, backgroundColor: theme.amberSoft }]}>
                  {item.metrics.remainingDays} days left
                </Text>
                <Text style={{ color: theme.textMuted, fontSize: 11 }}>
                  Exp {formatDisplayDate(item.expirationDate)}
                </Text>
              </View>
              <Text style={[styles.cardTitle, { color: theme.text, marginTop: 6 }]}>{item.name}</Text>
              <Text style={{ color: theme.textMuted, fontSize: 11 }}>
                {item.brand} • {item.coverageType}
              </Text>
            </TouchableOpacity>
            <View style={[styles.actionStrip, { borderTopColor: theme.border }]}>
              <TouchableOpacity
                style={[styles.primaryBtn, { flex: 1, backgroundColor: theme.primary }]}
                onPress={() => onEvent({ type: 'OPEN_CLAIM_SHEET', id: item.id })}
              >
                <PhoneCall size={14} color="#fff" />
                <Text style={styles.primaryBtnText}>Support & Log Claim</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}

      {alerts.upcoming60.length > 0 && (
        <>
          <Text style={[styles.groupLabel, { color: theme.primary }]}>
            UPCOMING (UP TO 60D) ({alerts.upcoming60.length})
          </Text>
          {alerts.upcoming60.map((item) => (
            <SwipeableWarrantyCard key={item.id} item={item} theme={theme} onEvent={onEvent} />
          ))}
        </>
      )}

      <Text style={[styles.groupLabel, { color: theme.textMuted }]}>
        EXPIRED COVERAGE ({alerts.expired.length})
      </Text>
      {alerts.expired.length === 0 ? (
        <View style={[styles.miniEmpty, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={{ color: theme.textMuted, fontSize: 12 }}>No expired warranties.</Text>
        </View>
      ) : (
        alerts.expired.map((item) => (
          <SwipeableWarrantyCard key={item.id} item={item} theme={theme} onEvent={onEvent} />
        ))
      )}
    </ScrollView>
  );
}

// ============================================================================
// 4. SWIPEABLE WARRANTY CARD (PanResponder + Animated Spring)
// ============================================================================
function SwipeableWarrantyCard({ item, theme, onEvent }) {
  const Icon = getItemIcon(item);
  const { remainingDays, progressPercent, status, hasActiveReturnWindow, returnDaysLeft } =
    item.metrics;

  const translateX = useRef(new Animated.Value(0)).current;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderMove: (_, g) => {
        const clamped = Math.max(-100, Math.min(100, g.dx));
        translateX.setValue(clamped);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dx > 64) {
          onEvent({ type: 'TOGGLE_CLAIMED', id: item.id });
        } else if (g.dx < -64) {
          onEvent({ type: 'OPEN_EDIT_FORM', item });
        }
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
          bounciness: 6,
        }).start();
      },
    })
  ).current;

  const barColor =
    status === 'Expired' ? theme.rose : status === 'Expiring Soon' ? theme.amber : theme.primary;

  const daysText =
    remainingDays < 0
      ? `Expired ${Math.abs(remainingDays)}d ago`
      : remainingDays === 0
        ? 'Expires today'
        : `${remainingDays}d remaining`;

  return (
    <View style={styles.swipeContainer}>
      {/* Swipe Backdrop */}
      <View style={styles.swipeBackdrop}>
        <View style={styles.rowCenter}>
          <CheckCircle2 size={15} color={theme.primary} />
          <Text style={{ color: theme.primary, fontSize: 11, fontWeight: '700', marginLeft: 4 }}>
            {item.isClaimed ? 'Unclaim' : 'Claimed'}
          </Text>
        </View>
        <View style={styles.rowCenter}>
          <Text style={{ color: theme.amber, fontSize: 11, fontWeight: '700', marginRight: 4 }}>
            Edit
          </Text>
          <Edit3 size={15} color={theme.amber} />
        </View>
      </View>

      {/* Foreground Card */}
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.card,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            transform: [{ translateX }],
          },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => onEvent({ type: 'OPEN_DETAIL', id: item.id })}
        >
          <View style={styles.rowBetweenTop}>
            <View style={[styles.rowCenter, { flex: 1, marginRight: 8 }]}>
              <View style={[styles.itemIconBox, { backgroundColor: theme.primarySoft }]}>
                <Icon size={20} color={theme.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={[styles.cardTitle, { color: theme.text }]} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={[styles.cardSub, { color: theme.textMuted }]} numberOfLines={1}>
                  {item.brand} • {item.coverageType === 'Extended / AMC' ? 'AMC' : 'Std'} •{' '}
                  {formatINR(item.price)}
                </Text>
              </View>
            </View>
            <StatusBadge status={status} theme={theme} />
          </View>

          {/* Tags */}
          {(item.isClaimed || hasActiveReturnWindow || (item.claims || []).length > 0) && (
            <View style={styles.tagRow}>
              {item.isClaimed && (
                <View style={[styles.tag, { backgroundColor: theme.primarySoft }]}>
                  <Tag size={10} color={theme.primary} />
                  <Text style={[styles.tagText, { color: theme.primary }]}>Claimed</Text>
                </View>
              )}
              {hasActiveReturnWindow && (
                <View style={[styles.tag, { backgroundColor: 'rgba(20,184,166,0.14)' }]}>
                  <Text style={[styles.tagText, { color: '#0d9488' }]}>
                    Return: {returnDaysLeft}d left
                  </Text>
                </View>
              )}
              {(item.claims || []).length > 0 && (
                <View style={[styles.tag, { backgroundColor: theme.surfaceAlt }]}>
                  <History size={10} color={theme.textMuted} />
                  <Text style={[styles.tagText, { color: theme.textMuted }]}>
                    {item.claims.length} log{item.claims.length > 1 ? 's' : ''}
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Progress Bar */}
          <View style={[styles.progressTrack, { backgroundColor: theme.surfaceAlt }]}>
            <View
              style={[
                styles.progressFill,
                { width: `${progressPercent}%`, backgroundColor: barColor },
              ]}
            />
          </View>

          <View style={styles.rowBetween}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.text }}>{daysText}</Text>
            <Text style={{ fontSize: 11, color: theme.textMuted }}>
              Exp: {formatDisplayDate(item.expirationDate)}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Quick Actions Strip */}
        <View style={[styles.actionStrip, { borderTopColor: theme.border }]}>
          <TouchableOpacity
            style={[
              styles.quickBtn,
              { backgroundColor: item.isClaimed ? theme.primary : theme.primarySoft },
            ]}
            onPress={() => onEvent({ type: 'TOGGLE_CLAIMED', id: item.id })}
          >
            <Text style={[styles.quickBtnText, { color: item.isClaimed ? '#fff' : theme.primary }]}>
              {item.isClaimed ? 'Claimed ✓' : 'Mark Claimed'}
            </Text>
          </TouchableOpacity>

          <View style={styles.rowCenter}>
            <TouchableOpacity
              style={[styles.quickBtn, { backgroundColor: theme.surfaceAlt, marginRight: 6 }]}
              onPress={() => onEvent({ type: 'OPEN_EDIT_FORM', item })}
            >
              <Text style={[styles.quickBtnText, { color: theme.text }]}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.quickBtn, { backgroundColor: theme.roseSoft }]}
              onPress={() => onEvent({ type: 'DELETE_WARRANTY', id: item.id })}
            >
              <Text style={[styles.quickBtnText, { color: theme.rose }]}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

// ============================================================================
// 5. WARRANTY DETAIL MODAL
// ============================================================================
function WarrantyDetailModal({ visible, item, theme, copiedSerialId, onEvent }) {
  const [showReceipt, setShowReceipt] = useState(false);
  const [ticket, setTicket] = useState('');
  const [note, setNote] = useState('');

  if (!item) return null;
  const Icon = getItemIcon(item);
  const { remainingDays, progressPercent, status, hasActiveReturnWindow, returnDaysLeft } =
    item.metrics;

  const handleDelete = () => {
    Alert.alert('Delete Warranty', `Remove "${item.name}" from your vault?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => onEvent({ type: 'DELETE_WARRANTY', id: item.id }),
      },
    ]);
  };

  const handleLogClaim = () => {
    onEvent({
      type: 'ADD_CLAIM_ENTRY',
      warrantyId: item.id,
      entry: { date: getTodayStr(), ticketId: ticket, status: 'Open', note },
    });
    setTicket('');
    setNote('');
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={() => onEvent({ type: 'CLOSE_DETAIL' })}>
      <View style={styles.modalBackdrop}>
        <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
            {/* Header */}
            <View style={styles.rowBetweenTop}>
              <View style={[styles.rowCenter, { flex: 1 }]}>
                <View style={[styles.itemIconBox, { backgroundColor: theme.primarySoft }]}>
                  <Icon size={22} color={theme.primary} />
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <StatusBadge status={status} theme={theme} />
                  <Text style={[styles.sheetTitle, { color: theme.text, marginTop: 4 }]}>
                    {item.name}
                  </Text>
                </View>
              </View>
              <View style={styles.rowCenter}>
                <TouchableOpacity
                  style={[styles.iconBtn, { backgroundColor: theme.primarySoft, marginRight: 6 }]}
                  onPress={() => onEvent({ type: 'SHARE_WARRANTY', item })}
                >
                  <Share2 size={16} color={theme.primary} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.iconBtn, { backgroundColor: theme.surfaceAlt }]}
                  onPress={() => onEvent({ type: 'CLOSE_DETAIL' })}
                >
                  <X size={16} color={theme.text} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Coverage Toggle */}
            <View style={[styles.infoBox, { backgroundColor: theme.primarySoft, borderColor: theme.primary + '44' }]}>
              <View>
                <Text style={styles.microLabel}>COVERAGE PLAN</Text>
                <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>
                  {item.coverageType}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.quickBtn, { backgroundColor: theme.primary }]}
                onPress={() => onEvent({ type: 'TOGGLE_COVERAGE_TYPE', id: item.id })}
              >
                <Text style={[styles.quickBtnText, { color: '#fff' }]}>Switch Plan</Text>
              </TouchableOpacity>
            </View>

            {/* Progress */}
            <View style={[styles.detailCard, { backgroundColor: theme.bg, borderColor: theme.border }]}>
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>
                  {remainingDays < 0
                    ? `Expired ${Math.abs(remainingDays)} days ago`
                    : `${remainingDays} days remaining`}
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>{item.durationMonths} mo</Text>
              </View>
              <View style={[styles.progressTrack, { backgroundColor: theme.surfaceAlt, height: 7 }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${progressPercent}%`,
                      height: 7,
                      backgroundColor:
                        status === 'Expired' ? theme.rose : status === 'Expiring Soon' ? theme.amber : theme.primary,
                    },
                  ]}
                />
              </View>
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>
                  Purchased: {formatDisplayDate(item.purchaseDate)}
                </Text>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>
                  Exp: {formatDisplayDate(item.expirationDate)}
                </Text>
              </View>
              {Number(item.returnWindowDays) > 0 && (
                <Text style={{ fontSize: 11, color: hasActiveReturnWindow ? theme.primary : theme.textMuted, marginTop: 6 }}>
                  Return Window ({item.returnWindowDays}d):{' '}
                  {hasActiveReturnWindow ? `${returnDaysLeft} days left` : 'Closed'}
                </Text>
              )}
            </View>

            {/* Serial Copy */}
            <View style={[styles.infoBox, { backgroundColor: theme.bg, borderColor: theme.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.microLabel}>SERIAL / IMEI</Text>
                <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>
                  {item.serialNumber || 'Not recorded'}
                </Text>
                {item.modelNumber ? (
                  <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 2 }}>
                    Model: {item.modelNumber}
                  </Text>
                ) : null}
              </View>
              {item.serialNumber ? (
                <TouchableOpacity
                  style={[styles.quickBtn, { backgroundColor: theme.primarySoft, flexDirection: 'row', alignItems: 'center' }]}
                  onPress={() => onEvent({ type: 'COPY_SERIAL', serial: item.serialNumber, id: item.id })}
                >
                  {copiedSerialId === item.id ? (
                    <Check size={14} color={theme.primary} />
                  ) : (
                    <Copy size={14} color={theme.primary} />
                  )}
                  <Text style={[styles.quickBtnText, { color: theme.primary, marginLeft: 4 }]}>
                    {copiedSerialId === item.id ? 'Copied' : 'Copy'}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Specs Grid */}
            <View style={styles.specGrid}>
              <SpecCell label="Brand" value={item.brand || '—'} theme={theme} />
              <SpecCell label="Category" value={item.category} theme={theme} />
              <SpecCell label="Retailer" value={item.retailer || '—'} theme={theme} />
              <SpecCell label="Price" value={formatINR(item.price)} theme={theme} />
            </View>

            {/* Receipt Preview */}
            <View style={[styles.infoBox, { backgroundColor: theme.bg, borderColor: theme.border }]}>
              <View style={[styles.rowCenter, { flex: 1 }]}>
                <FileText size={18} color={theme.primary} />
                <View style={{ marginLeft: 8, flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }} numberOfLines={1}>
                    {item.receiptLabel || `${item.brand}_Invoice`}
                  </Text>
                  <Text style={{ fontSize: 10, color: theme.textMuted }}>
                    #{item.invoiceNumber || 'TAX-INV'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={[styles.quickBtn, { backgroundColor: theme.surfaceAlt }]}
                onPress={() => setShowReceipt((v) => !v)}
              >
                <Text style={[styles.quickBtnText, { color: theme.text }]}>
                  {showReceipt ? 'Hide' : 'Receipt'}
                </Text>
              </TouchableOpacity>
            </View>

            {showReceipt && (
              <View style={[styles.detailCard, { backgroundColor: theme.bg, borderColor: theme.border, alignItems: 'center' }]}>
                {item.receiptUri ? (
                  <Image source={{ uri: item.receiptUri }} style={styles.receiptImg} resizeMode="contain" />
                ) : (
                  <Text style={{ fontSize: 12, color: theme.textMuted }}>
                    No receipt image attached.
                  </Text>
                )}
              </View>
            )}

            {/* Claim History */}
            <View style={[styles.detailCard, { backgroundColor: theme.bg, borderColor: theme.border }]}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text, marginBottom: 8 }}>
                Service & Claim History ({(item.claims || []).length})
              </Text>
              {(item.claims || []).map((c) => (
                <View key={c.id} style={[styles.claimRow, { borderColor: theme.border }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: theme.primary }}>
                      {c.ticketId} • {c.status} • {formatDisplayDate(c.date)}
                    </Text>
                    <Text style={{ fontSize: 11, color: theme.textMuted }}>{c.note}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() =>
                      onEvent({ type: 'DELETE_CLAIM_ENTRY', warrantyId: item.id, claimId: c.id })
                    }
                  >
                    <Trash2 size={15} color={theme.rose} />
                  </TouchableOpacity>
                </View>
              ))}
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text, marginTop: 8 }]}
                value={ticket}
                onChangeText={setTicket}
                placeholder="Ticket / RMA ID (optional)"
                placeholderTextColor={theme.textMuted}
              />
              <TextInput
                style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text, marginTop: 6 }]}
                value={note}
                onChangeText={setNote}
                placeholder="Repair or claim note..."
                placeholderTextColor={theme.textMuted}
              />
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: theme.primary, marginTop: 8 }]}
                onPress={handleLogClaim}
              >
                <Text style={styles.primaryBtnText}>Log Claim Entry</Text>
              </TouchableOpacity>
            </View>

            {/* Support CTA */}
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: theme.primary, marginTop: 10 }]}
              onPress={() => onEvent({ type: 'OPEN_CLAIM_SHEET', id: item.id })}
            >
              <PhoneCall size={16} color="#fff" />
              <Text style={styles.primaryBtnText}>Support Contacts & Quick Claim</Text>
            </TouchableOpacity>

            <View style={[styles.rowBetween, { marginTop: 10 }]}>
              <TouchableOpacity
                style={[styles.secondaryBtn, { flex: 1, backgroundColor: theme.surfaceAlt, marginRight: 6 }]}
                onPress={() => onEvent({ type: 'OPEN_EDIT_FORM', item })}
              >
                <Edit3 size={15} color={theme.text} />
                <Text style={[styles.secondaryBtnText, { color: theme.text }]}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.secondaryBtn, { flex: 1, backgroundColor: theme.roseSoft, marginLeft: 6 }]}
                onPress={handleDelete}
              >
                <Trash2 size={15} color={theme.rose} />
                <Text style={[styles.secondaryBtnText, { color: theme.rose }]}>Delete</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function SpecCell({ label, value, theme }) {
  return (
    <View style={[styles.specCell, { backgroundColor: theme.bg }]}>
      <Text style={styles.microLabel}>{label}</Text>
      <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

// ============================================================================
// 6. ADD / EDIT WARRANTY MODAL (with expo-image-picker)
// ============================================================================
function AddEditModal({ visible, initialItem, theme, onEvent }) {
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [retailer, setRetailer] = useState('');
  const [category, setCategory] = useState('Electronics');
  const [purchaseDate, setPurchaseDate] = useState(getTodayStr());
  const [durationMonths, setDurationMonths] = useState(12);
  const [serialNumber, setSerialNumber] = useState('');
  const [modelNumber, setModelNumber] = useState('');
  const [price, setPrice] = useState('');
  const [coverageType, setCoverageType] = useState('Standard Manufacturer');
  const [returnWindowDays, setReturnWindowDays] = useState('7');
  const [supportPhone, setSupportPhone] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [supportUrl, setSupportUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [receiptUri, setReceiptUri] = useState(null);
  const [receiptLabel, setReceiptLabel] = useState('');

  useEffect(() => {
    if (!visible) return;
    setName(initialItem?.name || '');
    setBrand(initialItem?.brand || '');
    setRetailer(initialItem?.retailer || '');
    setCategory(initialItem?.category || 'Electronics');
    setPurchaseDate(initialItem?.purchaseDate || getTodayStr());
    setDurationMonths(initialItem?.durationMonths || 12);
    setSerialNumber(initialItem?.serialNumber || '');
    setModelNumber(initialItem?.modelNumber || '');
    setPrice(initialItem?.price ? String(initialItem.price) : '');
    setCoverageType(initialItem?.coverageType || 'Standard Manufacturer');
    setReturnWindowDays(
      initialItem?.returnWindowDays !== undefined ? String(initialItem.returnWindowDays) : '7'
    );
    setSupportPhone(initialItem?.supportPhone || '');
    setSupportEmail(initialItem?.supportEmail || '');
    setSupportUrl(initialItem?.supportUrl || '');
    setNotes(initialItem?.notes || '');
    setReceiptUri(initialItem?.receiptUri || null);
    setReceiptLabel(initialItem?.receiptLabel || '');
  }, [visible, initialItem]);

  const previewExp = calculateExpirationDate(purchaseDate, durationMonths);

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Allow photo access to attach a receipt.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (!res.canceled && res.assets?.[0]) {
      setReceiptUri(res.assets[0].uri);
      setReceiptLabel(res.assets[0].fileName || 'Receipt.jpg');
    }
  };

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Missing field', 'Please enter an item name.');
      return;
    }
    onEvent({
      type: 'SAVE_WARRANTY',
      payload: {
        name: name.trim(),
        brand: brand.trim() || 'Generic',
        retailer: retailer.trim() || 'Direct Store',
        category,
        purchaseDate: purchaseDate.trim() || getTodayStr(),
        durationMonths: Number(durationMonths),
        serialNumber: serialNumber.trim().toUpperCase(),
        modelNumber: modelNumber.trim().toUpperCase(),
        price: Number(price) || 0,
        coverageType,
        returnWindowDays: Number(returnWindowDays) || 0,
        isClaimed: Boolean(initialItem?.isClaimed),
        supportPhone: supportPhone.trim(),
        supportEmail: supportEmail.trim(),
        supportUrl: supportUrl.trim(),
        invoiceNumber:
          initialItem?.invoiceNumber || `INV-${Math.floor(100000 + Math.random() * 900000)}`,
        notes: notes.trim(),
        receiptUri,
        receiptLabel: receiptLabel || (receiptUri ? `${name.trim()}_Receipt.jpg` : ''),
      },
    });
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text },
  ];

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={() => onEvent({ type: 'CLOSE_FORM' })}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalBackdrop}
      >
        <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>
                {initialItem ? 'Edit Warranty' : 'Add New Warranty'}
              </Text>
              <Text style={{ fontSize: 11, color: theme.textMuted }}>
                Auto-calculates expiry & attaches receipt photo
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: theme.surfaceAlt }]}
              onPress={() => onEvent({ type: 'CLOSE_FORM' })}
            >
              <X size={16} color={theme.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 12 }}>
            <Text style={[styles.fieldLabel, { color: theme.text }]}>Item Name *</Text>
            <TextInput style={inputStyle} value={name} onChangeText={setName} placeholder="e.g., MacBook Air" placeholderTextColor={theme.textMuted} />

            <View style={styles.twoCol}>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>Brand</Text>
                <TextInput style={inputStyle} value={brand} onChangeText={setBrand} placeholder="Apple" placeholderTextColor={theme.textMuted} />
              </View>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>Retailer</Text>
                <TextInput style={inputStyle} value={retailer} onChangeText={setRetailer} placeholder="Croma" placeholderTextColor={theme.textMuted} />
              </View>
            </View>

            <Text style={[styles.fieldLabel, { color: theme.text }]}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
              {FORM_CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: category === cat ? theme.primary : theme.bg,
                      borderColor: category === cat ? theme.primary : theme.border,
                    },
                  ]}
                  onPress={() => setCategory(cat)}
                >
                  <Text style={[styles.chipText, { color: category === cat ? '#fff' : theme.text }]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.twoCol}>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>Price (₹)</Text>
                <TextInput style={inputStyle} value={price} onChangeText={setPrice} keyboardType="numeric" placeholder="0" placeholderTextColor={theme.textMuted} />
              </View>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>Return Window (d)</Text>
                <TextInput style={inputStyle} value={returnWindowDays} onChangeText={setReturnWindowDays} keyboardType="numeric" placeholder="7" placeholderTextColor={theme.textMuted} />
              </View>
            </View>

            <View style={styles.twoCol}>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>Purchase Date (YYYY-MM-DD)</Text>
                <TextInput style={inputStyle} value={purchaseDate} onChangeText={setPurchaseDate} placeholder="2026-12-31" placeholderTextColor={theme.textMuted} />
              </View>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>Duration (mo)</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {DURATIONS_MONTHS.map((m) => (
                    <TouchableOpacity
                      key={m}
                      style={[
                        styles.cadenceBtn,
                        { backgroundColor: durationMonths === m ? theme.primary : theme.surfaceAlt, marginTop: 4 },
                      ]}
                      onPress={() => setDurationMonths(m)}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '700', color: durationMonths === m ? '#fff' : theme.text }}>
                        {m}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>

            <View style={[styles.infoBox, { backgroundColor: theme.primarySoft, borderColor: theme.primary + '44' }]}>
              <View style={styles.rowCenter}>
                <Calendar size={14} color={theme.primary} />
                <Text style={{ fontSize: 12, color: theme.text, marginLeft: 6 }}>
                  Calculated Expiration:
                </Text>
              </View>
              <Text style={{ fontSize: 12, fontWeight: '800', color: theme.primary }}>
                {formatDisplayDate(previewExp)}
              </Text>
            </View>

            <View style={styles.twoCol}>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>Serial / IMEI</Text>
                <TextInput style={inputStyle} value={serialNumber} onChangeText={setSerialNumber} placeholder="S/N" placeholderTextColor={theme.textMuted} />
              </View>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>Model Number</Text>
                <TextInput style={inputStyle} value={modelNumber} onChangeText={setModelNumber} placeholder="Model" placeholderTextColor={theme.textMuted} />
              </View>
            </View>

            {/* Coverage Toggle */}
            <Text style={[styles.fieldLabel, { color: theme.text }]}>Coverage Type</Text>
            <View style={styles.twoCol}>
              {['Standard Manufacturer', 'Extended / AMC'].map((opt) => (
                <TouchableOpacity
                  key={opt}
                  style={[
                    styles.col,
                    styles.chip,
                    {
                      alignItems: 'center',
                      backgroundColor: coverageType === opt ? theme.primary : theme.bg,
                      borderColor: coverageType === opt ? theme.primary : theme.border,
                    },
                  ]}
                  onPress={() => setCoverageType(opt)}
                >
                  <Text style={[styles.chipText, { color: coverageType === opt ? '#fff' : theme.text }]}>
                    {opt === 'Extended / AMC' ? 'Extended / AMC' : 'Standard'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Receipt Upload */}
            <View style={[styles.infoBox, { backgroundColor: theme.bg, borderColor: theme.border, marginTop: 10 }]}>
              <View style={[styles.rowCenter, { flex: 1 }]}>
                <Camera size={18} color={theme.primary} />
                <Text style={{ fontSize: 12, color: theme.text, marginLeft: 8 }} numberOfLines={1}>
                  {receiptLabel || 'Attach Receipt Photo'}
                </Text>
              </View>
              <TouchableOpacity style={[styles.quickBtn, { backgroundColor: theme.primary }]} onPress={pickImage}>
                <Text style={[styles.quickBtnText, { color: '#fff' }]}>Upload</Text>
              </TouchableOpacity>
            </View>
            {receiptUri && (
              <Image source={{ uri: receiptUri }} style={[styles.receiptImg, { marginTop: 8 }]} resizeMode="contain" />
            )}

            <View style={styles.twoCol}>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>Support Phone</Text>
                <TextInput style={inputStyle} value={supportPhone} onChangeText={setSupportPhone} keyboardType="phone-pad" placeholder="1800-..." placeholderTextColor={theme.textMuted} />
              </View>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.text }]}>Support Email</Text>
                <TextInput style={inputStyle} value={supportEmail} onChangeText={setSupportEmail} keyboardType="email-address" placeholder="support@..." placeholderTextColor={theme.textMuted} />
              </View>
            </View>

            <Text style={[styles.fieldLabel, { color: theme.text }]}>Support Portal URL</Text>
            <TextInput style={inputStyle} value={supportUrl} onChangeText={setSupportUrl} autoCapitalize="none" placeholder="https://..." placeholderTextColor={theme.textMuted} />

            <Text style={[styles.fieldLabel, { color: theme.text }]}>Notes</Text>
            <TextInput
              style={[inputStyle, { height: 68, textAlignVertical: 'top' }]}
              multiline
              value={notes}
              onChangeText={setNotes}
              placeholder="AMC terms, service center notes..."
              placeholderTextColor={theme.textMuted}
            />

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: theme.primary, marginTop: 14, marginBottom: 24 }]}
              onPress={handleSave}
            >
              <Text style={styles.primaryBtnText}>
                {initialItem ? 'Save Changes' : 'Save to WarrantyVault'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ============================================================================
// 7. CLAIM & SUPPORT MODAL
// ============================================================================
function ClaimSupportModal({ visible, item, theme, onEvent }) {
  const [ticketId, setTicketId] = useState('');
  const [note, setNote] = useState('');

  if (!item) return null;
  const cleanPhone = (item.supportPhone || '').replace(/[^+\d]/g, '');

  const handleLog = () => {
    onEvent({
      type: 'ADD_CLAIM_ENTRY',
      warrantyId: item.id,
      entry: {
        date: getTodayStr(),
        ticketId: ticketId.trim() || `CLM-${Math.floor(1000 + Math.random() * 9000)}`,
        status: 'Open',
        note: note.trim() || `Initiated warranty claim with ${item.brand} support`,
      },
    });
    setTicketId('');
    setNote('');
    onEvent({ type: 'CLOSE_CLAIM_SHEET' });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={() => onEvent({ type: 'CLOSE_CLAIM_SHEET' })}>
      <Pressable style={styles.modalBackdrop} onPress={() => onEvent({ type: 'CLOSE_CLAIM_SHEET' })}>
        <Pressable style={[styles.sheet, { backgroundColor: theme.surface, maxHeight: '70%' }]} onPress={() => {}}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={{ fontSize: 10, fontWeight: '800', color: theme.primary }}>
                SUPPORT & CLAIM ASSISTANT
              </Text>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>{item.brand} Support</Text>
            </View>
            <TouchableOpacity
              style={[styles.iconBtn, { backgroundColor: theme.surfaceAlt }]}
              onPress={() => onEvent({ type: 'CLOSE_CLAIM_SHEET' })}
            >
              <X size={16} color={theme.text} />
            </TouchableOpacity>
          </View>

          <View style={[styles.twoCol, { marginTop: 14 }]}>
            <TouchableOpacity
              style={[styles.contactCard, { backgroundColor: theme.primarySoft }]}
              onPress={() => cleanPhone && Linking.openURL(`tel:${cleanPhone}`)}
            >
              <PhoneCall size={18} color={theme.primary} />
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.primary, marginTop: 4 }}>
                Call
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.contactCard, { backgroundColor: theme.primarySoft }]}
              onPress={() => item.supportEmail && Linking.openURL(`mailto:${item.supportEmail}`)}
            >
              <Mail size={18} color={theme.primary} />
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.primary, marginTop: 4 }}>
                Email
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.contactCard, { backgroundColor: theme.primarySoft }]}
              onPress={() => item.supportUrl && Linking.openURL(item.supportUrl)}
            >
              <ExternalLink size={18} color={theme.primary} />
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.primary, marginTop: 4 }}>
                Portal
              </Text>
            </TouchableOpacity>
          </View>

          <TextInput
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text, marginTop: 14 }]}
            value={ticketId}
            onChangeText={setTicketId}
            placeholder="Ticket / RMA number (optional)"
            placeholderTextColor={theme.textMuted}
          />
          <TextInput
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text, marginTop: 8 }]}
            value={note}
            onChangeText={setNote}
            placeholder="Describe issue or service visit..."
            placeholderTextColor={theme.textMuted}
          />
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: theme.primary, marginTop: 12 }]}
            onPress={handleLog}
          >
            <History size={15} color="#fff" />
            <Text style={styles.primaryBtnText}>Add Claim Entry & Mark Claimed</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WarrantyVaultApp />
    </ErrorBoundary>
  );
}

// ============================================================================
// Styles
// ============================================================================
const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex1: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 110 },
  rowCenter: { flexDirection: 'row', alignItems: 'center' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowBetweenTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  brandIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  brandTitle: { fontSize: 16, fontWeight: '800' },
  brandSub: { fontSize: 11, marginTop: 1 },
  pageTitle: { fontSize: 20, fontWeight: '800' },
  iconBtn: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },

  heroCard: { borderRadius: 24, padding: 18, marginBottom: 16 },
  heroLabel: { fontSize: 12, color: '#d1fae5', fontWeight: '600' },
  heroPill: { backgroundColor: 'rgba(255,255,255,0.18)', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 99 },
  heroPillText: { fontSize: 10, color: '#fff', fontWeight: '700' },
  heroValue: { fontSize: 30, fontWeight: '800', color: '#fff', marginTop: 6 },
  heroSub: { fontSize: 11, color: 'rgba(209,250,229,0.9)', marginTop: 2 },
  heroGrid: { flexDirection: 'row', gap: 10, marginTop: 16 },
  heroStatBox: { flex: 1, backgroundColor: 'rgba(0,0,0,0.16)', borderRadius: 16, padding: 12 },
  heroStatAmber: { backgroundColor: 'rgba(251,191,36,0.2)', borderWidth: 1, borderColor: 'rgba(253,230,138,0.35)' },
  heroStatLabel: { fontSize: 11, color: '#d1fae5' },
  heroStatNum: { fontSize: 20, fontWeight: '800', color: '#fff', marginTop: 4 },
  heroStatFoot: { fontSize: 10, color: 'rgba(209,250,229,0.85)', marginTop: 2 },

  alertBanner: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 16, borderWidth: 1, marginBottom: 16 },
  alertBannerIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#fef3c7', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  alertBannerTitle: { fontSize: 12, fontWeight: '700' },
  alertBannerSub: { fontSize: 11, marginTop: 1 },

  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  sectionTitle: { fontSize: 14, fontWeight: '700' },
  linkText: { fontSize: 12, fontWeight: '700' },
  groupLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5, marginTop: 14, marginBottom: 8 },

  swipeContainer: { position: 'relative', marginBottom: 10, borderRadius: 18, overflow: 'hidden' },
  swipeBackdrop: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  card: { borderRadius: 18, borderWidth: 1, padding: 14 },
  itemIconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 14, fontWeight: '700' },
  cardSub: { fontSize: 11, marginTop: 2 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  tagText: { fontSize: 10, fontWeight: '700' },
  progressTrack: { height: 6, borderRadius: 99, overflow: 'hidden', marginVertical: 10 },
  progressFill: { height: 6, borderRadius: 99 },
  actionStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 10,
    marginTop: 10,
  },
  quickBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  quickBtnText: { fontSize: 11, fontWeight: '700' },

  badge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99, borderWidth: 1 },
  badgeDot: { width: 6, height: 6, borderRadius: 99, marginRight: 4 },
  badgeText: { fontSize: 10, fontWeight: '700' },

  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    height: 44,
    marginTop: 12,
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 13 },
  chipRow: { marginTop: 10 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 99, borderWidth: 1, marginRight: 6 },
  statusChip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 10, marginRight: 6 },
  chipText: { fontSize: 11, fontWeight: '700' },
  cadenceBtn: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, marginLeft: 4 },
  cadenceText: { fontSize: 10, fontWeight: '700' },
  urgentPill: { fontSize: 11, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },

  emptyCard: { borderRadius: 22, borderWidth: 1, borderStyle: 'dashed', padding: 28, alignItems: 'center', marginTop: 10 },
  emptyIconBox: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  emptyTitle: { fontSize: 15, fontWeight: '700' },
  emptySub: { fontSize: 12, textAlign: 'center', marginTop: 4, lineHeight: 18 },
  miniEmpty: { padding: 14, borderRadius: 14, borderWidth: 1 },

  smallAddBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, gap: 4 },
  smallAddBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
  },
  primaryBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
  },
  secondaryBtnText: { fontSize: 12, fontWeight: '700' },

  bottomNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    paddingTop: 6,
    paddingBottom: Platform.OS === 'ios' ? 20 : 10,
  },
  navItem: { alignItems: 'center', justifyContent: 'center', minWidth: 60, paddingVertical: 4 },
  navLabel: { fontSize: 10, fontWeight: '600', marginTop: 2 },
  fabWrapper: { alignItems: 'center', marginTop: -24 },
  fab: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: '#059669',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  navBadge: {
    position: 'absolute',
    top: -4,
    right: -8,
    backgroundColor: '#e11d48',
    borderRadius: 99,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  navBadgeText: { color: '#fff', fontSize: 9, fontWeight: '800' },

  toast: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 54 : 18,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15,23,42,0.95)',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 99,
    zIndex: 99,
  },
  toastText: { color: '#fff', fontSize: 12, fontWeight: '600' },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(2,6,23,0.6)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 18, maxHeight: '90%' },
  sheetTitle: { fontSize: 16, fontWeight: '800' },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 10,
  },
  detailCard: { padding: 12, borderRadius: 14, borderWidth: 1, marginTop: 10 },
  microLabel: { fontSize: 9, fontWeight: '700', color: '#94a3b8', letterSpacing: 0.4 },
  specGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  specCell: { width: '48%', padding: 10, borderRadius: 12 },
  claimRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, paddingVertical: 6 },
  receiptImg: { width: '100%', height: 180, borderRadius: 12, backgroundColor: '#fff' },

  fieldLabel: { fontSize: 11, fontWeight: '700', marginTop: 10, marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, height: 42, fontSize: 12 },
  twoCol: { flexDirection: 'row', gap: 8 },
  col: { flex: 1 },
  contactCard: { flex: 1, borderRadius: 14, paddingVertical: 14, alignItems: 'center', justifyContent: 'center' },

  errorContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#f8fafc' },
  errorTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a', marginBottom: 6 },
  errorText: { fontSize: 13, color: '#64748b', textAlign: 'center', marginBottom: 16 },
});