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
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '../../dashboard/theme/ThemeContext';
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
import { styles } from '../styles';
import { getPalette, todayStr, daysAheadStr, formatINR, type PartyType, type EntryType, type PaymentMode, type Party, type LedgerEntry, type CashbookEntry, type BusinessProfile, type StaffMember } from '../khata';
export function ModalShell({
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
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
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
          <ScrollView
            style={{ marginTop: 12 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function PartyFormModal({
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

export function LedgerEntryModal({
  visible,
  isDark,
  parties,
  initialPartyId,
  initialType,
  editingEntry,
  defaultReminderDays,
  budgetAccounts = [],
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
  budgetAccounts?: { id: string; name: string; type: string }[];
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
    budgetAccountId?: string;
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
  const [budgetAccountId, setBudgetAccountId] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showDuePicker, setShowDuePicker] = useState(false);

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
    setBudgetAccountId('');
  }, [editingEntry, initialPartyId, initialType, defaultReminderDays, visible, parties]);

  const selectedParty = parties.find((p) => p.id === partyId);
  const isCustomer = (selectedParty?.type || 'customer') === 'customer';

  const parseDate = (v: string) => {
    const p = (v || '').split('-').map(Number);
    if (p.length === 3 && !p.some((n) => Number.isNaN(n))) return new Date(p[0], p[1] - 1, p[2]);
    return new Date();
  };
  const fmtDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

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
        <TouchableOpacity
          onPress={() => setShowDatePicker(true)}
          style={[styles.input, styles.flex1, { backgroundColor: pal.inputBg, borderColor: pal.border, justifyContent: 'center' }]}
        >
          <Text style={{ color: date ? pal.text : pal.muted, fontSize: 13 }}>{date || 'Date'}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setShowDuePicker(true)}
          style={[styles.input, styles.flex1, { backgroundColor: pal.inputBg, borderColor: pal.border, justifyContent: 'center' }]}
        >
          <Text style={{ color: dueDate ? pal.text : pal.muted, fontSize: 13 }}>{dueDate || 'Due date (optional)'}</Text>
        </TouchableOpacity>
      </View>
      {showDatePicker && (
        <DateTimePicker
          value={parseDate(date)}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(_e: any, selected?: Date) => {
            if (Platform.OS === 'android') setShowDatePicker(false);
            if (selected) setDate(fmtDate(selected));
          }}
        />
      )}
      {showDatePicker && Platform.OS === 'ios' && (
        <TouchableOpacity onPress={() => setShowDatePicker(false)} style={[styles.modePill, { alignSelf: 'flex-end', backgroundColor: pal.emeraldDark, borderColor: pal.emeraldDark, marginBottom: 8 }]}>
          <Text style={[styles.chipText, { color: '#fff' }]}>Done</Text>
        </TouchableOpacity>
      )}
      {showDuePicker && (
        <DateTimePicker
          value={parseDate(dueDate || date)}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(_e: any, selected?: Date) => {
            if (Platform.OS === 'android') setShowDuePicker(false);
            if (selected) setDueDate(fmtDate(selected));
          }}
        />
      )}
      {showDuePicker && Platform.OS === 'ios' && (
        <View style={[styles.rowGap8, { justifyContent: 'flex-end', marginBottom: 8 }]}>
          <TouchableOpacity onPress={() => { setDueDate(''); setShowDuePicker(false); }} style={[styles.modePill, { backgroundColor: pal.inputBg, borderColor: pal.border }]}>
            <Text style={[styles.chipText, { color: pal.text }]}>Clear</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowDuePicker(false)} style={[styles.modePill, { backgroundColor: pal.emeraldDark, borderColor: pal.emeraldDark }]}>
            <Text style={[styles.chipText, { color: '#fff' }]}>Done</Text>
          </TouchableOpacity>
        </View>
      )}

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

      {!editingEntry && syncCashbook && (
        <>
          <Text style={[styles.smallLabel, { color: pal.muted, marginBottom: 6 }]}>Store in Budget account (optional)</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }} contentContainerStyle={{ gap: 6 }}>
            <TouchableOpacity onPress={() => setBudgetAccountId('')} style={[styles.chipBtn, { backgroundColor: !budgetAccountId ? pal.emeraldDark : pal.chip, borderColor: pal.border }]}>
              <Text style={[styles.chipText, { color: !budgetAccountId ? '#FFFFFF' : pal.text }]}>None</Text>
            </TouchableOpacity>
            {budgetAccounts.map((a) => (
              <TouchableOpacity key={a.id} onPress={() => setBudgetAccountId(a.id)} style={[styles.chipBtn, { backgroundColor: budgetAccountId === a.id ? pal.emeraldDark : pal.chip, borderColor: pal.border }]}>
                <Text style={[styles.chipText, { color: budgetAccountId === a.id ? '#FFFFFF' : pal.text }]} numberOfLines={1}>{a.name} ({a.type})</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </>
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
              budgetAccountId: syncCashbook ? (budgetAccountId || undefined) : undefined,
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

export function CashbookModal({
  visible,
  isDark,
  type,
  budgetAccounts = [],
  parties = [],
  onClose,
  onSave,
}: {
  visible: boolean;
  isDark: boolean;
  type: 'in' | 'out';
  budgetAccounts?: { id: string; name: string; type: string }[];
  parties?: Party[];
  onClose: () => void;
  onSave: (data: {
    type: 'in' | 'out';
    amount: number;
    category: string;
    note: string;
    date: string;
    mode: PaymentMode;
    partyName?: string;
    budgetAccountId?: string;
  }) => void;
}) {
  const pal = getPalette(isDark);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(type === 'in' ? 'Counter Sales' : 'Shop Expense');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(todayStr());
  const [mode, setMode] = useState<PaymentMode>('Cash');
  const [partyName, setPartyName] = useState('');
  const [budgetAccountId, setBudgetAccountId] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const parseDate = (v: string) => {
    const p = (v || '').split('-').map(Number);
    if (p.length === 3 && !p.some((n) => Number.isNaN(n))) return new Date(p[0], p[1] - 1, p[2]);
    return new Date();
  };
  const fmtDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  useEffect(() => {
    setCategory(type === 'in' ? 'Counter Sales' : 'Shop Expense');
    setAmount('');
    setNote('');
    setPartyName('');
    setBudgetAccountId('');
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
        <TouchableOpacity
          onPress={() => setShowDatePicker(true)}
          style={[styles.input, styles.flex1, { backgroundColor: pal.inputBg, borderColor: pal.border, justifyContent: 'center' }]}
        >
          <Text style={{ color: date ? pal.text : pal.muted, fontSize: 13 }}>{date || 'Date'}</Text>
        </TouchableOpacity>
      </View>
      {showDatePicker && (
        <DateTimePicker
          value={parseDate(date)}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(_e: any, selected?: Date) => {
            if (Platform.OS === 'android') setShowDatePicker(false);
            if (selected) setDate(fmtDate(selected));
          }}
        />
      )}
      {showDatePicker && Platform.OS === 'ios' && (
        <TouchableOpacity onPress={() => setShowDatePicker(false)} style={[styles.modePill, { alignSelf: 'flex-end', backgroundColor: pal.emeraldDark, borderColor: pal.emeraldDark, marginBottom: 8 }]}>
          <Text style={[styles.chipText, { color: '#fff' }]}>Done</Text>
        </TouchableOpacity>
      )}

      <TextInput
        value={partyName}
        onChangeText={setPartyName}
        placeholder="Customer / party name (optional)"
        placeholderTextColor={pal.muted}
        style={[styles.input, { backgroundColor: pal.inputBg, borderColor: pal.border, color: pal.text, marginBottom: 8 }]}
      />
      {parties.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }} contentContainerStyle={{ gap: 6 }}>
          {parties.slice(0, 12).map((p) => (
            <TouchableOpacity
              key={p.id}
              onPress={() => setPartyName(p.name)}
              style={[styles.chipBtn, { backgroundColor: partyName === p.name ? pal.emeraldDark : pal.chip, borderColor: pal.border }]}
            >
              <Text style={[styles.chipText, { color: partyName === p.name ? '#FFFFFF' : pal.text }]} numberOfLines={1}>{p.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      <Text style={[styles.smallLabel, { color: pal.muted, marginBottom: 6 }]}>Store in Budget account (optional)</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }} contentContainerStyle={{ gap: 6 }}>
        <TouchableOpacity
          onPress={() => setBudgetAccountId('')}
          style={[styles.chipBtn, { backgroundColor: !budgetAccountId ? pal.emeraldDark : pal.chip, borderColor: pal.border }]}
        >
          <Text style={[styles.chipText, { color: !budgetAccountId ? '#FFFFFF' : pal.text }]}>None</Text>
        </TouchableOpacity>
        {budgetAccounts.map((a) => (
          <TouchableOpacity
            key={a.id}
            onPress={() => setBudgetAccountId(a.id)}
            style={[styles.chipBtn, { backgroundColor: budgetAccountId === a.id ? pal.emeraldDark : pal.chip, borderColor: pal.border }]}
          >
            <Text style={[styles.chipText, { color: budgetAccountId === a.id ? '#FFFFFF' : pal.text }]} numberOfLines={1}>{a.name} ({a.type})</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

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
          onSave({ type, amount: num, category, note, date, mode, partyName: partyName.trim() || undefined, budgetAccountId: budgetAccountId || undefined });
        }}
        style={[styles.primaryBtn, { backgroundColor: type === 'in' ? pal.emeraldDark : pal.roseDark }]}
      >
        <Text style={styles.ctaText}>Save {type === 'in' ? 'Cash In' : 'Cash Out'}</Text>
      </TouchableOpacity>
    </ModalShell>
  );
}

export function UpiQrModal({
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

export function ReminderModal({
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

export function BusinessProfileModal({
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

export function StaffModal({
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


