import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEY, createEmptyState } from './budgetData';

export interface SyncedBudgetCategory {
  id: string;
  name: string;
  type: 'expense' | 'income';
  icon?: string;
  color?: string;
  bgLight?: string;
  bgDark?: string;
  subs?: string[];
  bucket?: string;
}

export interface SyncedBudgetAccount {
  id: string;
  name: string;
  type: string;
  institution?: string;
  openingBalance?: number;
  balance: number;
  color?: string;
}

type SyncListener = () => void;
const listeners = new Set<SyncListener>();

export function subscribeBudgetSync(listener: SyncListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyBudgetSync(): void {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Ignore listener errors so other subscribers still receive updates
    }
  });
}

export function applyBudgetTxEffect(accounts: any[], tx: any, multiplier = 1): any[] {
  const amt = (Number(tx.amount) || 0) * multiplier;
  return accounts.map((acc) => {
    if (tx.type === 'income' && acc.id === tx.accountId) {
      return { ...acc, balance: (Number(acc.balance) || 0) + amt };
    }
    if (tx.type === 'expense' && acc.id === tx.accountId) {
      return { ...acc, balance: (Number(acc.balance) || 0) - amt };
    }
    if (tx.type === 'transfer') {
      if (acc.id === tx.accountId) {
        return { ...acc, balance: (Number(acc.balance) || 0) - amt };
      }
      if (acc.id === tx.toAccountId) {
        return { ...acc, balance: (Number(acc.balance) || 0) + amt };
      }
    }
    return acc;
  });
}

export async function loadBudgetState(): Promise<any> {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && Array.isArray(parsed.accounts) && !parsed.isDemo) {
        return parsed;
      }
    }
  } catch {
    // Fall back to empty state on read/parse error
  }
  return createEmptyState();
}

export async function saveBudgetState(nextState: any): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  notifyBudgetSync();
}

export async function addBudgetCategoryFromCalc(params: {
  name: string;
  type: 'expense' | 'income';
}): Promise<SyncedBudgetCategory> {
  const state = await loadBudgetState();
  const cleaned = params.name.trim();
  const existing = (state.categories || []).find(
    (c: SyncedBudgetCategory) =>
      c.type === params.type && c.name.trim().toLowerCase() === cleaned.toLowerCase()
  );
  if (existing) {
    return existing;
  }
  const created: SyncedBudgetCategory = {
    id: `cat_custom_${Date.now()}`,
    name: cleaned,
    type: params.type,
    icon: 'Tag',
    color: params.type === 'income' ? '#10b981' : '#6366f1',
    bgLight: params.type === 'income' ? '#d1fae5' : '#e0e7ff',
    bgDark: params.type === 'income' ? '#022c22' : '#1e1b4b',
    subs: ['General'],
    bucket: params.type === 'income' ? undefined : 'wants',
  };
  const nextState = {
    ...state,
    categories: [...(state.categories || []), created],
  };
  await saveBudgetState(nextState);
  return created;
}

export async function deleteBudgetCategoryFromCalc(categoryId: string): Promise<void> {
  const state = await loadBudgetState();
  const nextState = {
    ...state,
    categories: (state.categories || []).filter((c: SyncedBudgetCategory) => c.id !== categoryId),
  };
  await saveBudgetState(nextState);
}

export async function addBudgetAccountFromCalc(params: {
  name: string;
}): Promise<SyncedBudgetAccount> {
  const state = await loadBudgetState();
  const cleaned = params.name.trim();
  const existing = (state.accounts || []).find(
    (a: SyncedBudgetAccount) => a.name.trim().toLowerCase() === cleaned.toLowerCase()
  );
  if (existing) {
    return existing;
  }
  const created: SyncedBudgetAccount = {
    id: `acc_${Date.now()}`,
    name: cleaned,
    type: 'Bank Account',
    institution: cleaned,
    openingBalance: 0,
    balance: 0,
    color: '#0ea5e9',
  };
  const nextState = {
    ...state,
    accounts: [...(state.accounts || []), created],
  };
  await saveBudgetState(nextState);
  return created;
}

export async function deleteBudgetAccountFromCalc(accountId: string): Promise<boolean> {
  const state = await loadBudgetState();
  const accounts: SyncedBudgetAccount[] = state.accounts || [];
  if (accounts.length <= 1) return false;
  const nextState = {
    ...state,
    accounts: accounts.filter((a) => a.id !== accountId),
  };
  await saveBudgetState(nextState);
  return true;
}

export async function addBudgetTransactionFromCalc(params: {
  type: 'expense' | 'income';
  amount: number;
  categoryId: string;
  accountId: string;
  date: string;
  notes: string;
  paymentMethod?: string;
}): Promise<void> {
  const state = await loadBudgetState();
  const newTx = {
    id: `tx_${Date.now()}`,
    type: params.type,
    amount: Math.round((params.amount + Number.EPSILON) * 100) / 100,
    categoryId: params.categoryId,
    accountId: params.accountId,
    paymentMethod: params.paymentMethod || 'UPI',
    date: params.date,
    notes: params.notes,
  };
  const nextAccounts = applyBudgetTxEffect(state.accounts || [], newTx, 1);
  const nextTxns = [newTx, ...(state.transactions || [])];
  await saveBudgetState({
    ...state,
    accounts: nextAccounts,
    transactions: nextTxns,
  });
}
