import React, { useState, useEffect, useMemo, useContext, createContext, useRef } from 'react';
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
  Bell, Sun, Moon, Wallet, CreditCard, Smartphone, Banknote,
  TrendingUp, Target, Receipt, Calendar, CheckCircle2,
  AlertTriangle, AlertCircle, Sparkles, ShieldCheck,
  Download, Trash2, Edit3, Copy, ChevronRight, ChevronLeft, X,
  SlidersHorizontal, ArrowUpRight, ArrowDownLeft,
  Layers, Percent, Eye, EyeOff,
  Building2, Repeat, Tag, Award, Zap,
  CheckSquare, Square, Briefcase, HeartPulse,
  ShoppingBag, Utensils, Car, GraduationCap, Film, Plane, Tv
} from 'lucide-react-native';
import { AppContext, lightTheme, darkTheme, styles, useApp, ToastContainer, BottomSheet, ConfirmModal, IncomeExpenseChart, CategoryDonutChart, CategoryIcon, TransactionModal } from './BudgetUI';
import { DashboardView, TransactionsView, BudgetView, AnalyticsView } from './BudgetViews';
import { STORAGE_KEY, CURRENCIES, PAYMENT_METHODS, createEmptyState, getRelativeDateStr, formatMoney, formatDateDisplay, getIndianFinancialYearRange } from './budgetData';

// ============================================================================
// 10. TOOLS HUB & MODULES
// ============================================================================

