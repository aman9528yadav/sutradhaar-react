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
  Linking,
  Share,
  Animated,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../dashboard/theme/ThemeContext';
import {
  Building2,
  Users,
  Wallet,
  BarChart3,
  MoreHorizontal,
  Plus,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Undo2,
  UserCheck,
  Search,
  Phone,
  MessageSquare,
  Bell,
  ArrowUpRight,
  ArrowDownLeft,
  FileText,
  Download,
  QrCode,
  Edit3,
  Trash2,
  X,
  Clock,
  ShieldCheck,
  Copy,
  Share2,
  UserPlus,
  ChevronDown,
} from 'lucide-react-native';

// --- Types ---

type PartyType = 'customer' | 'supplier';
type EntryType = 'gave' | 'got';
type PaymentMode = 'Cash' | 'UPI' | 'Bank' | 'Cheque';
type MainTab = 'parties' | 'cashbook' | 'reports' | 'more';
type PartyFilter = 'all' | 'receivable' | 'payable' | 'settled' | 'overdue';

interface LedgerEntry {
  id: string;
  partyId: string;
  type: EntryType;
  amount: number;
  note: string;
  date: string; // YYYY-MM-DD
  time: string;
  mode: PaymentMode;
  billNo?: string;
  dueDate?: string;
  settled?: boolean;
}

interface Party {
  id: string;
  name: string;
  phone: string;
  type: PartyType;
  gstin?: string;
  address?: string;
  creditLimit?: number;
  createdAt: string;
}

interface CashbookEntry {
  id: string;
  type: 'in' | 'out';
  amount: number;
  category: string;
  note: string;
  date: string;
  time: string;
  mode: PaymentMode;
  partyName?: string;
}

interface BusinessProfile {
  businessName: string;
  ownerName: string;
  phone: string;
  upiId: string;
  gstin: string;
  address: string;
  currency: string;
  defaultReminderDays: number;
}

interface StaffMember {
  id: string;
  name: string;
  role: 'Manager' | 'Staff';
  phone: string;
  active: boolean;
}

interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'info' | 'warning';
}

// --- Constants & Helpers ---

const STORAGE_KEY = 'apna_khata_pro_state_v2';

const todayStr = () => new Date().toISOString().slice(0, 10);
const daysAheadStr = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};
const nowTimeStr = () =>
  new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const INITIAL_BUSINESS: BusinessProfile = {
  businessName: '',
  ownerName: '',
  phone: '',
  upiId: '',
  gstin: '',
  address: '',
  currency: '₹',
  defaultReminderDays: 7,
};

const INITIAL_PARTIES: Party[] = [];
const INITIAL_ENTRIES: LedgerEntry[] = [];
const INITIAL_CASHBOOK: CashbookEntry[] = [];
const INITIAL_STAFF: StaffMember[] = [];

const formatINR = (amount: number, showSign = false) => {
  const absVal = Math.abs(amount);
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: absVal % 1 === 0 ? 0 : 2,
  }).format(absVal);
  if (showSign && amount !== 0) {
    return `${amount > 0 ? '+' : '-'}₹${formatted}`;
  }
  return `${amount < 0 ? '-' : ''}₹${formatted}`;
};

const formatShortDate = (iso: string) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
};

const daysDiffFromToday = (iso: string) => {
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const target = new Date(y, m - 1, d).setHours(0, 0, 0, 0);
  const now = new Date().setHours(0, 0, 0, 0);
  return Math.round((target - now) / (1000 * 60 * 60 * 24));
};

const getPalette = (isDark: boolean) => ({
  outerBg: isDark ? '#03140E' : '#ECFDF5',
  surface: isDark ? '#06281E' : '#FFFFFF',
  bar: isDark ? '#073125' : '#FFFFFF',
  elevated: isDark ? '#09382B' : '#F0FDF4',
  chip: isDark ? '#0D4233' : '#ECFDF5',
  inputBg: isDark ? '#051F17' : '#FFFFFF',
  border: isDark ? '#064E3B' : '#D1FAE5',
  text: isDark ? '#ECFDF5' : '#022C22',
  muted: isDark ? 'rgba(167,243,208,0.72)' : 'rgba(6,95,70,0.75)',
  emerald: '#10B981',
  emeraldDark: '#059669',
  rose: '#F43F5E',
  roseDark: '#E11D48',
  amber: '#F59E0B',
});

// --- Main App ---

