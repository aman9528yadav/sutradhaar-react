import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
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
import { useTheme } from '../dashboard/theme/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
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
  Camera,
  ExternalLink,
  Share2,
  History,
  Tag,
} from 'lucide-react-native';
import {
  STORAGE_KEY,
  PREFS_STORAGE_KEY,
  CATEGORIES,
  FORM_CATEGORIES,
  DURATIONS_MONTHS,
  CADENCE_OPTIONS,
  getTodayStr,
  calculateExpirationDate,
  getWarrantyMetrics,
  formatDisplayDate,
  formatINR,
  getItemIcon,
  getTheme,
} from './warrantyData';
import { WarrantyDetailModal, SpecCell, AddEditModal, ClaimSupportModal } from './warrantyModals';
import { styles } from './warrantyStyles';

// ============================================================================
// Error Boundary
// ============================================================================
export class ErrorBoundary extends React.Component {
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
export function StatusBadge({ status, theme }) {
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
export function WarrantyVaultApp() {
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
export function HomeView({ theme, darkMode, summary, items, cadence, onEvent }) {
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
export function VaultView({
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
export function AlertsView({ theme, alerts, cadence, onEvent }) {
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
export function SwipeableWarrantyCard({ item, theme, onEvent }) {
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

export { WarrantyDetailModal, SpecCell, AddEditModal, ClaimSupportModal };
