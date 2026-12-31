import React, { useState, useEffect, useRef, useCallback, Component } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  StyleSheet,
  StatusBar,
  Animated,
  BackHandler,
  Linking,
  Platform,
  KeyboardAvoidingView,
  Alert,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../dashboard/theme/ThemeContext';
import {
  Check,
  Crown,
  Gem,
  ShieldCheck,
  Award,
  Sliders,
  Zap,
  Shield,
  CreditCard,
  Calendar,
  ChevronRight,
  X,
  AlertCircle,
  Clock,
  Pause,
  Play,
  Download,
  FileText,
  KeyRound,
  Gift,
  RefreshCw,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Info,
  Smartphone,
  Building2,
  HelpCircle,
  Trash2,
  Lock,
  Unlock,
  MessageCircle,
  Mail,
  Bell,
  Printer,
  History,
  AlertTriangle,
  Cloud,
} from 'lucide-react-native';

// --- ERROR BOUNDARY ---
class AppErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean; errorMessage: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('MembershipApp ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView style={styles.errorContainer}>
          <View style={styles.errorCard}>
            <View style={styles.errorIconWrap}>
              <AlertCircle size={24} color="#e11d48" />
            </View>
            <Text style={styles.errorTitle}>Something went wrong</Text>
            <Text style={styles.errorMsg}>{this.state.errorMessage}</Text>
            <TouchableOpacity
              style={styles.errorBtn}
              onPress={() => this.setState({ hasError: false, errorMessage: '' })}
            >
              <Text style={styles.errorBtnText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      );
    }
    return this.props.children;
  }
}

// --- CONSTANTS & HELPERS ---
const STORAGE_KEY = 'sutradhaar_membership_v2';
const USER_ID = 'SUT-84921';
const COMPANY_GSTIN = '29ABCDE1234F1Z5';
const CODE_REGEX = /^SUTRA-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
const UPI_REGEX = /^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{2,}$/;
const TRIAL_DURATION_MS = 3 * 24 * 60 * 60 * 1000;

const formatINR = (amount: number) => {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `₹${Math.round(amount).toLocaleString()}`;
  }
};

