import React, { useState, useEffect, useMemo, useContext, createContext } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  StatusBar,
  Switch,
  Platform,
  KeyboardAvoidingView,
  Alert,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import Svg, { Circle } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Home, ArrowLeftRight, PieChart, BarChart3, User, Plus, Search,
  Bell, Sun, Moon, Wallet, CreditCard, Smartphone, Landmark, Banknote,
  TrendingUp, Target, Receipt, Calendar, CheckCircle2,
  AlertTriangle, AlertCircle, Sparkles, Calculator, Users, ShieldCheck,
  Download, Trash2, Edit3, Copy, ChevronRight, ChevronLeft, X,
  SlidersHorizontal, ArrowUpRight, ArrowDownLeft,
  Layers, Percent, Eye, EyeOff,
  Building2, Repeat, Tag, Award, Zap,
  CheckSquare, Square, Briefcase, HeartPulse,
  ShoppingBag, Utensils, Car, GraduationCap, Film, Plane, Tv
} from 'lucide-react-native';
import { CURRENCIES, PAYMENT_METHODS, formatMoney, formatDateDisplay, getRelativeDateStr } from './budgetData';

// ============================================================================
// 3. THEME & CONTEXT
// ============================================================================

export const lightTheme = {
  isDark: false,
  bg: '#f8fafc',
  card: '#ffffff',
  cardMuted: '#f1f5f9',
  border: '#e2e8f0',
  text: '#0f172a',
  textSub: '#64748b',
  textMuted: '#94a3b8',
  navBg: '#fffffff2',
};

export const darkTheme = {
  isDark: true,
  bg: '#020617',
  card: '#0f172a',
  cardMuted: '#1e293b',
  border: '#1e293b',
  text: '#f8fafc',
  textSub: '#94a3b8',
  textMuted: '#64748b',
  navBg: '#0f172af2',
};

export const AppContext = createContext<any>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

const ICON_MAP: Record<string, any> = {
  Utensils, Home, Car, Zap, ShoppingBag, HeartPulse, Film, Tv,
  GraduationCap, Plane, User, Briefcase, Smartphone, Building2,
  TrendingUp, Percent, ShieldCheck, Wallet, CreditCard, Banknote, Landmark,
};

export function CategoryIcon({ name, size = 16, color = '#10b981' }: { name: string; size?: number; color?: string }) {
  const IconComp = ICON_MAP[name] || Tag;
  return <IconComp size={size} color={color} />;
}

// ============================================================================
// 4. REUSABLE UI COMPONENTS
// ============================================================================