export default function App() {
  const { isDark } = useTheme();
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const pal = useMemo(() => getPalette(isDark), [isDark]);

  // Navigation & UI state
  const [activeTab, setActiveTab] = useState<MainTab>('parties');
  const [partySegment, setPartySegment] = useState<PartyType>('customer');
  const [partyFilter, setPartyFilter] = useState<PartyFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPartyId, setSelectedPartyId] = useState<string | null>(null);

  // Core data state
  const [business, setBusiness] = useState<BusinessProfile>(INITIAL_BUSINESS);
  const [parties, setParties] = useState<Party[]>(INITIAL_PARTIES);
  const [entries, setEntries] = useState<LedgerEntry[]>(INITIAL_ENTRIES);
  const [cashbook, setCashbook] = useState<CashbookEntry[]>(INITIAL_CASHBOOK);
  const [staff, setStaff] = useState<StaffMember[]>(INITIAL_STAFF);

  // Modals
  const [showAddPartyModal, setShowAddPartyModal] = useState(false);
  const [editingParty, setEditingParty] = useState<Party | null>(null);
  const [entryModalConfig, setEntryModalConfig] = useState<{
    open: boolean;
    partyId: string;
    type: EntryType;
    editingEntry?: LedgerEntry | null;
  }>({ open: false, partyId: '', type: 'gave', editingEntry: null });

  const [showCashModal, setShowCashModal] = useState<'in' | 'out' | null>(null);
  const [showQrModal, setShowQrModal] = useState<{
    open: boolean;
    amount?: number;
    partyName?: string;
  }>({ open: false });
  const [reminderParty, setReminderParty] = useState<Party | null>(null);
  const [showBusinessModal, setShowBusinessModal] = useState(false);
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [reportPeriod, setReportPeriod] = useState<'all' | '7d' | '30d'>('30d');
  const [cashFilterMode, setCashFilterMode] = useState<'all' | PaymentMode>('all');

  // Undo & Toasts
  const [deletedSnapshot, setDeletedSnapshot] = useState<{
    label: string;
    entries: LedgerEntry[];
    cashbook: CashbookEntry[];
    parties: Party[];
  } | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastCounter = useRef(1);

  const pushToast = (text: string, tone: 'success' | 'info' | 'warning' = 'success') => {
    const id = toastCounter.current++;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  };

  // Load persisted state
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed.business) setBusiness({ ...INITIAL_BUSINESS, ...parsed.business });
        if (Array.isArray(parsed.parties)) setParties(parsed.parties);
        if (Array.isArray(parsed.entries)) setEntries(parsed.entries);
        if (Array.isArray(parsed.cashbook)) setCashbook(parsed.cashbook);
        if (Array.isArray(parsed.staff)) setStaff(parsed.staff);
      } catch {
        // Ignore storage errors
      }
    })();
  }, []);

  // Save state
  useEffect(() => {
    AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ business, parties, entries, cashbook, staff })
    ).catch(() => {});
  }, [business, parties, entries, cashbook, staff]);

  // --- Balance Calculations ---

  const partyBalances = useMemo(() => {
    const map: Record<
      string,
      {
        net: number;
        gaveTotal: number;
        gotTotal: number;
        lastEntryDate: string;
        overdueAmount: number;
        nextDueDate: string | null;
      }
    > = {};

    parties.forEach((p) => {
      map[p.id] = {
        net: 0,
        gaveTotal: 0,
        gotTotal: 0,
        lastEntryDate: p.createdAt,
        overdueAmount: 0,
        nextDueDate: null,
      };
    });

    entries.forEach((e) => {
      if (!map[e.partyId]) return;
      if (e.type === 'gave') map[e.partyId].gaveTotal += e.amount;
      else map[e.partyId].gotTotal += e.amount;

      if (e.date >= map[e.partyId].lastEntryDate) {
        map[e.partyId].lastEntryDate = e.date;
      }

      if (e.dueDate && !e.settled) {
        const diff = daysDiffFromToday(e.dueDate);
        if (diff !== null && diff < 0) map[e.partyId].overdueAmount += e.amount;
        if (!map[e.partyId].nextDueDate || e.dueDate < map[e.partyId].nextDueDate!) {
          map[e.partyId].nextDueDate = e.dueDate;
        }
      }
    });

    parties.forEach((p) => {
      const m = map[p.id];
      m.net = p.type === 'customer' ? m.gaveTotal - m.gotTotal : m.gotTotal - m.gaveTotal;
    });

    return map;
  }, [parties, entries]);

  const summaryStats = useMemo(() => {
    let toReceive = 0;
    let toPay = 0;
    let overdueCount = 0;

    parties.forEach((p) => {
      const bal = partyBalances[p.id]?.net || 0;
      if (p.type === 'customer') {
        if (bal > 0) toReceive += bal;
        else if (bal < 0) toPay += Math.abs(bal);
      } else {
        if (bal > 0) toPay += bal;
        else if (bal < 0) toReceive += Math.abs(bal);
      }
      if ((partyBalances[p.id]?.overdueAmount || 0) > 0 && Math.abs(bal) > 0) {
        overdueCount += 1;
      }
    });

    const cashInTotal = cashbook.filter((c) => c.type === 'in').reduce((a, c) => a + c.amount, 0);
    const cashOutTotal = cashbook.filter((c) => c.type === 'out').reduce((a, c) => a + c.amount, 0);
    const todayIn = cashbook
      .filter((c) => c.type === 'in' && c.date === todayStr())
      .reduce((a, c) => a + c.amount, 0);
    const todayOut = cashbook
      .filter((c) => c.type === 'out' && c.date === todayStr())
      .reduce((a, c) => a + c.amount, 0);

    return {
      toReceive,
      toPay,
      overdueCount,
      cashInTotal,
      cashOutTotal,
      netCashInHand: cashInTotal - cashOutTotal,
      todayIn,
      todayOut,
    };
  }, [parties, partyBalances, cashbook]);

  // --- Mutations ---

  const triggerUndoSnapshot = (label: string) => {
    setDeletedSnapshot({
      label,
      entries: [...entries],
      cashbook: [...cashbook],
      parties: [...parties],
    });
  };

  const handleUndo = () => {
    if (!deletedSnapshot) return;
    setEntries(deletedSnapshot.entries);
    setCashbook(deletedSnapshot.cashbook);
    setParties(deletedSnapshot.parties);
    pushToast(`Restored: ${deletedSnapshot.label}`, 'info');
    setDeletedSnapshot(null);
  };

  const handleSaveParty = (partyData: Omit<Party, 'id' | 'createdAt'>, existingId?: string) => {
    if (existingId) {
      setParties((prev) => prev.map((p) => (p.id === existingId ? { ...p, ...partyData } : p)));
      pushToast('Party details updated');
    } else {
      const newParty: Party = {
        ...partyData,
        id: `p-${Date.now()}`,
        createdAt: todayStr(),
      };
      setParties((prev) => [newParty, ...prev]);
      setPartySegment(newParty.type);
      pushToast(`${newParty.name} added`);
    }
    setShowAddPartyModal(false);
    setEditingParty(null);
  };

  const handleDeleteParty = (partyId: string) => {
    const target = parties.find((p) => p.id === partyId);
    triggerUndoSnapshot(target?.name || 'Party');
    setParties((prev) => prev.filter((p) => p.id !== partyId));
    setEntries((prev) => prev.filter((e) => e.partyId !== partyId));
    if (selectedPartyId === partyId) setSelectedPartyId(null);
    pushToast('Party removed', 'warning');
  };

  const handleSaveLedgerEntry = (
    payload: {
      partyId: string;
      type: EntryType;
      amount: number;
      note: string;
      date: string;
      mode: PaymentMode;
      billNo?: string;
      dueDate?: string;
      syncCashbook?: boolean;
    },
    editingId?: string
  ) => {
    const party = parties.find((p) => p.id === payload.partyId);
    if (editingId) {
      setEntries((prev) =>
        prev.map((e) =>
          e.id === editingId
            ? {
                ...e,
                type: payload.type,
                amount: payload.amount,
                note: payload.note,
                date: payload.date,
                mode: payload.mode,
                billNo: payload.billNo,
                dueDate: payload.dueDate,
              }
            : e
        )
      );
      pushToast('Entry updated');
    } else {
      const newEntry: LedgerEntry = {
        id: `e-${Date.now()}`,
        partyId: payload.partyId,
        type: payload.type,
        amount: payload.amount,
        note:
          payload.note.trim() ||
          (payload.type === 'gave' ? 'Udhaar / Payment given' : 'Payment / Goods received'),
        date: payload.date,
        time: nowTimeStr(),
        mode: payload.mode,
        billNo: payload.billNo?.trim() || undefined,
        dueDate: payload.dueDate || undefined,
      };
      setEntries((prev) => [newEntry, ...prev]);

      if (payload.syncCashbook && party) {
        const isCashIn =
          (party.type === 'customer' && payload.type === 'got') ||
          (party.type === 'supplier' && payload.type === 'gave');
        const cbItem: CashbookEntry = {
          id: `c-${Date.now() + 1}`,
          type: isCashIn ? 'in' : 'out',
          amount: payload.amount,
          category: party.type === 'customer' ? 'Party Collection' : 'Supplier Payment',
          note: `${party.name}${payload.note ? ` — ${payload.note}` : ''}`,
          date: payload.date,
          time: nowTimeStr(),
          mode: payload.mode,
          partyName: party.name,
        };
        setCashbook((prev) => [cbItem, ...prev]);
      }
      pushToast(`${formatINR(payload.amount)} recorded for ${party?.name || 'Party'}`);
    }
    setEntryModalConfig({ open: false, partyId: '', type: 'gave', editingEntry: null });
  };

  const handleDeleteLedgerEntry = (entryId: string) => {
    triggerUndoSnapshot('Ledger Entry');
    setEntries((prev) => prev.filter((e) => e.id !== entryId));
    pushToast('Entry deleted', 'warning');
  };

  const handleAddCashEntry = (data: {
    type: 'in' | 'out';
    amount: number;
    category: string;
    note: string;
    date: string;
    mode: PaymentMode;
    partyName?: string;
  }) => {
    const item: CashbookEntry = {
      id: `c-${Date.now()}`,
      ...data,
      note: data.note.trim() || data.category,
      time: nowTimeStr(),
    };
    setCashbook((prev) => [item, ...prev]);
    setShowCashModal(null);
    pushToast(`${data.type === 'in' ? 'Cash In' : 'Cash Out'} of ${formatINR(data.amount)} saved`);
  };

  const handleDeleteCashEntry = (id: string) => {
    triggerUndoSnapshot('Cashbook Entry');
    setCashbook((prev) => prev.filter((c) => c.id !== id));
    pushToast('Cash entry deleted', 'warning');
  };

  const exportLedgerCsv = async () => {
    const header = ['Date', 'Time', 'Party', 'Type', 'Mode', 'Amount', 'BillNo', 'Note'];
    const rows = entries.map((e) => {
      const pName = parties.find((p) => p.id === e.partyId)?.name || 'Unknown';
      return [
        e.date,
        e.time,
        `"${pName.replace(/"/g, '""')}"`,
        e.type,
        e.mode,
        e.amount,
        e.billNo || '',
        `"${(e.note || '').replace(/"/g, '""')}"`,
      ].join(',');
    });
    const csv = [header.join(','), ...rows].join('\n');
    try {
      await Share.share({
        title: `${business.businessName || 'khata'}_${todayStr()}.csv`,
        message: csv,
      });
      pushToast('Ledger CSV ready to share');
    } catch {
      pushToast('Unable to share CSV', 'warning');
    }
  };

  // --- Filtered Data ---

  const filteredParties = useMemo(() => {
    return parties
      .filter((p) => p.type === partySegment)
      .filter((p) => {
        const bal = partyBalances[p.id]?.net || 0;
        const overdue = partyBalances[p.id]?.overdueAmount || 0;
        if (partyFilter === 'receivable') return bal > 0;
        if (partyFilter === 'payable') return bal < 0;
        if (partyFilter === 'settled') return bal === 0;
        if (partyFilter === 'overdue') return overdue > 0 && bal !== 0;
        return true;
      })
      .filter((p) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.phone.includes(q) ||
          (p.address && p.address.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => Math.abs(partyBalances[b.id]?.net || 0) - Math.abs(partyBalances[a.id]?.net || 0));
  }, [parties, partySegment, partyFilter, searchQuery, partyBalances]);

  const selectedParty = useMemo(
    () => parties.find((p) => p.id === selectedPartyId) || null,
    [parties, selectedPartyId]
  );

  const selectedPartyEntries = useMemo(() => {
    if (!selectedPartyId) return [];
    return entries
      .filter((e) => e.partyId === selectedPartyId)
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  }, [entries, selectedPartyId]);

  const renderToasts = () => (
    <View pointerEvents="box-none" style={styles.toastContainer}>
      {deletedSnapshot && (
        <View style={styles.undoToast}>
          <Text style={styles.toastText} numberOfLines={1}>
            Deleted "{deletedSnapshot.label}"
          </Text>
          <TouchableOpacity onPress={handleUndo} style={styles.undoBtn}>
            <Undo2 size={14} color="#FCD34D" />
            <Text style={styles.undoText}>UNDO</Text>
          </TouchableOpacity>
        </View>
      )}
      {toasts.map((t) => (
        <View
          key={t.id}
          style={[
            styles.toastItem,
            { backgroundColor: t.tone === 'warning' ? '#451A03' : '#022C22' },
          ]}
        >
          <CheckCircle2 size={14} color="#34D399" />
          <Text style={styles.toastText}>{t.text}</Text>
        </View>
      ))}
    </View>
  );

  const renderModals = () => (
    <>
      <PartyFormModal
        visible={showAddPartyModal || !!editingParty}
        isDark={isDark}
        initialParty={editingParty}
        defaultType={partySegment}
        onClose={() => {
          setShowAddPartyModal(false);
          setEditingParty(null);
        }}
        onSave={(data) => handleSaveParty(data, editingParty?.id)}
        onDelete={
          editingParty
            ? () => {
                handleDeleteParty(editingParty.id);
                setEditingParty(null);
              }
            : undefined
        }
      />

      <LedgerEntryModal
        visible={entryModalConfig.open}
        isDark={isDark}
        parties={parties}
        initialPartyId={entryModalConfig.partyId}
        initialType={entryModalConfig.type}
        editingEntry={entryModalConfig.editingEntry || null}
        defaultReminderDays={business.defaultReminderDays}
        onClose={() =>
          setEntryModalConfig({ open: false, partyId: '', type: 'gave', editingEntry: null })
        }
        onSave={(payload) => handleSaveLedgerEntry(payload, entryModalConfig.editingEntry?.id)}
        onDelete={
          entryModalConfig.editingEntry
            ? () => handleDeleteLedgerEntry(entryModalConfig.editingEntry!.id)
            : undefined
        }
      />

      <CashbookModal
        visible={!!showCashModal}
        isDark={isDark}
        type={showCashModal || 'in'}
        onClose={() => setShowCashModal(null)}
        onSave={handleAddCashEntry}
      />

      <UpiQrModal
        visible={showQrModal.open}
        isDark={isDark}
        business={business}
        initialAmount={showQrModal.amount}
        partyName={showQrModal.partyName}
        onClose={() => setShowQrModal({ open: false })}
        onCopy={(msg) => pushToast(msg)}
      />

      <ReminderModal
        visible={!!reminderParty}
        isDark={isDark}
        party={reminderParty}
        balance={reminderParty ? partyBalances[reminderParty.id]?.net || 0 : 0}
        business={business}
        onClose={() => setReminderParty(null)}
        onSent={(msg) => pushToast(msg)}
      />

      <BusinessProfileModal
        visible={showBusinessModal}
        isDark={isDark}
        business={business}
        onClose={() => setShowBusinessModal(false)}
        onSave={(updated) => {
          setBusiness(updated);
          setShowBusinessModal(false);
          pushToast('Business profile saved');
        }}
      />

      <StaffModal
        visible={showStaffModal}
        isDark={isDark}
        staff={staff}
        onClose={() => setShowStaffModal(false)}
        onToggleActive={(id) => {
          setStaff((prev) => prev.map((s) => (s.id === id ? { ...s, active: !s.active } : s)));
          pushToast('Staff status updated');
        }}
        onAddStaff={(member) => {
          setStaff((prev) => [...prev, { ...member, id: `s-${Date.now()}` }]);
          pushToast(`${member.name} added`);
        }}
      />
    </>
  );

  // --- Party Detail Ledger View ---

  if (selectedParty) {
    const balInfo = partyBalances[selectedParty.id] || {
      net: 0,
      gaveTotal: 0,
      gotTotal: 0,
      lastEntryDate: selectedParty.createdAt,
      overdueAmount: 0,
      nextDueDate: null,
    };
    const isCustomer = selectedParty.type === 'customer';
    const balanceLabel =
      balInfo.net === 0
        ? 'Settled'
        : isCustomer
        ? balInfo.net > 0
          ? 'You will get'
          : 'Advance / You owe'
        : balInfo.net > 0
        ? 'You will give'
        : 'Advance / Supplier owes';
    const balancePositive = isCustomer ? balInfo.net > 0 : balInfo.net < 0;

    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: pal.outerBg }]}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <Animated.View style={[styles.shell, { backgroundColor: pal.surface, opacity: fadeAnim }]}>
          <View style={[styles.header, { backgroundColor: pal.bar, borderBottomColor: pal.border }]}>
            <View style={styles.rowLeft}>
              <TouchableOpacity onPress={() => setSelectedPartyId(null)} style={styles.iconBtn}>
                <ChevronLeft size={22} color={pal.text} />
              </TouchableOpacity>
              <View style={styles.flex1}>
                <View style={styles.rowInline}>
                  <Text style={[styles.headerTitle, { color: pal.text }]} numberOfLines={1}>
                    {selectedParty.name}
                  </Text>
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: isCustomer ? pal.chip : isDark ? '#451A03' : '#FEF3C7' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.badgeText,
                        { color: isCustomer ? pal.emerald : '#D97706' },
                      ]}
                    >
                      {selectedParty.type}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.headerSub, { color: pal.muted }]} numberOfLines={1}>
                  {selectedParty.phone}
                  {selectedParty.address ? ` • ${selectedParty.address}` : ''}
                </Text>
              </View>
            </View>
            <View style={styles.rowRight}>
              {!!selectedParty.phone && (
                <TouchableOpacity
                  onPress={() => Linking.openURL(`tel:${selectedParty.phone}`)}
                  style={styles.iconBtn}
                >
                  <Phone size={18} color={pal.emerald} />
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={() => setReminderParty(selectedParty)} style={styles.iconBtn}>
                <Bell size={18} color={pal.amber} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setEditingParty(selectedParty)} style={styles.iconBtn}>
                <Edit3 size={18} color={pal.emerald} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={[styles.detailBanner, { backgroundColor: pal.elevated, borderBottomColor: pal.border }]}>
            <View style={styles.spaceBetween}>
              <View>
                <Text style={[styles.smallLabel, { color: pal.muted }]}>{balanceLabel}</Text>
                <Text
                  style={[
                    styles.bannerAmount,
                    {
                      color:
                        balInfo.net === 0
                          ? pal.emerald
                          : balancePositive
                          ? pal.emerald
                          : pal.rose,
                    },
                  ]}
                >
                  {formatINR(Math.abs(balInfo.net))}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 6 }}>
                {balInfo.net !== 0 && (
                  <TouchableOpacity
                    onPress={() =>
                      setShowQrModal({
                        open: true,
                        amount: Math.abs(balInfo.net),
                        partyName: selectedParty.name,
                      })
                    }
                    style={[styles.qrPill, { backgroundColor: pal.chip, borderColor: pal.border }]}
                  >
                    <QrCode size={14} color={pal.emerald} />
                    <Text style={[styles.qrPillText, { color: pal.text }]}>Collect UPI</Text>
                  </TouchableOpacity>
                )}
                {balInfo.nextDueDate && balInfo.net !== 0 && (
                  <Text style={[styles.dueTag, { color: (daysDiffFromToday(balInfo.nextDueDate) ?? 0) < 0 ? pal.rose : pal.amber }]}>
                    Due {formatShortDate(balInfo.nextDueDate)}
                  </Text>
                )}
              </View>
            </View>

            {!!selectedParty.creditLimit && selectedParty.creditLimit > 0 && (
              <View style={{ marginTop: 10 }}>
                <View style={styles.spaceBetween}>
                  <Text style={[styles.smallLabel, { color: pal.muted }]}>Credit Limit Usage</Text>
                  <Text style={[styles.smallLabel, { color: pal.muted }]}>
                    {formatINR(Math.max(0, balInfo.net))} / {formatINR(selectedParty.creditLimit)}
                  </Text>
                </View>
                <View style={[styles.progressTrack, { backgroundColor: pal.border }]}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${Math.min(100, (Math.max(0, balInfo.net) / selectedParty.creditLimit) * 100)}%`,
                        backgroundColor: Math.max(0, balInfo.net) > selectedParty.creditLimit ? pal.rose : pal.emerald,
                      },
                    ]}
                  />
                </View>
              </View>
            )}
          </View>

          <View style={[styles.colHeader, { backgroundColor: pal.bar, borderBottomColor: pal.border }]}>
            <Text style={[styles.colHeaderText, { flex: 2, color: pal.muted }]}>ENTRY & DATE</Text>
            <Text style={[styles.colHeaderText, { flex: 1, textAlign: 'right', color: pal.rose }]}>
              {isCustomer ? 'YOU GAVE' : 'YOU PAID'}
            </Text>
            <Text style={[styles.colHeaderText, { flex: 1, textAlign: 'right', color: pal.emerald }]}>
              {isCustomer ? 'YOU GOT' : 'GOODS/CR'}
            </Text>
          </View>

          <FlatList
            data={selectedPartyEntries}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingBottom: 16 }}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <FileText size={38} color={pal.border} />
                <Text style={[styles.emptyTitle, { color: pal.text }]}>No entries yet</Text>
                <Text style={[styles.emptySub, { color: pal.muted }]}>
                  Tap the buttons below to record udhaar or payment.
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const isGave = item.type === 'gave';
              return (
                <TouchableOpacity
                  onPress={() =>
                    setEntryModalConfig({
                      open: true,
                      partyId: selectedParty.id,
                      type: item.type,
                      editingEntry: item,
                    })
                  }
                  style={[styles.entryRow, { borderBottomColor: pal.border }]}
                >
                  <View style={{ flex: 2, paddingRight: 8 }}>
                    <Text style={[styles.entryNote, { color: pal.text }]} numberOfLines={1}>
                      {item.note || (isGave ? 'Given' : 'Received')}
                    </Text>
                    <View style={styles.rowInline}>
                      <Text style={[styles.entryMeta, { color: pal.muted }]}>
                        {formatShortDate(item.date)} • {item.time}
                      </Text>
                      <View style={[styles.modeBadge, { backgroundColor: pal.chip }]}>
                        <Text style={[styles.modeBadgeText, { color: pal.emerald }]}>{item.mode}</Text>
                      </View>
                    </View>
                  </View>
                  <Text style={[styles.entryAmt, { flex: 1, textAlign: 'right', color: pal.rose }]}>
                    {isGave ? formatINR(item.amount) : '—'}
                  </Text>
                  <Text style={[styles.entryAmt, { flex: 1, textAlign: 'right', color: pal.emerald }]}>
                    {!isGave ? formatINR(item.amount) : '—'}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />

          <View style={[styles.bottomActions, { backgroundColor: pal.bar, borderTopColor: pal.border }]}>
            <TouchableOpacity
              onPress={() =>
                setEntryModalConfig({ open: true, partyId: selectedParty.id, type: 'gave', editingEntry: null })
              }
              style={[styles.ctaBtn, { backgroundColor: pal.roseDark }]}
            >
              <ArrowUpRight size={16} color="#FFFFFF" />
              <Text style={styles.ctaText}>{isCustomer ? 'You Gave ₹' : 'You Paid ₹'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() =>
                setEntryModalConfig({ open: true, partyId: selectedParty.id, type: 'got', editingEntry: null })
              }
              style={[styles.ctaBtn, { backgroundColor: pal.emeraldDark }]}
            >
              <ArrowDownLeft size={16} color="#FFFFFF" />
              <Text style={styles.ctaText}>{isCustomer ? 'You Got ₹' : 'You Got Goods ₹'}</Text>
            </TouchableOpacity>
          </View>

          {renderModals()}
          {renderToasts()}
        </Animated.View>
      </SafeAreaView>
    );
  }

  // --- Main App Shell ---

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: pal.outerBg }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Animated.View style={[styles.shell, { backgroundColor: pal.surface, opacity: fadeAnim }]}>
        {/* Top Header */}
        <View style={[styles.header, { backgroundColor: pal.bar, borderBottomColor: pal.border }]}>
          <TouchableOpacity onPress={() => setShowBusinessModal(true)} style={styles.rowLeft}>
            <View style={styles.brandAvatar}>
              <Text style={styles.brandAvatarText}>
                {(business.businessName.trim() || 'K').slice(0, 1).toUpperCase()}
              </Text>
            </View>
            <View>
              <View style={styles.rowInline}>
                <Text style={[styles.headerTitle, { color: pal.text }]} numberOfLines={1}>
                  {business.businessName.trim() || 'Apna Khata Pro'}
                </Text>
                <ChevronDown size={14} color={pal.muted} />
              </View>
              <Text style={[styles.headerSub, { color: pal.muted }]} numberOfLines={1}>
                {business.ownerName.trim() ? `${business.ownerName.trim()} • ` : ''}Ledger
              </Text>
            </View>
          </TouchableOpacity>

          <View style={styles.rowRight}>
            <TouchableOpacity
              onPress={() => setShowQrModal({ open: true })}
              style={[styles.qrPill, { backgroundColor: pal.chip, borderColor: pal.border }]}
            >
              <QrCode size={15} color={pal.emerald} />
              <Text style={[styles.qrPillText, { color: pal.text }]}>QR</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* TAB 1: PARTIES */}
        {activeTab === 'parties' && (
          <View style={styles.flex1}>
            <View style={[styles.summaryStrip, { borderBottomColor: pal.border }]}>
              <TouchableOpacity
                onPress={() => {
                  setPartySegment('customer');
                  setPartyFilter(partyFilter === 'receivable' ? 'all' : 'receivable');
                }}
                style={[styles.summaryHalf, { borderRightColor: pal.border }]}
              >
                <Text style={[styles.smallLabel, { color: pal.muted }]}>You will get (Lena Hai)</Text>
                <Text style={[styles.summaryAmt, { color: pal.emerald }]}>
                  {formatINR(summaryStats.toReceive)}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setPartySegment('supplier');
                  setPartyFilter(partyFilter === 'payable' ? 'all' : 'payable');
                }}
                style={styles.summaryHalf}
              >
                <Text style={[styles.smallLabel, { color: pal.muted }]}>You will give (Dena Hai)</Text>
                <Text style={[styles.summaryAmt, { color: pal.rose }]}>
                  {formatINR(summaryStats.toPay)}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.filterBox, { backgroundColor: pal.elevated, borderBottomColor: pal.border }]}>
              <View style={[styles.segmentWrap, { backgroundColor: pal.inputBg, borderColor: pal.border }]}>
                {(['customer', 'supplier'] as PartyType[]).map((seg) => {
                  const active = partySegment === seg;
                  const count = parties.filter((p) => p.type === seg).length;
                  return (
                    <TouchableOpacity
                      key={seg}
                      onPress={() => {
                        setPartySegment(seg);
                        setPartyFilter('all');
                      }}
                      style={[styles.segmentBtn, active && { backgroundColor: pal.chip }]}
                    >
                      {seg === 'customer' ? (
                        <Users size={14} color={active ? pal.emerald : pal.muted} />
                      ) : (
                        <Building2 size={14} color={active ? pal.emerald : pal.muted} />
                      )}
                      <Text style={[styles.segmentText, { color: active ? pal.text : pal.muted }]}>
                        {seg === 'customer' ? `Customers (${count})` : `Suppliers (${count})`}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={[styles.searchRow, { backgroundColor: pal.inputBg, borderColor: pal.border }]}>
                <Search size={15} color={pal.muted} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder={`Search ${partySegment} by name or phone...`}
                  placeholderTextColor={pal.muted}
                  style={[styles.searchInput, { color: pal.text }]}
                />
                {!!searchQuery && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <X size={14} color={pal.muted} />
                  </TouchableOpacity>
                )}
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'receivable', label: 'To Collect' },
                    { id: 'payable', label: 'To Pay' },
                    { id: 'overdue', label: `Overdue (${summaryStats.overdueCount})` },
                    { id: 'settled', label: 'Settled' },
                  ] as { id: PartyFilter; label: string }[]
                ).map((chip) => {
                  const active = partyFilter === chip.id;
                  return (
                    <TouchableOpacity
                      key={chip.id}
                      onPress={() => setPartyFilter(chip.id)}
                      style={[
                        styles.chipBtn,
                        {
                          backgroundColor: active ? pal.emeraldDark : pal.chip,
                          borderColor: active ? pal.emeraldDark : pal.border,
                        },
                      ]}
                    >
                      <Text style={[styles.chipText, { color: active ? '#FFFFFF' : pal.text }]}>
                        {chip.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            <FlatList
              data={filteredParties}
              keyExtractor={(p) => p.id}
              contentContainerStyle={{ paddingBottom: 88 }}
              ListEmptyComponent={
                <View style={styles.emptyState}>
                  <UserPlus size={38} color={pal.border} />
                  <Text style={[styles.emptyTitle, { color: pal.text }]}>No {partySegment}s match</Text>
                  <Text style={[styles.emptySub, { color: pal.muted }]}>
                    Try clearing filters or add a new {partySegment}.
                  </Text>
                </View>
              }
              renderItem={({ item: party }) => {
                const info = partyBalances[party.id] || { net: 0, lastEntryDate: party.createdAt, overdueAmount: 0 };
                const isCust = party.type === 'customer';
                const subLabel =
                  info.net === 0
                    ? 'Settled'
                    : isCust
                    ? info.net > 0
                      ? 'Lena Hai'
                      : 'Advance'
                    : info.net > 0
                    ? 'Dena Hai'
                    : 'Advance';
                const amtColor =
                  info.net === 0
                    ? pal.muted
                    : isCust
                    ? info.net > 0
                      ? pal.emerald
                      : pal.rose
                    : info.net > 0
                    ? pal.rose
                    : pal.emerald;

                return (
                  <TouchableOpacity
                    onPress={() => setSelectedPartyId(party.id)}
                    style={[styles.partyRow, { borderBottomColor: pal.border }]}
                  >
                    <View style={styles.rowLeft}>
                      <View
                        style={[
                          styles.avatar,
                          { backgroundColor: isCust ? pal.chip : isDark ? '#451A03' : '#FEF3C7' },
                        ]}
                      >
                        <Text style={{ fontWeight: '800', color: isCust ? pal.emerald : '#D97706' }}>
                          {party.name.slice(0, 1).toUpperCase()}
                        </Text>
                      </View>
                      <View>
                        <View style={styles.rowInline}>
                          <Text style={[styles.partyName, { color: pal.text }]}>{party.name}</Text>
                          {info.overdueAmount > 0 && info.net !== 0 && (
                            <Text style={styles.dueMini}>Due</Text>
                          )}
                        </View>
                        <Text style={[styles.partyMeta, { color: pal.muted }]}>
                          {formatShortDate(info.lastEntryDate)}
                          {party.phone ? ` • ${party.phone}` : ''}
                        </Text>
                      </View>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[styles.partyAmt, { color: amtColor }]}>
                        {formatINR(Math.abs(info.net))}
                      </Text>
                      <Text style={[styles.smallLabel, { color: pal.muted }]}>{subLabel}</Text>
                    </View>
                  </TouchableOpacity>
                );
              }}
            />

            <TouchableOpacity
              onPress={() => {
                setEditingParty(null);
                setShowAddPartyModal(true);
              }}
              style={[styles.fab, { backgroundColor: pal.emeraldDark }]}
            >
              <Plus size={16} color="#FFFFFF" />
              <Text style={styles.fabText}>
                Add {partySegment === 'customer' ? 'Customer' : 'Supplier'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* TAB 2: CASHBOOK */}
        {activeTab === 'cashbook' && (
          <View style={styles.flex1}>
            <View style={[styles.cashCard, { backgroundColor: pal.elevated, borderBottomColor: pal.border }]}>
              <View style={styles.spaceBetween}>
                <View>
                  <Text style={[styles.smallLabel, { color: pal.muted }]}>Net Cash / Balance in Hand</Text>
                  <Text style={[styles.bannerAmount, { color: pal.text }]}>
                    {formatINR(summaryStats.netCashInHand)}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.smallLabel, { color: pal.muted }]}>Today</Text>
                  <Text style={{ fontWeight: '700', fontSize: 12 }}>
                    <Text style={{ color: pal.emerald }}>+{formatINR(summaryStats.todayIn)} </Text>
                    <Text style={{ color: pal.rose }}>-{formatINR(summaryStats.todayOut)}</Text>
                  </Text>
                </View>
              </View>
              <View style={styles.rowGap8}>
                <View style={[styles.cashBox, { backgroundColor: pal.surface, borderColor: pal.border }]}>
                  <Text style={[styles.smallLabel, { color: pal.muted }]}>Total Cash In</Text>
                  <Text style={[styles.cashBoxAmt, { color: pal.emerald }]}>
                    +{formatINR(summaryStats.cashInTotal)}
                  </Text>
                </View>
                <View style={[styles.cashBox, { backgroundColor: pal.surface, borderColor: pal.border }]}>
                  <Text style={[styles.smallLabel, { color: pal.muted }]}>Total Cash Out</Text>
                  <Text style={[styles.cashBoxAmt, { color: pal.rose }]}>
                    -{formatINR(summaryStats.cashOutTotal)}
                  </Text>
                </View>
              </View>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={[styles.modeBar, { borderBottomColor: pal.border }]}
              contentContainerStyle={{ gap: 6 }}
            >
              {(['all', 'Cash', 'UPI', 'Bank', 'Cheque'] as const).map((m) => {
                const active = cashFilterMode === m;
                return (
                  <TouchableOpacity
                    key={m}
                    onPress={() => setCashFilterMode(m)}
                    style={[
                      styles.chipBtn,
                      {
                        backgroundColor: active ? pal.emeraldDark : pal.chip,
                        borderColor: active ? pal.emeraldDark : pal.border,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: active ? '#FFFFFF' : pal.text }]}>
                      {m === 'all' ? 'All Modes' : m}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <FlatList
              data={cashbook.filter((c) => cashFilterMode === 'all' || c.mode === cashFilterMode)}
              keyExtractor={(c) => c.id}
              renderItem={({ item }) => (
                <View style={[styles.partyRow, { borderBottomColor: pal.border }]}>
                  <View style={styles.rowLeft}>
                    <View
                      style={[
                        styles.avatar,
                        { backgroundColor: item.type === 'in' ? pal.chip : isDark ? '#4C0519' : '#FFE4E6' },
                      ]}
                    >
                      {item.type === 'in' ? (
                        <ArrowDownLeft size={16} color={pal.emerald} />
                      ) : (
                        <ArrowUpRight size={16} color={pal.rose} />
                      )}
                    </View>
                    <View>
                      <Text style={[styles.partyName, { color: pal.text }]}>{item.note}</Text>
                      <Text style={[styles.partyMeta, { color: pal.muted }]}>
                        {item.category} • {formatShortDate(item.date)} • {item.mode}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.rowRight}>
                    <Text
                      style={[
                        styles.partyAmt,
                        { color: item.type === 'in' ? pal.emerald : pal.rose },
                      ]}
                    >
                      {item.type === 'in' ? '+' : '-'}
                      {formatINR(item.amount)}
                    </Text>
                    <TouchableOpacity onPress={() => handleDeleteCashEntry(item.id)} style={{ padding: 4 }}>
                      <Trash2 size={14} color={pal.muted} />
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            />

            <View style={[styles.bottomActions, { backgroundColor: pal.bar, borderTopColor: pal.border }]}>
              <TouchableOpacity
                onPress={() => setShowCashModal('in')}
                style={[styles.ctaBtn, { backgroundColor: pal.emeraldDark }]}
              >
                <Plus size={16} color="#FFFFFF" />
                <Text style={styles.ctaText}>Cash In</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setShowCashModal('out')}
                style={[styles.ctaBtn, { backgroundColor: pal.roseDark }]}
              >
                <Plus size={16} color="#FFFFFF" />
                <Text style={styles.ctaText}>Cash Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* TAB 3: REPORTS */}
        {activeTab === 'reports' && (
          <ScrollView contentContainerStyle={styles.scrollPad}>
            <View style={styles.spaceBetween}>
              <View>
                <Text style={[styles.sectionTitle, { color: pal.text }]}>Business Statement</Text>
                <Text style={[styles.smallLabel, { color: pal.muted }]}>
                  Receivables, payables & payment modes
                </Text>
              </View>
              <View style={[styles.periodRow, { backgroundColor: pal.inputBg, borderColor: pal.border }]}>
                {(['7d', '30d', 'all'] as const).map((p) => (
                  <TouchableOpacity
                    key={p}
                    onPress={() => setReportPeriod(p)}
                    style={[styles.periodBtn, reportPeriod === p && { backgroundColor: pal.chip }]}
                  >
                    <Text style={[styles.chipText, { color: pal.text }]}>{p.toUpperCase()}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.rowGap8}>
              <View style={[styles.metricCard, { backgroundColor: pal.chip, borderColor: pal.border }]}>
                <Text style={[styles.smallLabel, { color: pal.emerald }]}>Net Receivable</Text>
                <Text style={[styles.summaryAmt, { color: pal.emerald }]}>
                  {formatINR(summaryStats.toReceive)}
                </Text>
              </View>
              <View style={[styles.metricCard, { backgroundColor: isDark ? '#4C0519' : '#FFF1F2', borderColor: pal.border }]}>
                <Text style={[styles.smallLabel, { color: pal.rose }]}>Net Payable</Text>
                <Text style={[styles.summaryAmt, { color: pal.rose }]}>
                  {formatINR(summaryStats.toPay)}
                </Text>
              </View>
            </View>

            <View style={[styles.panel, { backgroundColor: pal.elevated, borderColor: pal.border }]}>
              <View style={styles.spaceBetween}>
                <Text style={[styles.panelTitle, { color: pal.text }]}>RECEIVABLE AGEING</Text>
                <Clock size={15} color={pal.amber} />
              </View>
              {(() => {
                const now = new Date().setHours(0, 0, 0, 0);
                let b0 = 0;
                let b8 = 0;
                let b30 = 0;
                parties
                  .filter((p) => p.type === 'customer' && (partyBalances[p.id]?.net || 0) > 0)
                  .forEach((p) => {
                    const net = partyBalances[p.id].net;
                    const lastDt = new Date(partyBalances[p.id].lastEntryDate).setHours(0, 0, 0, 0);
                    const age = Math.max(0, Math.round((now - lastDt) / (1000 * 60 * 60 * 24)));
                    if (age <= 7) b0 += net;
                    else if (age <= 30) b8 += net;
                    else b30 += net;
                  });
                const total = Math.max(1, b0 + b8 + b30);
                return (
                  <View style={{ gap: 10, marginTop: 10 }}>
                    {[
                      { label: '0 – 7 Days (Fresh)', val: b0, color: pal.emerald },
                      { label: '8 – 30 Days', val: b8, color: pal.amber },
                      { label: '30+ Days (Delayed)', val: b30, color: pal.rose },
                    ].map((row) => (
                      <View key={row.label}>
                        <View style={styles.spaceBetween}>
                          <Text style={[styles.smallLabel, { color: pal.text }]}>{row.label}</Text>
                          <Text style={[styles.smallLabel, { color: row.color, fontWeight: '700' }]}>
                            {formatINR(row.val)}
                          </Text>
                        </View>
                        <View style={[styles.progressTrack, { backgroundColor: pal.border }]}>
                          <View
                            style={[
                              styles.progressFill,
                              { width: `${(row.val / total) * 100}%`, backgroundColor: row.color },
                            ]}
                          />
                        </View>
                      </View>
                    ))}
                  </View>
                );
              })()}
            </View>

            <View style={[styles.panel, { backgroundColor: pal.elevated, borderColor: pal.border }]}>
              <Text style={[styles.panelTitle, { color: pal.text }]}>LEDGER VOLUME BY MODE</Text>
              <View style={styles.modeGrid}>
                {(['Cash', 'UPI', 'Bank', 'Cheque'] as PaymentMode[]).map((mode) => {
                  const totalMode = entries
                    .filter((e) => e.mode === mode)
                    .reduce((s, e) => s + e.amount, 0);
                  return (
                    <View
                      key={mode}
                      style={[styles.modeCard, { backgroundColor: pal.surface, borderColor: pal.border }]}
                    >
                      <Text style={[styles.smallLabel, { color: pal.muted }]}>{mode}</Text>
                      <Text style={[styles.entryAmt, { color: pal.text }]}>{formatINR(totalMode)}</Text>
                    </View>
                  );
                })}
              </View>
            </View>

            <TouchableOpacity
              onPress={exportLedgerCsv}
              style={[styles.primaryBtn, { backgroundColor: pal.emeraldDark }]}
            >
              <Download size={16} color="#FFFFFF" />
              <Text style={styles.ctaText}>Download Ledger Statement (CSV)</Text>
            </TouchableOpacity>
          </ScrollView>
        )}

        {/* TAB 4: MORE */}
        {activeTab === 'more' && (
          <ScrollView contentContainerStyle={styles.scrollPad}>
            <View style={[styles.panel, { backgroundColor: pal.elevated, borderColor: pal.border }]}>
              <View style={styles.spaceBetween}>
                <View style={styles.flex1}>
                  <Text style={styles.eyebrow}>ACTIVE BUSINESS</Text>
                  <Text style={[styles.sectionTitle, { color: pal.text }]}>
                    {business.businessName.trim() || 'Set Business Name'}
                  </Text>
                  <Text style={[styles.smallLabel, { color: pal.muted }]}>
                    {business.address.trim() || 'Add shop address'}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setShowBusinessModal(true)}
                  style={[styles.qrPill, { backgroundColor: pal.chip, borderColor: pal.border }]}
                >
                  <Text style={[styles.qrPillText, { color: pal.text }]}>Edit</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={[styles.menuCard, { backgroundColor: pal.elevated, borderColor: pal.border }]}>
              <TouchableOpacity onPress={() => setShowQrModal({ open: true })} style={[styles.menuRow, { borderBottomColor: pal.border }]}>
                <View style={styles.rowLeft}>
                  <View style={[styles.avatar, { backgroundColor: pal.chip }]}>
                    <QrCode size={16} color={pal.emerald} />
                  </View>
                  <View>
                    <Text style={[styles.partyName, { color: pal.text }]}>My QR Code & UPI</Text>
                    <Text style={[styles.partyMeta, { color: pal.muted }]}>
                      {business.upiId || 'Set UPI ID to collect payments'}
                    </Text>
                  </View>
                </View>
                <ChevronRight size={16} color={pal.muted} />
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setShowStaffModal(true)} style={[styles.menuRow, { borderBottomColor: pal.border }]}>
                <View style={styles.rowLeft}>
                  <View style={[styles.avatar, { backgroundColor: pal.chip }]}>
                    <UserCheck size={16} color={pal.emerald} />
                  </View>
                  <View>
                    <Text style={[styles.partyName, { color: pal.text }]}>Staff & Access</Text>
                    <Text style={[styles.partyMeta, { color: pal.muted }]}>
                      {staff.filter((s) => s.active).length} active team members
                    </Text>
                  </View>
                </View>
                <ChevronRight size={16} color={pal.muted} />
              </TouchableOpacity>

              <TouchableOpacity onPress={exportLedgerCsv} style={styles.menuRow}>
                <View style={styles.rowLeft}>
                  <View style={[styles.avatar, { backgroundColor: pal.chip }]}>
                    <Download size={16} color={pal.emerald} />
                  </View>
                  <View>
                    <Text style={[styles.partyName, { color: pal.text }]}>Backup & Export CSV</Text>
                    <Text style={[styles.partyMeta, { color: pal.muted }]}>Auto-saved locally on device</Text>
                  </View>
                </View>
                <ChevronRight size={16} color={pal.muted} />
              </TouchableOpacity>
            </View>

            <View style={[styles.noticeCard, { backgroundColor: pal.chip, borderColor: pal.border }]}>
              <ShieldCheck size={16} color={pal.emerald} />
              <Text style={[styles.smallLabel, { color: pal.text, flex: 1 }]}>
                All customer and supplier entries are stored automatically on your device with instant Undo protection.
              </Text>
            </View>
          </ScrollView>
        )}

        {/* Bottom Navigation */}
        <View style={[styles.navBar, { backgroundColor: pal.bar, borderTopColor: pal.border }]}>
          {(
            [
              { id: 'parties', label: 'Parties', Icon: Users },
              { id: 'cashbook', label: 'Cashbook', Icon: Wallet },
              { id: 'reports', label: 'Reports', Icon: BarChart3 },
              { id: 'more', label: 'More', Icon: MoreHorizontal },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <TouchableOpacity key={id} onPress={() => setActiveTab(id)} style={styles.navItem}>
                <Icon size={18} color={active ? pal.emerald : pal.muted} />
                <Text style={[styles.navLabel, { color: active ? pal.emerald : pal.muted }]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {renderModals()}
        {renderToasts()}
      </Animated.View>
    </SafeAreaView>
  );
}

// --- Sub-Modals ---

function ModalShell({
  visible,
  isDark,
  title,
  subtitle,
  onClose,
  children,
}: {
  visible: boolean;
  isDark: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const pal = getPalette(isDark);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalBackdrop}
      >
        <View style={[styles.modalCard, { backgroundColor: pal.surface, borderColor: pal.border }]}>
          <View style={styles.spaceBetween}>
            <View>
              <Text style={[styles.sectionTitle, { color: pal.text }]}>{title}</Text>
              {!!subtitle && <Text style={[styles.smallLabel, { color: pal.muted }]}>{subtitle}</Text>}
            </View>
            <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
              <X size={18} color={pal.text} />
            </TouchableOpacity>
          </View>
          <View style={{ marginTop: 12 }}>{children}</View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function PartyFormModal({
  visible,
  isDark,
  initialParty,
  defaultType,
  onClose,
  onSave,
  onDelete,
}: {
  visible: boolean;
  isDark: boolean;
  initialParty: Party | null;
  defaultType: PartyType;
  onClose: () => void;
  onSave: (data: Omit<Party, 'id' | 'createdAt'>) => void;
  onDelete?: () => void;
}) {
  const pal = getPalette(isDark);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [type, setType] = useState<PartyType>(defaultType);
  const [address, setAddress] = useState('');
  const [gstin, setGstin] = useState('');
  const [creditLimit, setCreditLimit] = useState('');

  useEffect(() => {
    setName(initialParty?.name || '');
    setPhone(initialParty?.phone || '');
    setType(initialParty?.type || defaultType);
    setAddress(initialParty?.address || '');
    setGstin(initialParty?.gstin || '');
    setCreditLimit(initialParty?.creditLimit ? String(initialParty.creditLimit) : '');
  }, [initialParty, defaultType, visible]);

  return (
    <ModalShell
      visible={visible}
      isDark={isDark}
      title={initialParty ? 'Edit Party' : 'Add New Party'}
      onClose={onClose}
    >
      <View style={[styles.segmentWrap, { backgroundColor: pal.inputBg, borderColor: pal.border, marginBottom: 10 }]}>
        {(['customer', 'supplier'] as PartyType[]).map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setType(t)}
            style={[styles.segmentBtn, type === t && { backgroundColor: pal.chip }]}
          >
            <Text style={[styles.segmentText, { color: type === t ? pal.text : pal.muted }]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Party Name *"
        placeholderTextColor={pal.muted}
        style={[styles.input, { backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
      />
      <View style={styles.rowGap8}>
        <TextInput
          value={phone}
          onChangeText={setPhone}
          placeholder="Phone Number"
          keyboardType="phone-pad"
          placeholderTextColor={pal.muted}
          style={[styles.input, styles.flex1, { backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
        />
        <TextInput
          value={creditLimit}
          onChangeText={setCreditLimit}
          placeholder="Credit Limit (₹)"
          keyboardType="numeric"
          placeholderTextColor={pal.muted}
          style={[styles.input, styles.flex1, { backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
        />
      </View>
      <View style={styles.rowGap8}>
        <TextInput
          value={address}
          onChangeText={setAddress}
          placeholder="Area / Address"
          placeholderTextColor={pal.muted}
          style={[styles.input, styles.flex1, { backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
        />
        <TextInput
          value={gstin}
          onChangeText={(v) => setGstin(v.toUpperCase())}
          placeholder="GSTIN (Optional)"
          placeholderTextColor={pal.muted}
          style={[styles.input, styles.flex1, { backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
        />
      </View>

      <View style={[styles.rowGap8, { marginTop: 6 }]}>
        {onDelete && (
          <TouchableOpacity onPress={onDelete} style={[styles.deleteBtn, { backgroundColor: isDark ? '#4C0519' : '#FFE4E6' }]}>
            <Trash2 size={15} color={pal.rose} />
            <Text style={{ color: pal.rose, fontWeight: '700', fontSize: 12 }}>Delete</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          onPress={() => {
            if (!name.trim()) return;
            onSave({
              name: name.trim(),
              phone: phone.trim(),
              type,
              address: address.trim() || undefined,
              gstin: gstin.trim() || undefined,
              creditLimit: creditLimit ? Number(creditLimit) : undefined,
            });
          }}
          style={[styles.primaryBtn, styles.flex1, { backgroundColor: pal.emeraldDark }]}
        >
          <Text style={styles.ctaText}>{initialParty ? 'Save Changes' : 'Save Party'}</Text>
        </TouchableOpacity>
      </View>
    </ModalShell>
  );
}

function LedgerEntryModal({
  visible,
  isDark,
  parties,
  initialPartyId,
  initialType,
  editingEntry,
  defaultReminderDays,
  onClose,
  onSave,
  onDelete,
}: {
  visible: boolean;
  isDark: boolean;
  parties: Party[];
  initialPartyId: string;
  initialType: EntryType;
  editingEntry: LedgerEntry | null;
  defaultReminderDays: number;
  onClose: () => void;
  onSave: (payload: {
    partyId: string;
    type: EntryType;
    amount: number;
    note: string;
    date: string;
    mode: PaymentMode;
    billNo?: string;
    dueDate?: string;
    syncCashbook?: boolean;
  }) => void;
  onDelete?: () => void;
}) {
  const pal = getPalette(isDark);
  const [partyId, setPartyId] = useState(initialPartyId);
  const [type, setType] = useState<EntryType>(initialType);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(todayStr());
  const [mode, setMode] = useState<PaymentMode>('Cash');
  const [billNo, setBillNo] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [syncCashbook, setSyncCashbook] = useState(true);

  useEffect(() => {
    setPartyId(editingEntry?.partyId || initialPartyId || parties[0]?.id || '');
    setType(editingEntry?.type || initialType);
    setAmount(editingEntry ? String(editingEntry.amount) : '');
    setNote(editingEntry?.note || '');
    setDate(editingEntry?.date || todayStr());
    setMode(editingEntry?.mode || 'Cash');
    setBillNo(editingEntry?.billNo || '');
    setDueDate(editingEntry?.dueDate || (initialType === 'gave' ? daysAheadStr(defaultReminderDays) : ''));
    setSyncCashbook(!editingEntry);
  }, [editingEntry, initialPartyId, initialType, defaultReminderDays, visible, parties]);

  const selectedParty = parties.find((p) => p.id === partyId);
  const isCustomer = (selectedParty?.type || 'customer') === 'customer';

  return (
    <ModalShell
      visible={visible}
      isDark={isDark}
      title={editingEntry ? 'Edit Entry' : 'Record Ledger Entry'}
      onClose={onClose}
    >
      <View style={[styles.rowGap8, { marginBottom: 10 }]}>
        <TouchableOpacity
          onPress={() => setType('gave')}
          style={[
            styles.toggleHalf,
            { backgroundColor: type === 'gave' ? pal.roseDark : pal.inputBg, borderColor: pal.border },
          ]}
        >
          <Text style={[styles.ctaText, { color: type === 'gave' ? '#FFFFFF' : pal.rose }]}>
            {isCustomer ? 'You Gave' : 'You Paid'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setType('got')}
          style={[
            styles.toggleHalf,
            { backgroundColor: type === 'got' ? pal.emeraldDark : pal.inputBg, borderColor: pal.border },
          ]}
        >
          <Text style={[styles.ctaText, { color: type === 'got' ? '#FFFFFF' : pal.emerald }]}>
            {isCustomer ? 'You Got' : 'Goods/Credit'}
          </Text>
        </TouchableOpacity>
      </View>

      <TextInput
        value={amount}
        onChangeText={setAmount}
        placeholder="Amount (₹) *"
        keyboardType="numeric"
        placeholderTextColor={pal.muted}
        style={[styles.amountInput, { backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
      />
      <View style={styles.rowGap8}>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Description / Items"
          placeholderTextColor={pal.muted}
          style={[styles.input, { flex: 2, backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
        />
        <TextInput
          value={billNo}
          onChangeText={setBillNo}
          placeholder="Bill #"
          placeholderTextColor={pal.muted}
          style={[styles.input, { flex: 1, backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
        />
      </View>
      <View style={styles.rowGap8}>
        <TextInput
          value={date}
          onChangeText={setDate}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={pal.muted}
          style={[styles.input, styles.flex1, { backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
        />
        <TextInput
          value={dueDate}
          onChangeText={setDueDate}
          placeholder="Due YYYY-MM-DD"
          placeholderTextColor={pal.muted}
          style={[styles.input, styles.flex1, { backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
        />
      </View>

      <View style={[styles.rowGap8, { marginBottom: 10 }]}>
        {(['Cash', 'UPI', 'Bank', 'Cheque'] as PaymentMode[]).map((m) => (
          <TouchableOpacity
            key={m}
            onPress={() => setMode(m)}
            style={[
              styles.modePill,
              { backgroundColor: mode === m ? pal.emeraldDark : pal.inputBg, borderColor: pal.border },
            ]}
          >
            <Text style={[styles.chipText, { color: mode === m ? '#FFFFFF' : pal.text }]}>{m}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {!editingEntry && (
        <TouchableOpacity onPress={() => setSyncCashbook((v) => !v)} style={[styles.rowInline, { marginBottom: 12 }]}>
          <View style={[styles.checkbox, { backgroundColor: syncCashbook ? pal.emeraldDark : 'transparent', borderColor: pal.emerald }]} />
          <Text style={[styles.smallLabel, { color: pal.text }]}>Also record in Cashbook</Text>
        </TouchableOpacity>
      )}

      <View style={styles.rowGap8}>
        {onDelete && (
          <TouchableOpacity
            onPress={() => {
              onDelete();
              onClose();
            }}
            style={[styles.deleteBtn, { backgroundColor: isDark ? '#4C0519' : '#FFE4E6' }]}
          >
            <Trash2 size={15} color={pal.rose} />
            <Text style={{ color: pal.rose, fontWeight: '700', fontSize: 12 }}>Delete</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          onPress={() => {
            const num = Number(amount);
            if (!num || num <= 0 || !partyId) return;
            onSave({
              partyId,
              type,
              amount: num,
              note,
              date,
              mode,
              billNo,
              dueDate: dueDate || undefined,
              syncCashbook,
            });
          }}
          style={[styles.primaryBtn, styles.flex1, { backgroundColor: pal.emeraldDark }]}
        >
          <Text style={styles.ctaText}>{editingEntry ? 'Update Entry' : 'Save Entry'}</Text>
        </TouchableOpacity>
      </View>
    </ModalShell>
  );
}

function CashbookModal({
  visible,
  isDark,
  type,
  onClose,
  onSave,
}: {
  visible: boolean;
  isDark: boolean;
  type: 'in' | 'out';
  onClose: () => void;
  onSave: (data: {
    type: 'in' | 'out';
    amount: number;
    category: string;
    note: string;
    date: string;
    mode: PaymentMode;
  }) => void;
}) {
  const pal = getPalette(isDark);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(type === 'in' ? 'Counter Sales' : 'Shop Expense');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(todayStr());
  const [mode, setMode] = useState<PaymentMode>('Cash');

  useEffect(() => {
    setCategory(type === 'in' ? 'Counter Sales' : 'Shop Expense');
    setAmount('');
    setNote('');
  }, [type, visible]);

  const categories =
    type === 'in'
      ? ['Counter Sales', 'Party Collection', 'Advance', 'Other In']
      : ['Shop Expense', 'Supplier Payment', 'Salary / Wages', 'Transport', 'Other Out'];

  return (
    <ModalShell
      visible={visible}
      isDark={isDark}
      title={type === 'in' ? 'Add Cash In' : 'Add Cash Out'}
      onClose={onClose}
    >
      <TextInput
        value={amount}
        onChangeText={setAmount}
        placeholder="Amount (₹) *"
        keyboardType="numeric"
        placeholderTextColor={pal.muted}
        style={[styles.amountInput, { backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
      />
      <View style={[styles.rowInline, { flexWrap: 'wrap', gap: 6, marginBottom: 10 }]}>
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat}
            onPress={() => setCategory(cat)}
            style={[
              styles.chipBtn,
              { backgroundColor: category === cat ? pal.emeraldDark : pal.chip, borderColor: pal.border },
            ]}
          >
            <Text style={[styles.chipText, { color: category === cat ? '#FFFFFF' : pal.text }]}>{cat}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.rowGap8}>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Note"
          placeholderTextColor={pal.muted}
          style={[styles.input, styles.flex1, { backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
        />
        <TextInput
          value={date}
          onChangeText={setDate}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={pal.muted}
          style={[styles.input, styles.flex1, { backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
        />
      </View>
      <View style={[styles.rowGap8, { marginBottom: 12 }]}>
        {(['Cash', 'UPI', 'Bank', 'Cheque'] as PaymentMode[]).map((m) => (
          <TouchableOpacity
            key={m}
            onPress={() => setMode(m)}
            style={[styles.modePill, { backgroundColor: mode === m ? pal.emeraldDark : pal.inputBg, borderColor: pal.border }]}
          >
            <Text style={[styles.chipText, { color: mode === m ? '#FFFFFF' : pal.text }]}>{m}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity
        onPress={() => {
          const num = Number(amount);
          if (!num || num <= 0) return;
          onSave({ type, amount: num, category, note, date, mode });
        }}
        style={[styles.primaryBtn, { backgroundColor: type === 'in' ? pal.emeraldDark : pal.roseDark }]}
      >
        <Text style={styles.ctaText}>Save {type === 'in' ? 'Cash In' : 'Cash Out'}</Text>
      </TouchableOpacity>
    </ModalShell>
  );
}

function UpiQrModal({
  visible,
  isDark,
  business,
  initialAmount,
  partyName,
  onClose,
  onCopy,
}: {
  visible: boolean;
  isDark: boolean;
  business: BusinessProfile;
  initialAmount?: number;
  partyName?: string;
  onClose: () => void;
  onCopy: (msg: string) => void;
}) {
  const pal = getPalette(isDark);
  const [amount, setAmount] = useState(initialAmount ? String(initialAmount) : '');

  useEffect(() => {
    setAmount(initialAmount ? String(initialAmount) : '');
  }, [initialAmount, visible]);

  const upiString = `upi://pay?pa=${encodeURIComponent(
    business.upiId || 'merchant@upi'
  )}&pn=${encodeURIComponent(business.businessName)}${
    amount && Number(amount) > 0 ? `&am=${Number(amount)}` : ''
  }&cu=INR`;

  return (
    <ModalShell
      visible={visible}
      isDark={isDark}
      title="Collect Payment via UPI"
      subtitle={partyName ? `For ${partyName}` : business.businessName}
      onClose={onClose}
    >
      <View style={[styles.qrBox, { backgroundColor: pal.elevated, borderColor: pal.border }]}>
        <View style={styles.qrInner}>
          <QrCode size={96} color="#022C22" />
          <Text style={styles.qrScanLabel}>SCAN TO PAY</Text>
        </View>
        <Text style={[styles.partyName, { color: pal.text }]}>{business.upiId || 'Set UPI ID'}</Text>
        {!!amount && Number(amount) > 0 && (
          <Text style={[styles.bannerAmount, { color: pal.emerald }]}>{formatINR(Number(amount))}</Text>
        )}
      </View>

      <TextInput
        value={amount}
        onChangeText={setAmount}
        placeholder="Request Amount (₹)"
        keyboardType="numeric"
        placeholderTextColor={pal.muted}
        style={[styles.input, { backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
      />

      <View style={styles.rowGap8}>
        <TouchableOpacity
          onPress={async () => {
            await Share.share({ message: upiString });
            onCopy('UPI link shared/copied');
          }}
          style={[styles.secondaryBtn, { backgroundColor: pal.chip, borderColor: pal.border }]}
        >
          <Copy size={14} color={pal.text} />
          <Text style={[styles.qrPillText, { color: pal.text }]}>Copy UPI Link</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={async () => {
            await Share.share({
              message: `Pay ${amount ? formatINR(Number(amount)) : 'balance'} to ${business.businessName} via UPI: ${business.upiId}`,
            });
            onCopy('Payment details shared');
          }}
          style={[styles.primaryBtn, styles.flex1, { backgroundColor: pal.emeraldDark }]}
        >
          <Share2 size={14} color="#FFFFFF" />
          <Text style={styles.ctaText}>Share Request</Text>
        </TouchableOpacity>
      </View>
    </ModalShell>
  );
}

function ReminderModal({
  visible,
  isDark,
  party,
  balance,
  business,
  onClose,
  onSent,
}: {
  visible: boolean;
  isDark: boolean;
  party: Party | null;
  balance: number;
  business: BusinessProfile;
  onClose: () => void;
  onSent: (msg: string) => void;
}) {
  const pal = getPalette(isDark);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!party) return;
    setMessage(
      `Namaste ${party.name}, a friendly reminder from ${business.businessName}: your pending balance is ${formatINR(
        Math.abs(balance)
      )}. UPI: ${business.upiId}`
    );
  }, [party, balance, business]);

  if (!party) return null;

  return (
    <ModalShell
      visible={visible}
      isDark={isDark}
      title="Send Payment Reminder"
      subtitle={`${party.name} • ${party.phone || 'No phone'}`}
      onClose={onClose}
    >
      <TextInput
        multiline
        numberOfLines={4}
        value={message}
        onChangeText={setMessage}
        style={[
          styles.input,
          { height: 96, textAlignVertical: 'top', backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text },
        ]}
      />
      <View style={styles.rowGap8}>
        <TouchableOpacity
          onPress={async () => {
            await Share.share({ message });
            onSent('Reminder ready to copy/share');
            onClose();
          }}
          style={[styles.secondaryBtn, { backgroundColor: pal.chip, borderColor: pal.border }]}
        >
          <Copy size={14} color={pal.text} />
          <Text style={[styles.qrPillText, { color: pal.text }]}>Copy Text</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            const digits = party.phone.replace(/\D/g, '').slice(-10);
            if (digits) {
              Linking.openURL(`https://wa.me/91${digits}?text=${encodeURIComponent(message)}`);
              onSent('Opening WhatsApp reminder');
            } else {
              Share.share({ message });
            }
            onClose();
          }}
          style={[styles.primaryBtn, styles.flex1, { backgroundColor: pal.emeraldDark }]}
        >
          <MessageSquare size={14} color="#FFFFFF" />
          <Text style={styles.ctaText}>WhatsApp</Text>
        </TouchableOpacity>
      </View>
    </ModalShell>
  );
}

