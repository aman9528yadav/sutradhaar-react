import { useState, useEffect, useRef, useCallback } from 'react';
import { Animated, BackHandler, Linking, Platform, Alert } from 'react-native';
import { useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../dashboard/theme/ThemeContext';
import { STORAGE_KEY, USER_ID, COMPANY_GSTIN, CODE_REGEX, UPI_REGEX, TRIAL_DURATION_MS, formatINR, formatDisplayDate, getDaysRemaining, getLiveCountdown, computeExpiryIso, formatActivationInput, maskCode } from './utils';
import { PLANS, PAYMENT_METHODS, COMPARISON_ROWS, INITIAL_HISTORY, REMINDER_OPTIONS } from './constants';

export function useMembership(onBack?: () => void) {
  const [hydrated, setHydrated] = useState(false);

  // Navigation & Theme
  const [activeTab, setActiveTab] = useState<'plans' | 'manage'>('plans');
  const { isDark: darkMode } = useTheme();

  // Core Plan State
  const [activePlanId, setActivePlanId] = useState('starter');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  // One-Time 3-Day Free Trial · Max
  const [hasClaimedMaxTrial, setHasClaimedMaxTrial] = useState(false);
  const [isTrialActive, setIsTrialActive] = useState(false);
  const [trialExpiryDate, setTrialExpiryDate] = useState<string | null>(null);
  const [trialCountdown, setTrialCountdown] = useState(() => getLiveCountdown(null));

  // Activation Code Gate
  const [usedCodes, setUsedCodes] = useState<string[]>([]);
  const [redemptionHistory, setRedemptionHistory] = useState<any[]>([]);
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [codeTargetPlanId, setCodeTargetPlanId] = useState('pro');
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState('');

  // Payments, Reminders, GST & History
  const [selectedPayment, setSelectedPayment] = useState('gpay');
  const [customUpiId, setCustomUpiId] = useState('');
  const [customUpiInput, setCustomUpiInput] = useState('');
  const [customUpiError, setCustomUpiError] = useState('');
  const [autoPayEnabled, setAutoPayEnabled] = useState(true);
  const [expiryReminder, setExpiryReminder] = useState('3d');
  const [userGstin, setUserGstin] = useState('');
  const [billingHistory, setBillingHistory] = useState(INITIAL_HISTORY);

  // Modals & Drawers
  const [trialConfirmOpen, setTrialConfirmOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [paymentSheetOpen, setPaymentSheetOpen] = useState(false);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' } | null>(null);

  // Animations
  const toastAnim = useRef(new Animated.Value(-20)).current;
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const toggleAnim = useRef(new Animated.Value(1)).current;

  // Hydrate from AsyncStorage
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved && typeof saved === 'object') {
              if (saved.activePlan) setActivePlanId(saved.activePlan);
            if (saved.billingCycle) setBillingCycle(saved.billingCycle);
            if (saved.expiryDate) setExpiresAt(saved.expiryDate);
            if (saved.hasClaimedMaxTrial) setHasClaimedMaxTrial(Boolean(saved.hasClaimedMaxTrial));
            if (saved.isTrial && saved.expiryDate) {
              setIsTrialActive(true);
              setTrialExpiryDate(saved.expiryDate);
              setTrialCountdown(getLiveCountdown(saved.expiryDate));
            }
            if (Array.isArray(saved.usedCodes)) setUsedCodes(saved.usedCodes);
            if (Array.isArray(saved.redemptionHistory)) setRedemptionHistory(saved.redemptionHistory);
            if (saved.expiryReminder) setExpiryReminder(saved.expiryReminder);
            if (saved.selectedPayment) setSelectedPayment(saved.selectedPayment);
            if (saved.customUpiId) {
              setCustomUpiId(saved.customUpiId);
              setCustomUpiInput(saved.customUpiId);
            }
            if (saved.userGstin) setUserGstin(saved.userGstin);
          }
        }
      } catch (err) {
        console.warn('Could not load AsyncStorage state:', err);
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  // Persist to AsyncStorage
  useEffect(() => {
    if (!hydrated) return;
    const payload = {
      activePlan: activePlanId,
      billingCycle,
      expiryDate: isTrialActive ? trialExpiryDate : expiresAt,
      isTrial: isTrialActive,
      hasClaimedMaxTrial,
      usedCodes,
      redemptionHistory,
      expiryReminder,
      selectedPayment,
      customUpiId,
      userGstin,
    };
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload)).catch((err) =>
      console.warn('Could not persist AsyncStorage state:', err)
    );
  }, [
    hydrated,
    activePlanId,
    billingCycle,
    expiresAt,
    trialExpiryDate,
    isTrialActive,
    hasClaimedMaxTrial,
    usedCodes,
    redemptionHistory,
    expiryReminder,
    selectedPayment,
    customUpiId,
    userGstin,
  ]);

  // Animate AutoPay switch
  useEffect(() => {
    Animated.spring(toggleAnim, {
      toValue: autoPayEnabled ? 1 : 0,
      useNativeDriver: true,
      speed: 20,
      bounciness: 6,
    }).start();
  }, [autoPayEnabled, toggleAnim]);

  // Live 1-second trial countdown
  useEffect(() => {
    if (!isTrialActive || !trialExpiryDate) return undefined;
    setTrialCountdown(getLiveCountdown(trialExpiryDate));
    const timer = setInterval(() => {
      setTrialCountdown(getLiveCountdown(trialExpiryDate));
    }, 1000);
    return () => clearInterval(timer);
  }, [isTrialActive, trialExpiryDate]);

  // Toast animation + auto-dismiss
  useEffect(() => {
    if (!toast) return undefined;
    Animated.parallel([
      Animated.timing(toastAnim, { toValue: 0, duration: 220, useNativeDriver: true }),
      Animated.timing(toastOpacity, { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start();

    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(toastAnim, { toValue: -20, duration: 200, useNativeDriver: true }),
        Animated.timing(toastOpacity, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start(() => setToast(null));
    }, 3000);

    return () => clearTimeout(timer);
  }, [toast, toastAnim, toastOpacity]);

  const showToast = (message: string, type: 'success' | 'info' = 'success') => {
    toastAnim.setValue(-20);
    toastOpacity.setValue(0);
    setToast({ message, type });
  };

  // Back hierarchy: open modal -> Plans tab -> caller (Dashboard).
  const handleBack = useCallback(() => {
    if (cancelModalOpen) { setCancelModalOpen(false); return true; }
    if (codeModalOpen) { setCodeModalOpen(false); return true; }
    if (trialConfirmOpen) { setTrialConfirmOpen(false); return true; }
    if (invoiceModalOpen) { setInvoiceModalOpen(false); return true; }
    if (paymentSheetOpen) { setPaymentSheetOpen(false); return true; }
    if (compareOpen) { setCompareOpen(false); return true; }
    if (activeTab === 'manage') { setActiveTab('plans'); return true; }
    if (onBack) { onBack(); return true; }
    return false;
  }, [cancelModalOpen, codeModalOpen, trialConfirmOpen, invoiceModalOpen, paymentSheetOpen, compareOpen, activeTab, onBack]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', handleBack);
      return () => subscription.remove();
    }, [handleBack])
  );

  // Derived helpers
  const activePlan = PLANS.find((p) => p.id === activePlanId) || PLANS[0];
  const isStarter = activePlan.id === 'starter';
  const getDisplayPrice = (plan: (typeof PLANS)[0]) =>
    billingCycle === 'annual' ? plan.annualTotal : plan.monthlyPrice;
  const activeExpiryIso = isTrialActive ? trialExpiryDate : expiresAt;
  const daysLeft = isStarter ? null : getDaysRemaining(activeExpiryIso);
  const showGraceBanner = !isStarter && !isTrialActive && daysLeft !== null && daysLeft <= 3;

  const currentPaymentObj =
    selectedPayment === 'custom_upi'
      ? { id: 'custom_upi', brand: 'UPI', label: 'Custom UPI', sub: customUpiId || 'Not set', status: 'Verified' }
      : PAYMENT_METHODS.find((m) => m.id === selectedPayment) || PAYMENT_METHODS[0];

  const openRedeemModal = (targetPlan: (typeof PLANS)[0] | null = null) => {
    const initialId = targetPlan && targetPlan.id !== 'starter' ? targetPlan.id : 'pro';
    setCodeTargetPlanId(initialId);
    setCodeInput('');
    setCodeError('');
    setCodeModalOpen(true);
  };

  const handleActivateCode = () => {
    const formatted = formatActivationInput(codeInput.trim());

    if (!CODE_REGEX.test(formatted)) {
      setCodeError('Invalid format. Use SUTRA-XXXX-XXXX issued by your admin.');
      return;
    }
    if (usedCodes.includes(formatted)) {
      setCodeError('This code has already been redeemed.');
      return;
    }

    const resolvedPlan =
      PLANS.find((p) => p.id === codeTargetPlanId && p.id !== 'starter') || PLANS[1];
    const newExpiryIso = computeExpiryIso(billingCycle);
    const todayStr = formatDisplayDate(new Date().toISOString());

    setUsedCodes((prev) => [formatted, ...prev]);
    setRedemptionHistory((prev) => [
      {
        id: `RED-${Date.now()}`,
        maskedCode: maskCode(formatted),
        planName: resolvedPlan.name,
        cycle: billingCycle === 'annual' ? 'Annual' : 'Monthly',
        redeemedDate: todayStr,
      },
      ...prev,
    ]);

    setActivePlanId(resolvedPlan.id);
    setExpiresAt(newExpiryIso);
    setIsTrialActive(false);
    setTrialExpiryDate(null);
    setIsPaused(false);
    setAutoPayEnabled(true);

    setBillingHistory((prev) => [
      {
        id: `ACT-${Math.floor(1000 + Math.random() * 9000)}`,
        date: todayStr,
        plan: `${resolvedPlan.name} (${billingCycle === 'annual' ? 'Annual' : 'Monthly'})`,
        method: `Code ${maskCode(formatted)}`,
        amount: 0,
        status: 'Activated',
      },
      ...prev,
    ]);

    setCodeModalOpen(false);
    setCodeInput('');
    setCodeError('');
    showToast(`${resolvedPlan.name} activated until ${formatDisplayDate(newExpiryIso)}!`, 'success');
  };

  const handleClaimMaxTrial = () => {
    if (hasClaimedMaxTrial || isTrialActive) {
      setTrialConfirmOpen(false);
      showToast('Trial already claimed for this account.', 'info');
      return;
    }

    const trialEndIso = computeExpiryIso('monthly', 3);
    const todayStr = formatDisplayDate(new Date().toISOString());

    setHasClaimedMaxTrial(true);
    setIsTrialActive(true);
    setTrialExpiryDate(trialEndIso);
    setActivePlanId('max');
    setExpiresAt(trialEndIso);
    setIsPaused(false);
    setAutoPayEnabled(false);
    setTrialConfirmOpen(false);

    setBillingHistory((prev) => [
      {
        id: `TRL-${Math.floor(1000 + Math.random() * 9000)}`,
        date: todayStr,
        plan: 'Sutradhaar Max (3-Day Free Trial)',
        method: 'One-Time Trial Offer',
        amount: 0,
        status: 'Free Trial',
      },
      ...prev,
    ]);

    showToast(`3-Day Max Free Trial started! Ends ${formatDisplayDate(trialEndIso)}.`, 'success');
  };

  const handleSwitchToStarter = () => {
    setActivePlanId('starter');
    setExpiresAt(null);
    setIsTrialActive(false);
    setTrialExpiryDate(null);
    setIsPaused(false);
    setAutoPayEnabled(false);
    setCancelModalOpen(false);
    showToast('Switched to Starter (Lifetime · Never expires).', 'info');
  };

  const handleTogglePause = () => {
    if (isStarter) {
      showToast('Starter is free forever — no billing to pause.', 'info');
      return;
    }
    const nextPaused = !isPaused;
    setIsPaused(nextPaused);
    setCancelModalOpen(false);
    showToast(nextPaused ? 'Plan paused for 30 days.' : 'Plan resumed!', nextPaused ? 'info' : 'success');
  };

  const handleToggleCycle = () => {
    const nextCycle = billingCycle === 'annual' ? 'monthly' : 'annual';
    setBillingCycle(nextCycle);
    if (!isStarter && !isTrialActive) {
      setExpiresAt(computeExpiryIso(nextCycle));
    }
    showToast(
      nextCycle === 'annual' ? 'Switched to Annual billing!' : 'Switched to Monthly billing.',
      'success'
    );
  };

  const handleSaveCustomUpi = () => {
    const cleaned = customUpiInput.trim().toLowerCase();
    if (!UPI_REGEX.test(cleaned)) {
      setCustomUpiError('Enter a valid UPI ID (e.g. name@okhdfcbank).');
      return;
    }
    setCustomUpiError('');
    setCustomUpiId(cleaned);
    setSelectedPayment('custom_upi');
    setPaymentSheetOpen(false);
    showToast(`Custom UPI ${cleaned} verified & saved.`, 'success');
  };

  const openInvoicePreview = (invoiceItem: any = null) => {
    const defaultTotal = isStarter
      ? 0
      : billingCycle === 'annual'
      ? activePlan.annualTotal
      : activePlan.monthlyPrice;
    const item = invoiceItem || {
      id: billingHistory[0]?.id || 'INV-2026-001',
      date: formatDisplayDate(new Date().toISOString()),
      plan: `${activePlan.name} (${isStarter ? 'Lifetime' : billingCycle === 'annual' ? 'Annual' : 'Monthly'})`,
      method: currentPaymentObj.label,
      amount: defaultTotal,
      status: isStarter ? 'Lifetime' : isTrialActive ? 'Free Trial' : 'Paid',
    };
    setSelectedInvoice(item);
    setInvoiceModalOpen(true);
  };

  const getPercent = (used: number, limit: number) => {
    if (!limit || limit <= 0) return 0;
    return Math.min(100, Math.round((used / limit) * 100));
  };

  // Price Breakdown calculations
  const formattedCodePreview = formatActivationInput(codeInput.trim());
  const isCodeFormatValid = CODE_REGEX.test(formattedCodePreview);
  const previewPlan =
    PLANS.find((p) => p.id === codeTargetPlanId && p.id !== 'starter') || PLANS[1];
  const isAnnualCycle = billingCycle === 'annual';
  const baseTotal = isAnnualCycle ? previewPlan.monthlyPrice * 12 : previewPlan.monthlyPrice;
  const discountedTotal = isAnnualCycle ? previewPlan.annualTotal : previewPlan.monthlyPrice;
  const annualSavings = Math.max(0, baseTotal - discountedTotal);
  const codeDiscount = isCodeFormatValid ? discountedTotal : 0;
  const finalPayable = Math.max(0, discountedTotal - codeDiscount);
  const periodLabel = isAnnualCycle ? '/yr' : '/mo';

  const proAnnualSave = PLANS[1].monthlyPrice * 12 - PLANS[1].annualTotal;
  const maxAnnualSave = PLANS[2].monthlyPrice * 12 - PLANS[2].annualTotal;

  const requestMessage = `Hi Sutradhaar team, I would like to request an activation code for my account.\nUser ID: ${USER_ID}\nPlan: ${previewPlan.name} (${isAnnualCycle ? 'Annual' : 'Monthly'})`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(requestMessage)}`;
  const emailUrl = `mailto:help@sutradhaar.app?subject=${encodeURIComponent(
    `Activation Code Request - ${USER_ID}`
  )}&body=${encodeURIComponent(requestMessage)}`;

  // GST Split (18% inclusive = 9% CGST + 9% SGST)
  const invoiceAmount = selectedInvoice ? Number(selectedInvoice.amount) || 0 : 0;
  const taxableValue = invoiceAmount > 0 ? Math.round((invoiceAmount / 1.18) * 100) / 100 : 0;
  const cgstAmount = invoiceAmount > 0 ? Math.round(taxableValue * 0.09 * 100) / 100 : 0;
  const sgstAmount =
    invoiceAmount > 0 ? Math.round((invoiceAmount - taxableValue - cgstAmount) * 100) / 100 : 0;

  // Theme colors
  const c = darkMode
    ? {
        bg: '#171717',
        headerBg: '#171717',
        border: '#262626',
        cardBg: '#262626',
        cardBorder: '#404040',
        cardSoftBg: '#202020',
        textMain: '#f5f5f5',
        textMuted: '#a3a3a3',
        divider: '#404040',
        inputBg: '#262626',
        inputBorder: '#404040',
        navBg: '#171717',
        sheetBg: '#171717',
        toggleTrack: '#262626',
        toggleActiveBg: '#404040',
        toggleActiveText: '#ffffff',
        featText: '#d4d4d4',
      }
    : {
        bg: '#fafaf9',
        headerBg: '#ffffff',
        border: '#e7e5e4',
        cardBg: '#ffffff',
        cardBorder: '#e7e5e4',
        cardSoftBg: '#f5f5f4',
        textMain: '#1c1917',
        textMuted: '#78716c',
        divider: '#f5f5f4',
        inputBg: '#fafaf9',
        inputBorder: '#e7e5e4',
        navBg: '#ffffff',
        sheetBg: '#ffffff',
        toggleTrack: '#e7e5e4',
        toggleActiveBg: '#ffffff',
        toggleActiveText: '#1c1917',
        featText: '#44403c',
      };

  const heroBg =
    activePlan.id === 'max'
      ? '#171717'
      : activePlan.id === 'pro'
      ? darkMode
        ? '#262626'
        : '#1c1917'
      : '#064e3b';

  const heroBorder =
    activePlan.id === 'max'
      ? 'rgba(245, 158, 11, 0.5)'
      : activePlan.id === 'pro'
      ? darkMode
        ? '#525252'
        : '#292524'
      : '#065f46';


  return {
    USER_ID,
    activeExpiryIso,
    activePlan,
    activePlanId,
    activeTab,
    annualSavings,
    autoPayEnabled,
    baseTotal,
    billingCycle,
    billingHistory,
    c,
    cancelModalOpen,
    cgstAmount,
    codeDiscount,
    codeError,
    codeInput,
    codeModalOpen,
    codeTargetPlanId,
    compareOpen,
    currentPaymentObj,
    customUpiError,
    customUpiId,
    customUpiInput,
    darkMode,
    daysLeft,
    discountedTotal,
    emailUrl,
    expiresAt,
    expiryReminder,
    finalPayable,
    formattedCodePreview,
    getDisplayPrice,
    getPercent,
    handleActivateCode,
    handleBack,
    handleClaimMaxTrial,
    handleSaveCustomUpi,
    handleSwitchToStarter,
    handleToggleCycle,
    handleTogglePause,
    hasClaimedMaxTrial,
    heroBg,
    heroBorder,
    hydrated,
    invoiceAmount,
    invoiceModalOpen,
    isAnnualCycle,
    isCodeFormatValid,
    isPaused,
    isStarter,
    isTrialActive,
    maxAnnualSave,
    openInvoicePreview,
    openRedeemModal,
    paymentSheetOpen,
    periodLabel,
    previewPlan,
    proAnnualSave,
    redemptionHistory,
    requestMessage,
    selectedInvoice,
    selectedPayment,
    setActivePlanId,
    setActiveTab,
    setAutoPayEnabled,
    setBillingCycle,
    setBillingHistory,
    setCancelModalOpen,
    setCodeError,
    setCodeInput,
    setCodeModalOpen,
    setCodeTargetPlanId,
    setCompareOpen,
    setCustomUpiError,
    setCustomUpiId,
    setCustomUpiInput,
    setExpiresAt,
    setExpiryReminder,
    setHasClaimedMaxTrial,
    setHydrated,
    setInvoiceModalOpen,
    setIsPaused,
    setIsTrialActive,
    setPaymentSheetOpen,
    setRedemptionHistory,
    setSelectedInvoice,
    setSelectedPayment,
    setToast,
    setTrialConfirmOpen,
    setTrialCountdown,
    setTrialExpiryDate,
    setUsedCodes,
    setUserGstin,
    sgstAmount,
    showGraceBanner,
    showToast,
    taxableValue,
    toast,
    toastAnim,
    toastOpacity,
    toggleAnim,
    trialConfirmOpen,
    trialCountdown,
    trialExpiryDate,
    usedCodes,
    userGstin,
    whatsappUrl,
  };
}