const formatDisplayDate = (isoString: string | null) => {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const getDaysRemaining = (isoString: string | null) => {
  if (!isoString) return 0;
  const diffMs = new Date(isoString).getTime() - Date.now();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
};

const getLiveCountdown = (isoString: string | null) => {
  if (!isoString) return { text: '0d 0h 0m 0s left', progressPct: 0, remainingMs: 0 };
  const remainingMs = Math.max(0, new Date(isoString).getTime() - Date.now());
  const days = Math.floor(remainingMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((remainingMs / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((remainingMs / (1000 * 60)) % 60);
  const seconds = Math.floor((remainingMs / 1000) % 60);
  const elapsedMs = Math.max(0, TRIAL_DURATION_MS - remainingMs);
  const progressPct = Math.min(100, Math.max(0, Math.round((elapsedMs / TRIAL_DURATION_MS) * 100)));
  return {
    text: `${days}d ${hours}h ${minutes}m ${seconds}s left`,
    progressPct,
    remainingMs,
  };
};

const computeExpiryIso = (cycle: string, daysOverride: number | null = null) => {
  const next = new Date();
  if (daysOverride !== null) {
    next.setDate(next.getDate() + daysOverride);
  } else if (cycle === 'annual') {
    next.setDate(next.getDate() + 365);
  } else {
    next.setDate(next.getDate() + 30);
  }
  return next.toISOString();
};

const formatActivationInput = (raw: string) => {
  const cleaned = String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (!cleaned) return '';

  let body = cleaned;
  if (cleaned.startsWith('SUTRA')) {
    body = cleaned.slice(5);
  }
  const part1 = body.slice(0, 4);
  const part2 = body.slice(4, 8);

  if (!part1 && !cleaned.startsWith('SUTRA')) {
    return cleaned.slice(0, 15);
  }

  let formatted = 'SUTRA';
  if (part1) formatted += `-${part1}`;
  if (part2) formatted += `-${part2}`;
  return formatted;
};

const maskCode = (code: string) => {
  const parts = String(code || '').split('-');
  if (parts.length !== 3) return code;
  return `${parts[0]}-••••-${parts[2]}`;
};

// --- PLANS & DATA ---
const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'Free on Login • Essential offline tools',
    monthlyPrice: 0,
    annualTotal: 0,
    badge: 'Free on Login',
    icon: ShieldCheck,
    pills: ['14/26 Tools', '5 AI/day', '1 Seat'],
    usage: {
      tools: { used: 14, limit: 26, unit: '' },
      ai: { used: 5, limit: 5, unit: '' },
      cloud: { used: 0, limit: 0, unit: 'GB', note: 'Local-first only' },
      seats: { used: 1, limit: 1, unit: '' },
    },
    features: [
      '14 Core Tools (Calculator, Panchang, Unit Converter, Notes, QR, Budget)',
      'Local-first Hive on-device storage (no cloud backup)',
      '5 AI Copilot queries per day',
      '1 Seat • Guest Mode fallback: Calculator Only',
      'Lifetime · Never expires',
    ],
  },
  {
    id: 'pro',
    name: 'Sutradhaar Pro',
    tagline: 'Full Khata, Vault, Mandi & AI suite',
    monthlyPrice: 59,
    annualTotal: 499,
    badge: 'Popular',
    icon: Gem,
    pills: ['25/26 Tools', '50 AI/day', '2 GB Cloud'],
    usage: {
      tools: { used: 25, limit: 26, unit: '' },
      ai: { used: 42, limit: 50, unit: '' },
      cloud: { used: 1.4, limit: 2, unit: 'GB', note: 'Auto Cloud Backup' },
      seats: { used: 1, limit: 1, unit: '' },
    },
    features: [
      '25/26 Pro Tools (Full Khata Ledger, AES-256 Password & Document Vault)',
      'Loan/EMI, Discount, Split Bill, Warranty Tracker & Mandi Bhav',
      'Astrology Kundli & Study Tracker included',
      'Auto Cloud Backup (2 GB, single device)',
      '50 AI Copilot prompts/day + GST Tax Invoice + 1 Seat',
    ],
  },
  {
    id: 'max',
    name: 'Sutradhaar Max',
    tagline: 'All tools, priority cloud & 5 family seats',
    monthlyPrice: 149,
    annualTotal: 1499,
    badge: 'Best for Families',
    icon: Crown,
    pills: ['26/26 Tools', '250 AI/day', '10 GB Cloud', '5 Seats'],
    usage: {
      tools: { used: 26, limit: 26, unit: '' },
      ai: { used: 118, limit: 250, unit: '' },
      cloud: { used: 3.8, limit: 10, unit: 'GB', note: 'Multi-device Sync' },
      seats: { used: 3, limit: 5, unit: '' },
    },
    features: [
      'All 26/26 Tools + early access to beta tools',
      'Priority Encrypted Cloud Backup (10 GB, multi-device sync)',
      '250 AI Copilot prompts/day with priority routing',
      'Up to 5 Family Seats with independent logins & shared warranty',
      'Direct Priority Support + GST Tax Invoice',
    ],
  },
];

const PAYMENT_METHODS = [
  { id: 'gpay', brand: 'GPay', label: 'Google Pay', sub: 'arjun@okaxis', status: 'AutoPay Active', icon: Smartphone },
  { id: 'phonepe', brand: 'Pe', label: 'PhonePe', sub: '98XXXXXX14@ybl', status: 'AutoPay Ready', icon: Smartphone },
  { id: 'paytm', brand: 'Paytm', label: 'Paytm UPI', sub: 'arjun.k@paytm', status: 'AutoPay Ready', icon: Smartphone },
  { id: 'card', brand: 'CARD', label: 'Visa / RuPay Card', sub: '•••• 4821', status: 'e-Mandate Active', icon: CreditCard },
  { id: 'netbanking', brand: 'NB', label: 'Net Banking', sub: 'HDFC / ICICI / SBI', status: 'Manual', icon: Building2 },
];

const COMPARISON_ROWS = [
  { label: 'Guest Mode (No Login)', starter: 'Calc Only', pro: 'Calc Only', max: 'Calc Only' },
  { label: 'Tools Unlocked', starter: '14 / 26', pro: '25 / 26', max: '26 / 26' },
  { label: 'Panchang, Notes, QR & Converters', starter: true, pro: true, max: true },
  { label: 'Khata Ledger & Budget Suite', starter: 'Budget Only', pro: 'Full Khata', max: 'Shared Sync' },
  { label: 'Password & Document Vaults', starter: false, pro: 'AES-256', max: 'Family Vault' },
  { label: 'Loan/EMI, Discount & Split Bill', starter: false, pro: true, max: true },
  { label: 'Mandi Bhav & Warranty Tracker', starter: false, pro: true, max: 'Shared' },
  { label: 'Astrology Kundli & Study Tracker', starter: false, pro: true, max: true },
  { label: 'AI Copilot Daily Quota', starter: '5 / day', pro: '50 / day', max: '250 / day' },
  { label: 'Cloud Backup & Sync', starter: 'Local-only', pro: '2 GB (1 dev)', max: '10 GB (Sync)' },
  { label: 'Sutradhaar ID Family Seats', starter: '1 Seat', pro: '1 Seat', max: '5 Seats' },
  { label: 'GST Tax Invoice', starter: false, pro: true, max: true },
  { label: 'Priority Support & Beta Builds', starter: 'Standard', pro: 'Priority', max: 'VIP + Beta' },
];

const INITIAL_HISTORY = [
  {
    id: 'INV-2026-001',
    date: '15 Dec 2026',
    plan: 'Starter (Free on Login)',
    method: 'No Charge',
    amount: 0,
    status: 'Lifetime',
  },
];

const REMINDER_OPTIONS = [
  { id: '7d', label: '7 days' },
  { id: '3d', label: '3 days' },
  { id: '1d', label: '1 day' },
  { id: 'off', label: 'Off' },
];

// --- MAIN CONTENT ---
function MembershipAppContent({ onBack }: { onBack?: () => void }) {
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

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.headerBg }]}>
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} />

      <View style={[styles.container, { backgroundColor: c.bg }]}>
        {/* HEADER */}
        <View style={[styles.header, { backgroundColor: c.headerBg, borderBottomColor: c.border }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
            {onBack && (
              <TouchableOpacity
                accessibilityLabel="Back to dashboard"
                onPress={() => handleBack()}
                hitSlop={8}
                style={[
                  styles.themeBtn,
                  {
                    backgroundColor: darkMode ? '#262626' : '#f5f5f4',
                    borderColor: darkMode ? '#404040' : '#e7e5e4',
                  },
                ]}
              >
                <ArrowLeft size={16} color={c.textMain} />
              </TouchableOpacity>
            )}
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={[styles.headerTitle, { color: c.textMain }]}>
                {activeTab === 'plans' ? 'Sutradhaar' : 'Manage Plan'}
              </Text>
              <Text numberOfLines={1} style={[styles.headerSub, { color: c.textMuted }]}>
                {activeTab === 'plans'
                  ? `ID: ${USER_ID} • Membership (INR)`
                  : 'Cloud backup, UPI AutoPay & GST'}
              </Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor:
                    isPaused || isTrialActive || activePlan.id === 'max'
                      ? '#fef3c7'
                      : activePlan.id === 'pro'
                      ? '#1c1917'
                      : '#d1fae5',
                },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor:
                      isPaused || isTrialActive || activePlan.id === 'max'
                        ? '#f59e0b'
                        : activePlan.id === 'pro'
                        ? '#34d399'
                        : '#059669',
                  },
                ]}
              />
              <Text
                style={[
                  styles.statusPillText,
                  {
                    color:
                      isPaused || isTrialActive || activePlan.id === 'max'
                        ? '#78350f'
                        : activePlan.id === 'pro'
                        ? '#ffffff'
                        : '#065f46',
                  },
                ]}
              >
                {isPaused
                  ? 'Paused'
                  : isTrialActive
                  ? 'Max Trial'
                  : activePlan.id === 'pro'
                  ? 'Pro'
                  : activePlan.id === 'max'
                  ? 'Max'
                  : 'Starter'}
              </Text>
            </View>
          </View>
        </View>

        {/* ANIMATED TOAST */}
        {toast && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.toastWrap,
              {
                opacity: toastOpacity,
                transform: [{ translateY: toastAnim }],
              },
            ]}
          >
            <View
              style={[
                styles.toastBox,
                {
                  backgroundColor: toast.type === 'success' ? '#171717' : '#ffffff',
                  borderColor: toast.type === 'success' ? '#404040' : '#e7e5e4',
                },
              ]}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 size={16} color="#34d399" />
              ) : (
                <Info size={16} color="#d97706" />
              )}
              <Text
                style={[
                  styles.toastText,
                  { color: toast.type === 'success' ? '#ffffff' : '#1c1917' },
                ]}
              >
                {toast.message}
              </Text>
            </View>
          </Animated.View>
        )}

        {/* SCROLLABLE BODY */}
        <ScrollView
          style={styles.flex1}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* ===================== TAB 1: PLANS ===================== */}
          {activeTab === 'plans' && (
            <View style={styles.sectionStack}>
              {/* Grace Period Banner */}
              {showGraceBanner && (
                <View style={styles.graceBanner}>
                  <View style={styles.graceLeft}>
                    <AlertTriangle size={16} color="#d97706" style={{ marginTop: 2 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.graceTitle}>
                        {activePlan.name} expires in {daysLeft} {daysLeft === 1 ? 'day' : 'days'}
                      </Text>
                      <Text style={styles.graceSub}>
                        Renew now to keep your cloud backup active.
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.graceBtn}
                    onPress={() => openRedeemModal(activePlan)}
                  >
                    <Text style={styles.graceBtnText}>Renew with Code</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Hero Active Plan Card */}
              <View style={[styles.heroCard, { backgroundColor: heroBg, borderColor: heroBorder }]}>
                <View style={styles.heroTop}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <View style={styles.heroEyebrowRow}>
                      <Shield size={13} color="rgba(255,255,255,0.7)" />
                      <Text style={styles.heroEyebrow}>
                        {isPaused
                          ? 'PAUSED • ON HOLD'
                          : isTrialActive
                          ? 'ACTIVE FREE TRIAL'
                          : isStarter
                          ? 'ACTIVE FREE PLAN'
                          : 'ACTIVE MEMBERSHIP'}
                      </Text>
                    </View>

                    <View style={styles.heroNameRow}>
                      <Text style={styles.heroName}>{activePlan.name}</Text>
                      {activePlan.id === 'max' && <Crown size={18} color="#fbbf24" />}
                      {activePlan.id === 'pro' && <Gem size={18} color="#d6d3d1" />}
                      {isStarter && <ShieldCheck size={18} color="#6ee7b7" />}
                      {isTrialActive && (
                        <View style={styles.trialBadgePill}>
                          <Text style={styles.trialBadgeText}>3-DAY FREE TRIAL</Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.expiryPill}>
                      {isStarter ? (
                        <>
                          <ShieldCheck size={12} color="#6ee7b7" />
                          <Text style={styles.expiryPillText}>Lifetime · Never expires</Text>
                        </>
                      ) : isTrialActive ? (
                        <>
                          <Clock size={12} color="#fcd34d" />
                          <Text style={styles.expiryPillText}>{trialCountdown.text}</Text>
                        </>
                      ) : (
                        <>
                          <Calendar size={12} color="rgba(255,255,255,0.8)" />
                          <Text style={styles.expiryPillText}>
                            Expires {formatDisplayDate(expiresAt)}
                          </Text>
                          <View style={styles.daysBadge}>
                            <Text style={styles.daysBadgeText}>
                              {daysLeft} {daysLeft === 1 ? 'day' : 'days'} left
                            </Text>
                          </View>
                        </>
                      )}
                    </View>
                  </View>

                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.heroPrice}>
                      {isStarter || isTrialActive ? '₹0' : formatINR(getDisplayPrice(activePlan))}
                      {!isStarter && !isTrialActive && (
                        <Text style={styles.heroPriceUnit}>
                          {billingCycle === 'annual' ? '/yr' : '/mo'}
                        </Text>
                      )}
                    </Text>
                    <Text style={styles.heroPriceSub}>
                      {isStarter
                        ? 'Free on Login'
                        : isTrialActive
                        ? `Ends ${formatDisplayDate(trialExpiryDate)}`
                        : billingCycle === 'annual'
                        ? 'Billed annually'
                        : 'Billed monthly'}
                    </Text>
                  </View>
                </View>

                {isTrialActive && (
                  <View style={styles.trialBarWrap}>
                    <View style={styles.trialBarLabels}>
                      <Text style={styles.trialBarLabel}>Trial window elapsed</Text>
                      <Text style={styles.trialBarLabel}>{trialCountdown.progressPct}%</Text>
                    </View>
                    <View style={styles.trialBarTrack}>
                      <View
                        style={[
                          styles.trialBarFill,
                          { width: `${trialCountdown.progressPct}%` },
                        ]}
                      />
                    </View>
                  </View>
                )}

                <View style={styles.heroActions}>
                  <TouchableOpacity
                    style={styles.heroCodeBtn}
                    onPress={() => openRedeemModal(isTrialActive ? activePlan : null)}
                  >
                    <KeyRound size={14} color="#ffffff" />
                    <Text style={styles.heroCodeBtnText}>Activate with Code</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.heroManageBtn}
                    onPress={() => setActiveTab('manage')}
                  >
                    <Text style={styles.heroManageBtnText}>Manage</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* One-Time 3-Day Free Trial Banner */}
              {!hasClaimedMaxTrial && activePlanId !== 'max' && (
                <View style={styles.trialBanner}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.trialBannerBadge}>
                      <Gift size={12} color="#0a0a0a" />
                      <Text style={styles.trialBannerBadgeText}>ONE-TIME OFFER</Text>
                    </View>
                    <Text style={styles.trialBannerTitle}>3-Day Free Trial · Max</Text>
                    <Text style={styles.trialBannerSub}>
                      10 GB cloud backup • 26/26 tools • ₹0 today
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.trialBannerBtn}
                    onPress={() => setTrialConfirmOpen(true)}
                  >
                    <Text style={styles.trialBannerBtnText}>Claim Trial</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Billing Cycle Toggle */}
              <View style={{ gap: 6 }}>
                <View style={[styles.cycleTrack, { backgroundColor: c.toggleTrack }]}>
                  <TouchableOpacity
                    style={[
                      styles.cycleBtn,
                      billingCycle === 'monthly' && { backgroundColor: c.toggleActiveBg },
                    ]}
                    onPress={() => setBillingCycle('monthly')}
                  >
                    <Text
                      style={[
                        styles.cycleBtnText,
                        { color: billingCycle === 'monthly' ? c.toggleActiveText : c.textMuted },
                      ]}
                    >
                      Monthly
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.cycleBtn,
                      styles.cycleBtnRow,
                      billingCycle === 'annual' && { backgroundColor: c.toggleActiveBg },
                    ]}
                    onPress={() => setBillingCycle('annual')}
                  >
                    <Text
                      style={[
                        styles.cycleBtnText,
                        { color: billingCycle === 'annual' ? c.toggleActiveText : c.textMuted },
                      ]}
                    >
                      Annual
                    </Text>
                    <View style={styles.offPill}>
                      <Text style={styles.offPillText}>20% OFF</Text>
                    </View>
                  </TouchableOpacity>
                </View>
                <Text style={[styles.saveNote, { color: c.textMuted }]}>
                  Save ₹{proAnnualSave}/yr on Pro · Save ₹{maxAnnualSave}/yr on Max
                </Text>
              </View>

              {/* Section Header + Compare */}
              <View style={styles.sectionHeaderRow}>
                <Text style={[styles.sectionTitle, { color: c.textMain }]}>Choose Your Plan</Text>
                <TouchableOpacity style={styles.compareLink} onPress={() => setCompareOpen(true)}>
                  <Text style={styles.compareLinkText}>Compare 12+ Features</Text>
                  <ChevronRight size={14} color="#d97706" />
                </TouchableOpacity>
              </View>

              {/* Plan Cards */}
              {PLANS.map((plan) => {
                const Icon = plan.icon;
                const price = getDisplayPrice(plan);
                const isCurrent = plan.id === activePlanId;
                const ringColor =
                  plan.id === 'max'
                    ? '#f59e0b'
                    : plan.id === 'pro'
                    ? darkMode
                      ? '#ffffff'
                      : '#1c1917'
                    : '#059669';

                return (
                  <View
                    key={plan.id}
                    style={[
                      styles.planCard,
                      {
                        backgroundColor: c.cardBg,
                        borderColor: isCurrent ? ringColor : c.cardBorder,
                        borderWidth: isCurrent ? 2 : 1,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.planBadge,
                        {
                          backgroundColor:
                            plan.id === 'starter'
                              ? '#047857'
                              : plan.id === 'pro'
                              ? '#1c1917'
                              : '#f59e0b',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.planBadgeText,
                          { color: plan.id === 'max' ? '#0a0a0a' : '#ffffff' },
                        ]}
                      >
                        {plan.badge.toUpperCase()}
                      </Text>
                    </View>

                    <View style={styles.planCardTop}>
                      <View style={styles.planIconTitle}>
                        <View
                          style={[
                            styles.planIconBox,
                            {
                              backgroundColor:
                                plan.id === 'starter'
                                  ? '#d1fae5'
                                  : plan.id === 'pro'
                                  ? darkMode
                                    ? '#404040'
                                    : '#e7e5e4'
                                  : '#fef3c7',
                            },
                          ]}
                        >
                          <Icon
                            size={20}
                            color={
                              plan.id === 'starter'
                                ? '#065f46'
                                : plan.id === 'pro'
                                ? darkMode
                                  ? '#ffffff'
                                  : '#1c1917'
                                : '#92400e'
                            }
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <View style={styles.planNameRow}>
                            <Text style={[styles.planName, { color: c.textMain }]}>
                              {plan.name}
                            </Text>
                            {isCurrent && (
                              <View style={styles.activeMiniPill}>
                                <Text style={styles.activeMiniPillText}>
                                  {isTrialActive && plan.id === 'max' ? 'Trial' : 'Active'}
                                </Text>
                              </View>
                            )}
                          </View>
                          <Text style={[styles.planTagline, { color: c.textMuted }]}>
                            {plan.tagline}
                          </Text>
                        </View>
                      </View>

                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={[styles.planPrice, { color: c.textMain }]}>
                          {plan.id === 'starter' ? '₹0' : formatINR(price)}
                          {plan.id !== 'starter' && (
                            <Text style={[styles.planPriceUnit, { color: c.textMuted }]}>
                              {billingCycle === 'annual' ? '/yr' : '/mo'}
                            </Text>
                          )}
                        </Text>
                        <Text style={styles.planPriceNote}>
                          {plan.id === 'starter'
                            ? 'Lifetime'
                            : billingCycle === 'annual'
                            ? `~${formatINR(Math.round(plan.annualTotal / 12))}/mo`
                            : 'Monthly'}
                        </Text>
                      </View>
                    </View>

                    {/* Pills */}
                    <View style={styles.pillWrap}>
                      {plan.pills.map((pill) => (
                        <View
                          key={pill}
                          style={[
                            styles.summaryPill,
                            { backgroundColor: c.cardSoftBg, borderColor: c.cardBorder },
                          ]}
                        >
                          <Text style={[styles.summaryPillText, { color: c.textMain }]}>{pill}</Text>
                        </View>
                      ))}
                    </View>

                    {/* Features */}
                    <View style={[styles.featureList, { borderTopColor: c.divider }]}>
                      {plan.features.map((feat, idx) => (
                        <View key={idx} style={styles.featureRow}>
                          <View
                            style={[
                              styles.checkCircle,
                              {
                                backgroundColor:
                                  plan.id === 'max'
                                    ? '#fef3c7'
                                    : plan.id === 'pro'
                                    ? darkMode
                                      ? '#404040'
                                      : '#e7e5e4'
                                    : '#d1fae5',
                              },
                            ]}
                          >
                            <Check
                              size={10}
                              color={
                                plan.id === 'max'
                                  ? '#92400e'
                                  : plan.id === 'pro'
                                  ? darkMode
                                    ? '#ffffff'
                                    : '#292524'
                                  : '#065f46'
                              }
                            />
                          </View>
                          <Text style={[styles.featureText, { color: c.featText }]}>{feat}</Text>
                        </View>
                      ))}
                    </View>

                    {/* Primary Action Button */}
                    <TouchableOpacity
                      disabled={isCurrent && !(isTrialActive && plan.id === 'max')}
                      onPress={() => {
                        if (plan.id === 'starter') {
                          handleSwitchToStarter();
                        } else {
                          openRedeemModal(plan);
                        }
                      }}
                      style={[
                        styles.planActionBtn,
                        {
                          backgroundColor:
                            isCurrent && !(isTrialActive && plan.id === 'max')
                              ? darkMode
                                ? '#404040'
                                : '#f5f5f4'
                              : plan.id === 'max'
                              ? '#f59e0b'
                              : plan.id === 'pro'
                              ? darkMode
                                ? '#ffffff'
                                : '#1c1917'
                              : '#047857',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.planActionBtnText,
                          {
                            color:
                              isCurrent && !(isTrialActive && plan.id === 'max')
                                ? '#a8a29e'
                                : plan.id === 'max'
                                ? '#0a0a0a'
                                : plan.id === 'pro' && darkMode
                                ? '#0a0a0a'
                                : '#ffffff',
                          },
                        ]}
                      >
                        {isCurrent && !(isTrialActive && plan.id === 'max')
                          ? 'Current Plan'
                          : isTrialActive && plan.id === 'max'
                          ? 'Activate Full Max with Code'
                          : plan.id === 'starter'
                          ? 'Switch to Free Starter'
                          : `Activate ${plan.id === 'pro' ? 'Pro' : 'Max'} with Code`}
                      </Text>
                      {!(isCurrent && !(isTrialActive && plan.id === 'max')) &&
                        plan.id !== 'starter' && (
                          <ArrowRight
                            size={14}
                            color={
                              plan.id === 'max'
                                ? '#0a0a0a'
                                : plan.id === 'pro' && darkMode
                                ? '#0a0a0a'
                                : '#ffffff'
                            }
                          />
                        )}
                    </TouchableOpacity>

                    {/* 3-Day Free Trial Button on Max Card */}
                    {plan.id === 'max' && (
                      <View style={{ marginTop: 10 }}>
                        {!hasClaimedMaxTrial ? (
                          <TouchableOpacity
                            style={[
                              styles.trialInlineBtn,
                              {
                                backgroundColor: darkMode ? 'rgba(245,158,11,0.12)' : '#fffbeb',
                                borderColor: darkMode ? 'rgba(245,158,11,0.4)' : '#fcd34d',
                              },
                            ]}
                            onPress={() => setTrialConfirmOpen(true)}
                          >
                            <Gift size={15} color={darkMode ? '#fcd34d' : '#78350f'} />
                            <Text
                              style={[
                                styles.trialInlineBtnText,
                                { color: darkMode ? '#fcd34d' : '#78350f' },
                              ]}
                            >
                              Try Free for 3 Days
                            </Text>
                          </TouchableOpacity>
                        ) : (
                          <View
                            style={[
                              styles.trialClaimedBox,
                              { backgroundColor: c.cardSoftBg, borderColor: c.cardBorder },
                            ]}
                          >
                            <CheckCircle2 size={14} color={c.textMuted} />
                            <Text style={[styles.trialClaimedText, { color: c.textMuted }]}>
                              Trial claimed
                            </Text>
                          </View>
                        )}
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}

          {/* ===================== TAB 2: MANAGE ===================== */}
          {activeTab === 'manage' && (
            <View style={styles.sectionStack}>
              {/* Active Plan Status Summary */}
              <View
                style={[
                  styles.manageSummaryCard,
                  { backgroundColor: c.cardBg, borderColor: c.cardBorder },
                ]}
              >
                <View style={styles.manageSummaryLeft}>
                  <View
                    style={[
                      styles.manageIconBox,
                      {
                        backgroundColor:
                          activePlan.id === 'max'
                            ? '#fef3c7'
                            : activePlan.id === 'pro'
                            ? darkMode
                              ? '#404040'
                              : '#e7e5e4'
                            : '#d1fae5',
                      },
                    ]}
                  >
                    {activePlan.id === 'max' ? (
                      <Crown size={20} color="#92400e" />
                    ) : activePlan.id === 'pro' ? (
                      <Gem size={20} color={darkMode ? '#ffffff' : '#1c1917'} />
                    ) : (
                      <ShieldCheck size={20} color="#065f46" />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.planNameRow}>
                      <Text style={[styles.manageSummaryTitle, { color: c.textMain }]}>
                        {activePlan.name}
                      </Text>
                      {isTrialActive && (
                        <View style={styles.trialMiniTag}>
                          <Text style={styles.trialMiniTagText}>TRIAL</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.manageSummarySub, { color: c.textMuted }]}>
                      {isStarter
                        ? 'Lifetime · Never expires'
                        : isTrialActive
                        ? trialCountdown.text
                        : `Expires ${formatDisplayDate(expiresAt)} (${daysLeft}d left)`}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.redeemSmallBtn}
                  onPress={() => openRedeemModal(null)}
                >
                  <Text style={styles.redeemSmallBtnText}>Redeem</Text>
                </TouchableOpacity>
              </View>

              {/* Usage Meters */}
              <View
                style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}
              >
                <View style={styles.cardHeaderRow}>
                  <View style={styles.iconTitleRow}>
                    <Zap size={16} color="#f59e0b" />
                    <Text style={[styles.cardTitle, { color: c.textMain }]}>Usage Meters</Text>
                  </View>
                  <View style={[styles.planTagChip, { backgroundColor: c.cardSoftBg }]}>
                    <Text style={[styles.planTagChipText, { color: c.textMuted }]}>
                      {activePlan.name}
                    </Text>
                  </View>
                </View>

                {[
                  { label: 'Tools Unlocked', ...activePlan.usage.tools, isCloud: false },
                  { label: 'AI Copilot Daily Quota', ...activePlan.usage.ai, isCloud: false },
                  { label: 'Cloud Backup Storage', ...activePlan.usage.cloud, isCloud: true },
                  { label: 'Family Seats', ...activePlan.usage.seats, isCloud: false },
                ].map((metric) => {
                  const isLocalOnly = metric.isCloud && metric.limit === 0;
                  const pct = isLocalOnly ? 0 : getPercent(metric.used, metric.limit);
                  const barColor =
                    pct >= 95 ? '#f43f5e' : pct >= 80 ? '#f59e0b' : '#4f46e5';
                  const showUpgradeChip =
                    (isLocalOnly || pct >= 80) && activePlan.id !== 'max';

                  return (
                    <View key={metric.label} style={{ gap: 6 }}>
                      <View style={styles.meterLabelRow}>
                        <View style={styles.meterLeft}>
                          {metric.isCloud && <Cloud size={14} color="#6366f1" />}
                          <Text
                            numberOfLines={1}
                            style={[styles.meterLabel, { color: c.textMain }]}
                          >
                            {metric.label}
                          </Text>
                          {showUpgradeChip && (
                            <TouchableOpacity
                              onPress={() => openRedeemModal(PLANS[2])}
                              style={[
                                styles.upgradeChip,
                                { backgroundColor: pct >= 95 ? '#ffe4e6' : '#fef3c7' },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.upgradeChipText,
                                  { color: pct >= 95 ? '#be123c' : '#92400e' },
                                ]}
                              >
                                UPGRADE TO MAX
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>
                        <Text style={[styles.meterValue, { color: c.textMuted }]}>
                          {isLocalOnly ? (
                            'Local-only'
                          ) : (
                            <>
                              <Text style={{ fontWeight: '700', color: c.textMain }}>
                                {metric.used}
                                {metric.unit ? ` ${metric.unit}` : ''}
                              </Text>{' '}
                              / {metric.limit}
                              {metric.unit ? ` ${metric.unit}` : ''}
                            </>
                          )}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.meterTrack,
                          { backgroundColor: darkMode ? '#404040' : '#e7e5e4' },
                        ]}
                      >
                        <View
                          style={[
                            styles.meterFill,
                            {
                              width: `${isLocalOnly ? 0 : pct}%`,
                              backgroundColor: isLocalOnly ? '#a8a29e' : barColor,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>

              {/* Expiry Reminders */}
              <View
                style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}
              >
                <View style={styles.iconTitleRow}>
                  <Bell size={16} color="#f59e0b" />
                  <View>
                    <Text style={[styles.cardTitle, { color: c.textMain, fontSize: 12 }]}>
                      Expiry Reminders
                    </Text>
                    <Text style={[styles.cardSub, { color: c.textMuted }]}>
                      WhatsApp & Email alert before expiry
                    </Text>
                  </View>
                </View>
                <View style={styles.reminderGrid}>
                  {REMINDER_OPTIONS.map((opt) => {
                    const selected = expiryReminder === opt.id;
                    return (
                      <TouchableOpacity
                        key={opt.id}
                        onPress={() => {
                          setExpiryReminder(opt.id);
                          showToast(
                            opt.id === 'off'
                              ? 'Expiry reminders turned off.'
                              : `Reminder set to ${opt.label} before expiry.`,
                            'info'
                          );
                        }}
                        style={[
                          styles.reminderBtn,
                          {
                            backgroundColor: selected ? '#171717' : c.cardSoftBg,
                            borderColor: selected ? '#171717' : c.cardBorder,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.reminderBtnText,
                            { color: selected ? '#ffffff' : c.textMuted },
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Quick Actions 2x2 Grid */}
              <View style={styles.quickGrid}>
                <TouchableOpacity
                  onPress={handleTogglePause}
                  style={[
                    styles.quickCard,
                    {
                      backgroundColor: isPaused ? '#fffbeb' : c.cardBg,
                      borderColor: isPaused ? '#fbbf24' : c.cardBorder,
                    },
                  ]}
                >
                  <View style={[styles.quickIconBox, { backgroundColor: '#fef3c7' }]}>
                    {isPaused ? (
                      <Play size={16} color="#92400e" />
                    ) : (
                      <Pause size={16} color="#92400e" />
                    )}
                  </View>
                  <Text
                    style={[
                      styles.quickTitle,
                      { color: isPaused ? '#171717' : c.textMain },
                    ]}
                  >
                    {isPaused ? 'Resume Plan' : 'Pause Plan'}
                  </Text>
                  <Text
                    style={[
                      styles.quickSub,
                      { color: isPaused ? '#525252' : c.textMuted },
                    ]}
                  >
                    {isPaused ? 'Restore full access' : 'Hold for 30 days'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleToggleCycle}
                  style={[
                    styles.quickCard,
                    { backgroundColor: c.cardBg, borderColor: c.cardBorder },
                  ]}
                >
                  <View style={[styles.quickIconBox, { backgroundColor: '#d1fae5' }]}>
                    <RefreshCw size={16} color="#065f46" />
                  </View>
                  <Text style={[styles.quickTitle, { color: c.textMain }]}>Switch Cycle</Text>
                  <Text style={[styles.quickSub, { color: c.textMuted }]}>
                    {billingCycle === 'annual' ? 'Annual → Monthly' : 'Monthly → Annual'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setPaymentSheetOpen(true)}
                  style={[
                    styles.quickCard,
                    { backgroundColor: c.cardBg, borderColor: c.cardBorder },
                  ]}
                >
                  <View
                    style={[
                      styles.quickIconBox,
                      { backgroundColor: darkMode ? '#404040' : '#e7e5e4' },
                    ]}
                  >
                    <Smartphone size={16} color={darkMode ? '#ffffff' : '#1c1917'} />
                  </View>
                  <Text style={[styles.quickTitle, { color: c.textMain }]}>Update UPI / Card</Text>
                  <Text numberOfLines={1} style={[styles.quickSub, { color: c.textMuted }]}>
                    {currentPaymentObj.label}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => openInvoicePreview(null)}
                  style={[
                    styles.quickCard,
                    { backgroundColor: c.cardBg, borderColor: c.cardBorder },
                  ]}
                >
                  <View style={[styles.quickIconBox, { backgroundColor: '#e0f2fe' }]}>
                    <Download size={16} color="#075985" />
                  </View>
                  <Text style={[styles.quickTitle, { color: c.textMain }]}>Download GST</Text>
                  <Text style={[styles.quickSub, { color: c.textMuted }]}>
                    Preview invoice PDF
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Payment Method & AutoPay */}
              <View
                style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}
              >
                <View style={styles.paymentRow}>
                  <View style={styles.paymentLeft}>
                    <View style={styles.brandBox}>
                      <Text style={styles.brandBoxText}>{currentPaymentObj.brand}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.quickTitle, { color: c.textMain }]}>
                        {currentPaymentObj.label}
                      </Text>
                      <Text numberOfLines={1} style={[styles.quickSub, { color: c.textMuted }]}>
                        {currentPaymentObj.sub} •{' '}
                        <Text style={{ color: '#059669', fontWeight: '600' }}>
                          {currentPaymentObj.status}
                        </Text>
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity onPress={() => setPaymentSheetOpen(true)}>
                    <Text style={styles.changeLink}>Change</Text>
                  </TouchableOpacity>
                </View>

                <View style={[styles.autopayRow, { borderTopColor: c.divider }]}>
                  <View style={styles.iconTitleRow}>
                    {autoPayEnabled ? (
                      <Lock size={14} color="#059669" />
                    ) : (
                      <Unlock size={14} color={c.textMuted} />
                    )}
                    <View>
                      <Text style={[styles.quickTitle, { color: c.textMain }]}>
                        AutoPay Mandate
                      </Text>
                      <Text style={[styles.quickSub, { color: c.textMuted }]}>
                        {autoPayEnabled ? 'Active for seamless renewals' : 'Off • Manual renewal'}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => {
                      const next = !autoPayEnabled;
                      setAutoPayEnabled(next);
                      showToast(next ? 'AutoPay enabled.' : 'AutoPay turned off.', 'info');
                    }}
                    style={[
                      styles.switchTrack,
                      {
                        backgroundColor: autoPayEnabled
                          ? '#059669'
                          : darkMode
                          ? '#525252'
                          : '#d6d3d1',
                      },
                    ]}
                  >
                    <Animated.View
                      style={[
                        styles.switchThumb,
                        {
                          transform: [
                            {
                              translateX: toggleAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0, 20],
                              }),
                            },
                          ],
                        },
                      ]}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Redemption History */}
              <View style={{ gap: 8 }}>
                <View style={styles.listHeader}>
                  <View style={styles.iconTitleRow}>
                    <History size={14} color="#f59e0b" />
                    <Text style={[styles.listHeaderText, { color: c.textMuted }]}>
                      REDEMPTION HISTORY
                    </Text>
                  </View>
                  <Text style={[styles.listCount, { color: c.textMuted }]}>
                    {redemptionHistory.length} redeemed
                  </Text>
                </View>
                {redemptionHistory.length === 0 ? (
                  <View
                    style={[
                      styles.emptyBox,
                      { backgroundColor: c.cardSoftBg, borderColor: c.cardBorder },
                    ]}
                  >
                    <Text style={[styles.emptyBoxText, { color: c.textMuted }]}>
                      No activation codes redeemed yet.
                    </Text>
                  </View>
                ) : (
                  redemptionHistory.map((entry) => (
                    <View
                      key={entry.id}
                      style={[
                        styles.historyRow,
                        { backgroundColor: c.cardBg, borderColor: c.cardBorder },
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.monoCode, { color: c.textMain }]}>
                          {entry.maskedCode}
                        </Text>
                        <Text style={[styles.quickSub, { color: c.textMuted }]}>
                          {entry.planName} ({entry.cycle})
                        </Text>
                      </View>
                      <Text style={styles.emeraldDate}>{entry.redeemedDate}</Text>
                    </View>
                  ))
                )}
              </View>

              {/* Billing History */}
              <View style={{ gap: 8 }}>
                <View style={styles.listHeader}>
                  <View style={styles.iconTitleRow}>
                    <FileText size={14} color="#f59e0b" />
                    <Text style={[styles.listHeaderText, { color: c.textMuted }]}>
                      BILLING HISTORY
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setCompareOpen(true)}>
                    <Text style={styles.changeLink}>Compare Plans</Text>
                  </TouchableOpacity>
                </View>

                {billingHistory.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => openInvoicePreview(item)}
                    style={[
                      styles.historyRow,
                      { backgroundColor: c.cardBg, borderColor: c.cardBorder },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={[styles.quickTitle, { color: c.textMain }]}>
                        {item.plan}
                      </Text>
                      <Text numberOfLines={1} style={[styles.quickSub, { color: c.textMuted }]}>
                        {item.date} • {item.method}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[styles.historyAmount, { color: c.textMain }]}>
                        {item.amount === 0 ? '₹0' : formatINR(item.amount)}
                      </Text>
                      <Text style={styles.emeraldDate}>{item.status}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Support & Cancel */}
              <View style={{ gap: 10 }}>
                <TouchableOpacity
                  onPress={() =>
                    showToast('Support team is available 24/7 via help@sutradhaar.app.', 'info')
                  }
                  style={[
                    styles.supportBtn,
                    { backgroundColor: c.cardBg, borderColor: c.cardBorder },
                  ]}
                >
                  <HelpCircle size={16} color={c.textMuted} />
                  <Text style={[styles.supportBtnText, { color: c.textMain }]}>
                    Need Help with Billing?
                  </Text>
                </TouchableOpacity>

                {!isStarter && (
                  <TouchableOpacity
                    onPress={() => setCancelModalOpen(true)}
                    style={styles.cancelBtn}
                  >
                    <Trash2 size={16} color="#be123c" />
                    <Text style={styles.cancelBtnText}>Cancel or Switch Plan</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
        </ScrollView>

        {/* 2-TAB BOTTOM NAVIGATION BAR */}
        <View style={[styles.bottomNav, { backgroundColor: c.navBg, borderTopColor: c.border }]}>
          <TouchableOpacity
            onPress={() => setActiveTab('plans')}
            style={[
              styles.navTab,
              activeTab === 'plans' && {
                backgroundColor: darkMode ? '#262626' : '#e7e5e4',
              },
            ]}
          >
            <Award
              size={20}
              color={
                activeTab === 'plans' ? (darkMode ? '#fbbf24' : '#1c1917') : c.textMuted
              }
            />
            <Text
              style={[
                styles.navTabText,
                {
                  color:
                    activeTab === 'plans' ? (darkMode ? '#fbbf24' : '#1c1917') : c.textMuted,
                },
              ]}
            >
              Plans
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('manage')}
            style={[
              styles.navTab,
              activeTab === 'manage' && {
                backgroundColor: darkMode ? '#262626' : '#e7e5e4',
              },
            ]}
          >
            <Sliders
              size={20}
              color={
                activeTab === 'manage' ? (darkMode ? '#fbbf24' : '#1c1917') : c.textMuted
              }
            />
            <Text
              style={[
                styles.navTabText,
                {
                  color:
                    activeTab === 'manage' ? (darkMode ? '#fbbf24' : '#1c1917') : c.textMuted,
                },
              ]}
            >
              Manage
            </Text>
          </TouchableOpacity>
        </View>

        {/* --- MODAL: CONFIRM 3-DAY FREE TRIAL --- */}
        <Modal
          visible={trialConfirmOpen}
          transparent
          animationType="slide"
          onRequestClose={() => setTrialConfirmOpen(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.sheet, { backgroundColor: c.sheetBg }]}>
              <View style={styles.sheetHandle} />
              <View style={styles.sheetHeader}>
                <View style={{ flex: 1 }}>
                  <View style={styles.offerPill}>
                    <Gift size={12} color="#78350f" />
                    <Text style={styles.offerPillText}>ONE-TIME OFFER</Text>
                  </View>
                  <Text style={[styles.sheetTitle, { color: c.textMain }]}>
                    Start 3-Day Free Trial of Max?
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={() => setTrialConfirmOpen(false)}
                >
                  <X size={16} color="#44403c" />
                </TouchableOpacity>
              </View>

              <View style={styles.trialInfoBox}>
                <View style={styles.trialInfoRow}>
                  <CheckCircle2 size={16} color="#059669" />
                  <Text style={styles.trialInfoText}>
                    All 26/26 tools, 10 GB encrypted cloud backup & 5 family seats for 3 days.
                  </Text>
                </View>
                <View style={styles.trialInfoRow}>
                  <CheckCircle2 size={16} color="#059669" />
                  <Text style={styles.trialInfoText}>₹0 charged today.</Text>
                </View>
                <View style={styles.trialInfoRow}>
                  <Clock size={16} color="#d97706" />
                  <Text style={styles.trialInfoText}>
                    Expires on{' '}
                    <Text style={{ fontWeight: '700' }}>
                      {formatDisplayDate(computeExpiryIso('monthly', 3))}
                    </Text>{' '}
                    and automatically reverts to Free Starter Lifetime unless activated with a{' '}
                    <Text style={{ fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontWeight: '700' }}>
                      SUTRA-XXXX-XXXX
                    </Text>{' '}
                    code.
                  </Text>
                </View>
              </View>

              <View style={styles.sheetBtnRow}>
                <TouchableOpacity
                  style={styles.secondaryBtn}
                  onPress={() => setTrialConfirmOpen(false)}
                >
                  <Text style={styles.secondaryBtnText}>Not Now</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.amberPrimaryBtn} onPress={handleClaimMaxTrial}>
                  <Text style={styles.amberPrimaryBtnText}>Start 3-Day Free Trial</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* --- MODAL: REDEEM ACTIVATION CODE --- */}
        <Modal
          visible={codeModalOpen}
          transparent
          animationType="slide"
          onRequestClose={() => setCodeModalOpen(false)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.modalOverlay}
          >
            <View style={[styles.sheet, { backgroundColor: c.sheetBg, maxHeight: '90%' }]}>
              <View style={styles.sheetHandle} />
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.sheetHeader}>
                  <View>
                    <Text style={styles.sheetEyebrow}>ACTIVATION CODE GATE</Text>
                    <Text style={[styles.sheetTitle, { color: c.textMain }]}>
                      Activate {previewPlan.name}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.closeBtn}
                    onPress={() => setCodeModalOpen(false)}
                  >
                    <X size={16} color="#44403c" />
                  </TouchableOpacity>
                </View>

                {/* Manual Plan Selection */}
                <Text style={[styles.inputLabel, { color: c.textMuted }]}>
                  Select plan to activate
                </Text>
                <View style={styles.planSelectGrid}>
                  {PLANS.filter((p) => p.id !== 'starter').map((p) => {
                    const selected = codeTargetPlanId === p.id;
                    return (
                      <TouchableOpacity
                        key={p.id}
                        onPress={() => setCodeTargetPlanId(p.id)}
                        style={[
                          styles.planSelectCard,
                          {
                            backgroundColor: selected
                              ? 'rgba(245, 158, 11, 0.12)'
                              : c.cardSoftBg,
                            borderColor: selected ? '#f59e0b' : c.cardBorder,
                          },
                        ]}
                      >
                        <Text style={[styles.planSelectName, { color: c.textMain }]}>
                          {p.id === 'pro' ? 'Pro' : 'Max'}
                        </Text>
                        <Text style={[styles.planSelectPrice, { color: c.textMuted }]}>
                          {formatINR(isAnnualCycle ? p.annualTotal : p.monthlyPrice)}
                          {isAnnualCycle ? '/yr' : '/mo'}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Price Breakdown */}
                <View
                  style={[
                    styles.breakdownCard,
                    { backgroundColor: c.cardSoftBg, borderColor: c.cardBorder },
                  ]}
                >
                  <View style={styles.breakdownRow}>
                    <Text style={[styles.breakdownTitle, { color: c.textMain }]}>
                      Price Breakdown · {previewPlan.id === 'pro' ? 'Pro' : 'Max'} (
                      {isAnnualCycle ? 'Annual' : 'Monthly'})
                    </Text>
                    <Text style={[styles.quickSub, { color: c.textMuted }]}>incl. GST</Text>
                  </View>

                  <View style={styles.breakdownRow}>
                    <Text style={[styles.breakdownText, { color: c.textMuted }]}>
                      Original Price
                    </Text>
                    <Text
                      style={[
                        styles.breakdownText,
                        {
                          color: annualSavings > 0 || codeDiscount > 0 ? c.textMuted : c.textMain,
                          textDecorationLine:
                            annualSavings > 0 || codeDiscount > 0 ? 'line-through' : 'none',
                        },
                      ]}
                    >
                      {formatINR(baseTotal)}
                      {periodLabel}
                    </Text>
                  </View>

                  {annualSavings > 0 && (
                    <View style={styles.breakdownRow}>
                      <Text style={styles.greenBold}>Annual Savings</Text>
                      <Text style={styles.greenBold}>-{formatINR(annualSavings)}</Text>
                    </View>
                  )}

                  <View style={styles.breakdownRow}>
                    <Text style={styles.greenBold}>
                      Activation Code Discount{' '}
                      {!isCodeFormatValid && (
                        <Text style={{ color: c.textMuted, fontWeight: '400' }}>
                          (enter code)
                        </Text>
                      )}
                    </Text>
                    <Text style={styles.greenBold}>
                      {isCodeFormatValid ? `-${formatINR(codeDiscount)}` : '₹0'}
                    </Text>
                  </View>

                  <View style={[styles.breakdownTotalRow, { borderTopColor: c.divider }]}>
                    <View>
                      <Text style={[styles.breakdownTotalLabel, { color: c.textMain }]}>
                        Final Price
                      </Text>
                      <Text style={[styles.quickSub, { color: c.textMuted }]}>
                        {finalPayable === 0
                          ? 'Fully covered by admin code · incl. GST'
                          : `Billed ${isAnnualCycle ? 'annually' : 'monthly'} · incl. GST`}
                      </Text>
                    </View>
                    <Text style={[styles.breakdownTotalVal, { color: c.textMain }]}>
                      {formatINR(finalPayable)}
                      {finalPayable > 0 && (
                        <Text style={{ fontSize: 11, fontWeight: '500', color: c.textMuted }}>
                          {periodLabel}
                        </Text>
                      )}
                    </Text>
                  </View>
                </View>

                {/* Code Input */}
                <Text style={[styles.inputLabel, { color: c.textMuted }]}>
                  Enter the code issued by your admin
                </Text>
                <TextInput
                  value={codeInput}
                  onChangeText={(txt) => {
                    setCodeInput(formatActivationInput(txt));
                    setCodeError('');
                  }}
                  placeholder="SUTRA-XXXX-XXXX"
                  placeholderTextColor={darkMode ? '#737373' : '#a8a29e'}
                  autoCapitalize="characters"
                  maxLength={15}
                  style={[
                    styles.codeInput,
                    {
                      backgroundColor: codeError ? '#fff1f2' : c.inputBg,
                      borderColor: codeError ? '#fb7185' : c.inputBorder,
                      color: codeError ? '#be123c' : c.textMain,
                    },
                  ]}
                />
                {!!codeError && (
                  <View style={styles.errorRow}>
                    <AlertCircle size={14} color="#e11d48" />
                    <Text style={styles.errorInlineText}>{codeError}</Text>
                  </View>
                )}

                {/* Request Code */}
                <Text style={[styles.requestLabel, { color: c.textMuted }]}>
                  Need a code? Request one for {USER_ID}:
                </Text>
                <View style={styles.requestGrid}>
                  <TouchableOpacity
                    style={styles.waBtn}
                    onPress={() => Linking.openURL(whatsappUrl)}
                  >
                    <MessageCircle size={14} color="#065f46" />
                    <Text style={styles.waBtnText}>WhatsApp</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.emailBtn,
                      { backgroundColor: c.cardSoftBg, borderColor: c.cardBorder },
                    ]}
                    onPress={() => Linking.openURL(emailUrl)}
                  >
                    <Mail size={14} color={c.textMain} />
                    <Text style={[styles.emailBtnText, { color: c.textMain }]}>Email</Text>
                  </TouchableOpacity>
                </View>

                <View style={[styles.sheetBtnRow, { marginTop: 16 }]}>
                  <TouchableOpacity
                    style={styles.secondaryBtn}
                    onPress={() => setCodeModalOpen(false)}
                  >
                    <Text style={styles.secondaryBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.amberPrimaryBtn} onPress={handleActivateCode}>
                    <Text style={styles.amberPrimaryBtnText}>Verify & Activate</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* --- MODAL: GST INVOICE PREVIEW --- */}
        <Modal
          visible={invoiceModalOpen && !!selectedInvoice}
          transparent
          animationType="slide"
          onRequestClose={() => setInvoiceModalOpen(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.sheet, { backgroundColor: c.sheetBg }]}>
              <View style={styles.sheetHandle} />
              <View style={styles.sheetHeader}>
                <View>
                  <Text style={styles.sheetEyebrow}>TAX INVOICE PREVIEW</Text>
                  <Text style={[styles.sheetTitle, { color: c.textMain }]}>
                    Sutradhaar Technologies
                  </Text>
                  <Text style={[styles.quickSub, { color: c.textMuted }]}>
                    GSTIN: {COMPANY_GSTIN}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={() => setInvoiceModalOpen(false)}
                >
                  <X size={16} color="#44403c" />
                </TouchableOpacity>
              </View>

              <Text style={[styles.inputLabel, { color: c.textMuted }]}>
                YOUR GSTIN (OPTIONAL)
              </Text>
              <TextInput
                value={userGstin}
                onChangeText={(txt) => setUserGstin(txt.toUpperCase().slice(0, 15))}
                placeholder="e.g. 09AABCU9603R1ZM"
                placeholderTextColor={darkMode ? '#737373' : '#a8a29e'}
                autoCapitalize="characters"
                style={[
                  styles.gstInput,
                  { backgroundColor: c.inputBg, borderColor: c.inputBorder, color: c.textMain },
                ]}
              />

              {selectedInvoice && (
                <View
                  style={[
                    styles.breakdownCard,
                    { backgroundColor: c.cardSoftBg, borderColor: c.cardBorder, marginTop: 12 },
                  ]}
                >
                  <View style={styles.breakdownRow}>
                    <Text style={[styles.breakdownText, { color: c.textMuted }]}>Invoice No.</Text>
                    <Text style={[styles.monoCode, { color: c.textMain }]}>
                      {selectedInvoice.id}
                    </Text>
                  </View>
                  <View style={styles.breakdownRow}>
                    <Text style={[styles.breakdownText, { color: c.textMuted }]}>Date</Text>
                    <Text style={[styles.breakdownText, { color: c.textMain, fontWeight: '600' }]}>
                      {selectedInvoice.date}
                    </Text>
                  </View>
                  <View style={styles.breakdownRow}>
                    <Text style={[styles.breakdownText, { color: c.textMuted }]}>Plan</Text>
                    <Text style={[styles.breakdownText, { color: c.textMain, fontWeight: '600' }]}>
                      {selectedInvoice.plan}
                    </Text>
                  </View>
                  <View style={[styles.gstSplit, { borderTopColor: c.divider }]}>
                    <View style={styles.breakdownRow}>
                      <Text style={[styles.breakdownText, { color: c.textMuted }]}>
                        Taxable Value
                      </Text>
                      <Text style={[styles.breakdownText, { color: c.textMain }]}>
                        ₹{taxableValue.toFixed(2)}
                      </Text>
                    </View>
                    <View style={styles.breakdownRow}>
                      <Text style={[styles.breakdownText, { color: c.textMuted }]}>CGST (9%)</Text>
                      <Text style={[styles.breakdownText, { color: c.textMain }]}>
                        ₹{cgstAmount.toFixed(2)}
                      </Text>
                    </View>
                    <View style={styles.breakdownRow}>
                      <Text style={[styles.breakdownText, { color: c.textMuted }]}>SGST (9%)</Text>
                      <Text style={[styles.breakdownText, { color: c.textMain }]}>
                        ₹{sgstAmount.toFixed(2)}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.breakdownTotalRow, { borderTopColor: c.divider }]}>
                    <Text style={[styles.breakdownTotalLabel, { color: c.textMain }]}>
                      Total (incl. GST)
                    </Text>
                    <Text style={[styles.breakdownTotalVal, { color: c.textMain }]}>
                      {formatINR(invoiceAmount)}
                    </Text>
                  </View>
                </View>
              )}

              <TouchableOpacity
                style={[styles.darkFullBtn, { marginTop: 14 }]}
                onPress={() => {
                  Alert.alert(
                    'Tax Invoice Ready',
                    `Invoice ${selectedInvoice?.id} can be exported with expo-print or react-native-print.`
                  );
                  showToast(
                    `Invoice ${selectedInvoice?.id} ready to print / save as PDF.`,
                    'success'
                  );
                }}
              >
                <Printer size={16} color="#ffffff" />
                <Text style={styles.darkFullBtnText}>Print / Save PDF</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* --- MODAL: 12-FEATURE COMPARISON --- */}
        <Modal
          visible={compareOpen}
          transparent
          animationType="slide"
          onRequestClose={() => setCompareOpen(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.sheet, { backgroundColor: c.sheetBg, maxHeight: '84%' }]}>
              <View style={styles.sheetHandle} />
              <View style={styles.sheetHeader}>
                <View>
                  <Text style={[styles.sheetTitle, { color: c.textMain }]}>
                    Compare All 3 Plans
                  </Text>
                  <Text style={[styles.quickSub, { color: c.textMuted }]}>
                    Starter vs Pro vs Max (12+ features)
                  </Text>
                </View>
                <TouchableOpacity style={styles.closeBtn} onPress={() => setCompareOpen(false)}>
                  <X size={16} color="#44403c" />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={[styles.tableWrap, { borderColor: darkMode ? '#404040' : '#e7e5e4' }]}
              >
                <View
                  style={[
                    styles.tableHeader,
                    {
                      backgroundColor: darkMode ? '#262626' : '#f5f5f4',
                      borderBottomColor: darkMode ? '#404040' : '#e7e5e4',
                    },
                  ]}
                >
                  <Text style={[styles.tableColFeat, styles.tableHeadText, { color: c.textMuted }]}>
                    Feature
                  </Text>
                  <Text style={[styles.tableColVal, styles.tableHeadText, { color: '#059669' }]}>
                    Starter
                  </Text>
                  <Text style={[styles.tableColVal, styles.tableHeadText, { color: c.textMain }]}>
                    Pro
                  </Text>
                  <Text style={[styles.tableColVal, styles.tableHeadText, { color: '#d97706' }]}>
                    Max
                  </Text>
                </View>

                {COMPARISON_ROWS.map((row) => (
                  <View
                    key={row.label}
                    style={[
                      styles.tableRow,
                      { borderBottomColor: darkMode ? '#262626' : '#f5f5f4' },
                    ]}
                  >
                    <Text style={[styles.tableColFeat, styles.tableFeatText, { color: c.textMain }]}>
                      {row.label}
                    </Text>
                    {(['starter', 'pro', 'max'] as const).map((key) => {
                      const val = row[key];
                      return (
                        <View key={key} style={styles.tableColValCenter}>
                          {typeof val === 'boolean' ? (
                            val ? (
                              <Check size={14} color="#059669" />
                            ) : (
                              <Text style={{ color: c.textMuted, opacity: 0.4 }}>—</Text>
                            )
                          ) : (
                            <Text style={[styles.tableValText, { color: c.textMuted }]}>
                              {val}
                            </Text>
                          )}
                        </View>
                      );
                    })}
                  </View>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* --- MODAL: PAYMENT METHODS --- */}
        <Modal
          visible={paymentSheetOpen}
          transparent
          animationType="slide"
          onRequestClose={() => setPaymentSheetOpen(false)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.modalOverlay}
          >
            <View style={[styles.sheet, { backgroundColor: c.sheetBg, maxHeight: '85%' }]}>
              <View style={styles.sheetHandle} />
              <View style={styles.sheetHeader}>
                <View>
                  <Text style={[styles.sheetTitle, { color: c.textMain }]}>Payment Methods</Text>
                  <Text style={[styles.quickSub, { color: c.textMuted }]}>
                    UPI, Cards & Net Banking
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={() => setPaymentSheetOpen(false)}
                >
                  <X size={16} color="#44403c" />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={{ gap: 10 }}>
                  {PAYMENT_METHODS.map((pm) => {
                    const isSelected = selectedPayment === pm.id;
                    return (
                      <TouchableOpacity
                        key={pm.id}
                        onPress={() => {
                          setSelectedPayment(pm.id);
                          setPaymentSheetOpen(false);
                          showToast(`Payment method updated to ${pm.label}.`, 'success');
                        }}
                        style={[
                          styles.pmRow,
                          {
                            backgroundColor: isSelected
                              ? 'rgba(245, 158, 11, 0.12)'
                              : c.cardSoftBg,
                            borderColor: isSelected ? '#f59e0b' : c.cardBorder,
                          },
                        ]}
                      >
                        <View style={styles.paymentLeft}>
                          <View style={styles.brandBox}>
                            <Text style={styles.brandBoxText}>{pm.brand}</Text>
                          </View>
                          <View>
                            <Text style={[styles.quickTitle, { color: c.textMain }]}>
                              {pm.label}
                            </Text>
                            <Text style={[styles.quickSub, { color: c.textMuted }]}>
                              {pm.sub} •{' '}
                              <Text style={{ color: '#059669', fontWeight: '600' }}>
                                {pm.status}
                              </Text>
                            </Text>
                          </View>
                        </View>
                        {isSelected ? (
                          <CheckCircle2 size={16} color="#f59e0b" />
                        ) : (
                          <ChevronRight size={16} color={c.textMuted} />
                        )}
                      </TouchableOpacity>
                    );
                  })}

                  <View
                    style={[
                      styles.customUpiBox,
                      { backgroundColor: c.cardSoftBg, borderColor: c.cardBorder },
                    ]}
                  >
                    <Text style={[styles.quickTitle, { color: c.textMain }]}>
                      Add Custom UPI ID
                    </Text>
                    <View style={styles.customUpiRow}>
                      <TextInput
                        value={customUpiInput}
                        onChangeText={(txt) => {
                          setCustomUpiInput(txt);
                          setCustomUpiError('');
                        }}
                        placeholder="name@okhdfcbank"
                        placeholderTextColor={darkMode ? '#737373' : '#a8a29e'}
                        autoCapitalize="none"
                        style={[
                          styles.customUpiInput,
                          {
                            backgroundColor: c.inputBg,
                            borderColor: c.inputBorder,
                            color: c.textMain,
                          },
                        ]}
                      />
                      <TouchableOpacity style={styles.verifyUpiBtn} onPress={handleSaveCustomUpi}>
                        <Text style={styles.verifyUpiBtnText}>Verify</Text>
                      </TouchableOpacity>
                    </View>
                    {!!customUpiError && (
                      <View style={styles.errorRow}>
                        <AlertCircle size={12} color="#e11d48" />
                        <Text style={styles.errorInlineText}>{customUpiError}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* --- MODAL: CANCELLATION & RETENTION FLOW --- */}
        <Modal
          visible={cancelModalOpen}
          transparent
          animationType="slide"
          onRequestClose={() => setCancelModalOpen(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.sheet, { backgroundColor: c.sheetBg }]}>
              <View style={styles.sheetHandle} />
              <View style={styles.sheetHeader}>
                <View>
                  <Text style={[styles.sheetEyebrow, { color: '#e11d48' }]}>
                    BEFORE YOU LEAVE
                  </Text>
                  <Text style={[styles.sheetTitle, { color: c.textMain }]}>
                    Pause plan or keep {activePlan.name}?
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={() => setCancelModalOpen(false)}
                >
                  <X size={16} color="#44403c" />
                </TouchableOpacity>
              </View>

              <View style={{ gap: 10, marginBottom: 14 }}>
                <TouchableOpacity style={styles.pauseOptionCard} onPress={handleTogglePause}>
                  <View>
                    <Text style={styles.pauseOptionTitle}>Pause Plan for 30 days</Text>
                    <Text style={styles.pauseOptionSub}>
                      Keep your cloud backup safe with billing on hold
                    </Text>
                  </View>
                  <Pause size={20} color="#b45309" />
                </TouchableOpacity>

                <TouchableOpacity style={styles.starterOptionCard} onPress={handleSwitchToStarter}>
                  <View>
                    <Text style={styles.starterOptionTitle}>
                      Switch to Free Starter (Lifetime)
                    </Text>
                    <Text style={styles.starterOptionSub}>₹0 forever • Never expires</Text>
                  </View>
                  <ShieldCheck size={20} color="#047857" />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.darkFullBtn}
                onPress={() => setCancelModalOpen(false)}
              >
                <Text style={styles.darkFullBtnText}>Keep {activePlan.name}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

export default function MembershipApp({ onBack }: { onBack?: () => void }) {
  return (
    <AppErrorBoundary>
      <MembershipAppContent onBack={onBack} />
    </AppErrorBoundary>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex1: { flex: 1 },
  container: { flex: 1, position: 'relative' },
  scrollContent: { padding: 16, paddingBottom: 100 },
  sectionStack: { gap: 16 },

  // Error Boundary
  errorContainer: { flex: 1, backgroundColor: '#f5f5f4', alignItems: 'center', justifyContent: 'center', padding: 24 },
  errorCard: { width: '100%', maxWidth: 340, backgroundColor: '#fff', borderRadius: 24, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: '#e7e5e4', gap: 10 },
  errorIconWrap: { width: 48, height: 48, borderRadius: 16, backgroundColor: '#ffe4e6', alignItems: 'center', justifyContent: 'center' },
  errorTitle: { fontSize: 16, fontWeight: '800', color: '#1c1917' },
  errorMsg: { fontSize: 12, color: '#78716c', textAlign: 'center' },
  errorBtn: { width: '100%', paddingVertical: 12, borderRadius: 16, backgroundColor: '#1c1917', alignItems: 'center', marginTop: 6 },
  errorBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },

  // Header
  header: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  headerSub: { fontSize: 11, marginTop: 1 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  themeBtn: { padding: 8, borderRadius: 999, borderWidth: 1 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusPillText: { fontSize: 11, fontWeight: '700' },

  // Toast
  toastWrap: { position: 'absolute', top: 68, left: 16, right: 16, zIndex: 50 },
  toastBox: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, borderWidth: 1, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
  toastText: { flex: 1, fontSize: 12, fontWeight: '600' },

  // Grace Banner
  graceBanner: { borderRadius: 16, padding: 14, backgroundColor: '#fffbeb', borderWidth: 1, borderColor: '#fcd34d', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  graceLeft: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  graceTitle: { fontSize: 12, fontWeight: '800', color: '#451a03' },
  graceSub: { fontSize: 11, color: '#92400e', marginTop: 2 },
  graceBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: '#d97706' },
  graceBtnText: { color: '#ffffff', fontSize: 11, fontWeight: '700' },

  // Hero Card
  heroCard: { borderRadius: 24, padding: 20, borderWidth: 1 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroEyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroEyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 1, color: 'rgba(255,255,255,0.7)' },
  heroNameRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  heroName: { fontSize: 22, fontWeight: '800', color: '#ffffff', letterSpacing: -0.4 },
  trialBadgePill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: 'rgba(251,191,36,0.2)', borderWidth: 1, borderColor: 'rgba(251,191,36,0.5)' },
  trialBadgeText: { color: '#fde68a', fontSize: 9, fontWeight: '900' },
  expiryPill: { marginTop: 8, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  expiryPillText: { color: '#ffffff', fontSize: 11, fontWeight: '600' },
  daysBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.2)' },
  daysBadgeText: { color: '#ffffff', fontSize: 10, fontWeight: '800' },
  heroPrice: { fontSize: 20, fontWeight: '800', color: '#ffffff' },
  heroPriceUnit: { fontSize: 12, fontWeight: '400', color: 'rgba(255,255,255,0.7)' },
  heroPriceSub: { fontSize: 10, color: 'rgba(255,255,255,0.7)', marginTop: 4 },
  trialBarWrap: { marginTop: 14, gap: 4 },
  trialBarLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  trialBarLabel: { fontSize: 10, fontWeight: '600', color: 'rgba(253,230,138,0.9)' },
  trialBarTrack: { width: '100%', height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.15)', overflow: 'hidden' },
  trialBarFill: { height: '100%', borderRadius: 3, backgroundColor: '#fbbf24' },
  heroActions: { marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.15)', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  heroCodeBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  heroCodeBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  heroManageBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: '#ffffff' },
  heroManageBtnText: { color: '#1c1917', fontSize: 12, fontWeight: '700' },

  // Trial Banner
  trialBanner: { borderRadius: 24, padding: 16, backgroundColor: '#f59e0b', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  trialBannerBadge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.1)' },
  trialBannerBadgeText: { fontSize: 9, fontWeight: '900', color: '#0a0a0a' },
  trialBannerTitle: { fontSize: 14, fontWeight: '800', color: '#0a0a0a', marginTop: 6 },
  trialBannerSub: { fontSize: 11, fontWeight: '500', color: 'rgba(23,23,23,0.8)', marginTop: 2 },
  trialBannerBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, backgroundColor: '#0a0a0a' },
  trialBannerBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },

  // Cycle Toggle
  cycleTrack: { padding: 4, borderRadius: 999, flexDirection: 'row', alignItems: 'center' },
  cycleBtn: { flex: 1, paddingVertical: 8, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  cycleBtnRow: { flexDirection: 'row', gap: 6 },
  cycleBtnText: { fontSize: 12, fontWeight: '700' },
  offPill: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999, backgroundColor: '#d1fae5' },
  offPillText: { fontSize: 9, fontWeight: '800', color: '#065f46' },
  saveNote: { textAlign: 'center', fontSize: 10, fontWeight: '600' },

  // Section Header
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  sectionTitle: { fontSize: 14, fontWeight: '800' },
  compareLink: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  compareLinkText: { fontSize: 12, fontWeight: '700', color: '#d97706' },

  // Plan Cards
  planCard: { borderRadius: 24, padding: 20, position: 'relative', marginTop: 6 },
  planBadge: { position: 'absolute', top: -10, right: 20, paddingHorizontal: 12, paddingVertical: 3, borderRadius: 999 },
  planBadgeText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.6 },
  planCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  planIconTitle: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  planIconBox: { width: 40, height: 40, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  planNameRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  planName: { fontSize: 16, fontWeight: '800' },
  activeMiniPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: '#d1fae5' },
  activeMiniPillText: { fontSize: 10, fontWeight: '700', color: '#065f46' },
  planTagline: { fontSize: 11, marginTop: 2 },
  planPrice: { fontSize: 20, fontWeight: '800' },
  planPriceUnit: { fontSize: 11, fontWeight: '500' },
  planPriceNote: { fontSize: 10, fontWeight: '600', color: '#059669' },
  pillWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  summaryPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, borderWidth: 1 },
  summaryPillText: { fontSize: 10, fontWeight: '700' },
  featureList: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, gap: 8 },
  featureRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkCircle: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  featureText: { flex: 1, fontSize: 12, lineHeight: 17 },
  planActionBtn: { marginTop: 16, paddingVertical: 12, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  planActionBtnText: { fontSize: 12, fontWeight: '700' },
  trialInlineBtn: { paddingVertical: 10, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  trialInlineBtnText: { fontSize: 12, fontWeight: '800' },
  trialClaimedBox: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  trialClaimedText: { fontSize: 11, fontWeight: '700' },

  // Manage Tab
  manageSummaryCard: { borderRadius: 24, padding: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  manageSummaryLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  manageIconBox: { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  manageSummaryTitle: { fontSize: 14, fontWeight: '800' },
  manageSummarySub: { fontSize: 11, marginTop: 2 },
  trialMiniTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: '#fef3c7' },
  trialMiniTagText: { fontSize: 9, fontWeight: '900', color: '#78350f' },
  redeemSmallBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: '#f59e0b' },
  redeemSmallBtnText: { fontSize: 11, fontWeight: '700', color: '#0a0a0a' },
  card: { borderRadius: 24, padding: 18, borderWidth: 1, gap: 14 },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 14, fontWeight: '800' },
  cardSub: { fontSize: 10 },
  planTagChip: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  planTagChipText: { fontSize: 10, fontWeight: '700' },
  meterLabelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  meterLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  meterLabel: { fontSize: 12, fontWeight: '600' },
  upgradeChip: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  upgradeChipText: { fontSize: 8, fontWeight: '800' },
  meterValue: { fontSize: 11 },
  meterTrack: { width: '100%', height: 8, borderRadius: 4, overflow: 'hidden' },
  meterFill: { height: '100%', borderRadius: 4 },
  reminderGrid: { flexDirection: 'row', gap: 6 },
  reminderBtn: { flex: 1, paddingVertical: 8, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  reminderBtnText: { fontSize: 11, fontWeight: '700' },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  quickCard: { width: '48.2%', padding: 14, borderRadius: 24, borderWidth: 1 },
  quickIconBox: { width: 36, height: 36, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  quickTitle: { fontSize: 12, fontWeight: '700' },
  quickSub: { fontSize: 10, marginTop: 2 },
  paymentRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  paymentLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandBox: { width: 44, height: 34, borderRadius: 10, backgroundColor: '#171717', alignItems: 'center', justifyContent: 'center' },
  brandBoxText: { color: '#ffffff', fontSize: 10, fontWeight: '900' },
  changeLink: { fontSize: 11, fontWeight: '700', color: '#d97706' },
  autopayRow: { paddingTop: 12, borderTopWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  switchTrack: { width: 44, height: 24, borderRadius: 12, padding: 2 },
  switchThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#ffffff' },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  listHeaderText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6 },
  listCount: { fontSize: 10, fontWeight: '600' },
  emptyBox: { borderRadius: 16, padding: 16, borderWidth: 1, alignItems: 'center' },
  emptyBoxText: { fontSize: 11 },
  historyRow: { borderRadius: 16, padding: 14, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  monoCode: { fontSize: 12, fontWeight: '700', fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  emeraldDate: { fontSize: 10, fontWeight: '600', color: '#059669' },
  historyAmount: { fontSize: 12, fontWeight: '800' },
  supportBtn: { paddingVertical: 12, borderRadius: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  supportBtnText: { fontSize: 12, fontWeight: '700' },
  cancelBtn: { paddingVertical: 12, borderRadius: 16, borderWidth: 1, borderColor: '#fda4af', backgroundColor: '#fff1f2', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  cancelBtnText: { fontSize: 12, fontWeight: '700', color: '#be123c' },

  // Bottom Nav
  bottomNav: { position: 'absolute', bottom: 0, left: 0, right: 0, borderTopWidth: 1, paddingHorizontal: 24, paddingVertical: 10, paddingBottom: Platform.OS === 'ios' ? 20 : 12, flexDirection: 'row', justifyContent: 'space-around' },
  navTab: { alignItems: 'center', gap: 4, paddingHorizontal: 28, paddingVertical: 6, borderRadius: 16 },
  navTabText: { fontSize: 11, fontWeight: '700' },

  // Modals / Sheets
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 20, paddingBottom: Platform.OS === 'ios' ? 34 : 24, gap: 12 },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#d6d3d1', alignSelf: 'center', marginBottom: 4 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  sheetEyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 0.8, color: '#d97706' },
  sheetTitle: { fontSize: 17, fontWeight: '800', marginTop: 2 },
  closeBtn: { padding: 8, borderRadius: 999, backgroundColor: '#e7e5e4' },
  offerPill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: '#fef3c7', marginBottom: 4 },
  offerPillText: { fontSize: 9, fontWeight: '800', color: '#78350f' },
  trialInfoBox: { borderRadius: 16, backgroundColor: '#fffbeb', borderWidth: 1, borderColor: '#fde68a', padding: 16, gap: 10 },
  trialInfoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  trialInfoText: { flex: 1, fontSize: 12, color: '#292524', lineHeight: 17 },
  sheetBtnRow: { flexDirection: 'row', gap: 10 },
  secondaryBtn: { paddingHorizontal: 18, paddingVertical: 14, borderRadius: 16, backgroundColor: '#e7e5e4', justifyContent: 'center' },
  secondaryBtnText: { fontSize: 12, fontWeight: '700', color: '#292524' },
  amberPrimaryBtn: { flex: 1, paddingVertical: 14, borderRadius: 16, backgroundColor: '#f59e0b', alignItems: 'center', justifyContent: 'center' },
  amberPrimaryBtnText: { fontSize: 12, fontWeight: '800', color: '#0a0a0a' },
  inputLabel: { fontSize: 11, fontWeight: '600', marginTop: 8, marginBottom: 4 },
  planSelectGrid: { flexDirection: 'row', gap: 8 },
  planSelectCard: { flex: 1, padding: 10, borderRadius: 16, borderWidth: 1.5 },
  planSelectName: { fontSize: 12, fontWeight: '800' },
  planSelectPrice: { fontSize: 10, marginTop: 2 },
  breakdownCard: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 8, marginTop: 10 },
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  breakdownTitle: { fontSize: 12, fontWeight: '700' },
  breakdownText: { fontSize: 12 },
  greenBold: { fontSize: 12, fontWeight: '600', color: '#059669' },
  breakdownTotalRow: { paddingTop: 10, borderTopWidth: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  breakdownTotalLabel: { fontSize: 14, fontWeight: '800' },
  breakdownTotalVal: { fontSize: 18, fontWeight: '800' },
  codeInput: { borderWidth: 1, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 16, textAlign: 'center', fontSize: 14, fontWeight: '700', letterSpacing: 2, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  errorInlineText: { fontSize: 11, fontWeight: '600', color: '#e11d48', flex: 1 },
  requestLabel: { fontSize: 10, fontWeight: '600', textAlign: 'center', marginTop: 12, marginBottom: 6 },
  requestGrid: { flexDirection: 'row', gap: 8 },
  waBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: '#6ee7b7', backgroundColor: '#ecfdf5', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  waBtnText: { fontSize: 11, fontWeight: '700', color: '#065f46' },
  emailBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  emailBtnText: { fontSize: 11, fontWeight: '700' },
  gstInput: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 12, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  gstSplit: { paddingTop: 8, borderTopWidth: 1, gap: 6 },
  darkFullBtn: { paddingVertical: 14, borderRadius: 16, backgroundColor: '#171717', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  darkFullBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  tableWrap: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  tableHeader: { flexDirection: 'row', padding: 10, borderBottomWidth: 1 },
  tableHeadText: { fontSize: 11, fontWeight: '700' },
  tableRow: { flexDirection: 'row', padding: 10, borderBottomWidth: 1, alignItems: 'center' },
  tableColFeat: { flex: 1.8, paddingRight: 6 },
  tableColVal: { flex: 1, textAlign: 'center' },
  tableColValCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tableFeatText: { fontSize: 11, fontWeight: '600' },
  tableValText: { fontSize: 10, fontWeight: '600', textAlign: 'center' },
  pmRow: { padding: 14, borderRadius: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  customUpiBox: { padding: 14, borderRadius: 16, borderWidth: 1, gap: 8 },
  customUpiRow: { flexDirection: 'row', gap: 8 },
  customUpiInput: { flex: 1, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, fontSize: 12 },
  verifyUpiBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, backgroundColor: '#f59e0b', justifyContent: 'center' },
  verifyUpiBtnText: { fontSize: 12, fontWeight: '800', color: '#0a0a0a' },
  pauseOptionCard: { padding: 16, borderRadius: 16, borderWidth: 1, borderColor: '#fcd34d', backgroundColor: '#fffbeb', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pauseOptionTitle: { fontSize: 12, fontWeight: '700', color: '#451a03' },
  pauseOptionSub: { fontSize: 10, color: '#92400e', marginTop: 2 },
  starterOptionCard: { padding: 16, borderRadius: 16, borderWidth: 1, borderColor: '#6ee7b7', backgroundColor: '#ecfdf5', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  starterOptionTitle: { fontSize: 12, fontWeight: '700', color: '#064e3b' },
  starterOptionSub: { fontSize: 10, color: '#065f46', marginTop: 2 },
});