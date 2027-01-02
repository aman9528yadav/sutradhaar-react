// src/useCalculator.ts
import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';
import { playSound } from '../utils/sound';
import {
  ACCENT_PALETTES,
  DEFAULT_ACCOUNTS,
  DEFAULT_CATEGORIES,
  STORAGE_KEYS,
  AccentId,
  BudgetTransaction,
  CalcMode,
  HistoryItem,
  KeyDensity,
  KeyShape,
  NumberGrouping,
  ProgBase,
  computeFactorial,
  evaluateStandardExpression,
  formatGroupedNumber,
  formatNumberRaw,
  formatSignedCurrency,
  getThemeTokens,
  recomputeRunningBalances,
  safeReadStorage,
  safeWriteStorage,
} from './themeAndMath';
import { useHistoryStore } from '../history/HistoryStore';
import type { HistoryItem as SharedHistoryItem } from '../history/types';
import {
  SyncedBudgetAccount,
  SyncedBudgetCategory,
  addBudgetAccountFromCalc,
  addBudgetCategoryFromCalc,
  addBudgetTransactionFromCalc,
  deleteBudgetAccountFromCalc,
  deleteBudgetCategoryFromCalc,
  loadBudgetState,
  subscribeBudgetSync,
} from '../budget/budgetSync';

interface SavedPrefs {
  isDarkTheme?: boolean;
  accentId?: AccentId;
  soundEnabled?: boolean;
  hapticEnabled?: boolean;
  keyShape?: KeyShape;
  keyDensity?: KeyDensity;
  numberGrouping?: NumberGrouping;
  decimalPrecision?: string;
  customCategories?: string[];
  customAccounts?: string[];
}