export function ToastContainer({ toasts, removeToast, theme }: any) {
  if (toasts.length === 0) return null;
  return (
    <View style={styles.toastWrap} pointerEvents="box-none">
      {toasts.map((t: any) => {
        const bg = t.type === 'error' ? '#fef2f2' : t.type === 'warning' ? '#fffbeb' : theme.card;
        const border = t.type === 'error' ? '#fecaca' : t.type === 'warning' ? '#fde68a' : '#a7f3d0';
        const txt = t.type === 'error' ? '#991b1b' : t.type === 'warning' ? '#92400e' : theme.text;
        return (
          <View key={t.id} style={[styles.toastItem, { backgroundColor: bg, borderColor: border }]}>
            {t.type === 'error' ? (
              <AlertCircle size={18} color="#e11d48" />
            ) : t.type === 'warning' ? (
              <AlertTriangle size={18} color="#d97706" />
            ) : (
              <CheckCircle2 size={18} color="#10b981" />
            )}
            <Text style={[styles.toastText, { color: txt }]}>{t.message}</Text>
            <TouchableOpacity onPress={() => removeToast(t.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <X size={16} color={txt} />
            </TouchableOpacity>
          </View>
        );
      })}
    </View>
  );
}

export function BottomSheet({ open, onClose, title, subtitle, children }: any) {
  const { theme } = useApp();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.sheetOverlay}>
        <TouchableOpacity style={[StyleSheet.absoluteFill, styles.sheetBackdrop]} activeOpacity={1} onPress={onClose} />
        <View style={[styles.sheetCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.sheetHandleWrap}>
            <View style={[styles.sheetHandle, { backgroundColor: theme.border }]} />
          </View>
          <View style={[styles.sheetHeader, { borderBottomColor: theme.border }]}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>{title}</Text>
              {subtitle ? <Text style={[styles.sheetSub, { color: theme.textSub }]}>{subtitle}</Text> : null}
            </View>
            <TouchableOpacity onPress={onClose} style={[styles.iconBtn, { backgroundColor: theme.cardMuted }]}>
              <X size={18} color={theme.textSub} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.sheetBody} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function ConfirmModal({ open, title, message, confirmLabel = 'Delete Permanently', danger = true, onConfirm, onCancel }: any) {
  const { theme } = useApp();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.confirmOverlay}>
        <View style={[styles.confirmCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.rowStart}>
            <View style={[styles.confirmIcon, { backgroundColor: danger ? '#ffe4e6' : '#e0e7ff' }]}>
              <AlertTriangle size={22} color={danger ? '#e11d48' : '#4f46e5'} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>{title}</Text>
              <Text style={[styles.cardSub, { color: theme.textSub, marginTop: 4, lineHeight: 18 }]}>{message}</Text>
            </View>
          </View>
          <View style={[styles.rowEnd, { marginTop: 18, gap: 10 }]}>
            <TouchableOpacity onPress={onCancel} style={[styles.btnSmall, { backgroundColor: theme.cardMuted }]}>
              <Text style={[styles.btnSmallText, { color: theme.text }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onConfirm} style={[styles.btnSmall, { backgroundColor: danger ? '#e11d48' : '#059669' }]}>
              <Text style={[styles.btnSmallText, { color: '#fff' }]}>{confirmLabel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function IncomeExpenseChart({ data, currency }: { data: any[]; currency: string }) {
  const { theme } = useApp();
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const maxVal = Math.max(1000, ...data.flatMap((d) => [d.income, d.expense]));

  return (
    <View style={{ width: '100%' }}>
      <View style={[styles.rowBetween, { marginBottom: 12, flexWrap: 'wrap', gap: 6 }]}>
        <View style={[styles.row, { gap: 12 }]}>
          <View style={[styles.row, { gap: 5 }]}>
            <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            <Text style={[styles.legendText, { color: theme.textSub }]}>Income</Text>
          </View>
          <View style={[styles.row, { gap: 5 }]}>
            <View style={[styles.dot, { backgroundColor: '#fb7185' }]} />
            <Text style={[styles.legendText, { color: theme.textSub }]}>Expense</Text>
          </View>
        </View>
        {selectedIdx !== null && data[selectedIdx] && (
          <View style={[styles.pillBadge, { backgroundColor: theme.cardMuted }]}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.text }}>
              {data[selectedIdx].label}: +{formatMoney(data[selectedIdx].income, currency, true)} / -{formatMoney(data[selectedIdx].expense, currency, true)}
            </Text>
          </View>
        )}
      </View>

      <View style={[styles.chartGrid, { borderBottomColor: theme.border }]}>
        {data.map((item, idx) => {
          const incH = Math.max(4, Math.round((item.income / maxVal) * 110));
          const expH = Math.max(4, Math.round((item.expense / maxVal) * 110));
          return (
            <TouchableOpacity key={item.label} onPress={() => setSelectedIdx(idx)} style={styles.chartCol}>
              <View style={styles.chartBars}>
                <View style={[styles.bar, { height: item.income === 0 ? 4 : incH, backgroundColor: '#10b981' }]} />
                <View style={[styles.bar, { height: item.expense === 0 ? 4 : expH, backgroundColor: '#f43f5e' }]} />
              </View>
              <Text style={[styles.chartLabel, { color: theme.textSub }]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export function CategoryDonutChart({ items, currency }: { items: any[]; currency: string }) {
  const { theme } = useApp();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const total = items.reduce((sum, item) => sum + item.amount, 0);

  if (total === 0 || items.length === 0) {
    return <Text style={{ textAlign: 'center', color: theme.textMuted, paddingVertical: 20, fontSize: 12 }}>No expense data available for this period.</Text>;
  }

  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const activeItem = items[selectedIdx] || items[0];
  const segments = items.reduce<{ item: any; idx: number; strokeDasharray: string; strokeDashoffset: number; offset: number }[]>(
    (acc, item, idx) => {
      const prevOffset = acc.length > 0 ? acc[acc.length - 1].offset : 0;
      const pct = item.amount / total;
      acc.push({
        item,
        idx,
        strokeDasharray: `${pct * circumference} ${circumference}`,
        strokeDashoffset: -prevOffset * circumference,
        offset: prevOffset + pct,
      });
      return acc;
    },
    []
  );

  return (
    <View style={{ gap: 14, alignItems: 'center' }}>
      <View style={{ width: 140, height: 140, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={140} height={140} viewBox="0 0 140 140" style={{ transform: [{ rotate: '-90deg' }] }}>
          {segments.map(({ item, idx, strokeDasharray, strokeDashoffset }) => (
            <Circle
              key={item.id}
              cx="70"
              cy="70"
              r={radius}
              fill="transparent"
              stroke={item.color}
              strokeWidth={selectedIdx === idx ? 18 : 14}
              strokeDasharray={strokeDasharray}
              strokeDashoffset={strokeDashoffset}
              onPress={() => setSelectedIdx(idx)}
            />
          ))}
        </Svg>
        <View style={styles.donutCenter} pointerEvents="none">
          <Text numberOfLines={1} style={{ fontSize: 9, fontWeight: '700', color: theme.textMuted, textTransform: 'uppercase' }}>
            {activeItem?.name}
          </Text>
          <Text style={{ fontSize: 13, fontWeight: '800', color: theme.text }}>
            {formatMoney(activeItem?.amount || 0, currency, true)}
          </Text>
          <Text style={{ fontSize: 10, fontWeight: '700', color: '#10b981' }}>
            {Math.round(((activeItem?.amount || 0) / total) * 100)}%
          </Text>
        </View>
      </View>

      <View style={{ width: '100%', gap: 6 }}>
        {items.slice(0, 6).map((item, idx) => {
          const pct = Math.round((item.amount / total) * 100);
          return (
            <TouchableOpacity
              key={item.id}
              onPress={() => setSelectedIdx(idx)}
              style={[
                styles.rowBetween,
                { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 12, backgroundColor: selectedIdx === idx ? theme.cardMuted : 'transparent' },
              ]}
            >
              <View style={[styles.row, { gap: 8, flex: 1 }]}>
                <View style={[styles.dot, { backgroundColor: item.color }]} />
                <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '600', color: theme.text }}>{item.name}</Text>
              </View>
              <View style={[styles.row, { gap: 8 }]}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: theme.text }}>{formatMoney(item.amount, currency)}</Text>
                <Text style={{ fontSize: 11, color: theme.textMuted, width: 32, textAlign: 'right' }}>{pct}%</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}


// ============================================================================
// 5. TRANSACTION ADD / EDIT BOTTOM SHEET MODAL
// ============================================================================

export function TransactionModal({ open, onClose, initialTx = null, defaultType = 'expense' }: any) {
  if (!open) return null;
  const formKey = initialTx ? `edit-${initialTx.id}` : `new-${defaultType || 'expense'}`;
  return <TransactionModalForm key={formKey} open={open} onClose={onClose} initialTx={initialTx} defaultType={defaultType} />;
}

function TransactionModalForm({ open, onClose, initialTx = null, defaultType = 'expense' }: any) {
  const { state, theme, saveTransaction, addCustomCategory, notify } = useApp();
  const currency = state.settings.currency;

  const resolvedType = initialTx ? initialTx.type : (defaultType || 'expense');
  const initialValidCats = state.categories.filter((c: any) => c.type === (resolvedType === 'income' ? 'income' : 'expense'));

  const [type, setType] = useState(resolvedType);
  const [amount, setAmount] = useState(initialTx ? String(initialTx.amount) : '');
  const [categoryId, setCategoryId] = useState(initialTx ? (initialTx.categoryId || '') : (initialValidCats[0]?.id || ''));
  const [subcategory, setSubcategory] = useState(initialTx ? (initialTx.subcategory || '') : (initialValidCats[0]?.subs?.[0] || ''));
  const [accountId, setAccountId] = useState(initialTx ? (initialTx.accountId || state.accounts[0]?.id || '') : (state.accounts[0]?.id || ''));
  const [toAccountId, setToAccountId] = useState(
    initialTx
      ? (initialTx.toAccountId || state.accounts[1]?.id || '')
      : (state.accounts[1]?.id || state.accounts[0]?.id || '')
  );
  const [paymentMethod, setPaymentMethod] = useState(initialTx ? (initialTx.paymentMethod || 'UPI') : 'UPI');
  const [date, setDate] = useState(initialTx ? (initialTx.date || getRelativeDateStr(0)) : getRelativeDateStr(0));
  const [notes, setNotes] = useState(initialTx ? (initialTx.notes || '') : '');
  const [tagsInput, setTagsInput] = useState(initialTx ? (initialTx.tags || []).join(', ') : '');
  const [recurring, setRecurring] = useState(initialTx ? Boolean(initialTx.recurring) : false);
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);

  const parsedDate = useMemo(() => {
    const parts = (date || '').split('-').map(Number);
    if (parts.length === 3 && !parts.some(isNaN)) {
      return new Date(parts[0], parts[1] - 1, parts[2]);
    }
    return new Date();
  }, [date]);

  const handleDateChange = (_event: any, selected?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (selected) {
      const y = selected.getFullYear();
      const m = String(selected.getMonth() + 1).padStart(2, '0');
      const d = String(selected.getDate()).padStart(2, '0');
      setDate(`${y}-${m}-${d}`);
    }
  };

  const filteredCategories = useMemo(
    () => state.categories.filter((c: any) => c.type === (type === 'income' ? 'income' : 'expense')),
    [state.categories, type]
  );

  const selectedCategoryObj = useMemo(
    () => state.categories.find((c: any) => c.id === categoryId),
    [state.categories, categoryId]
  );

  const handleTypeSwitch = (newType: string) => {
    setType(newType);
    const validCats = state.categories.filter((c: any) => c.type === (newType === 'income' ? 'income' : 'expense'));
    if (validCats[0]) {
      setCategoryId(validCats[0].id);
      setSubcategory(validCats[0].subs?.[0] || '');
    }
  };

  const handleNotesChange = (val: string) => {
    setNotes(val);
    if (!state.settings.smartInsights || type === 'transfer' || initialTx) return;
    const lower = val.toLowerCase();
    if (lower.includes('swiggy') || lower.includes('zomato') || lower.includes('grocery')) setCategoryId('cat_food');
    else if (lower.includes('uber') || lower.includes('petrol') || lower.includes('metro')) setCategoryId('cat_transport');
    else if (lower.includes('electricity') || lower.includes('recharge') || lower.includes('wifi')) setCategoryId('cat_bills');
    else if (lower.includes('rent')) setCategoryId('cat_housing');
    else if (lower.includes('salary') && type === 'income') setCategoryId('cat_salary');
  };

  const handleCreateCustomCat = () => {
    if (!newCatName.trim()) return;
    const created = addCustomCategory({ name: newCatName.trim(), type: type === 'income' ? 'income' : 'expense' });
    setCategoryId(created.id);
    setSubcategory('General');
    setNewCatName('');
    setShowNewCat(false);
  };

  const handleSubmit = () => {
    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0) {
      notify('Please enter a valid positive amount.', 'error');
      return;
    }
    if (!accountId) {
      notify('Please select an account.', 'error');
      return;
    }
    if (type === 'transfer' && (!toAccountId || toAccountId === accountId)) {
      notify('Please select a different destination account.', 'error');
      return;
    }

    const tags = tagsInput.split(',').map((t: string) => t.trim().toLowerCase()).filter(Boolean);
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    saveTransaction({
      id: initialTx?.id,
      type,
      amount: numAmount,
      categoryId: type === 'transfer' ? 'cat_investments' : categoryId,
      subcategory: type === 'transfer' ? 'Account Transfer' : subcategory,
      accountId,
      toAccountId: type === 'transfer' ? toAccountId : undefined,
      paymentMethod,
      date,
      time: initialTx?.time || time,
      notes: notes.trim(),
      tags,
      recurring,
    });
    onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={initialTx ? 'Edit Transaction' : 'Record Transaction'}
      subtitle="Automatically updates balances, budgets & analytics"
    >
      <View style={{ gap: 14 }}>
        <View style={[styles.segmentWrap, { backgroundColor: theme.cardMuted }]}>
          {[
            { id: 'expense', label: 'Expense', activeBg: '#f43f5e' },
            { id: 'income', label: 'Income', activeBg: '#059669' },
            { id: 'transfer', label: 'Transfer', activeBg: '#4f46e5' },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.id}
              onPress={() => handleTypeSwitch(tab.id)}
              style={[styles.segmentBtn, type === tab.id && { backgroundColor: tab.activeBg }]}
            >
              <Text style={[styles.segmentText, { color: type === tab.id ? '#fff' : theme.textSub }]}>{tab.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={[styles.amountBox, { backgroundColor: theme.cardMuted, borderColor: theme.border }]}>
          <Text style={[styles.labelSmall, { color: theme.textMuted }]}>Amount ({CURRENCIES[currency]?.symbol || '₹'})</Text>
          <View style={styles.row}>
            <Text style={{ fontSize: 24, fontWeight: '800', color: theme.textMuted, marginRight: 6 }}>
              {CURRENCIES[currency]?.symbol || '₹'}
            </Text>
            <TextInput
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
              placeholder="0.00"
              placeholderTextColor={theme.textMuted}
              style={{ flex: 1, fontSize: 28, fontWeight: '800', color: theme.text, paddingVertical: 4 }}
            />
          </View>
        </View>

        <View>
          <Text style={[styles.label, { color: theme.textSub }]}>Title / Merchant Notes {state.settings.smartInsights ? '(Auto-categorizes)' : ''}</Text>
          <TextInput
            value={notes}
            onChangeText={handleNotesChange}
            placeholder="e.g. Swiggy lunch, HDFC Salary, Petrol..."
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.cardMuted, borderColor: theme.border, color: theme.text }]}
          />
        </View>

        {type === 'transfer' ? (
          <View style={{ gap: 10 }}>
            <Text style={[styles.label, { color: theme.textSub }]}>From Account</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {state.accounts.map((acc: any) => (
                <TouchableOpacity
                  key={acc.id}
                  onPress={() => setAccountId(acc.id)}
                  style={[styles.chip, { backgroundColor: accountId === acc.id ? '#4f46e5' : theme.cardMuted }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: accountId === acc.id ? '#fff' : theme.text }}>{acc.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Text style={[styles.label, { color: theme.textSub }]}>To Account</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {state.accounts.map((acc: any) => (
                <TouchableOpacity
                  key={acc.id}
                  onPress={() => setToAccountId(acc.id)}
                  style={[styles.chip, { backgroundColor: toAccountId === acc.id ? '#10b981' : theme.cardMuted }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: toAccountId === acc.id ? '#fff' : theme.text }}>{acc.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <View style={styles.rowBetween}>
              <Text style={[styles.label, { color: theme.textSub }]}>Category</Text>
              <TouchableOpacity onPress={() => setShowNewCat(!showNewCat)}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#10b981' }}>+ Custom</Text>
              </TouchableOpacity>
            </View>
            {showNewCat ? (
              <View style={[styles.row, { gap: 8 }]}>
                <TextInput
                  value={newCatName}
                  onChangeText={setNewCatName}
                  placeholder="New category name"
                  placeholderTextColor={theme.textMuted}
                  style={[styles.input, { flex: 1, backgroundColor: theme.cardMuted, borderColor: theme.border, color: theme.text }]}
                />
                <TouchableOpacity onPress={handleCreateCustomCat} style={[styles.btnSmall, { backgroundColor: '#059669' }]}>
                  <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>Add</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {filteredCategories.map((cat: any) => (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => {
                      setCategoryId(cat.id);
                      setSubcategory(cat.subs?.[0] || '');
                    }}
                    style={[styles.chip, { backgroundColor: categoryId === cat.id ? cat.color : theme.cardMuted }]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: categoryId === cat.id ? '#fff' : theme.text }}>{cat.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            <Text style={[styles.label, { color: theme.textSub }]}>Account</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {state.accounts.map((acc: any) => (
                <TouchableOpacity
                  key={acc.id}
                  onPress={() => setAccountId(acc.id)}
                  style={[styles.chip, { backgroundColor: accountId === acc.id ? '#0f172a' : theme.cardMuted }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: accountId === acc.id ? '#fff' : theme.text }}>{acc.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        <View>
          <Text style={[styles.label, { color: theme.textSub }]}>Payment Mode</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {PAYMENT_METHODS.map((pm) => (
              <TouchableOpacity
                key={pm}
                onPress={() => setPaymentMethod(pm)}
                style={[styles.chip, { backgroundColor: paymentMethod === pm ? '#059669' : theme.cardMuted }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: paymentMethod === pm ? '#fff' : theme.text }}>{pm}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={[styles.row, { gap: 10 }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: theme.textSub }]}>Date</Text>
            <TouchableOpacity
              onPress={() => setShowDatePicker((prev) => !prev)}
              activeOpacity={0.8}
              style={[
                styles.input,
                styles.row,
                { backgroundColor: theme.cardMuted, borderColor: theme.border, gap: 6 },
              ]}
            >
              <Calendar size={14} color="#059669" />
              <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '600', color: theme.text, flex: 1 }}>
                {formatDateDisplay(date)}
              </Text>
            </TouchableOpacity>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: theme.textSub }]}>Tags (comma sep)</Text>
            <TextInput
              value={tagsInput}
              onChangeText={setTagsInput}
              placeholder="office, tax"
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { backgroundColor: theme.cardMuted, borderColor: theme.border, color: theme.text }]}
            />
          </View>
        </View>

        {showDatePicker && (
          <View style={{ gap: 6 }}>
            <DateTimePicker
              value={parsedDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleDateChange}
              themeVariant={theme.isDark ? 'dark' : 'light'}
            />
            {Platform.OS === 'ios' && (
              <TouchableOpacity
                onPress={() => setShowDatePicker(false)}
                style={[styles.btnSmall, { backgroundColor: '#059669', alignSelf: 'flex-end' }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#fff' }}>Done</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <View style={styles.rowBetween}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text }}>Recurring Monthly</Text>
          <Switch value={recurring} onValueChange={setRecurring} trackColor={{ true: '#10b981' }} />
        </View>

        <TouchableOpacity onPress={handleSubmit} activeOpacity={0.9}>
          <LinearGradient colors={['#059669', '#0d9488']} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>
              {initialTx ? 'Update Transaction' : `Save ${type.charAt(0).toUpperCase() + type.slice(1)}`}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </BottomSheet>
  );
}


// ============================================================================
// 12. STYLES
// ============================================================================

export const styles = StyleSheet.create({
  safe: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowStart: { flexDirection: 'row', alignItems: 'flex-start' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowEnd: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  logoBox: { width: 28, height: 28, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  headerBtn: { padding: 9, borderRadius: 12, borderWidth: 1 },
  notifDot: { position: 'absolute', top: 7, right: 7, width: 7, height: 7, borderRadius: 4, backgroundColor: '#f43f5e' },
  scrollBody: { padding: 16, paddingBottom: 110 },
  card: { borderRadius: 22, padding: 16, borderWidth: 1 },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  cardSub: { fontSize: 11, marginTop: 2 },
  heroCard: { borderRadius: 24, padding: 20 },
  heroStats: { flexDirection: 'row', gap: 8, marginTop: 18, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#ffffff1a' },
  heroStatBox: { flex: 1, backgroundColor: '#ffffff10', borderRadius: 14, padding: 10 },
  quickGrid: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  quickBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 12, paddingHorizontal: 4, borderRadius: 16, borderWidth: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, fontWeight: '600' },
  pillBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  chartGrid: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 140, paddingTop: 12, borderBottomWidth: 1 },
  chartCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  chartBars: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 112 },
  bar: { width: 10, borderTopLeftRadius: 5, borderTopRightRadius: 5 },
  chartLabel: { fontSize: 10, fontWeight: '600', marginTop: 6 },
  donutCenter: { position: 'absolute', alignItems: 'center', justifyContent: 'center', width: 80 },
  progressTrack: { width: '100%', height: 10, borderRadius: 99, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 99 },
  txCard: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', padding: 15, borderRadius: 18, borderWidth: 1 },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, borderWidth: 1 },
  statTile: { width: '48.4%', borderRadius: 18, padding: 14, borderWidth: 1 },
  toolCard: { width: '48.4%', borderRadius: 22, padding: 16, borderWidth: 1, minHeight: 132, justifyContent: 'space-between' },
  fabWrap: { position: 'absolute', right: 16, bottom: 76 },
  fab: { width: 54, height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center', elevation: 6, shadowColor: '#059669', shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  bottomNav: { flexDirection: 'row', borderTopWidth: 1, paddingVertical: 8, paddingHorizontal: 6 },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 2 },
  sheetOverlay: { flex: 1, justifyContent: 'flex-end' },
  sheetBackdrop: { backgroundColor: '#02061799' },
  sheetCard: { borderTopLeftRadius: 26, borderTopRightRadius: 26, borderWidth: 1, maxHeight: '88%' },
  sheetHandleWrap: { alignItems: 'center', paddingTop: 10, paddingBottom: 4 },
  sheetHandle: { width: 40, height: 5, borderRadius: 3 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 12, borderBottomWidth: 1 },
  sheetTitle: { fontSize: 16, fontWeight: '800' },
  sheetSub: { fontSize: 11, marginTop: 2 },
  sheetBody: { padding: 18, paddingBottom: 32 },
  iconBtn: { padding: 8, borderRadius: 10 },
  confirmOverlay: { flex: 1, backgroundColor: '#020617aa', alignItems: 'center', justifyContent: 'center', padding: 20 },
  confirmCard: { width: '100%', maxWidth: 360, borderRadius: 24, padding: 18, borderWidth: 1 },
  confirmIcon: { padding: 10, borderRadius: 14, marginRight: 12 },
  segmentWrap: { flexDirection: 'row', padding: 4, borderRadius: 14, gap: 4 },
  segmentBtn: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center' },
  segmentText: { fontSize: 13, fontWeight: '700' },
  amountBox: { padding: 14, borderRadius: 16, borderWidth: 1 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  labelSmall: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', marginBottom: 4 },
  input: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13 },
  inputBox: { borderRadius: 12, padding: 10 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  btnSmall: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  btnSmallText: { fontSize: 12, fontWeight: '700' },
  primaryBtn: { paddingVertical: 14, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 12 },
  metaBox: { width: '48.5%', padding: 10, borderRadius: 12 },
  metaLabel: { fontSize: 10, fontWeight: '600', marginBottom: 2 },
  metaVal: { fontSize: 12, fontWeight: '700' },
  toastWrap: { position: 'absolute', top: 56, left: 16, right: 16, zIndex: 999, gap: 6 },
  toastItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 16, borderWidth: 1, elevation: 4 },
  toastText: { flex: 1, fontSize: 12, fontWeight: '600' },
});


