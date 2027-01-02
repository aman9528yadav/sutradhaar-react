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
import { loadBudgetState, addBudgetTransactionFromKhata } from '../budget/budgetSync';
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
import { styles } from './styles';
import { ModalShell, PartyFormModal, LedgerEntryModal, CashbookModal, UpiQrModal, ReminderModal, BusinessProfileModal, StaffModal } from './components/KhataModals';

// --- Types ---

export type PartyType = 'customer' | 'supplier';
export type EntryType = 'gave' | 'got';
export type PaymentMode = 'Cash' | 'UPI' | 'Bank' | 'Cheque';
type MainTab = 'parties' | 'cashbook' | 'reports' | 'more';
type PartyFilter = 'all' | 'receivable' | 'payable' | 'settled' | 'overdue';

export interface LedgerEntry {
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

export interface Party {
  id: string;
  name: string;
  phone: string;
  type: PartyType;
  gstin?: string;
  address?: string;
  creditLimit?: number;
  createdAt: string;
}

export interface CashbookEntry {
  id: string;
  type: 'in' | 'out';
  amount: number;
  category: string;
  note: string;
  date: string;
  time: string;
  mode: PaymentMode;
  partyName?: string;
  budgetAccountId?: string;
}

export interface BusinessProfile {
  businessName: string;
  ownerName: string;
  phone: string;
  upiId: string;
  gstin: string;
  address: string;
  currency: string;
  defaultReminderDays: number;
}

export interface StaffMember {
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

export const todayStr = () => new Date().toISOString().slice(0, 10);
export const daysAheadStr = (days: number) => {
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

export const formatINR = (amount: number, showSign = false) => {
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

export const getPalette = (isDark: boolean) => ({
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
  const [budgetAccounts, setBudgetAccounts] = useState<{ id: string; name: string; type: string }[]>([]);

  useEffect(() => {
    let on = true;
    loadBudgetState().then((s) => {
      if (on) setBudgetAccounts((s.accounts || []).map((a: any) => ({ id: a.id, name: a.name, type: a.type || 'Account' })));
    }).catch(() => { if (on) setBudgetAccounts([]); });
    return () => { on = false; };
  }, []);

  useEffect(() => {
    if (!showCashModal && !entryModalConfig.open) return;
    let on = true;
    loadBudgetState().then((s) => {
      if (on) setBudgetAccounts((s.accounts || []).map((a: any) => ({ id: a.id, name: a.name, type: a.type || 'Account' })));
    }).catch(() => { if (on) setBudgetAccounts([]); });
    return () => { on = false; };
  }, [showCashModal, entryModalConfig.open]);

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

  const handleSaveLedgerEntry = async (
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
      budgetAccountId?: string;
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
          note: `${party.name}${payload.note ? ` - ${payload.note}` : ''}`,
          date: payload.date,
          time: nowTimeStr(),
          mode: payload.mode,
          partyName: party.name,
          budgetAccountId: payload.budgetAccountId || undefined,
        };
        setCashbook((prev) => [cbItem, ...prev]);
        if (payload.budgetAccountId) {
          try {
            await addBudgetTransactionFromKhata({
              type: isCashIn ? 'income' : 'expense',
              amount: payload.amount,
              accountId: payload.budgetAccountId,
              date: payload.date,
              note: `${party.name}${payload.note ? ` - ${payload.note}` : ''}`,
              partyName: party.name,
              paymentMethod: payload.mode,
            });
          } catch {}
        }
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

  const handleAddCashEntry = async (data: {
    type: 'in' | 'out';
    amount: number;
    category: string;
    note: string;
    date: string;
    mode: PaymentMode;
    partyName?: string;
    budgetAccountId?: string;
  }) => {
    const partyName = data.partyName?.trim() || undefined;
    const item: CashbookEntry = {
      id: `c-${Date.now()}`,
      ...data,
      partyName,
      budgetAccountId: data.budgetAccountId || undefined,
      note: data.note.trim() || data.category,
      time: nowTimeStr(),
    };
    setCashbook((prev) => [item, ...prev]);
    setShowCashModal(null);
    let linked = false;
    if (data.budgetAccountId) {
      try {
        linked = await addBudgetTransactionFromKhata({
          type: data.type === 'in' ? 'income' : 'expense',
          amount: data.amount,
          accountId: data.budgetAccountId,
          date: data.date,
          note: data.note.trim() || data.category,
          partyName,
          paymentMethod: data.mode,
        });
      } catch {}
    }
    pushToast(`${data.type === 'in' ? 'Cash In' : 'Cash Out'} of ${formatINR(data.amount)} saved${linked ? ' & synced to Budget' : ''}`);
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
        budgetAccounts={budgetAccounts}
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
        budgetAccounts={budgetAccounts}
        parties={parties}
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
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.partyName, { color: pal.text }]}>{item.note}</Text>
                      <Text style={[styles.partyMeta, { color: pal.muted }]}>
                        {item.category} • {formatShortDate(item.date)} • {item.mode}
                      </Text>
                      {(item.partyName || item.budgetAccountId) && (
                        <Text style={[styles.partyMeta, { color: pal.muted, marginTop: 2 }]} numberOfLines={1}>
                          {item.partyName ? `Customer: ${item.partyName}` : ''}
                          {item.partyName && item.budgetAccountId ? ' • ' : ''}
                          {item.budgetAccountId ? (() => { const a = budgetAccounts.find((x) => x.id === item.budgetAccountId); return a ? `Account: ${a.name} (${a.type})` : 'Account: linked'; })() : ''}
                        </Text>
                      )}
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

