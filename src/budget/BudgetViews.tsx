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
import { useApp, styles, BottomSheet, ConfirmModal, IncomeExpenseChart, CategoryDonutChart, CategoryIcon } from './BudgetUI';
import { CURRENCIES, PAYMENT_METHODS, formatMoney, formatDateDisplay, getIndianFinancialYearRange, getRelativeDateStr } from './budgetData';

// ============================================================================
// 6. HOME (DASHBOARD) VIEW
// ============================================================================

export function DashboardView({ onNavigate, onOpenTxModal, onOpenTool }: any) {
  const { state, theme, analytics, updateWidgetOrder } = useApp();
  const currency = state.settings.currency;
  const [showBalance, setShowBalance] = useState(true);
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const moveWidget = (index: number, direction: number) => {
    const next = [...state.widgetOrder];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    updateWidgetOrder(next);
  };

  const toggleWidgetVisibility = (id: string) => {
    const next = state.widgetOrder.map((w: any) => (w.id === id ? { ...w, visible: !w.visible } : w));
    updateWidgetOrder(next);
  };

  const budgetPct = state.budgets.monthlyTotal > 0
    ? Math.min(100, Math.round((analytics.monthExpense / state.budgets.monthlyTotal) * 100))
    : 0;

  const renderWidget = (widgetId: string) => {
    switch (widgetId) {
      case 'quick_actions':
        return (
          <View key="quick_actions" style={styles.quickGrid}>
            {[
              { label: '+ Expense', Icon: ArrowUpRight, color: '#e11d48', bg: theme.isDark ? '#4c0519' : '#fff1f2', onPress: () => onOpenTxModal('expense') },
              { label: '+ Income', Icon: ArrowDownLeft, color: '#059669', bg: theme.isDark ? '#022c22' : '#ecfdf5', onPress: () => onOpenTxModal('income') },
              { label: 'Transfer', Icon: ArrowLeftRight, color: '#4f46e5', bg: theme.isDark ? '#1e1b4b' : '#eef2ff', onPress: () => onOpenTxModal('transfer') },
              { label: 'Bills', Icon: Receipt, color: '#d97706', bg: theme.isDark ? '#451a03' : '#fffbeb', onPress: () => onOpenTool('bills') },
              { label: 'All Tools', Icon: Layers, color: '#9333ea', bg: theme.isDark ? '#3b0764' : '#faf5ff', onPress: () => onOpenTool('hub') },
            ].map((act) => (
              <TouchableOpacity key={act.label} onPress={act.onPress} style={[styles.quickBtn, { backgroundColor: act.bg, borderColor: theme.border }]}>
                <act.Icon size={18} color={act.color} />
                <Text style={{ fontSize: 10, fontWeight: '700', color: act.color, marginTop: 4, textAlign: 'center' }}>{act.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        );

      case 'cashflow_chart':
        return (
          <View key="cashflow_chart" style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={[styles.rowBetween, { marginBottom: 8 }]}>
              <View>
                <Text style={[styles.cardTitle, { color: theme.text }]}>Cash Flow Overview</Text>
                <Text style={[styles.cardSub, { color: theme.textSub }]}>6-Month Income vs Expenses</Text>
              </View>
              <TouchableOpacity onPress={() => onNavigate('analytics')} style={styles.row}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#10b981' }}>Full Report</Text>
                <ChevronRight size={14} color="#10b981" />
              </TouchableOpacity>
            </View>
            <IncomeExpenseChart data={analytics.sixMonthSeries} currency={currency} />
          </View>
        );

      case 'budget_overview':
        return (
          <View key="budget_overview" style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={[styles.rowBetween, { marginBottom: 10 }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: theme.text }]}>Monthly Budget & Pace</Text>
                <Text style={[styles.cardSub, { color: theme.textSub }]}>
                  Today: {formatMoney(analytics.todayExpense, currency)} • Week: {formatMoney(analytics.weekExpense, currency)}
                </Text>
              </View>
              <TouchableOpacity onPress={() => onNavigate('budget')} style={[styles.btnSmall, { backgroundColor: theme.cardMuted }]}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>Plan</Text>
              </TouchableOpacity>
            </View>
            <View style={[styles.rowBetween, { marginBottom: 6 }]}>
              <Text style={{ fontSize: 12, color: theme.textSub }}>
                Spent <Text style={{ fontWeight: '800', color: theme.text }}>{formatMoney(analytics.monthExpense, currency)}</Text> of {formatMoney(state.budgets.monthlyTotal, currency)}
              </Text>
              <Text style={{ fontSize: 12, fontWeight: '800', color: budgetPct >= 100 ? '#e11d48' : budgetPct >= 80 ? '#d97706' : '#10b981' }}>
                {budgetPct}% used
              </Text>
            </View>
            <View style={[styles.progressTrack, { backgroundColor: theme.cardMuted }]}>
              <View style={[styles.progressFill, { width: `${budgetPct}%`, backgroundColor: budgetPct >= 100 ? '#e11d48' : budgetPct >= 80 ? '#f59e0b' : '#10b981' }]} />
            </View>
            <View style={[styles.rowBetween, { marginTop: 8 }]}>
              <Text style={{ fontSize: 11, color: theme.textSub }}>
                Available: <Text style={{ fontWeight: '700', color: '#10b981' }}>{formatMoney(Math.max(0, state.budgets.monthlyTotal - analytics.monthExpense), currency)}</Text>
              </Text>
              <Text style={{ fontSize: 11, color: theme.textMuted }}>Daily Cap: {formatMoney(state.budgets.dailyLimit, currency)}</Text>
            </View>
          </View>
        );

      case 'smart_insights':
        if (!state.settings.smartInsights || analytics.insights.length === 0) return null;
        return (
          <View key="smart_insights" style={[styles.card, { backgroundColor: theme.isDark ? '#1e1b4b' : '#eef2ff', borderColor: theme.isDark ? '#312e81' : '#e0e7ff' }]}>
            <View style={[styles.row, { gap: 8, marginBottom: 10 }]}>
              <View style={{ padding: 6, borderRadius: 10, backgroundColor: '#4f46e5' }}>
                <Sparkles size={14} color="#fff" />
              </View>
              <Text style={[styles.cardTitle, { color: theme.text }]}>Smart Financial Insights</Text>
            </View>
            <View style={{ gap: 8 }}>
              {analytics.insights.map((ins: any, i: number) => (
                <View key={i} style={[styles.rowStart, { gap: 8, padding: 10, borderRadius: 14, backgroundColor: theme.card }]}>
                  <View style={[styles.dot, { marginTop: 5, backgroundColor: ins.level === 'warn' ? '#f59e0b' : '#10b981' }]} />
                  <Text style={{ flex: 1, fontSize: 12, color: theme.text, lineHeight: 17 }}>{ins.text}</Text>
                </View>
              ))}
            </View>
          </View>
        );

      case 'category_donut':
        return (
          <View key="category_donut" style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={[styles.rowBetween, { marginBottom: 10 }]}>
              <View>
                <Text style={[styles.cardTitle, { color: theme.text }]}>Spending by Category</Text>
                <Text style={[styles.cardSub, { color: theme.textSub }]}>Current month distribution</Text>
              </View>
              <TouchableOpacity onPress={() => onNavigate('transactions')}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#10b981' }}>Details</Text>
              </TouchableOpacity>
            </View>
            <CategoryDonutChart items={analytics.categoryBreakdown} currency={currency} />
          </View>
        );

      case 'goals_preview':
        return (
          <View key="goals_preview" style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={[styles.rowBetween, { marginBottom: 10 }]}>
              <View>
                <Text style={[styles.cardTitle, { color: theme.text }]}>Savings & Goals</Text>
                <Text style={[styles.cardSub, { color: theme.textSub }]}>Saved {formatMoney(analytics.totalGoalSaved, currency)} across {state.goals.length} goals</Text>
              </View>
              <TouchableOpacity onPress={() => onOpenTool('goals')} style={styles.row}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#10b981' }}>Manage</Text>
                <ChevronRight size={14} color="#10b981" />
              </TouchableOpacity>
            </View>
            <View style={{ gap: 10 }}>
              {state.goals.slice(0, 2).map((g: any) => {
                const pct = Math.min(100, Math.round((g.currentAmount / Math.max(1, g.targetAmount)) * 100));
                return (
                  <View key={g.id} style={{ padding: 12, borderRadius: 16, backgroundColor: theme.cardMuted }}>
                    <View style={[styles.rowBetween, { marginBottom: 6 }]}>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>{g.name}</Text>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#10b981' }}>{pct}%</Text>
                    </View>
                    <View style={[styles.progressTrack, { height: 7, backgroundColor: theme.border }]}>
                      <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: g.color }]} />
                    </View>
                    <View style={[styles.rowBetween, { marginTop: 6 }]}>
                      <Text style={{ fontSize: 11, color: theme.textSub }}>{formatMoney(g.currentAmount, currency)}</Text>
                      <Text style={{ fontSize: 11, color: theme.textSub }}>Target: {formatMoney(g.targetAmount, currency)}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        );

      case 'upcoming_bills': {
        const unpaidBills = state.bills.filter((b: any) => b.status !== 'paid');
        return (
          <View key="upcoming_bills" style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={[styles.rowBetween, { marginBottom: 10 }]}>
              <View>
                <Text style={[styles.cardTitle, { color: theme.text }]}>Upcoming Bills</Text>
                <Text style={[styles.cardSub, { color: theme.textSub }]}>{unpaidBills.length} pending payments</Text>
              </View>
              <TouchableOpacity onPress={() => onOpenTool('bills')} style={styles.row}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#10b981' }}>View All</Text>
                <ChevronRight size={14} color="#10b981" />
              </TouchableOpacity>
            </View>
            {unpaidBills.length === 0 ? (
              <Text style={{ fontSize: 12, color: theme.textMuted }}>All bills paid! Zero upcoming dues.</Text>
            ) : (
              <View style={{ gap: 8 }}>
                {unpaidBills.slice(0, 3).map((bill: any) => (
                  <View key={bill.id} style={[styles.rowBetween, { padding: 10, borderRadius: 14, backgroundColor: theme.cardMuted }]}>
                    <View style={[styles.row, { gap: 10, flex: 1 }]}>
                      <View style={{ padding: 8, borderRadius: 10, backgroundColor: bill.status === 'overdue' ? '#ffe4e6' : '#fef3c7' }}>
                        <Calendar size={15} color={bill.status === 'overdue' ? '#e11d48' : '#d97706'} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>{bill.name}</Text>
                        <Text style={{ fontSize: 11, color: theme.textSub }}>Due {formatDateDisplay(bill.dueDate, state.settings.dateFormat)}</Text>
                      </View>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ fontSize: 12, fontWeight: '800', color: theme.text }}>{formatMoney(bill.amount, currency)}</Text>
                      <Text style={{ fontSize: 9, fontWeight: '800', textTransform: 'uppercase', color: bill.status === 'overdue' ? '#e11d48' : '#d97706' }}>{bill.status}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        );
      }

      case 'recent_txns':
        return (
          <View key="recent_txns" style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={[styles.rowBetween, { marginBottom: 8 }]}>
              <View>
                <Text style={[styles.cardTitle, { color: theme.text }]}>Recent Transactions</Text>
                <Text style={[styles.cardSub, { color: theme.textSub }]}>Latest account activity</Text>
              </View>
              <TouchableOpacity onPress={() => onNavigate('transactions')} style={styles.row}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#10b981' }}>See All</Text>
                <ChevronRight size={14} color="#10b981" />
              </TouchableOpacity>
            </View>
            {state.transactions.length === 0 ? (
              <Text style={{ fontSize: 12, color: theme.textMuted, textAlign: 'center', paddingVertical: 14 }}>No transactions yet.</Text>
            ) : (
              state.transactions.slice(0, 5).map((tx: any, idx: number) => {
                const cat = state.categories.find((c: any) => c.id === tx.categoryId);
                return (
                  <View key={tx.id} style={[styles.rowBetween, { paddingVertical: 10, borderTopWidth: idx === 0 ? 0 : 1, borderTopColor: theme.border }]}>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>
                        {tx.notes || (tx.type === 'transfer' ? 'Account Transfer' : cat?.name || 'Transaction')}
                      </Text>
                      <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 2 }}>
                        {formatDateDisplay(tx.date, state.settings.dateFormat)}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: tx.type === 'income' ? '#059669' : tx.type === 'transfer' ? '#2563eb' : '#e11d48' }}>
                      {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                      {formatMoney(tx.amount, currency)}
                    </Text>
                  </View>
                );
              })
            )}
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <View style={{ gap: 14 }}>
      <LinearGradient colors={['#0f172a', '#064e3b', '#134e4a']} style={styles.heroCard}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <View style={[styles.row, { gap: 6 }]}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#a7f3d0', textTransform: 'uppercase', letterSpacing: 0.6 }}>Net Worth / Total Balance</Text>
              <TouchableOpacity onPress={() => setShowBalance(!showBalance)}>
                {showBalance ? <Eye size={14} color="#a7f3d0" /> : <EyeOff size={14} color="#a7f3d0" />}
              </TouchableOpacity>
            </View>
            <Text style={{ fontSize: 30, fontWeight: '800', color: '#fff', marginTop: 4 }}>
              {showBalance ? formatMoney(analytics.netBalance, currency) : '••••••••'}
            </Text>
            <Text style={{ fontSize: 11, color: '#a7f3d0aa', marginTop: 2 }}>
              Across {state.accounts.length} accounts • Savings Rate: <Text style={{ color: '#6ee7b7', fontWeight: '800' }}>{analytics.savingsRate}%</Text>
            </Text>
          </View>
          <TouchableOpacity onPress={() => setCustomizeOpen(true)} style={{ padding: 10, borderRadius: 14, backgroundColor: '#ffffff1f' }}>
            <SlidersHorizontal size={16} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={styles.heroStats}>
          <View style={styles.heroStatBox}>
            <View style={[styles.row, { gap: 4 }]}>
              <ArrowDownLeft size={12} color="#6ee7b7" />
              <Text style={{ fontSize: 10, fontWeight: '600', color: '#6ee7b7' }}>Income</Text>
            </View>
            <Text style={{ fontSize: 14, fontWeight: '800', color: '#fff', marginTop: 2 }}>
              {showBalance ? formatMoney(analytics.monthIncome, currency, true) : '••••'}
            </Text>
          </View>
          <View style={styles.heroStatBox}>
            <View style={[styles.row, { gap: 4 }]}>
              <ArrowUpRight size={12} color="#fda4af" />
              <Text style={{ fontSize: 10, fontWeight: '600', color: '#fda4af' }}>Expense</Text>
            </View>
            <Text style={{ fontSize: 14, fontWeight: '800', color: '#fff', marginTop: 2 }}>
              {showBalance ? formatMoney(analytics.monthExpense, currency, true) : '••••'}
            </Text>
          </View>
          <View style={styles.heroStatBox}>
            <View style={[styles.row, { gap: 4 }]}>
              <Target size={12} color="#7dd3fc" />
              <Text style={{ fontSize: 10, fontWeight: '600', color: '#7dd3fc' }}>Net Saved</Text>
            </View>
            <Text style={{ fontSize: 14, fontWeight: '800', color: '#fff', marginTop: 2 }}>
              {showBalance ? formatMoney(analytics.monthIncome - analytics.monthExpense, currency, true) : '••••'}
            </Text>
          </View>
        </View>
      </LinearGradient>

      {state.widgetOrder.filter((w: any) => w.visible).map((w: any) => renderWidget(w.id))}

      <BottomSheet open={customizeOpen} onClose={() => setCustomizeOpen(false)} title="Customize Dashboard" subtitle="Toggle visibility and reorder cards">
        <View style={{ gap: 8 }}>
          {state.widgetOrder.map((w: any, idx: number) => (
            <View key={w.id} style={[styles.rowBetween, { padding: 12, borderRadius: 14, backgroundColor: theme.cardMuted }]}>
              <TouchableOpacity onPress={() => toggleWidgetVisibility(w.id)} style={[styles.row, { gap: 10, flex: 1 }]}>
                {w.visible ? <CheckSquare size={18} color="#059669" /> : <Square size={18} color={theme.textMuted} />}
                <Text style={{ fontSize: 13, fontWeight: '600', color: w.visible ? theme.text : theme.textMuted }}>{w.label}</Text>
              </TouchableOpacity>
              <View style={[styles.row, { gap: 6 }]}>
                <TouchableOpacity disabled={idx === 0} onPress={() => moveWidget(idx, -1)} style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
                  <Text style={{ fontWeight: '800', color: idx === 0 ? theme.textMuted : theme.text }}>↑</Text>
                </TouchableOpacity>
                <TouchableOpacity disabled={idx === state.widgetOrder.length - 1} onPress={() => moveWidget(idx, 1)} style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
                  <Text style={{ fontWeight: '800', color: idx === state.widgetOrder.length - 1 ? theme.textMuted : theme.text }}>↓</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      </BottomSheet>
    </View>
  );
}

// ============================================================================
// 7. TRANSACTIONS VIEW
// ============================================================================

export function TransactionsView({ onOpenTxModal }: any) {
  const { state, theme, deleteTransactions, duplicateTransaction } = useApp();
  const currency = state.settings.currency;

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [accountFilter, setAccountFilter] = useState('all');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedTxDetail, setSelectedTxDetail] = useState<any>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const filteredTxns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.transactions
      .filter((tx: any) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (accountFilter !== 'all' && tx.accountId !== accountFilter && tx.toAccountId !== accountFilter) return false;
        if (q) {
          const cat = state.categories.find((c: any) => c.id === tx.categoryId);
          const acc = state.accounts.find((a: any) => a.id === tx.accountId);
          const hay = `${tx.notes || ''} ${cat?.name || ''} ${tx.subcategory || ''} ${acc?.name || ''} ${(tx.tags || []).join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a: any, b: any) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')));
  }, [state.transactions, state.categories, state.accounts, search, typeFilter, accountFilter]);

  const cashflowTotals = useMemo(() => {
    let inflow = 0;
    let outflow = 0;
    filteredTxns.forEach((tx: any) => {
      if (tx.type === 'income') inflow += Number(tx.amount) || 0;
      else if (tx.type === 'expense') outflow += Number(tx.amount) || 0;
    });
    return { inflow, outflow, net: inflow - outflow };
  }, [filteredTxns]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <View style={{ gap: 12 }}>
      <LinearGradient colors={['#0f172a', '#1e293b', '#064e3b']} style={{ borderRadius: 22, padding: 16 }}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={{ fontSize: 10, fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase' }}>Filtered Net Cashflow</Text>
            <Text style={{ fontSize: 22, fontWeight: '800', color: cashflowTotals.net >= 0 ? '#34d399' : '#fb7185', marginTop: 2 }}>
              {cashflowTotals.net >= 0 ? '+' : ''}{formatMoney(cashflowTotals.net, currency)}
            </Text>
          </View>
          <View style={[styles.row, { gap: 8 }]}>
            <View style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: '#ffffff12' }}>
              <Text style={{ fontSize: 9, color: '#6ee7b7', fontWeight: '700' }}>Inflow</Text>
              <Text style={{ fontSize: 12, color: '#fff', fontWeight: '800' }}>{formatMoney(cashflowTotals.inflow, currency, true)}</Text>
            </View>
            <View style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: '#ffffff12' }}>
              <Text style={{ fontSize: 9, color: '#fda4af', fontWeight: '700' }}>Outflow</Text>
              <Text style={{ fontSize: 12, color: '#fff', fontWeight: '800' }}>{formatMoney(cashflowTotals.outflow, currency, true)}</Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, gap: 10 }]}>
        <View style={[styles.row, { gap: 8 }]}>
          <View style={[styles.searchBox, { backgroundColor: theme.cardMuted, borderColor: theme.border }]}>
            <Search size={15} color={theme.textMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search title, category, #tag..."
              placeholderTextColor={theme.textMuted}
              style={{ flex: 1, fontSize: 13, color: theme.text, paddingVertical: 2 }}
            />
            {search ? <TouchableOpacity onPress={() => setSearch('')}><X size={14} color={theme.textMuted} /></TouchableOpacity> : null}
          </View>
          <TouchableOpacity
            onPress={() => { setSelectMode(!selectMode); setSelectedIds([]); }}
            style={[styles.btnSmall, { backgroundColor: selectMode ? '#f59e0b' : theme.cardMuted }]}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: selectMode ? '#0f172a' : theme.text }}>{selectMode ? 'Done' : 'Select'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.rowBetween}>
          <View style={[styles.row, { gap: 6 }]}>
            {['all', 'expense', 'income', 'transfer'].map((p) => (
              <TouchableOpacity
                key={p}
                onPress={() => setTypeFilter(p)}
                style={{
                  paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99,
                  backgroundColor: typeFilter === p ? (theme.isDark ? '#10b981' : '#0f172a') : theme.cardMuted,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', textTransform: 'capitalize', color: typeFilter === p ? (theme.isDark ? '#020617' : '#fff') : theme.textSub }}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={{ fontSize: 11, color: theme.textMuted }}>{filteredTxns.length} items</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          <TouchableOpacity
            onPress={() => setAccountFilter('all')}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 99,
              borderWidth: 1,
              borderColor: accountFilter === 'all' ? (theme.isDark ? '#10b981' : '#0f172a') : theme.border,
              backgroundColor: accountFilter === 'all' ? (theme.isDark ? '#10b98122' : '#0f172a12') : theme.cardMuted,
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: '700', color: accountFilter === 'all' ? (theme.isDark ? '#34d399' : '#0f172a') : theme.textSub }}>
              All Accounts
            </Text>
          </TouchableOpacity>
          {state.accounts.map((acc: any) => {
            const active = accountFilter === acc.id;
            return (
              <TouchableOpacity
                key={acc.id}
                onPress={() => setAccountFilter(acc.id)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 99,
                  borderWidth: 1,
                  borderColor: active ? (theme.isDark ? '#10b981' : '#0f172a') : theme.border,
                  backgroundColor: active ? (theme.isDark ? '#10b98122' : '#0f172a12') : theme.cardMuted,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: active ? (theme.isDark ? '#34d399' : '#0f172a') : theme.textSub }}>
                  {acc.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {selectedIds.length > 0 && (
        <View style={[styles.rowBetween, { backgroundColor: '#0f172a', padding: 12, borderRadius: 16 }]}>
          <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{selectedIds.length} selected</Text>
          <TouchableOpacity onPress={() => setConfirmDeleteOpen(true)} style={[styles.row, { gap: 4, backgroundColor: '#e11d48', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 }]}>
            <Trash2 size={14} color="#fff" />
            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>Delete</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={{ gap: 10 }}>
        {filteredTxns.map((tx: any) => {
          const cat = state.categories.find((c: any) => c.id === tx.categoryId);
          const isSelected = selectedIds.includes(tx.id);
          const mainTitle = tx.notes || (tx.type === 'transfer' ? 'Account Transfer' : cat?.name || 'Transaction');
          const pillBg = tx.type === 'income' ? (theme.isDark ? '#022c22' : '#ecfdf5') : tx.type === 'transfer' ? (theme.isDark ? '#172554' : '#eff6ff') : (theme.isDark ? '#4c0519' : '#fff1f2');
          const pillTxt = tx.type === 'income' ? '#059669' : tx.type === 'transfer' ? '#2563eb' : '#e11d48';

          return (
            <TouchableOpacity
              key={tx.id}
              onPress={() => (selectMode ? toggleSelect(tx.id) : setSelectedTxDetail(tx))}
              style={[styles.txCard, { backgroundColor: theme.card, borderColor: isSelected ? '#10b981' : theme.border }]}
            >
              <View style={[styles.rowStart, { flex: 1, gap: 10, paddingRight: 10 }]}>
                {selectMode && (isSelected ? <CheckSquare size={18} color="#059669" /> : <Square size={18} color={theme.textMuted} />)}
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: theme.text, lineHeight: 20 }}>{mainTitle}</Text>
                  <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 4 }}>{formatDateDisplay(tx.date, state.settings.dateFormat)}</Text>
                </View>
              </View>
              <View style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: pillBg }}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: pillTxt }}>
                  {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                  {formatMoney(tx.amount, currency)}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      <BottomSheet
        open={Boolean(selectedTxDetail)}
        onClose={() => setSelectedTxDetail(null)}
        title="Transaction Details"
        subtitle={selectedTxDetail ? formatDateDisplay(selectedTxDetail.date, state.settings.dateFormat) : ''}
      >
        {selectedTxDetail && (() => {
          const tx = selectedTxDetail;
          const cat = state.categories.find((c: any) => c.id === tx.categoryId);
          const acc = state.accounts.find((a: any) => a.id === tx.accountId);
          const toAcc = tx.toAccountId ? state.accounts.find((a: any) => a.id === tx.toAccountId) : null;
          return (
            <View style={{ gap: 12 }}>
              <View style={{ padding: 14, borderRadius: 16, backgroundColor: theme.cardMuted }}>
                <View style={styles.rowBetween}>
                  <Text style={{ fontSize: 10, fontWeight: '800', textTransform: 'uppercase', color: theme.textSub }}>{tx.type}</Text>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: tx.type === 'income' ? '#059669' : tx.type === 'transfer' ? '#2563eb' : '#e11d48' }}>
                    {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}{formatMoney(tx.amount, currency)}
                  </Text>
                </View>
                <Text style={{ fontSize: 16, fontWeight: '800', color: theme.text, marginTop: 6 }}>{tx.notes || cat?.name}</Text>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                <View style={[styles.metaBox, { backgroundColor: theme.cardMuted }]}>
                  <Text style={[styles.metaLabel, { color: theme.textMuted }]}>Category</Text>
                  <Text style={[styles.metaVal, { color: theme.text }]}>{tx.type === 'transfer' ? 'Transfer' : cat?.name || 'General'}</Text>
                </View>
                <View style={[styles.metaBox, { backgroundColor: theme.cardMuted }]}>
                  <Text style={[styles.metaLabel, { color: theme.textMuted }]}>Account</Text>
                  <Text style={[styles.metaVal, { color: theme.text }]}>{tx.type === 'transfer' ? `${acc?.name} → ${toAcc?.name}` : acc?.name}</Text>
                </View>
                <View style={[styles.metaBox, { backgroundColor: theme.cardMuted }]}>
                  <Text style={[styles.metaLabel, { color: theme.textMuted }]}>Payment Mode</Text>
                  <Text style={[styles.metaVal, { color: theme.text }]}>{tx.paymentMethod}</Text>
                </View>
                <View style={[styles.metaBox, { backgroundColor: theme.cardMuted }]}>
                  <Text style={[styles.metaLabel, { color: theme.textMuted }]}>Date & Time</Text>
                  <Text style={[styles.metaVal, { color: theme.text }]}>{formatDateDisplay(tx.date)} {tx.time}</Text>
                </View>
              </View>
              <View style={[styles.row, { gap: 8, marginTop: 6 }]}>
                <TouchableOpacity
                  onPress={() => { setSelectedTxDetail(null); onOpenTxModal(tx.type, tx); }}
                  style={[styles.actionBtn, { backgroundColor: theme.cardMuted }]}
                >
                  <Edit3 size={14} color={theme.text} />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => { duplicateTransaction(tx.id); setSelectedTxDetail(null); }}
                  style={[styles.actionBtn, { backgroundColor: '#eef2ff' }]}
                >
                  <Copy size={14} color="#4f46e5" />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#4f46e5' }}>Duplicate</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => { setSelectedIds([tx.id]); setSelectedTxDetail(null); setConfirmDeleteOpen(true); }}
                  style={[styles.actionBtn, { backgroundColor: '#fff1f2' }]}
                >
                  <Trash2 size={14} color="#e11d48" />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#e11d48' }}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })()}
      </BottomSheet>

      <ConfirmModal
        open={confirmDeleteOpen}
        title="Confirm Permanent Deletion"
        message={`Delete ${selectedIds.length} transaction(s)? Account balances will be reverted.`}
        onConfirm={() => { deleteTransactions(selectedIds); setSelectedIds([]); setSelectMode(false); setConfirmDeleteOpen(false); }}
        onCancel={() => { setConfirmDeleteOpen(false); if (selectedIds.length === 1) setSelectedIds([]); }}
      />
    </View>
  );
}

// ============================================================================
// 8. BUDGET PLANNER VIEW
// ============================================================================

export function BudgetView() {
  const { state, theme, analytics, updateBudgets, notify } = useApp();
  const currency = state.settings.currency;

  const [monthlyTotal, setMonthlyTotal] = useState(String(state.budgets.monthlyTotal));
  const [weeklyLimit, setWeeklyLimit] = useState(String(state.budgets.weeklyLimit));
  const [dailyLimit, setDailyLimit] = useState(String(state.budgets.dailyLimit));
  const [catBudgets, setCatBudgets] = useState<Record<string, number>>({ ...state.budgets.categoryBudgets });

  const expenseCategories = state.categories.filter((c: any) => c.type === 'expense');
  const allocatedSum = Object.values(catBudgets).reduce((s, v) => s + (Number(v) || 0), 0);
  const totalBudgetNum = Number(monthlyTotal) || 0;
  const unallocated = totalBudgetNum - allocatedSum;

  const apply503020 = () => {
    const base = analytics.monthIncome > 0 ? analytics.monthIncome : 100000;
    const needs = Math.round(base * 0.5);
    const wants = Math.round(base * 0.3);
    const spendable = needs + wants;
    const nextCat: Record<string, number> = {};
    const needsCats = expenseCategories.filter((c: any) => c.bucket === 'needs');
    const wantsCats = expenseCategories.filter((c: any) => c.bucket !== 'needs');
    needsCats.forEach((c: any) => { nextCat[c.id] = Math.round(needs / Math.max(1, needsCats.length)); });
    wantsCats.forEach((c: any) => { nextCat[c.id] = Math.round(wants / Math.max(1, wantsCats.length)); });
    setMonthlyTotal(String(spendable));
    setWeeklyLimit(String(Math.round(spendable / 4)));
    setDailyLimit(String(Math.round(spendable / 30)));
    setCatBudgets(nextCat);
    notify('Applied 50/30/20 budget template!');
  };

  return (
    <View style={{ gap: 14 }}>
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, gap: 12 }]}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Smart Budget Planner</Text>
            <Text style={[styles.cardSub, { color: theme.textSub }]}>Monthly limits & category caps</Text>
          </View>
          <TouchableOpacity onPress={apply503020} style={[styles.btnSmall, { backgroundColor: '#eef2ff' }]}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#4f46e5' }}>50/30/20 Rule</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.row, { gap: 8 }]}>
          <View style={[styles.inputBox, { flex: 1, backgroundColor: theme.cardMuted }]}>
            <Text style={[styles.labelSmall, { color: theme.textMuted }]}>Monthly</Text>
            <TextInput keyboardType="numeric" value={monthlyTotal} onChangeText={setMonthlyTotal} style={{ fontSize: 15, fontWeight: '800', color: theme.text }} />
          </View>
          <View style={[styles.inputBox, { flex: 1, backgroundColor: theme.cardMuted }]}>
            <Text style={[styles.labelSmall, { color: theme.textMuted }]}>Weekly</Text>
            <TextInput keyboardType="numeric" value={weeklyLimit} onChangeText={setWeeklyLimit} style={{ fontSize: 15, fontWeight: '800', color: theme.text }} />
          </View>
          <View style={[styles.inputBox, { flex: 1, backgroundColor: theme.cardMuted }]}>
            <Text style={[styles.labelSmall, { color: theme.textMuted }]}>Daily</Text>
            <TextInput keyboardType="numeric" value={dailyLimit} onChangeText={setDailyLimit} style={{ fontSize: 15, fontWeight: '800', color: theme.text }} />
          </View>
        </View>

        <View style={[styles.rowBetween, { padding: 10, borderRadius: 12, backgroundColor: theme.cardMuted }]}>
          <Text style={{ fontSize: 12, color: theme.textSub }}>Allocated: <Text style={{ fontWeight: '800', color: theme.text }}>{formatMoney(allocatedSum, currency)}</Text></Text>
          <Text style={{ fontSize: 12, fontWeight: '800', color: unallocated < 0 ? '#e11d48' : '#059669' }}>
            {unallocated < 0 ? `Over by ${formatMoney(Math.abs(unallocated), currency)}` : `Free: ${formatMoney(unallocated, currency)}`}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => updateBudgets({ monthlyTotal: Number(monthlyTotal) || 0, weeklyLimit: Number(weeklyLimit) || 0, dailyLimit: Number(dailyLimit) || 0, categoryBudgets: catBudgets })}
          style={[styles.primaryBtn, { backgroundColor: '#059669' }]}
        >
          <Text style={styles.primaryBtnText}>Save Budget Plan</Text>
        </TouchableOpacity>
      </View>

      {expenseCategories.map((cat: any) => {
        const limit = Number(catBudgets[cat.id]) || 0;
        const spent = analytics.monthExpenseByCategory[cat.id] || 0;
        const pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
        const isOver = limit > 0 && spent > limit;
        const isWarn = limit > 0 && spent >= limit * 0.8 && !isOver;
        return (
          <View key={cat.id} style={[styles.card, { backgroundColor: theme.card, borderColor: isOver ? '#fda4af' : isWarn ? '#fde68a' : theme.border }]}>
            <View style={[styles.rowBetween, { marginBottom: limit > 0 ? 8 : 0 }]}>
              <View style={[styles.row, { gap: 10, flex: 1 }]}>
                <View style={{ width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.isDark ? cat.bgDark : cat.bgLight }}>
                  <CategoryIcon name={cat.icon} size={15} color={cat.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>{cat.name}</Text>
                  <Text style={{ fontSize: 11, color: theme.textSub }}>Spent {formatMoney(spent, currency)}</Text>
                </View>
              </View>
              <View style={[styles.row, { backgroundColor: theme.cardMuted, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, borderWidth: 1, borderColor: theme.border }]}>
                <Text style={{ fontSize: 12, color: theme.textMuted }}>{CURRENCIES[currency]?.symbol}</Text>
                <TextInput
                  keyboardType="numeric"
                  value={catBudgets[cat.id] ? String(catBudgets[cat.id]) : ''}
                  placeholder="0"
                  placeholderTextColor={theme.textMuted}
                  onChangeText={(v) => setCatBudgets((prev) => ({ ...prev, [cat.id]: Number(v) || 0 }))}
                  style={{ width: 64, textAlign: 'right', fontSize: 12, fontWeight: '800', color: theme.text }}
                />
              </View>
            </View>
            {limit > 0 && (
              <View style={[styles.progressTrack, { height: 6, backgroundColor: theme.cardMuted }]}>
                <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: isOver ? '#e11d48' : isWarn ? '#f59e0b' : '#10b981' }]} />
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

// ============================================================================
// 9. ANALYTICS VIEW
// ============================================================================

export function AnalyticsView() {
  const { state, theme, analytics, exportCSV } = useApp();
  const currency = state.settings.currency;
  const [period, setPeriod] = useState('this_month');
  const fyInfo = getIndianFinancialYearRange();

  const filteredData = useMemo(() => {
    const now = new Date();
    const curMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const threeMonthsAgo = getRelativeDateStr(-90);
    const txns = state.transactions.filter((tx: any) => {
      if (period === 'this_month') return tx.date.startsWith(curMonthPrefix);
      if (period === 'last_3m') return tx.date >= threeMonthsAgo;
      if (period === 'fy') return tx.date >= fyInfo.start && tx.date <= fyInfo.end;
      return true;
    });
    const income = txns.filter((t: any) => t.type === 'income').reduce((s: number, t: any) => s + t.amount, 0);
    const expense = txns.filter((t: any) => t.type === 'expense').reduce((s: number, t: any) => s + t.amount, 0);
    const savings = income - expense;
    const rate = income > 0 ? Math.round((savings / income) * 100) : 0;
    const byCat: Record<string, number> = {};
    txns.filter((t: any) => t.type === 'expense').forEach((t: any) => { byCat[t.categoryId] = (byCat[t.categoryId] || 0) + t.amount; });
    const catList = Object.entries(byCat).map(([id, amount]) => {
      const cat = state.categories.find((c: any) => c.id === id);
      return { id, name: cat?.name || 'Other', color: cat?.color || '#64748b', amount };
    }).sort((a, b) => b.amount - a.amount);
    return { income, expense, savings, rate, catList };
  }, [state.transactions, state.categories, period]);

  const healthScore = Math.min(100, Math.max(10, 50 + (filteredData.rate >= 30 ? 25 : filteredData.rate >= 15 ? 15 : 0) + (analytics.netBalance > 0 ? 15 : 0) + (state.goals.length > 0 ? 10 : 0)));

  return (
    <View style={{ gap: 14 }}>
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, gap: 10 }]}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Financial Analytics</Text>
            <Text style={[styles.cardSub, { color: theme.textSub }]}>Indian FY reporting</Text>
          </View>
          <TouchableOpacity onPress={exportCSV} style={[styles.row, styles.btnSmall, { gap: 4, backgroundColor: theme.cardMuted }]}>
            <Download size={14} color={theme.text} />
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.text }}>CSV</Text>
          </TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {[
            { id: 'this_month', label: 'This Month' },
            { id: 'last_3m', label: '3 Months' },
            { id: 'fy', label: fyInfo.label },
            { id: 'all', label: 'All Time' },
          ].map((p) => (
            <TouchableOpacity key={p.id} onPress={() => setPeriod(p.id)} style={[styles.chip, { backgroundColor: period === p.id ? '#059669' : theme.cardMuted }]}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: period === p.id ? '#fff' : theme.textSub }}>{p.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {[
          { label: 'Total Income', val: formatMoney(filteredData.income, currency), color: '#059669' },
          { label: 'Total Expense', val: formatMoney(filteredData.expense, currency), color: '#e11d48' },
          { label: 'Net Cashflow', val: formatMoney(filteredData.savings, currency), color: theme.text },
          { label: 'Health Score', val: `${healthScore} / 100`, color: '#4f46e5' },
        ].map((item) => (
          <View key={item.label} style={[styles.statTile, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={{ fontSize: 10, fontWeight: '700', textTransform: 'uppercase', color: theme.textMuted }}>{item.label}</Text>
            <Text style={{ fontSize: 15, fontWeight: '800', color: item.color, marginTop: 4 }}>{item.val}</Text>
          </View>
        ))}
      </View>

      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.text, marginBottom: 8 }]}>6-Month Income vs Expense</Text>
        <IncomeExpenseChart data={analytics.sixMonthSeries} currency={currency} />
      </View>

      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.text, marginBottom: 10 }]}>Category Distribution</Text>
        <CategoryDonutChart items={filteredData.catList} currency={currency} />
      </View>
    </View>
  );
}