function BusinessProfileModal({
  visible,
  isDark,
  business,
  onClose,
  onSave,
}: {
  visible: boolean;
  isDark: boolean;
  business: BusinessProfile;
  onClose: () => void;
  onSave: (b: BusinessProfile) => void;
}) {
  const pal = getPalette(isDark);
  const [form, setForm] = useState(business);

  useEffect(() => {
    setForm(business);
  }, [business, visible]);

  return (
    <ModalShell visible={visible} isDark={isDark} title="Business Profile" onClose={onClose}>
      <TextInput
        value={form.businessName}
        onChangeText={(v) => setForm({ ...form, businessName: v })}
        placeholder="Business / Shop Name"
        placeholderTextColor={pal.muted}
        style={[styles.input, { backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
      />
      <View style={styles.rowGap8}>
        <TextInput
          value={form.ownerName}
          onChangeText={(v) => setForm({ ...form, ownerName: v })}
          placeholder="Owner Name"
          placeholderTextColor={pal.muted}
          style={[styles.input, styles.flex1, { backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
        />
        <TextInput
          value={form.phone}
          onChangeText={(v) => setForm({ ...form, phone: v })}
          placeholder="Phone"
          keyboardType="phone-pad"
          placeholderTextColor={pal.muted}
          style={[styles.input, styles.flex1, { backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
        />
      </View>
      <View style={styles.rowGap8}>
        <TextInput
          value={form.upiId}
          onChangeText={(v) => setForm({ ...form, upiId: v })}
          placeholder="UPI ID"
          placeholderTextColor={pal.muted}
          style={[styles.input, styles.flex1, { backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
        />
        <TextInput
          value={String(form.defaultReminderDays)}
          onChangeText={(v) => setForm({ ...form, defaultReminderDays: Number(v) || 7 })}
          placeholder="Due Days"
          keyboardType="numeric"
          placeholderTextColor={pal.muted}
          style={[styles.input, styles.flex1, { backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
        />
      </View>
      <TextInput
        value={form.address}
        onChangeText={(v) => setForm({ ...form, address: v })}
        placeholder="Address"
        placeholderTextColor={pal.muted}
        style={[styles.input, { backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
      />
      <TouchableOpacity
        onPress={() => onSave(form)}
        style={[styles.primaryBtn, { backgroundColor: pal.emeraldDark }]}
      >
        <Text style={styles.ctaText}>Save Business Profile</Text>
      </TouchableOpacity>
    </ModalShell>
  );
}

function StaffModal({
  visible,
  isDark,
  staff,
  onClose,
  onToggleActive,
  onAddStaff,
}: {
  visible: boolean;
  isDark: boolean;
  staff: StaffMember[];
  onClose: () => void;
  onToggleActive: (id: string) => void;
  onAddStaff: (member: Omit<StaffMember, 'id'>) => void;
}) {
  const pal = getPalette(isDark);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'Manager' | 'Staff'>('Staff');

  return (
    <ModalShell visible={visible} isDark={isDark} title="Staff & Roles" onClose={onClose}>
      <View style={{ maxHeight: 160, marginBottom: 10 }}>
        {staff.map((s) => (
          <View key={s.id} style={[styles.staffRow, { borderBottomColor: pal.border }]}>
            <View>
              <Text style={[styles.partyName, { color: pal.text }]}>{s.name}</Text>
              <Text style={[styles.partyMeta, { color: pal.muted }]}>
                {s.role} • {s.phone}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => onToggleActive(s.id)}
              style={[styles.chipBtn, { backgroundColor: s.active ? pal.chip : pal.inputBg, borderColor: pal.border }]}
            >
              <Text style={[styles.chipText, { color: s.active ? pal.emerald : pal.muted }]}>
                {s.active ? 'Active' : 'Inactive'}
              </Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      <View style={styles.rowGap8}>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Staff name"
          placeholderTextColor={pal.muted}
          style={[styles.input, styles.flex1, { backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
        />
        <TextInput
          value={phone}
          onChangeText={setPhone}
          placeholder="Phone"
          keyboardType="phone-pad"
          placeholderTextColor={pal.muted}
          style={[styles.input, styles.flex1, { backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text }]}
        />
      </View>
      <View style={styles.rowGap8}>
        {(['Staff', 'Manager'] as const).map((r) => (
          <TouchableOpacity
            key={r}
            onPress={() => setRole(r)}
            style={[styles.modePill, { backgroundColor: role === r ? pal.emeraldDark : pal.inputBg, borderColor: pal.border }]}
          >
            <Text style={[styles.chipText, { color: role === r ? '#FFFFFF' : pal.text }]}>{r}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity
          onPress={() => {
            if (!name.trim()) return;
            onAddStaff({ name: name.trim(), phone: phone.trim(), role, active: true });
            setName('');
            setPhone('');
          }}
          style={[styles.primaryBtn, styles.flex1, { backgroundColor: pal.emeraldDark }]}
        >
          <Text style={styles.ctaText}>+ Add Member</Text>
        </TouchableOpacity>
      </View>
    </ModalShell>
  );
}

// --- Styles ---

const styles = StyleSheet.create({
  safe: { flex: 1 },
  shell: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center' },
  flex1: { flex: 1 },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rowInline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowGap8: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  spaceBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  brandAvatar: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#059669',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandAvatarText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  headerTitle: { fontWeight: '800', fontSize: 15 },
  headerSub: { fontSize: 11 },
  iconBtn: { padding: 6, borderRadius: 999 },
  qrPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  qrPillText: { fontSize: 12, fontWeight: '700' },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  summaryStrip: { flexDirection: 'row', borderBottomWidth: 1 },
  summaryHalf: { flex: 1, padding: 12, borderRightWidth: 1 },
  smallLabel: { fontSize: 11, fontWeight: '600' },
  summaryAmt: { fontSize: 18, fontWeight: '800', marginTop: 2 },
  filterBox: { padding: 12, gap: 8, borderBottomWidth: 1 },
  segmentWrap: { flexDirection: 'row', padding: 3, borderRadius: 12, borderWidth: 1 },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 7,
    borderRadius: 9,
  },
  segmentText: { fontSize: 12, fontWeight: '700', textTransform: 'capitalize' },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 12, paddingVertical: 0 },
  chipBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  chipText: { fontSize: 11, fontWeight: '700' },
  partyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  avatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  partyName: { fontSize: 13, fontWeight: '700' },
  partyMeta: { fontSize: 11, marginTop: 2 },
  partyAmt: { fontSize: 14, fontWeight: '800' },
  dueMini: {
    fontSize: 10,
    fontWeight: '700',
    color: '#E11D48',
    backgroundColor: '#FFE4E6',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 999,
    elevation: 4,
  },
  fabText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  detailBanner: { padding: 14, borderBottomWidth: 1 },
  bannerAmount: { fontSize: 24, fontWeight: '900', marginTop: 2 },
  dueTag: { fontSize: 11, fontWeight: '700' },
  progressTrack: { height: 6, borderRadius: 999, overflow: 'hidden', marginTop: 4 },
  progressFill: { height: '100%', borderRadius: 999 },
  colHeader: { flexDirection: 'row', paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: 1 },
  colHeaderText: { fontSize: 10, fontWeight: '700' },
  entryRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1 },
  entryNote: { fontSize: 12, fontWeight: '700' },
  entryMeta: { fontSize: 10 },
  modeBadge: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 4 },
  modeBadgeText: { fontSize: 10, fontWeight: '700' },
  entryAmt: { fontSize: 13, fontWeight: '800' },
  bottomActions: { flexDirection: 'row', gap: 10, padding: 12, borderTopWidth: 1 },
  ctaBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  ctaText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  cashCard: { padding: 14, gap: 12, borderBottomWidth: 1 },
  cashBox: { flex: 1, padding: 10, borderRadius: 12, borderWidth: 1 },
  cashBoxAmt: { fontSize: 14, fontWeight: '800', marginTop: 2 },
  modeBar: { paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1, maxHeight: 48 },
  scrollPad: { padding: 14, gap: 14, paddingBottom: 32 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  eyebrow: { fontSize: 10, fontWeight: '800', color: '#10B981', letterSpacing: 0.6 },
  periodRow: { flexDirection: 'row', padding: 2, borderRadius: 8, borderWidth: 1 },
  periodBtn: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  metricCard: { flex: 1, padding: 14, borderRadius: 16, borderWidth: 1 },
  panel: { padding: 14, borderRadius: 16, borderWidth: 1 },
  panelTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  modeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  modeCard: { width: '48%', padding: 10, borderRadius: 12, borderWidth: 1 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  menuCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  menuRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderBottomWidth: 1 },
  noticeCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, borderWidth: 1 },
  navBar: { flexDirection: 'row', borderTopWidth: 1, paddingVertical: 6 },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  navLabel: { fontSize: 11, fontWeight: '700' },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 56, paddingHorizontal: 24, gap: 6 },
  emptyTitle: { fontSize: 14, fontWeight: '700' },
  emptySub: { fontSize: 12, textAlign: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, borderWidth: 1 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 12, marginBottom: 8 },
  amountInput: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 18, fontWeight: '800', marginBottom: 10 },
  toggleHalf: { flex: 1, paddingVertical: 10, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  modePill: { flex: 1, paddingVertical: 7, borderRadius: 9, borderWidth: 1, alignItems: 'center' },
  checkbox: { width: 16, height: 16, borderRadius: 4, borderWidth: 1.5 },
  deleteBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, borderRadius: 12 },
  qrBox: { alignItems: 'center', padding: 16, borderRadius: 16, borderWidth: 1, marginBottom: 12, gap: 6 },
  qrInner: { backgroundColor: '#FFFFFF', padding: 12, borderRadius: 12, alignItems: 'center' },
  qrScanLabel: { fontSize: 10, fontWeight: '800', color: '#047857', marginTop: 4 },
  staffRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1 },
  toastContainer: { position: 'absolute', bottom: 72, left: 16, right: 16, alignItems: 'center', gap: 6 },
  undoToast: {
    width: '100%',
    backgroundColor: '#022C22',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  undoBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  undoText: { color: '#FCD34D', fontWeight: '800', fontSize: 12 },
  toastItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  toastText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600', flexShrink: 1 },
});