export function ToolsHubView({ activeTool, setActiveTool, onOpenTxModal }: any) {
  const { state, theme, analytics, clearAllData, addAccount, deleteAccount, addBill, payBill, deleteBill, addGoal, contributeGoal, deleteGoal, addCustomCategory, updateCategory, deleteCategory, notify } = useApp();
  const currency = state.settings.currency;
  const [catFilterTab, setCatFilterTab] = useState<'expense' | 'income'>('expense');
  const [catSheetOpen, setCatSheetOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<any>(null);
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState<'expense' | 'income'>('expense');
  const [catSubs, setCatSubs] = useState('');
  const [catColor, setCatColor] = useState('#6366f1');
  const [billSheetOpen, setBillSheetOpen] = useState(false);
  const [billName, setBillName] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billDue, setBillDue] = useState('');
  const [billAutoPay, setBillAutoPay] = useState(false);
  const [billAccountId, setBillAccountId] = useState('');
  const [goalSheetOpen, setGoalSheetOpen] = useState(false);
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalColor, setGoalColor] = useState('#059669');
  const [contribGoal, setContribGoal] = useState<any>(null);
  const [contribAmount, setContribAmount] = useState('5000');

  const CATEGORY_COLORS = ['#f97316', '#6366f1', '#0ea5e9', '#eab308', '#ec4899', '#10b981', '#8b5cf6', '#14b8a6', '#3b82f6', '#f43f5e'];

  const openAddCategory = () => {
    setEditingCat(null);
    setCatName('');
    setCatType(catFilterTab);
    setCatSubs('');
    setCatColor('#6366f1');
    setCatSheetOpen(true);
  };

  const openEditCategory = (cat: any) => {
    setEditingCat(cat);
    setCatName(cat.name || '');
    setCatType(cat.type === 'income' ? 'income' : 'expense');
    setCatSubs((cat.subs || []).join(', '));
    setCatColor(cat.color || '#6366f1');
    setCatSheetOpen(true);
  };

  const handleSaveCategory = () => {
    const cleanName = catName.trim();
    if (!cleanName) {
      notify('Please enter a category name.', 'error');
      return;
    }
    const parsedSubs = catSubs
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const finalSubs = parsedSubs.length > 0 ? parsedSubs : ['General'];

    if (editingCat) {
      updateCategory({
        ...editingCat,
        name: cleanName,
        type: catType,
        subs: finalSubs,
        color: catColor,
      });
    } else {
      addCustomCategory({
        name: cleanName,
        type: catType,
        subs: finalSubs,
        color: catColor,
      });
    }
    setCatSheetOpen(false);
  };

  const openAddBill = () => {
    setBillName('');
    setBillAmount('');
    setBillDue(getRelativeDateStr(7));
    setBillAutoPay(false);
    setBillAccountId(state.accounts[0]?.id || '');
    setBillSheetOpen(true);
  };

  const handleSaveBill = () => {
    const cleanName = billName.trim();
    const amount = Number(billAmount);
    if (!cleanName) return notify('Please enter a bill name.', 'error');
    if (!amount || amount <= 0) return notify('Please enter an amount greater than 0.', 'error');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(billDue.trim())) return notify('Due date must be in YYYY-MM-DD format.', 'error');
    if (billAutoPay && !billAccountId) return notify('Choose an account for auto-pay.', 'error');
    addBill({
      name: cleanName,
      amount,
      dueDate: billDue.trim(),
      autoPay: billAutoPay,
      autopayAccountId: billAutoPay ? billAccountId : null,
      accountId: billAccountId || state.accounts[0]?.id,
    });
    setBillSheetOpen(false);
  };

  const openAddGoal = () => {
    setGoalName('');
    setGoalTarget('');
    setGoalColor('#059669');
    setGoalSheetOpen(true);
  };

  const handleSaveGoal = () => {
    const cleanName = goalName.trim();
    const target = Number(goalTarget);
    if (!cleanName) return notify('Please enter a goal name.', 'error');
    if (!target || target <= 0) return notify('Please enter a target amount greater than 0.', 'error');
    addGoal({ name: cleanName, targetAmount: target, color: goalColor });
    setGoalSheetOpen(false);
  };

  const goalTotals = useMemo(() => {
    const saved = state.goals.reduce((s: number, g: any) => s + (Number(g.currentAmount) || 0), 0);
    const target = state.goals.reduce((s: number, g: any) => s + (Number(g.targetAmount) || 0), 0);
    return { saved, target, pct: target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0 };
  }, [state.goals]);

  const openContribute = (goal: any) => {
    setContribGoal(goal);
    setContribAmount('5000');
  };

  const handleContribute = () => {
    if (!contribGoal) return;
    const amount = Number(contribAmount);
    if (!amount || amount <= 0) return notify('Please enter an amount greater than 0.', 'error');
    const remaining = Math.max(0, contribGoal.targetAmount - contribGoal.currentAmount);
    contributeGoal(contribGoal.id, Math.min(amount, remaining));
    setContribGoal(null);
  };

  const unpaidBillsCount = state.bills.filter((b: any) => b.status !== 'paid').length;

  const gridTools = [
    { id: 'accounts', title: 'Accounts', subtitle: 'Banks, UPI & Cards', stat: `${state.accounts.length} Active`, Icon: Wallet, color: '#0284c7' },
    { id: 'bills', title: 'Bills & Subs', subtitle: 'Utilities & OTT', stat: unpaidBillsCount > 0 ? `${unpaidBillsCount} Due` : 'All Paid', Icon: Receipt, color: '#d97706' },
    { id: 'goals', title: 'Savings Goals', subtitle: 'Targets & Funds', stat: formatMoney(analytics.totalGoalSaved, currency, true), Icon: Target, color: '#059669' },
    { id: 'categories', title: 'Categories', subtitle: 'Tags & Sub-items', stat: `${state.categories.length} Total`, Icon: Tag, color: '#0d9488' },
  ];

  return (
    <View style={{ gap: 14 }}>
      {activeTool !== 'hub' && (
        <View style={[styles.rowBetween, { backgroundColor: theme.card, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 16, borderWidth: 1, borderColor: theme.border }]}>
          <TouchableOpacity onPress={() => setActiveTool('hub')} style={[styles.row, { gap: 4 }]}>
            <ChevronLeft size={16} color={theme.text} />
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>All Tools</Text>
          </TouchableOpacity>
          <Text style={{ fontSize: 11, fontWeight: '800', color: '#059669', textTransform: 'uppercase' }}>{activeTool}</Text>
        </View>
      )}

      {activeTool === 'hub' && (
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {gridTools.map((tool) => (
              <TouchableOpacity
                key={tool.id}
                onPress={() => setActiveTool(tool.id)}
                style={[styles.toolCard, { backgroundColor: theme.card, borderColor: theme.border }]}
              >
                <View style={styles.rowBetween}>
                  <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: tool.color, alignItems: 'center', justifyContent: 'center' }}>
                    <tool.Icon size={18} color="#fff" />
                  </View>
                  <Text style={{ fontSize: 10, fontWeight: '800', color: tool.color }}>{tool.stat}</Text>
                </View>
                <View style={{ marginTop: 14 }}>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: theme.text }}>{tool.title}</Text>
                  <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 2 }}>{tool.subtitle}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          <View style={[styles.rowBetween, { backgroundColor: theme.card, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: theme.border }]}>
            <Text style={{ fontSize: 11, fontWeight: '800', color: theme.textMuted, textTransform: 'uppercase' }}>Data</Text>
            <View style={[styles.row, { gap: 8 }]}>
              <TouchableOpacity onPress={() => Alert.alert('Clear All Data', 'Delete all records?', [{ text: 'Cancel' }, { text: 'Clear', style: 'destructive', onPress: clearAllData }])} style={[styles.row, styles.btnSmall, { gap: 4, backgroundColor: '#fff1f2' }]}>
                <Trash2 size={13} color="#e11d48" />
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#e11d48' }}>Clear All</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {activeTool === 'accounts' && state.accounts.map((acc: any) => (
        <View key={acc.id} style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.rowBetween}>
            <Text style={{ fontSize: 10, fontWeight: '700', color: theme.textSub }}>{acc.type}</Text>
            {state.accounts.length > 1 && <TouchableOpacity onPress={() => deleteAccount(acc.id)}><Trash2 size={15} color={theme.textMuted} /></TouchableOpacity>}
          </View>
          <Text style={{ fontSize: 16, fontWeight: '800', color: theme.text, marginTop: 4 }}>{acc.name}</Text>
          <Text style={{ fontSize: 11, color: theme.textMuted }}>{acc.institution}</Text>
          <Text style={{ fontSize: 22, fontWeight: '800', color: acc.balance < 0 ? '#e11d48' : theme.text, marginTop: 8 }}>{formatMoney(acc.balance, currency)}</Text>
        </View>
      ))}

      {activeTool === 'bills' && (
        <TouchableOpacity
          onPress={openAddBill}
          activeOpacity={0.9}
          style={[
            styles.card,
            styles.row,
            {
              backgroundColor: theme.isDark ? '#451a03' : '#fffbeb',
              borderColor: '#d97706',
              justifyContent: 'center',
              gap: 8,
              paddingVertical: 12,
              minHeight: 48,
            },
          ]}
        >
          <Plus size={16} color="#d97706" />
          <Text style={{ fontSize: 13, fontWeight: '800', color: '#d97706' }}>Add Bill</Text>
        </TouchableOpacity>
      )}

      {activeTool === 'bills' && state.bills.length === 0 && (
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={{ fontSize: 12, color: theme.textMuted }}>No bills yet. Tap Add Bill to track a due date.</Text>
        </View>
      )}

      {activeTool === 'bills' && state.bills.map((b: any) => {
        const isPaid = b.status === 'paid';
        const autopayAccount = b.autoPay ? state.accounts.find((a: any) => a.id === b.autopayAccountId) : null;
        return (
          <View key={b.id} style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, gap: 12 }]}>
            <View style={styles.rowBetween}>
              <View style={[styles.row, { gap: 12, flex: 1, minWidth: 0 }]}>
                <View style={{ width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: isPaid ? '#ecfdf5' : theme.isDark ? '#451a03' : '#fff7ed' }}>
                  <Receipt size={18} color={isPaid ? '#059669' : '#d97706'} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={1} style={{ fontSize: 15, fontWeight: '800', color: theme.text }}>{b.name}</Text>
                  <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 2 }}>Due {formatDateDisplay(b.dueDate)}</Text>
                </View>
              </View>
              <Text style={{ fontSize: 16, fontWeight: '800', color: theme.text }}>{formatMoney(b.amount, currency)}</Text>
            </View>

            <View style={[styles.rowBetween, { gap: 8 }]}>
              <View style={[styles.row, { gap: 6, flex: 1, minWidth: 0, flexWrap: 'wrap' }]}>
                <View style={[styles.pillBadge, { backgroundColor: isPaid ? '#ecfdf5' : '#fffbeb' }]}>
                  <Text style={{ fontSize: 10, fontWeight: '800', color: isPaid ? '#059669' : '#d97706' }}>{b.status.toUpperCase()}</Text>
                </View>
                {b.autoPay && (
                  <View style={[styles.row, styles.pillBadge, { gap: 4, backgroundColor: '#eef2ff', flexShrink: 1 }]}>
                    <Repeat size={11} color="#4f46e5" />
                    <Text numberOfLines={1} style={{ fontSize: 10, fontWeight: '800', color: '#4f46e5' }}>
                      {autopayAccount ? `Auto-pay from ${autopayAccount.name}` : 'Auto-pay'}
                    </Text>
                  </View>
                )}
              </View>
              <View style={[styles.row, { gap: 6, flexShrink: 0 }]}>
                {!isPaid && (
                  <TouchableOpacity onPress={() => payBill(b.id)} style={[styles.btnSmall, { backgroundColor: '#059669', minHeight: 44, paddingHorizontal: 16 }]} accessibilityLabel={`Pay ${b.name}`}>
                    <Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>Pay</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  onPress={() => Alert.alert('Delete Bill', `Delete "${b.name}"?`, [{ text: 'Cancel' }, { text: 'Delete', style: 'destructive', onPress: () => deleteBill(b.id) }])}
                  style={[styles.iconBtn, { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }]}
                  accessibilityLabel={`Delete ${b.name}`}
                >
                  <Trash2 size={15} color={theme.textMuted} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        );
      })}

      {activeTool === 'goals' && (
        <View style={{ gap: 14 }}>
          {state.goals.length > 0 && (
            <LinearGradient colors={['#052e2b', '#064e3b', '#134e4a']} style={{ borderRadius: 24, padding: 18 }}>
              <View style={[styles.row, { gap: 8 }]}>
                <View style={{ width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff1f' }}>
                  <Target size={16} color="#6ee7b7" />
                </View>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#a7f3d0' }}>Total saved</Text>
              </View>
              <Text style={{ fontSize: 30, fontWeight: '800', color: '#fff', marginTop: 10 }}>{formatMoney(goalTotals.saved, currency)}</Text>
              <Text style={{ fontSize: 12, color: '#a7f3d0cc', marginTop: 2 }}>
                of {formatMoney(goalTotals.target, currency)} target across {state.goals.length} {state.goals.length === 1 ? 'goal' : 'goals'}
              </Text>
              <View style={[styles.progressTrack, { marginTop: 14, backgroundColor: '#ffffff22' }]}>
                <View style={[styles.progressFill, { width: `${goalTotals.pct}%`, backgroundColor: '#6ee7b7' }]} />
              </View>
              <View style={[styles.rowBetween, { marginTop: 8 }]}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#a7f3d0' }}>{goalTotals.pct}% funded</Text>
                <Text style={{ fontSize: 11, color: '#a7f3d0' }}>{formatMoney(Math.max(0, goalTotals.target - goalTotals.saved), currency)} to go</Text>
              </View>
            </LinearGradient>
          )}

          <TouchableOpacity
            onPress={openAddGoal}
            activeOpacity={0.9}
            style={[
              styles.card,
              styles.row,
              {
                backgroundColor: theme.isDark ? '#022c22' : '#ecfdf5',
                borderColor: '#10b981',
                justifyContent: 'center',
                gap: 8,
                paddingVertical: 12,
                minHeight: 48,
              },
            ]}
          >
            <Plus size={16} color="#059669" />
            <Text style={{ fontSize: 13, fontWeight: '800', color: '#059669' }}>New Savings Goal</Text>
          </TouchableOpacity>

          {state.goals.length === 0 && (
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={{ fontSize: 12, color: theme.textMuted }}>No savings goals yet. Tap New Savings Goal to set a target.</Text>
            </View>
          )}

          {state.goals.map((g: any) => {
            const pct = Math.min(100, Math.round((g.currentAmount / Math.max(1, g.targetAmount)) * 100));
            const remaining = Math.max(0, g.targetAmount - g.currentAmount);
            const reached = remaining <= 0;
            const accent = g.color || '#059669';
            return (
              <View key={g.id} style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, gap: 12 }]}>
                <View style={styles.rowBetween}>
                  <View style={[styles.row, { gap: 12, flex: 1, minWidth: 0 }]}>
                    <View style={{ width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: `${accent}1f` }}>
                      <Target size={18} color={accent} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text numberOfLines={1} style={{ fontSize: 15, fontWeight: '800', color: theme.text }}>{g.name}</Text>
                      <Text style={{ fontSize: 11, color: reached ? '#059669' : theme.textMuted, fontWeight: reached ? '700' : '400', marginTop: 2 }}>
                        {reached ? 'Goal reached' : `${formatMoney(remaining, currency)} to go`}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={() => Alert.alert('Delete Goal', `Delete "${g.name}"?`, [{ text: 'Cancel' }, { text: 'Delete', style: 'destructive', onPress: () => deleteGoal(g.id) }])}
                    style={[styles.iconBtn, { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }]}
                    accessibilityLabel={`Delete ${g.name}`}
                  >
                    <Trash2 size={15} color={theme.textMuted} />
                  </TouchableOpacity>
                </View>

                <View style={[styles.progressTrack, { backgroundColor: theme.cardMuted }]}>
                  <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: accent }]} />
                </View>

                <View style={styles.rowBetween}>
                  <Text style={{ fontSize: 12, color: theme.text, fontWeight: '800' }}>
                    {formatMoney(g.currentAmount, currency)}
                    <Text style={{ color: theme.textMuted, fontWeight: '400' }}> of {formatMoney(g.targetAmount, currency)}</Text>
                  </Text>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: accent }}>{pct}%</Text>
                </View>

                {!reached && (
                  <TouchableOpacity
                    onPress={() => openContribute(g)}
                    activeOpacity={0.9}
                    style={[styles.row, styles.btnSmall, { gap: 6, minHeight: 48, backgroundColor: theme.isDark ? '#022c22' : '#ecfdf5' }]}
                    accessibilityLabel={`Contribute to ${g.name}`}
                  >
                    <Plus size={14} color="#059669" />
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#059669' }}>Add money</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
        </View>
      )}

      {activeTool === 'categories' && (
        <View style={{ gap: 10 }}>
          <View style={[styles.segmentWrap, { backgroundColor: theme.card, borderWidth: 1, borderColor: theme.border }]}>
            {(['expense', 'income'] as const).map((tab) => {
              const active = catFilterTab === tab;
              const count = state.categories.filter((c: any) => c.type === tab).length;
              return (
                <TouchableOpacity
                  key={tab}
                  onPress={() => setCatFilterTab(tab)}
                  style={[
                    styles.segmentBtn,
                    active && { backgroundColor: tab === 'income' ? '#059669' : '#e11d48' },
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      { color: active ? '#fff' : theme.textSub, textTransform: 'capitalize' },
                    ]}
                  >
                    {tab} ({count})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            onPress={openAddCategory}
            activeOpacity={0.9}
            style={[
              styles.card,
              styles.row,
              {
                backgroundColor: theme.isDark ? '#022c22' : '#ecfdf5',
                borderColor: '#10b981',
                justifyContent: 'center',
                gap: 8,
                paddingVertical: 12,
              },
            ]}
          >
            <Plus size={16} color="#059669" />
            <Text style={{ fontSize: 13, fontWeight: '800', color: '#059669' }}>
              Add New {catFilterTab === 'income' ? 'Income' : 'Expense'} Category
            </Text>
          </TouchableOpacity>

          {state.categories
            .filter((cat: any) => cat.type === catFilterTab)
            .map((cat: any) => (
            <View
              key={cat.id}
              style={[
                styles.card,
                styles.rowBetween,
                { backgroundColor: theme.card, borderColor: theme.border, gap: 10 },
              ]}
            >
              <View style={[styles.row, { gap: 10, flex: 1, minWidth: 0 }]}>
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    backgroundColor: theme.isDark ? cat.bgDark : cat.bgLight,
                  }}
                >
                  <CategoryIcon name={cat.icon} size={15} color={cat.color} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>
                    {cat.name}
                  </Text>
                  <Text numberOfLines={2} style={{ fontSize: 11, color: theme.textMuted }}>
                    {(cat.subs || []).join(' • ')}
                  </Text>
                </View>
              </View>
              <View style={[styles.row, { gap: 8, flexShrink: 0 }]}>
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '700',
                    textTransform: 'uppercase',
                    color: theme.textSub,
                  }}
                >
                  {cat.type}
                </Text>
                <TouchableOpacity
                  onPress={() => openEditCategory(cat)}
                  style={[styles.iconBtn, { backgroundColor: theme.cardMuted, padding: 6 }]}
                  accessibilityLabel={`Edit ${cat.name}`}
                >
                  <Edit3 size={14} color={theme.textSub} />
                </TouchableOpacity>
              </View>
            </View>
          ))}

          <BottomSheet
            open={catSheetOpen}
            onClose={() => setCatSheetOpen(false)}
            title={editingCat ? 'Edit Category' : 'Add New Category'}
            subtitle={editingCat ? 'Update name, type, color or subcategories' : 'Create a custom expense or income category'}
          >
            <View style={{ gap: 14 }}>
              <View style={[styles.segmentWrap, { backgroundColor: theme.cardMuted }]}>
                {(['expense', 'income'] as const).map((t) => (
                  <TouchableOpacity
                    key={t}
                    onPress={() => setCatType(t)}
                    style={[
                      styles.segmentBtn,
                      catType === t && { backgroundColor: t === 'income' ? '#059669' : '#e11d48' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        { color: catType === t ? '#fff' : theme.textSub, textTransform: 'capitalize' },
                      ]}
                    >
                      {t}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View>
                <Text style={[styles.label, { color: theme.textSub }]}>Category Name</Text>
                <TextInput
                  value={catName}
                  onChangeText={setCatName}
                  placeholder="e.g. Pets, Subscriptions, Bonus"
                  placeholderTextColor={theme.textMuted}
                  style={[styles.input, { backgroundColor: theme.cardMuted, borderColor: theme.border, color: theme.text }]}
                />
              </View>

              <View>
                <Text style={[styles.label, { color: theme.textSub }]}>Subcategories (comma separated)</Text>
                <TextInput
                  value={catSubs}
                  onChangeText={setCatSubs}
                  placeholder="e.g. Food, Vet, Toys"
                  placeholderTextColor={theme.textMuted}
                  style={[styles.input, { backgroundColor: theme.cardMuted, borderColor: theme.border, color: theme.text }]}
                />
              </View>

              <View>
                <Text style={[styles.label, { color: theme.textSub }]}>Color</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {CATEGORY_COLORS.map((hex) => (
                    <TouchableOpacity
                      key={hex}
                      onPress={() => setCatColor(hex)}
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 15,
                        backgroundColor: hex,
                        borderWidth: catColor === hex ? 3 : 0,
                        borderColor: theme.text,
                      }}
                    />
                  ))}
                </ScrollView>
              </View>

              <View style={[styles.row, { gap: 10 }]}>
                {editingCat && (
                  <TouchableOpacity
                    onPress={() => {
                      deleteCategory(editingCat.id);
                      setCatSheetOpen(false);
                    }}
                    style={[
                      styles.btnSmall,
                      {
                        backgroundColor: theme.isDark ? '#4c0519' : '#ffe4e6',
                        paddingVertical: 14,
                        paddingHorizontal: 16,
                        borderRadius: 16,
                      },
                    ]}
                  >
                    <Trash2 size={16} color="#e11d48" />
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={handleSaveCategory} activeOpacity={0.9} style={{ flex: 1 }}>
                  <LinearGradient colors={['#059669', '#0d9488']} style={styles.primaryBtn}>
                    <Text style={styles.primaryBtnText}>
                      {editingCat ? 'Update Category' : 'Add Category'}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </BottomSheet>
        </View>
      )}

      <BottomSheet open={billSheetOpen} onClose={() => setBillSheetOpen(false)} title="Add Bill" subtitle="Track an amount and its due date">
        <View style={{ gap: 14 }}>
          <View>
            <Text style={[styles.label, { color: theme.textSub }]}>Bill Name</Text>
            <TextInput value={billName} onChangeText={setBillName} placeholder="e.g. Electricity, Rent, Wi-Fi" placeholderTextColor={theme.textMuted} style={[styles.input, { backgroundColor: theme.cardMuted, borderColor: theme.border, color: theme.text }]} />
          </View>
          <View>
            <Text style={[styles.label, { color: theme.textSub }]}>Amount</Text>
            <TextInput keyboardType="numeric" value={billAmount} onChangeText={setBillAmount} placeholder="e.g. 1500" placeholderTextColor={theme.textMuted} style={[styles.input, { backgroundColor: theme.cardMuted, borderColor: theme.border, color: theme.text }]} />
          </View>
          <View>
            <Text style={[styles.label, { color: theme.textSub }]}>Due Date</Text>
            <TextInput value={billDue} onChangeText={setBillDue} placeholder="YYYY-MM-DD" placeholderTextColor={theme.textMuted} style={[styles.input, { backgroundColor: theme.cardMuted, borderColor: theme.border, color: theme.text }]} />
            <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 6 }}>Format: 2027-01-15</Text>
          </View>
          <View style={[styles.rowBetween, { padding: 12, borderRadius: 14, backgroundColor: theme.cardMuted }]}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>Auto-pay</Text>
              <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 2 }}>Pay this bill from a chosen account</Text>
            </View>
            <Switch
              value={billAutoPay}
              onValueChange={setBillAutoPay}
              trackColor={{ false: theme.border, true: '#a5b4fc' }}
              thumbColor={billAutoPay ? '#4f46e5' : theme.card}
              accessibilityLabel="Enable auto-pay"
            />
          </View>
          {billAutoPay && (
            <View>
              <Text style={[styles.label, { color: theme.textSub }]}>Auto-pay Account</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {state.accounts.map((acc: any) => {
                  const active = billAccountId === acc.id;
                  return (
                    <TouchableOpacity
                      key={acc.id}
                      onPress={() => setBillAccountId(acc.id)}
                      style={[styles.btnSmall, { minHeight: 44, borderWidth: 1, borderColor: active ? '#4f46e5' : theme.border, backgroundColor: active ? '#eef2ff' : theme.cardMuted }]}
                      accessibilityLabel={`Use ${acc.name} for auto-pay`}
                      accessibilityState={{ selected: active }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#4f46e5' : theme.text }}>{acc.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}
          <TouchableOpacity onPress={handleSaveBill} activeOpacity={0.9} style={[styles.primaryBtn, { backgroundColor: '#d97706', minHeight: 48 }]}>
            <Text style={styles.primaryBtnText}>Add Bill</Text>
          </TouchableOpacity>
        </View>
      </BottomSheet>

      <BottomSheet open={goalSheetOpen} onClose={() => setGoalSheetOpen(false)} title="New Savings Goal" subtitle="Set a target and chip away at it">
        <View style={{ gap: 14 }}>
          <View>
            <Text style={[styles.label, { color: theme.textSub }]}>Goal Name</Text>
            <TextInput value={goalName} onChangeText={setGoalName} placeholder="e.g. Emergency fund, Phone, Trip" placeholderTextColor={theme.textMuted} style={[styles.input, { backgroundColor: theme.cardMuted, borderColor: theme.border, color: theme.text }]} />
          </View>
          <View>
            <Text style={[styles.label, { color: theme.textSub }]}>Target Amount</Text>
            <TextInput keyboardType="numeric" value={goalTarget} onChangeText={setGoalTarget} placeholder="e.g. 100000" placeholderTextColor={theme.textMuted} style={[styles.input, { backgroundColor: theme.cardMuted, borderColor: theme.border, color: theme.text }]} />
          </View>
          <View>
            <Text style={[styles.label, { color: theme.textSub }]}>Accent Color</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {CATEGORY_COLORS.map((hex) => (
                <TouchableOpacity
                  key={hex}
                  onPress={() => setGoalColor(hex)}
                  style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
                  accessibilityLabel={`Use color ${hex}`}
                  accessibilityState={{ selected: goalColor === hex }}
                >
                  <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: hex, borderWidth: goalColor === hex ? 3 : 0, borderColor: theme.text }} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <TouchableOpacity onPress={handleSaveGoal} activeOpacity={0.9} style={[styles.primaryBtn, { backgroundColor: '#059669', minHeight: 48 }]}>
            <Text style={styles.primaryBtnText}>Create Goal</Text>
          </TouchableOpacity>
        </View>
      </BottomSheet>

      <BottomSheet open={Boolean(contribGoal)} onClose={() => setContribGoal(null)} title="Add to Savings" subtitle={contribGoal ? contribGoal.name : ''}>
        <View style={{ gap: 14 }}>
          <View>
            <Text style={[styles.label, { color: theme.textSub }]}>Amount</Text>
            <TextInput keyboardType="numeric" value={contribAmount} onChangeText={setContribAmount} placeholder="e.g. 5000" placeholderTextColor={theme.textMuted} style={[styles.input, { backgroundColor: theme.cardMuted, borderColor: theme.border, color: theme.text }]} />
            {contribGoal && (
              <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 6 }}>
                {formatMoney(Math.max(0, contribGoal.targetAmount - contribGoal.currentAmount), currency)} left to reach this goal
              </Text>
            )}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              {[500, 1000, 5000].map((amt) => (
                <TouchableOpacity
                  key={amt}
                  onPress={() => setContribAmount(String(amt))}
                  style={[styles.chip, { minHeight: 44, justifyContent: 'center', backgroundColor: contribAmount === String(amt) ? '#059669' : theme.cardMuted }]}
                  accessibilityLabel={`Set amount to ${amt}`}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: contribAmount === String(amt) ? '#fff' : theme.text }}>+{amt.toLocaleString('en-IN')}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <TouchableOpacity onPress={handleContribute} activeOpacity={0.9} style={[styles.primaryBtn, { backgroundColor: '#059669', minHeight: 48 }]}>
            <Text style={styles.primaryBtnText}>Contribute</Text>
          </TouchableOpacity>
        </View>
      </BottomSheet>
    </View>
  );
}



// ============================================================================
// 11. MAIN APP COMPONENT
// ============================================================================

export interface BudgetScreenProps {
  onBack?: () => void;
  isDarkTheme?: boolean;
}

export function BudgetScreen({ onBack, isDarkTheme }: BudgetScreenProps = {}) {
  const [state, setState] = useState<any>(() => createEmptyState());
  const [loaded, setLoaded] = useState(false);
  const [toasts, setToasts] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState('home');
  const [activeTool, setActiveTool] = useState('hub');
  const [txModal, setTxModal] = useState<any>({ open: false, type: 'expense', tx: null });
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [themeOverride, setThemeOverride] = useState<'dark' | 'light' | null>(null);

  const effectiveThemeMode =
    themeOverride ?? (isDarkTheme !== undefined ? (isDarkTheme ? 'dark' : 'light') : state.settings.theme);
  const theme = effectiveThemeMode === 'dark' ? darkTheme : lightTheme;

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed && Array.isArray(parsed.accounts) && !parsed.isDemo) setState(parsed);
        } catch {}
      }
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, loaded]);

  const scrollRef = useRef<any>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [activeTab, activeTool]);

  const notify = (message: string, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3000);
  };

  const applyTxEffect = (accounts: any[], tx: any, multiplier = 1) => {
    const amt = (Number(tx.amount) || 0) * multiplier;
    return accounts.map((acc) => {
      if (tx.type === 'income' && acc.id === tx.accountId) return { ...acc, balance: acc.balance + amt };
      if (tx.type === 'expense' && acc.id === tx.accountId) return { ...acc, balance: acc.balance - amt };
      if (tx.type === 'transfer') {
        if (acc.id === tx.accountId) return { ...acc, balance: acc.balance - amt };
        if (acc.id === tx.toAccountId) return { ...acc, balance: acc.balance + amt };
      }
      return acc;
    });
  };

  const saveTransaction = (txData: any) => {
    setState((prev: any) => {
      let nextAccounts = [...prev.accounts];
      let nextTxns = [...prev.transactions];
      if (txData.id) {
        const oldTx = prev.transactions.find((t: any) => t.id === txData.id);
        if (oldTx) nextAccounts = applyTxEffect(nextAccounts, oldTx, -1);
        nextAccounts = applyTxEffect(nextAccounts, txData, 1);
        nextTxns = nextTxns.map((t: any) => (t.id === txData.id ? { ...txData } : t));
      } else {
        const newTx = { ...txData, id: `tx_${Date.now()}` };
        nextAccounts = applyTxEffect(nextAccounts, newTx, 1);
        nextTxns = [newTx, ...nextTxns];
      }
      return { ...prev, accounts: nextAccounts, transactions: nextTxns };
    });
    notify(txData.id ? 'Transaction updated!' : 'Transaction recorded!');
  };

  const deleteTransactions = (ids: string[]) => {
    setState((prev: any) => {
      let nextAccounts = [...prev.accounts];
      ids.forEach((id) => {
        const oldTx = prev.transactions.find((t: any) => t.id === id);
        if (oldTx) nextAccounts = applyTxEffect(nextAccounts, oldTx, -1);
      });
      return { ...prev, accounts: nextAccounts, transactions: prev.transactions.filter((t: any) => !ids.includes(t.id)) };
    });
    notify(`Deleted ${ids.length} transaction(s).`);
  };

  const duplicateTransaction = (id: string) => {
    const orig = state.transactions.find((t: any) => t.id === id);
    if (!orig) return;
    const { id: _, ...rest } = orig;
    saveTransaction({ ...rest, date: getRelativeDateStr(0), notes: `${orig.notes || 'Copy'} (Copy)` });
  };

  const addCustomCategory = ({ name, type, subs, color }: any) => {
    const created = {
      id: `cat_custom_${Date.now()}`,
      name,
      type,
      icon: 'Tag',
      color: color || '#6366f1',
      bgLight: '#e0e7ff',
      bgDark: '#1e1b4b',
      subs: Array.isArray(subs) && subs.length > 0 ? subs : ['General'],
      bucket: 'wants',
    };
    setState((prev: any) => ({ ...prev, categories: [...prev.categories, created] }));
    notify(`Category "${name}" added.`);
    return created;
  };

  const updateCategory = (updated: any) => {
    setState((prev: any) => ({
      ...prev,
      categories: prev.categories.map((c: any) => (c.id === updated.id ? { ...c, ...updated } : c)),
    }));
    notify(`Category "${updated.name}" updated.`);
  };

  const deleteCategory = (id: string) => {
    setState((prev: any) => ({
      ...prev,
      categories: prev.categories.filter((c: any) => c.id !== id),
    }));
    notify('Category deleted.');
  };

  const exportCSV = async () => {
    const headers = 'ID,Date,Type,Amount,Notes';
    const rows = state.transactions.map((t: any) => `${t.id},${t.date},${t.type},${t.amount},"${t.notes || ''}"`);
    await Share.share({ message: [headers, ...rows].join('\n'), title: 'ArthaFlow Transactions CSV' });
  };

  const analytics = useMemo(() => {
    const now = new Date();
    const curMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const todayStr = getRelativeDateStr(0);
    const weekAgoStr = getRelativeDateStr(-7);
    const netBalance = state.accounts.reduce((sum: number, a: any) => sum + (Number(a.balance) || 0), 0);
    const monthTxns = state.transactions.filter((t: any) => t.date.startsWith(curMonthPrefix));
    const monthIncome = monthTxns.filter((t: any) => t.type === 'income').reduce((s: number, t: any) => s + t.amount, 0);
    const monthExpense = monthTxns.filter((t: any) => t.type === 'expense').reduce((s: number, t: any) => s + t.amount, 0);
    const savingsRate = monthIncome > 0 ? Math.max(0, Math.round(((monthIncome - monthExpense) / monthIncome) * 100)) : 0;
    const todayExpense = state.transactions.filter((t: any) => t.type === 'expense' && t.date === todayStr).reduce((s: number, t: any) => s + t.amount, 0);
    const weekExpense = state.transactions.filter((t: any) => t.type === 'expense' && t.date >= weekAgoStr).reduce((s: number, t: any) => s + t.amount, 0);

    const monthExpenseByCategory: Record<string, number> = {};
    monthTxns.filter((t: any) => t.type === 'expense').forEach((t: any) => { monthExpenseByCategory[t.categoryId] = (monthExpenseByCategory[t.categoryId] || 0) + t.amount; });
    const categoryBreakdown = Object.entries(monthExpenseByCategory).map(([id, amount]) => {
      const cat = state.categories.find((c: any) => c.id === id);
      return { id, name: cat?.name || 'Other', color: cat?.color || '#64748b', amount };
    }).sort((a, b) => b.amount - a.amount);

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const sixMonthSeries = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const mTx = state.transactions.filter((t: any) => t.date.startsWith(prefix));
      sixMonthSeries.push({
        label: monthNames[d.getMonth()],
        income: mTx.filter((t: any) => t.type === 'income').reduce((s: number, t: any) => s + t.amount, 0),
        expense: mTx.filter((t: any) => t.type === 'expense').reduce((s: number, t: any) => s + t.amount, 0),
      });
    }

    const totalGoalSaved = state.goals.reduce((s: number, g: any) => s + g.currentAmount, 0);
    const insights = [];
    if (categoryBreakdown[0] && monthExpense > 0) {
      const topPct = Math.round((categoryBreakdown[0].amount / monthExpense) * 100);
      insights.push({ level: topPct > 45 ? 'warn' : 'good', text: `Top spending category is ${categoryBreakdown[0].name} (${topPct}% of monthly expenses).` });
    }
    if (monthIncome > 0) {
      insights.push({ level: savingsRate >= 20 ? 'good' : 'warn', text: savingsRate >= 20 ? `Strong savings rate of ${savingsRate}% this month.` : `Current savings rate is ${savingsRate}%.` });
    }
    return { netBalance, monthIncome, monthExpense, savingsRate, todayExpense, weekExpense, monthExpenseByCategory, categoryBreakdown, sixMonthSeries, totalGoalSaved, insights };
  }, [state]);

  const unpaidAlerts = state.bills.filter((b: any) => b.status !== 'paid');

  const contextValue = {
    state, theme, analytics, notify, saveTransaction, deleteTransactions, duplicateTransaction, addCustomCategory, updateCategory, deleteCategory,
    addAccount: (acc: any) => setState((p: any) => ({ ...p, accounts: [...p.accounts, { ...acc, id: `acc_${Date.now()}`, balance: acc.openingBalance, color: '#0ea5e9' }] })),
    deleteAccount: (id: string) => setState((p: any) => ({ ...p, accounts: p.accounts.filter((a: any) => a.id !== id) })),
    addBill: (bill: any) => {
      setState((p: any) => ({
        ...p,
        bills: [
          ...p.bills,
          {
            ...bill,
            id: `bill_${Date.now()}`,
            status: 'due',
            categoryId: bill.categoryId || 'cat_bills',
            accountId: bill.accountId || p.accounts[0]?.id,
          },
        ],
      }));
      notify('Bill added!');
    },
    deleteBill: (billId: string) => {
      setState((p: any) => ({ ...p, bills: p.bills.filter((b: any) => b.id !== billId) }));
      notify('Bill deleted.');
    },
    payBill: (billId: string) => {
      const b = state.bills.find((x: any) => x.id === billId);
      if (!b) return;
      saveTransaction({ type: 'expense', amount: b.amount, categoryId: b.categoryId, accountId: b.accountId || state.accounts[0]?.id, paymentMethod: 'UPI', date: getRelativeDateStr(0), notes: `Paid: ${b.name}` });
      setState((p: any) => ({ ...p, bills: p.bills.map((x: any) => (x.id === billId ? { ...x, status: 'paid' } : x)) }));
    },
    addGoal: (goal: any) => {
      setState((p: any) => ({
        ...p,
        goals: [...p.goals, { ...goal, id: `goal_${Date.now()}`, currentAmount: 0, color: goal.color || '#059669' }],
      }));
      notify('Savings goal added!');
    },
    deleteGoal: (goalId: string) => {
      setState((p: any) => ({ ...p, goals: p.goals.filter((g: any) => g.id !== goalId) }));
      notify('Goal deleted.');
    },
    contributeGoal: (goalId: string, delta: number) => {
      setState((p: any) => ({ ...p, goals: p.goals.map((g: any) => (g.id === goalId ? { ...g, currentAmount: Math.max(0, g.currentAmount + delta) } : g)) }));
      notify('Goal contribution added!');
    },
    updateBudgets: (budgets: any) => { setState((p: any) => ({ ...p, budgets })); notify('Budget plan saved!'); },
    updateWidgetOrder: (widgetOrder: any) => setState((p: any) => ({ ...p, widgetOrder })),
    exportCSV,
    clearAllData: () => { setState(createEmptyState()); notify('All data cleared!'); },
  };

  return (
    <AppContext.Provider value={contextValue}>
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={['top', 'bottom']}>
        <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
        <ToastContainer toasts={toasts} removeToast={(id: any) => setToasts((p) => p.filter((t) => t.id !== id))} theme={theme} />

        <View style={[styles.header, { borderBottomColor: theme.border, backgroundColor: theme.bg }]}>
          <View style={[styles.row, { gap: 8 }]}>
            {onBack && (
              <TouchableOpacity
                onPress={onBack}
                style={[styles.headerBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
                accessibilityLabel="Back to Dashboard"
              >
                <ChevronLeft size={18} color={theme.textSub} />
              </TouchableOpacity>
            )}
            <LinearGradient colors={['#10b981', '#0d9488']} style={styles.logoBox}>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>₹</Text>
            </LinearGradient>
            <Text style={{ fontSize: 17, fontWeight: '800', color: theme.text, textTransform: 'capitalize' }}>
              {activeTab === 'home' ? 'Home' : activeTab}
            </Text>
          </View>
          <View style={[styles.row, { gap: 8 }]}>
            <TouchableOpacity onPress={() => setSearchOpen(true)} style={[styles.headerBtn, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Search size={17} color={theme.textSub} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setNotifOpen(true)} style={[styles.headerBtn, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Bell size={17} color={theme.textSub} />
              {unpaidAlerts.length > 0 && <View style={styles.notifDot} />}
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                const next = theme.isDark ? 'light' : 'dark';
                setThemeOverride(next);
                setState((p: any) => ({ ...p, settings: { ...p.settings, theme: next } }));
              }}
              style={[styles.headerBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
            >
              {theme.isDark ? <Sun size={17} color={theme.textSub} /> : <Moon size={17} color={theme.textSub} />}
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView key={activeTab} ref={scrollRef} contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
          {activeTab === 'home' && (
            <DashboardView
              onNavigate={setActiveTab}
              onOpenTxModal={(type: string, tx: any = null) => setTxModal({ open: true, type, tx })}
              onOpenTool={(toolId: string) => { setActiveTool(toolId); setActiveTab('tools'); }}
            />
          )}
          {activeTab === 'transactions' && <TransactionsView onOpenTxModal={(type: string, tx: any = null) => setTxModal({ open: true, type, tx })} />}
          {activeTab === 'budget' && <BudgetView />}
          {activeTab === 'analytics' && <AnalyticsView />}
          {activeTab === 'tools' && <ToolsHubView activeTool={activeTool} setActiveTool={setActiveTool} onOpenTxModal={(type: string, tx: any = null) => setTxModal({ open: true, type, tx })} />}
        </ScrollView>

        <TouchableOpacity onPress={() => setTxModal({ open: true, type: 'expense', tx: null })} activeOpacity={0.9} style={styles.fabWrap}>
          <LinearGradient colors={['#10b981', '#0d9488']} style={styles.fab}>
            <Plus size={26} color="#fff" />
          </LinearGradient>
        </TouchableOpacity>

        <View style={[styles.bottomNav, { backgroundColor: theme.card, borderTopColor: theme.border }]}>
          {[
            { id: 'home', label: 'Home', Icon: Home },
            { id: 'transactions', label: 'Txns', Icon: ArrowLeftRight },
            { id: 'budget', label: 'Budget', Icon: PieChart },
            { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
            { id: 'tools', label: 'Tools', Icon: Layers },
          ].map((item) => {
            const active = activeTab === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                onPress={() => { setActiveTab(item.id); if (item.id === 'tools') setActiveTool('hub'); }}
                style={styles.navItem}
              >
                <item.Icon size={20} color={active ? '#059669' : theme.textMuted} strokeWidth={active ? 2.5 : 2} />
                <Text style={{ fontSize: 10, fontWeight: '700', marginTop: 3, color: active ? '#059669' : theme.textMuted }}>{item.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TransactionModal open={txModal.open} defaultType={txModal.type} initialTx={txModal.tx} onClose={() => setTxModal({ open: false, type: 'expense', tx: null })} />

        <BottomSheet open={searchOpen} onClose={() => setSearchOpen(false)} title="Global Search" subtitle="Search transactions, accounts & bills">
          <View style={{ gap: 12 }}>
            <TextInput
              autoFocus
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Type HDFC, Rent, Swiggy..."
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { backgroundColor: theme.cardMuted, color: theme.text, borderColor: theme.border }]}
            />
            {searchQuery.trim() ? state.transactions.filter((t: any) => (t.notes || '').toLowerCase().includes(searchQuery.toLowerCase())).slice(0, 5).map((t: any) => (
              <TouchableOpacity key={t.id} onPress={() => { setSearchOpen(false); setActiveTab('transactions'); }} style={[styles.rowBetween, { padding: 10, borderRadius: 12, backgroundColor: theme.cardMuted }]}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>{t.notes}</Text>
                <Text style={{ fontSize: 12, fontWeight: '800', color: '#059669' }}>{formatMoney(t.amount, state.settings.currency)}</Text>
              </TouchableOpacity>
            )) : null}
          </View>
        </BottomSheet>

        <BottomSheet open={notifOpen} onClose={() => setNotifOpen(false)} title="Alerts & Reminders" subtitle="Live budget & bill notifications">
          <View style={{ gap: 8 }}>
            {unpaidAlerts.map((b: any) => (
              <View key={b.id} style={[styles.rowBetween, { padding: 12, borderRadius: 14, backgroundColor: theme.isDark ? '#451a03' : '#fffbeb' }]}>
                <View>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>{b.name}</Text>
                  <Text style={{ fontSize: 11, color: theme.textSub }}>Due {formatDateDisplay(b.dueDate)}</Text>
                </View>
                <TouchableOpacity onPress={() => { setNotifOpen(false); setActiveTool('bills'); setActiveTab('tools'); }} style={[styles.btnSmall, { backgroundColor: '#d97706' }]}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#fff' }}>Pay</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </BottomSheet>
      </SafeAreaView>
    </AppContext.Provider>
  );
}

export default BudgetScreen;