export function useCalculator() {
  const { addHistoryItem } = useHistoryStore();
  const [hydrated, setHydrated] = useState(false);

  // Theme & Preferences
  const [isDarkTheme, setIsDarkTheme] = useState(false);
  const [accentId, setAccentId] = useState<AccentId>('emerald');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hapticEnabled, setHapticEnabled] = useState(true);
  const [keyShape, setKeyShape] = useState<KeyShape>('squircle');
  const [keyDensity, setKeyDensity] = useState<KeyDensity>('spacious');
  const [numberGrouping, setNumberGrouping] = useState<NumberGrouping>('indian');
  const [decimalPrecision, setDecimalPrecision] = useState('auto');
  const [customCategories, setCustomCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [customAccounts, setCustomAccounts] = useState<string[]>(DEFAULT_ACCOUNTS);

  // Toast / Undo
  const [statusBanner, setStatusBanner] = useState('');
  const [undoPayload, setUndoPayload] = useState<{ kind: 'history'; item: HistoryItem } | null>(
    null
  );
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Calculator Core
  const [mode, setMode] = useState<CalcMode>('standard');
  const [formula, setFormula] = useState('0');
  const [cursorPos, setCursorPos] = useState<number | null>(null);
  const [angleUnit, setAngleUnit] = useState<'DEG' | 'RAD'>('DEG');
  const [justEvaluated, setJustEvaluated] = useState(false);

  // Memory & Last Answer
  const [memoryValue, setMemoryValue] = useState(0);
  const [hasMemory, setHasMemory] = useState(false);
  const [lastAnswer, setLastAnswer] = useState('0');

  // GST & Quick Split
  const [gstMode, setGstMode] = useState<'add' | 'remove'>('add');
  const [splitPopoverOpen, setSplitPopoverOpen] = useState(false);

  // Programmer Mode
  const [progBase, setProgBase] = useState<ProgBase>('DEC');
  const [progValue, setProgValue] = useState(0);
  const [progPendingOp, setProgPendingOp] = useState<string | null>(null);
  const [progOperandA, setProgOperandA] = useState<number | null>(null);
  const [progResetNext, setProgResetNext] = useState(false);

  // Modals & Search
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historySearch, setHistorySearch] = useState('');

  // History & Budget Data
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);
  const [budgetTransactions, setBudgetTransactions] = useState<BudgetTransaction[]>([]);

  // Synced Budget Tracker Categories & Accounts
  const [budgetCategories, setBudgetCategories] = useState<SyncedBudgetCategory[]>([]);
  const [budgetAccounts, setBudgetAccounts] = useState<SyncedBudgetAccount[]>([]);

  // Add to Budget Modal Form
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [txType, setTxType] = useState<'expense' | 'income'>('expense');
  const [txAmount, setTxAmount] = useState('0.00');
  const [txDescription, setTxDescription] = useState('');
  const [txCategory, setTxCategory] = useState('Shopping');
  const [txAccount, setTxAccount] = useState('Primary Bank Account');
  const [txDate, setTxDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [txRepeat, setTxRepeat] = useState('None');
  const [txTag, setTxTag] = useState('');
  const [addingInlineType, setAddingInlineType] = useState<'category' | 'account' | null>(null);
  const [inlineNewLabel, setInlineNewLabel] = useState('');

  // Hydrate from AsyncStorage on mount
  useEffect(() => {
    (async () => {
      const [prefs, history, budget] = await Promise.all([
        safeReadStorage<SavedPrefs>(STORAGE_KEYS.PREFS, {}),
        safeReadStorage<HistoryItem[]>(STORAGE_KEYS.HISTORY, []),
        safeReadStorage<BudgetTransaction[]>(STORAGE_KEYS.BUDGET, []),
      ]);

      if (prefs.isDarkTheme !== undefined) setIsDarkTheme(Boolean(prefs.isDarkTheme));
      if (prefs.accentId && ACCENT_PALETTES[prefs.accentId]) setAccentId(prefs.accentId);
      if (prefs.soundEnabled !== undefined) setSoundEnabled(Boolean(prefs.soundEnabled));
      if (prefs.hapticEnabled !== undefined) setHapticEnabled(Boolean(prefs.hapticEnabled));
      if (prefs.keyShape) setKeyShape(prefs.keyShape);
      if (prefs.keyDensity) setKeyDensity(prefs.keyDensity);
      if (prefs.numberGrouping) setNumberGrouping(prefs.numberGrouping);
      if (prefs.decimalPrecision) setDecimalPrecision(prefs.decimalPrecision);
      if (Array.isArray(prefs.customCategories) && prefs.customCategories.length > 0) {
        setCustomCategories(prefs.customCategories);
      }
      if (Array.isArray(prefs.customAccounts) && prefs.customAccounts.length > 0) {
        setCustomAccounts(prefs.customAccounts);
      }
      if (Array.isArray(history)) setHistoryItems(history);
      if (Array.isArray(budget)) setBudgetTransactions(recomputeRunningBalances(budget));
      setHydrated(true);
    })();
  }, []);

  // Load & subscribe to Budget Tracker real-time sync
  const refreshBudgetMeta = useCallback(async () => {
    const bState = await loadBudgetState();
    const cats: SyncedBudgetCategory[] = Array.isArray(bState.categories) ? bState.categories : [];
    const accs: SyncedBudgetAccount[] = Array.isArray(bState.accounts) ? bState.accounts : [];
    setBudgetCategories(cats);
    setBudgetAccounts(accs);
    setCustomCategories(cats.length > 0 ? cats.map((c) => c.name) : DEFAULT_CATEGORIES);
    setCustomAccounts(accs.length > 0 ? accs.map((a) => a.name) : DEFAULT_ACCOUNTS);
  }, []);

  useEffect(() => {
    refreshBudgetMeta();
    return subscribeBudgetSync(() => {
      refreshBudgetMeta();
    });
  }, [refreshBudgetMeta]);

  const accountBalances = useMemo(() => {
    const map: Record<string, number> = {};
    budgetAccounts.forEach((a) => {
      map[a.name] = Number(a.balance) || 0;
    });
    return map;
  }, [budgetAccounts]);

  // Filter categories strictly by active txType (expense vs income)
  const visibleBudgetCategories = useMemo(() => {
    const matching = budgetCategories.filter((c) => c.type === txType);
    return matching.length > 0 ? matching : budgetCategories;
  }, [budgetCategories, txType]);

  const visibleCategoryNames = useMemo(
    () =>
      visibleBudgetCategories.length > 0
        ? visibleBudgetCategories.map((c) => c.name)
        : customCategories,
    [visibleBudgetCategories, customCategories]
  );

  // Auto-select first matching category when toggling Expense / Income or after sync delete
  useEffect(() => {
    if (visibleCategoryNames.length === 0) return;
    if (!visibleCategoryNames.includes(txCategory)) {
      setTxCategory(visibleCategoryNames[0]);
    }
  }, [visibleCategoryNames, txCategory]);

  // Auto-select first account if current account was deleted in Budget Tracker
  useEffect(() => {
    if (customAccounts.length === 0) return;
    if (!customAccounts.includes(txAccount)) {
      setTxAccount(customAccounts[0]);
    }
  }, [customAccounts, txAccount]);

  // Persist changes
  useEffect(() => {
    if (!hydrated) return;
    safeWriteStorage(STORAGE_KEYS.PREFS, {
      isDarkTheme,
      accentId,
      soundEnabled,
      hapticEnabled,
      keyShape,
      keyDensity,
      numberGrouping,
      decimalPrecision,
      customCategories,
      customAccounts,
    });
  }, [
    hydrated,
    isDarkTheme,
    accentId,
    soundEnabled,
    hapticEnabled,
    keyShape,
    keyDensity,
    numberGrouping,
    decimalPrecision,
    customCategories,
    customAccounts,
  ]);

  useEffect(() => {
    if (!hydrated) return;
    safeWriteStorage(STORAGE_KEYS.HISTORY, historyItems);
  }, [hydrated, historyItems]);

  useEffect(() => {
    if (!hydrated) return;
    safeWriteStorage(STORAGE_KEYS.BUDGET, budgetTransactions);
  }, [hydrated, budgetTransactions]);

  const theme = useMemo(() => getThemeTokens(accentId, isDarkTheme), [accentId, isDarkTheme]);

  const triggerKeyFeedback = useCallback(
    (kind: 'tap' | 'op' | 'primary' = 'tap') => {
      if (soundEnabled) playSound(kind);
      if (!hapticEnabled) return;
      try {
        if (kind === 'primary') {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        } else if (kind === 'op') {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } else {
          Haptics.selectionAsync();
        }
      } catch {
        // Ignore on unsupported simulators
      }
    },
    [hapticEnabled, soundEnabled]
  );

  const showToast = useCallback(
    (msg: string, undoData: { kind: 'history'; item: HistoryItem } | null = null) => {
      setStatusBanner(msg);
      setUndoPayload(undoData);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        setStatusBanner('');
        setUndoPayload(null);
      }, 3400);
    },
    []
  );

  const handleUndoAction = useCallback(() => {
    if (!undoPayload) return;
    if (undoPayload.kind === 'history') {
      setHistoryItems((prev) => [undoPayload.item, ...prev]);
      showToast('Restored calculation');
    }
    setUndoPayload(null);
  }, [undoPayload, showToast]);

  const copyTextToClipboard = useCallback(
    async (text: string, toastLabel: string) => {
      triggerKeyFeedback('primary');
      try {
        await Clipboard.setStringAsync(text);
      } catch {
        // Ignore
      }
      showToast(toastLabel);
    },
    [triggerKeyFeedback, showToast]
  );

  const availableBalance = useMemo(() => {
    if (!budgetTransactions.length) return 0;
    const latest = budgetTransactions[0];
    return Number.isFinite(Number(latest.balanceAfter)) ? Number(latest.balanceAfter) : 0;
  }, [budgetTransactions]);

  const projectedBalanceAfter = useMemo(() => {
    const parsed = parseFloat(txAmount);
    const validAmount = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    const delta = txType === 'income' ? validAmount : -validAmount;
    return Math.round((availableBalance + delta + Number.EPSILON) * 100) / 100;
  }, [availableBalance, txAmount, txType]);

  const effectiveCursorPos = useMemo(() => {
    if (cursorPos === null || cursorPos < 0 || cursorPos > formula.length) {
      return formula.length;
    }
    return cursorPos;
  }, [cursorPos, formula]);

  const insertAtCursor = useCallback(
    (snippet: string, { resetIfEvaluated = false, replaceError = true } = {}) => {
      const base =
        (replaceError && formula === 'Error') ||
        (resetIfEvaluated && justEvaluated && cursorPos === null)
          ? ''
          : formula;
      const pos =
        base === ''
          ? 0
          : cursorPos === null || cursorPos < 0 || cursorPos > base.length
          ? base.length
          : cursorPos;

      if (base === '0' && pos === 1 && /^[0-9(]$/.test(snippet)) {
        setFormula(snippet);
        setCursorPos(snippet.length);
        setJustEvaluated(false);
        return;
      }

      const nextFormula = `${base.slice(0, pos)}${snippet}${base.slice(pos)}`;
      const nextPos = pos + snippet.length;
      setFormula(nextFormula);
      setCursorPos(nextPos >= nextFormula.length ? null : nextPos);
      setJustEvaluated(false);
    },
    [formula, justEvaluated, cursorPos]
  );

  const getActiveNumberBounds = useCallback((str: string, pos: number) => {
    if (!str || str === 'Error') return { start: 0, end: 0, token: '0' };
    const safePos = Math.max(0, Math.min(pos, str.length));
    let start = safePos;
    while (start > 0 && /[0-9.]/.test(str[start - 1])) start -= 1;
    if (
      start > 0 &&
      str[start - 1] === '-' &&
      (start - 1 === 0 || /[+\-×÷^(]/.test(str[start - 2]))
    ) {
      start -= 1;
    }
    let end = safePos;
    while (end < str.length && /[0-9.]/.test(str[end])) end += 1;
    return { start, end, token: str.slice(start, end) };
  }, []);

  const livePreview = useMemo(() => {
    if (mode === 'programmer') {
      const absInt = Math.max(0, Math.trunc(progValue));
      return `DEC ${progValue} · HEX 0x${absInt.toString(16).toUpperCase()}`;
    }
    if (!formula || formula === 'Error') return '';
    const hasOp = /[+\-×÷^()%]/.test(formula.replace(/^-/, ''));
    if (!hasOp) return '';
    const evalResult = evaluateStandardExpression(formula, false, decimalPrecision);
    if (evalResult === 'Error') return '';
    return `= ${formatGroupedNumber(evalResult, numberGrouping)}`;
  }, [mode, progValue, formula, decimalPrecision, numberGrouping]);

  const activeNumericAmount = useMemo(() => {
    if (mode === 'programmer') return Math.abs(Math.trunc(progValue));
    if (formula && formula !== 'Error') {
      const evaluated = evaluateStandardExpression(formula, false, decimalPrecision);
      if (evaluated !== 'Error') {
        const parsed = parseFloat(evaluated);
        if (Number.isFinite(parsed)) return Math.abs(parsed);
      }
      const { token } = getActiveNumberBounds(formula, effectiveCursorPos);
      const parsedToken = parseFloat(token);
      if (Number.isFinite(parsedToken)) return Math.abs(parsedToken);
    }
    return 0;
  }, [mode, progValue, formula, decimalPrecision, getActiveNumberBounds, effectiveCursorPos]);

  const recordHistory = useCallback((exprStr: string, resStr: string, tagBadge = '') => {
    if (!resStr || resStr === 'Error') return;
    const nowTime = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setHistoryItems((prev) => [
      {
        id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        expression: exprStr,
        result: resStr,
        tag: tagBadge,
        pinned: false,
        timestamp: `${nowTime} · Today`,
      },
      ...prev.slice(0, 49),
    ]);
    addHistoryItem({
      type: 'calculator',
      label: mode === 'programmer' ? 'Programmer' : mode === 'scientific' ? 'Scientific' : 'Standard',
      expression: exprStr,
      result: resStr,
      subNote: tagBadge || undefined,
      toolState: {
        mode,
        angleUnit,
        decimalPrecision,
        progBase,
        formula: exprStr,
        result: resStr,
      },
    });
  }, [addHistoryItem, mode, angleUnit, decimalPrecision, progBase]);

  const restoreFromHistory = useCallback(
    (item: SharedHistoryItem) => {
      const st = (item.toolState ?? {}) as Record<string, unknown>;
      const restoredMode = st.mode;
      if (restoredMode === 'standard' || restoredMode === 'scientific' || restoredMode === 'programmer') {
        setMode(restoredMode);
      }
      if (st.angleUnit === 'DEG' || st.angleUnit === 'RAD') {
        setAngleUnit(st.angleUnit);
      }
      if (typeof st.decimalPrecision === 'string') {
        setDecimalPrecision(st.decimalPrecision);
      }
      if (st.progBase === 'HEX' || st.progBase === 'DEC' || st.progBase === 'OCT' || st.progBase === 'BIN') {
        setProgBase(st.progBase);
      }
      const restoredFormula =
        typeof st.formula === 'string' && st.formula
          ? st.formula
          : item.expression || item.result || '0';
      setFormula(restoredFormula);
      setCursorPos(null);
      setJustEvaluated(false);
      showToast('Loaded calculation from history');
    },
    [showToast]
  );

  const togglePinHistoryItem = useCallback(
    (id: string) => {
      triggerKeyFeedback('tap');
      setHistoryItems((prev) =>
        prev.map((entry) => (entry.id === id ? { ...entry, pinned: !entry.pinned } : entry))
      );
    },
    [triggerKeyFeedback]
  );

  const handleDeleteHistoryItem = useCallback(
    (id: string) => {
      const target = historyItems.find((entry) => entry.id === id);
      setHistoryItems((prev) => prev.filter((entry) => entry.id !== id));
      if (target) {
        showToast('History entry removed', { kind: 'history', item: target });
      }
    },
    [historyItems, showToast]
  );

  const openBudgetWithAmount = useCallback(
    (amountValue: number, presetDesc = '') => {
      triggerKeyFeedback('primary');
      const safeNum = Number.isFinite(Number(amountValue)) ? Math.abs(Number(amountValue)) : 0;
      setTxAmount(safeNum > 0 ? safeNum.toFixed(2) : '0.00');
      setTxType('expense');
      if (!customCategories.includes(txCategory)) setTxCategory(customCategories[0] || 'General');
      if (!customAccounts.includes(txAccount)) setTxAccount(customAccounts[0] || 'UPI');
      setTxDescription(presetDesc);
      setTxTag('');
      setAddingInlineType(null);
      setInlineNewLabel('');
      setBudgetModalOpen(true);
    },
    [triggerKeyFeedback, customCategories, customAccounts, txCategory, txAccount]
  );

  const formatInBase = useCallback((num: number, base: ProgBase) => {
    const intVal = Math.trunc(num);
    const sign = intVal < 0 ? '-' : '';
    const absVal = Math.abs(intVal);
    if (base === 'HEX') return `${sign}${absVal.toString(16).toUpperCase()}`;
    if (base === 'OCT') return `${sign}${absVal.toString(8)}`;
    if (base === 'BIN') return `${sign}${absVal.toString(2)}`;
    return `${intVal}`;
  }, []);

  const mainDisplayValue = useMemo(
    () => (mode === 'programmer' ? formatInBase(progValue, progBase) : formula || '0'),
    [mode, progValue, progBase, formula, formatInBase]
  );

  const handleDigitInput = useCallback(
    (digit: string) => {
      triggerKeyFeedback('tap');
      if (mode === 'programmer') {
        const baseMap: Record<ProgBase, number> = { HEX: 16, DEC: 10, OCT: 8, BIN: 2 };
        const validChars: Record<ProgBase, string> = {
          HEX: '0123456789ABCDEF',
          DEC: '0123456789',
          OCT: '01234567',
          BIN: '01',
        };
        const radix = baseMap[progBase];
        const ch = digit.toUpperCase();
        if (!validChars[progBase].includes(ch)) {
          showToast(`${ch} is not valid in ${progBase} mode`);
          return;
        }
        const nextVal = (progResetNext ? 0 : Math.trunc(progValue)) * radix + parseInt(ch, radix);
        setProgValue(nextVal);
        setProgResetNext(false);
        return;
      }

      if (justEvaluated && cursorPos === null) {
        setFormula(digit === '.' ? '0.' : digit);
        setCursorPos(null);
        setJustEvaluated(false);
        return;
      }

      if (digit === '.') {
        const { token } = getActiveNumberBounds(formula, effectiveCursorPos);
        if (token.includes('.')) return;
        if (!token || token === '-') {
          insertAtCursor('0.');
          return;
        }
      }

      insertAtCursor(digit);
    },
    [
      triggerKeyFeedback,
      mode,
      progBase,
      progResetNext,
      progValue,
      showToast,
      justEvaluated,
      cursorPos,
      getActiveNumberBounds,
      formula,
      effectiveCursorPos,
      insertAtCursor,
    ]
  );

  const handleOperator = useCallback(
    (op: string) => {
      triggerKeyFeedback('op');
      if (mode === 'programmer') {
        const currentInt = Math.trunc(progValue);
        if (progPendingOp && progOperandA !== null && !progResetNext) {
          let res = currentInt;
          if (progPendingOp === '+') res = progOperandA + currentInt;
          if (progPendingOp === '-') res = progOperandA - currentInt;
          if (progPendingOp === '&') res = progOperandA & currentInt;
          if (progPendingOp === '|') res = progOperandA | currentInt;
          if (progPendingOp === '^') res = progOperandA ^ currentInt;
          if (progPendingOp === '<<') res = progOperandA << (currentInt & 31);
          if (progPendingOp === '>>') res = progOperandA >> (currentInt & 31);
          setProgValue(res);
          setProgOperandA(res);
        } else {
          setProgOperandA(currentInt);
        }
        setProgPendingOp(op);
        setProgResetNext(true);
        return;
      }

      if (justEvaluated && cursorPos === null) {
        setFormula(`${formula === 'Error' ? '0' : formula}${op}`);
        setCursorPos(null);
        setJustEvaluated(false);
        return;
      }

      const base = formula === 'Error' ? '0' : formula;
      const pos = effectiveCursorPos;
      if (pos > 0 && /[+\-×÷^]/.test(base[pos - 1])) {
        const nextFormula = `${base.slice(0, pos - 1)}${op}${base.slice(pos)}`;
        setFormula(nextFormula);
        setCursorPos(pos >= nextFormula.length ? null : pos);
        return;
      }

      insertAtCursor(op);
    },
    [
      triggerKeyFeedback,
      mode,
      progValue,
      progPendingOp,
      progOperandA,
      progResetNext,
      justEvaluated,
      cursorPos,
      formula,
      effectiveCursorPos,
      insertAtCursor,
    ]
  );

  const handleParenthesis = useCallback(
    (paren: '(' | ')') => {
      triggerKeyFeedback('op');
      if (mode === 'programmer') return;
      if (justEvaluated && cursorPos === null) {
        if (paren === '(') {
          setFormula('(');
          setCursorPos(null);
          setJustEvaluated(false);
        }
        return;
      }
      if (paren === ')') {
        const prefix = formula.slice(0, effectiveCursorPos);
        const openCount = (prefix.match(/\(/g) || []).length;
        const closeCount = (prefix.match(/\)/g) || []).length;
        if (openCount <= closeCount) return;
      }
      insertAtCursor(paren);
    },
    [triggerKeyFeedback, mode, justEvaluated, cursorPos, formula, effectiveCursorPos, insertAtCursor]
  );

  const handleSignToggle = useCallback(() => {
    triggerKeyFeedback('tap');
    if (mode === 'programmer') {
      setProgValue((v) => -Math.trunc(v));
      return;
    }
    if (!formula || formula === '0' || formula === 'Error') return;
    const { start, end, token } = getActiveNumberBounds(formula, effectiveCursorPos);
    if (!token || token === '0') return;
    const toggled = token.startsWith('-') ? token.slice(1) : `-${token}`;
    const nextFormula = `${formula.slice(0, start)}${toggled}${formula.slice(end)}`;
    const nextPos = effectiveCursorPos + (toggled.length - token.length);
    setFormula(nextFormula);
    setCursorPos(cursorPos === null || nextPos >= nextFormula.length ? null : Math.max(0, nextPos));
    setJustEvaluated(false);
  }, [triggerKeyFeedback, mode, formula, getActiveNumberBounds, effectiveCursorPos, cursorPos]);

  const handleClearAll = useCallback(() => {
    triggerKeyFeedback('op');
    if (mode === 'programmer') {
      setProgValue(0);
      setProgOperandA(null);
      setProgPendingOp(null);
      setProgResetNext(false);
      return;
    }
    setFormula('0');
    setCursorPos(null);
    setJustEvaluated(false);
  }, [triggerKeyFeedback, mode]);

  const handleBackspace = useCallback(() => {
    triggerKeyFeedback('tap');
    if (mode === 'programmer') {
      const baseMap: Record<ProgBase, number> = { HEX: 16, DEC: 10, OCT: 8, BIN: 2 };
      const radix = baseMap[progBase];
      const str = Math.trunc(progValue).toString(radix);
      if (str.length <= 1 || (str.startsWith('-') && str.length === 2)) {
        setProgValue(0);
      } else {
        setProgValue(parseInt(str.slice(0, -1), radix) || 0);
      }
      return;
    }

    if (formula === 'Error') {
      setFormula('0');
      setCursorPos(null);
      setJustEvaluated(false);
      return;
    }
    const pos = effectiveCursorPos;
    if (pos <= 0) return;
    const nextRaw = `${formula.slice(0, pos - 1)}${formula.slice(pos)}`;
    const cleaned = nextRaw === '' || nextRaw === '-' ? '0' : nextRaw;
    const nextPos = nextRaw === '' || nextRaw === '-' ? null : pos - 1;
    setFormula(cleaned);
    setCursorPos(nextPos === null || nextPos >= cleaned.length ? null : nextPos);
    setJustEvaluated(false);
  }, [triggerKeyFeedback, mode, progBase, progValue, formula, effectiveCursorPos]);

  const handlePercent = useCallback(() => {
    triggerKeyFeedback('op');
    if (mode === 'programmer' || !formula || formula === 'Error') return;
    if (effectiveCursorPos > 0 && /[0-9)]/.test(formula[effectiveCursorPos - 1])) {
      insertAtCursor('%');
    }
  }, [triggerKeyFeedback, mode, formula, effectiveCursorPos, insertAtCursor]);

  const handleEquals = useCallback(() => {
    triggerKeyFeedback('primary');
    if (mode === 'programmer') {
      if (progPendingOp && progOperandA !== null) {
        const currentInt = Math.trunc(progValue);
        let res = currentInt;
        if (progPendingOp === '+') res = progOperandA + currentInt;
        if (progPendingOp === '-') res = progOperandA - currentInt;
        if (progPendingOp === '&') res = progOperandA & currentInt;
        if (progPendingOp === '|') res = progOperandA | currentInt;
        if (progPendingOp === '^') res = progOperandA ^ currentInt;
        if (progPendingOp === '<<') res = progOperandA << (currentInt & 31);
        if (progPendingOp === '>>') res = progOperandA >> (currentInt & 31);
        recordHistory(`${progOperandA} ${progPendingOp} ${currentInt}`, String(res), progBase);
        setProgValue(res);
        setProgPendingOp(null);
        setProgOperandA(null);
        setProgResetNext(true);
      }
      return;
    }

    const result = evaluateStandardExpression(formula || '0', false, decimalPrecision);
    if (result !== 'Error') {
      recordHistory((formula || '0').trim(), result);
      setFormula(result);
      setCursorPos(null);
      setLastAnswer(result);
      setJustEvaluated(true);
    } else {
      setFormula('Error');
      setCursorPos(null);
      setJustEvaluated(true);
    }
  }, [
    triggerKeyFeedback,
    mode,
    decimalPrecision,
    progPendingOp,
    progOperandA,
    progValue,
    recordHistory,
    progBase,
    formula,
  ]);

  const handleApplyGst = useCallback(
    (rate: number) => {
      triggerKeyFeedback('op');
      if (mode === 'programmer') return;
      const base = activeNumericAmount;
      if (!Number.isFinite(base) || base === 0) {
        showToast('Enter an amount first for GST');
        return;
      }
      const resultNum = gstMode === 'add' ? base + (base * rate) / 100 : base / (1 + rate / 100);
      const exprLabel =
        gstMode === 'add' ? `₹${base} + ${rate}% GST` : `₹${base} − ${rate}% GST (Excl.)`;
      const formatted = formatNumberRaw(
        resultNum,
        decimalPrecision === 'auto' ? '2' : decimalPrecision
      );
      recordHistory(exprLabel, formatted, `GST ${rate}%`);
      setFormula(formatted);
      setCursorPos(null);
      setLastAnswer(formatted);
      setJustEvaluated(true);
      showToast(`${gstMode === 'add' ? 'Added' : 'Removed'} ${rate}% GST`);
    },
    [triggerKeyFeedback, mode, activeNumericAmount, gstMode, decimalPrecision, recordHistory, showToast]
  );

  const handleQuickSplit = useCallback(
    (ways: number) => {
      triggerKeyFeedback('op');
      if (mode === 'programmer') return;
      const total = activeNumericAmount;
      if (!Number.isFinite(total) || total === 0) {
        showToast('Enter an amount to split');
        return;
      }
      const formatted = formatNumberRaw(
        total / ways,
        decimalPrecision === 'auto' ? '2' : decimalPrecision
      );
      recordHistory(`₹${total} ÷ ${ways} people`, formatted, `Split ÷${ways}`);
      setFormula(formatted);
      setCursorPos(null);
      setLastAnswer(formatted);
      setJustEvaluated(true);
      setSplitPopoverOpen(false);
      showToast(`Split ÷${ways}: ₹${formatted} each`);
    },
    [triggerKeyFeedback, mode, activeNumericAmount, decimalPrecision, recordHistory, showToast]
  );

  const handleMemoryAction = useCallback(
    (action: 'MC' | 'MR' | 'M+' | 'M-' | 'ANS') => {
      triggerKeyFeedback('op');
      const currentNum = mode === 'programmer' ? Math.trunc(progValue) : activeNumericAmount;
      if (action === 'MC') {
        setMemoryValue(0);
        setHasMemory(false);
        showToast('Memory cleared');
      } else if (action === 'MR') {
        if (!hasMemory) {
          showToast('Memory is empty');
          return;
        }
        if (mode === 'programmer') setProgValue(Math.trunc(memoryValue));
        else insertAtCursor(formatNumberRaw(memoryValue, decimalPrecision), { resetIfEvaluated: true });
        showToast(`Recalled M = ${memoryValue}`);
      } else if (action === 'M+') {
        const next = memoryValue + currentNum;
        setMemoryValue(next);
        setHasMemory(true);
        showToast(`M = ${formatNumberRaw(next, decimalPrecision)}`);
      } else if (action === 'M-') {
        const next = memoryValue - currentNum;
        setMemoryValue(next);
        setHasMemory(true);
        showToast(`M = ${formatNumberRaw(next, decimalPrecision)}`);
      } else if (action === 'ANS') {
        if (mode === 'programmer') setProgValue(parseInt(lastAnswer, 10) || 0);
        else insertAtCursor(lastAnswer, { resetIfEvaluated: true });
      }
    },
    [
      triggerKeyFeedback,
      mode,
      progValue,
      activeNumericAmount,
      hasMemory,
      memoryValue,
      insertAtCursor,
      decimalPrecision,
      lastAnswer,
      showToast,
    ]
  );

  const handleScientificOp = useCallback(
    (fnName: string) => {
      triggerKeyFeedback('op');
      const toRad = (deg: number) => (deg * Math.PI) / 180;
      if (fnName === 'pi') {
        insertAtCursor(formatNumberRaw(Math.PI, decimalPrecision), { resetIfEvaluated: true });
        return;
      }
      if (fnName === 'e') {
        insertAtCursor(formatNumberRaw(Math.E, decimalPrecision), { resetIfEvaluated: true });
        return;
      }
      const { token } = getActiveNumberBounds(formula, effectiveCursorPos);
      const parsedToken = parseFloat(token);
      const x = Number.isFinite(parsedToken) ? parsedToken : activeNumericAmount;
      if (!Number.isFinite(x)) return;

      let out = x;
      let label = `${fnName}(${x})`;
      const angleArg = angleUnit === 'DEG' ? toRad(x) : x;
      switch (fnName) {
        case 'sin': out = Math.sin(angleArg); break;
        case 'cos': out = Math.cos(angleArg); break;
        case 'tan': out = Math.tan(angleArg); break;
        case 'log': out = x > 0 ? Math.log10(x) : NaN; break;
        case 'ln': out = x > 0 ? Math.log(x) : NaN; break;
        case 'sqrt': out = x >= 0 ? Math.sqrt(x) : NaN; label = `√(${x})`; break;
        case 'sq': out = x * x; label = `(${x})²`; break;
        case 'fact': out = computeFactorial(x); label = `${x}!`; break;
        default: break;
      }

      if (!Number.isFinite(out)) {
        setFormula('Error');
        setCursorPos(null);
        setJustEvaluated(true);
        return;
      }
      const formatted = formatNumberRaw(out, decimalPrecision);
      recordHistory(label, formatted);
      setFormula(formatted);
      setCursorPos(null);
      setLastAnswer(formatted);
      setJustEvaluated(true);
    },
    [
      triggerKeyFeedback,
      insertAtCursor,
      decimalPrecision,
      getActiveNumberBounds,
      formula,
      effectiveCursorPos,
      activeNumericAmount,
      angleUnit,
      recordHistory,
    ]
  );

  const handleReciprocal = useCallback(() => {
    triggerKeyFeedback('op');
    if (mode === 'programmer') return;
    const x = activeNumericAmount;
    if (!Number.isFinite(x) || x === 0) {
      setFormula('Error');
      setCursorPos(null);
      setJustEvaluated(true);
      return;
    }
    const res = formatNumberRaw(1 / x, decimalPrecision);
    recordHistory(`1 / (${x})`, res);
    setFormula(res);
    setCursorPos(null);
    setLastAnswer(res);
    setJustEvaluated(true);
  }, [triggerKeyFeedback, mode, activeNumericAmount, decimalPrecision, recordHistory]);

  const handleProgrammerNot = useCallback(() => {
    triggerKeyFeedback('op');
    const inverted = ~Math.trunc(progValue);
    recordHistory(`NOT(${Math.trunc(progValue)})`, String(inverted), 'BITWISE');
    setProgValue(inverted);
    setProgResetNext(true);
  }, [triggerKeyFeedback, progValue, recordHistory]);

  const placeCursor = useCallback(
    (index: number) => {
      triggerKeyFeedback('tap');
      const clamped = Math.max(0, Math.min(index, formula.length));
      setCursorPos(clamped >= formula.length ? null : clamped);
      setJustEvaluated(false);
    },
    [triggerKeyFeedback, formula.length]
  );

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    const list = q
      ? historyItems.filter(
          (h) =>
            h.expression.toLowerCase().includes(q) ||
            h.result.toLowerCase().includes(q) ||
            (h.tag && h.tag.toLowerCase().includes(q)) ||
            h.timestamp.toLowerCase().includes(q)
        )
      : historyItems;
    return [...list].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [historyItems, historySearch]);

  const handleInsertHistoryResult = useCallback(
    (val: string) => {
      triggerKeyFeedback('tap');
      if (mode === 'programmer') {
        const parsedInt = parseInt(val, 10);
        if (Number.isFinite(parsedInt)) setProgValue(parsedInt);
      } else {
        setFormula(val);
        setCursorPos(null);
        setJustEvaluated(true);
      }
      setHistoryOpen(false);
      showToast(`Inserted ${val}`);
    },
    [triggerKeyFeedback, mode, showToast]
  );

  const stepBudgetAmount = useCallback(
    (delta: number) => {
      triggerKeyFeedback('tap');
      const current = parseFloat(txAmount) || 0;
      setTxAmount(Math.max(0, current + delta).toFixed(2));
    },
    [triggerKeyFeedback, txAmount]
  );

  const handleSaveInlineCustomItem = useCallback(async () => {
    const cleaned = inlineNewLabel.trim();
    if (!cleaned) {
      setAddingInlineType(null);
      return;
    }
    if (addingInlineType === 'category') {
      const created = await addBudgetCategoryFromCalc({ name: cleaned, type: txType });
      setTxCategory(created.name);
      showToast(`Added ${txType} category "${created.name}"`);
    } else if (addingInlineType === 'account') {
      const created = await addBudgetAccountFromCalc({ name: cleaned });
      setTxAccount(created.name);
      showToast(`Added account "${created.name}"`);
    }
    setInlineNewLabel('');
    setAddingInlineType(null);
  }, [inlineNewLabel, addingInlineType, txType, showToast]);

  const handleDeleteCategory = useCallback(
    async (categoryName: string) => {
      const target =
        budgetCategories.find((c) => c.type === txType && c.name === categoryName) ||
        budgetCategories.find((c) => c.name === categoryName);
      if (!target) return;
      await deleteBudgetCategoryFromCalc(target.id);
      showToast(`Deleted category "${target.name}"`);
    },
    [budgetCategories, txType, showToast]
  );

  const handleDeleteAccount = useCallback(
    async (accountName: string) => {
      if (budgetAccounts.length <= 1) {
        showToast('At least one account is required');
        return;
      }
      const target = budgetAccounts.find((a) => a.name === accountName);
      if (!target) return;
      const deleted = await deleteBudgetAccountFromCalc(target.id);
      if (deleted) {
        showToast(`Deleted account "${target.name}"`);
      }
    },
    [budgetAccounts, showToast]
  );

  const handleAddTransaction = useCallback(() => {
    triggerKeyFeedback('primary');
    const numericVal = parseFloat(txAmount);
    if (!Number.isFinite(numericVal) || numericVal <= 0) {
      showToast('Enter an amount greater than 0');
      return;
    }
    const roundedAmount = Math.round((numericVal + Number.EPSILON) * 100) / 100;
    const matchedCat =
      budgetCategories.find((c) => c.type === txType && c.name === txCategory) ||
      budgetCategories.find((c) => c.name === txCategory) ||
      budgetCategories[0];
    const matchedAcc =
      budgetAccounts.find((a) => a.name === txAccount) || budgetAccounts[0];

    const notesBase = txDescription.trim() || txCategory;
    const notesWithTag = txTag.trim() ? `${notesBase} #${txTag.trim()}` : notesBase;

    const newEntry: BudgetTransaction = {
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: txType,
      amount: roundedAmount,
      description: notesBase,
      category: txCategory,
      account: txAccount,
      date: txDate,
      repeat: txRepeat,
      tag: txTag.trim(),
      balanceAfter: 0,
    };
    const nextTransactions = recomputeRunningBalances([newEntry, ...budgetTransactions]);
    const nextBalance = nextTransactions.length > 0 ? nextTransactions[0].balanceAfter : 0;
    setBudgetTransactions(nextTransactions);

    // Also save directly into Budget Tracker storage and notify listeners
    if (matchedCat && matchedAcc) {
      addBudgetTransactionFromCalc({
        type: txType,
        amount: roundedAmount,
        categoryId: matchedCat.id,
        accountId: matchedAcc.id,
        date: txDate,
        notes: notesWithTag,
        paymentMethod: matchedAcc.type === 'Cash' ? 'Cash' : 'UPI',
      }).catch(() => {});
    }

    setBudgetModalOpen(false);
    showToast(
      `Logged ${txType === 'expense' ? 'Expense' : 'Income'} ₹${numericVal.toFixed(
        2
      )} · Bal: ${formatSignedCurrency(nextBalance, numberGrouping)}`
    );
  }, [
    triggerKeyFeedback,
    txAmount,
    showToast,
    txType,
    txDescription,
    txCategory,
    txAccount,
    txDate,
    txRepeat,
    txTag,
    budgetTransactions,
    budgetCategories,
    budgetAccounts,
    numberGrouping,
  ]);

  return {
    theme,
    isDarkTheme,
    setIsDarkTheme,
    accentId,
    setAccentId,
    soundEnabled,
    setSoundEnabled,
    hapticEnabled,
    setHapticEnabled,
    keyShape,
    setKeyShape,
    keyDensity,
    setKeyDensity,
    numberGrouping,
    setNumberGrouping,
    decimalPrecision,
    setDecimalPrecision,
    customCategories: visibleCategoryNames,
    customAccounts,
    accountBalances,
    statusBanner,
    undoPayload,
    handleUndoAction,
    showToast,
    restoreFromHistory,
    mode,
    setMode,
    formula,
    effectiveCursorPos,
    angleUnit,
    setAngleUnit,
    memoryValue,
    hasMemory,
    gstMode,
    setGstMode,
    splitPopoverOpen,
    setSplitPopoverOpen,
    progBase,
    setProgBase,
    progValue,
    progPendingOp,
    customizeOpen,
    setCustomizeOpen,
    historyOpen,
    setHistoryOpen,
    historySearch,
    setHistorySearch,
    historyItems,
    setHistoryItems,
    filteredHistory,
    budgetModalOpen,
    setBudgetModalOpen,
    txType,
    setTxType,
    txAmount,
    setTxAmount,
    txDescription,
    setTxDescription,
    txCategory,
    setTxCategory,
    txAccount,
    setTxAccount,
    txDate,
    setTxDate,
    txRepeat,
    setTxRepeat,
    txTag,
    setTxTag,
    addingInlineType,
    setAddingInlineType,
    inlineNewLabel,
    setInlineNewLabel,
    availableBalance,
    projectedBalanceAfter,
    livePreview,
    activeNumericAmount,
    mainDisplayValue,
    formatInBase,
    triggerKeyFeedback,
    copyTextToClipboard,
    togglePinHistoryItem,
    handleDeleteHistoryItem,
    openBudgetWithAmount,
    handleDigitInput,
    handleOperator,
    handleParenthesis,
    handleSignToggle,
    handleClearAll,
    handleBackspace,
    handlePercent,
    handleEquals,
    handleApplyGst,
    handleQuickSplit,
    handleMemoryAction,
    handleScientificOp,
    handleReciprocal,
    handleProgrammerNot,
    placeCursor,
    handleInsertHistoryResult,
    handleDeleteCategory,
    handleDeleteAccount,
    stepBudgetAmount,
    handleSaveInlineCustomItem,
    handleAddTransaction,
  };
}