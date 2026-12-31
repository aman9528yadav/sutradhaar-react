import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Animated,
  Easing,
  Linking,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ArrowRight,
  Award,
  Bell,
  Check,
  ChevronRight,
  Clock,
  Cloud,
  CreditCard,
  Download,
  FileText,
  Gem,
  HelpCircle,
  Lock,
  Mail,
  MessageCircle,
  Moon,
  PauseCircle,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Users,
  X,
  Zap,
} from 'lucide-react-native';

const STORAGE_KEY = 'sutradhaar_membership_rn_v1';
const USER_ID = 'SUT-88412';
const SUTRADHAAR_GSTIN = '09AABCS1429B1Z5';
const TRIAL_DURATION_MS = 3 * 24 * 60 * 60 * 1000;

const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'Essential offline utilities for everyday use.',
    badge: 'Free on Login',
    monthly: 0,
    annual: 0,
    tools: '14/26 tools',
    ai: '5 AI/day',
    cloud: 'Local only',
    seats: '1 seat',
    aiLimit: 5,
    cloudLimitGb: 0,
    features: [
      '14 core tools: Calculator, Panchang, Unit Converter, Notes, QR',
      'Local-first Hive storage on device (no cloud backup)',
      'Budget tracker included (Khata ledger on Pro)',
      '5 AI Copilot queries per day',
      '1 Sutradhaar ID seat',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'Khata ledger, encrypted vault, and 2 GB auto backup.',
    badge: 'Recommended',
    monthly: 59,
    annual: 499,
    tools: '25/26 tools',
    ai: '50 AI/day',
    cloud: '2 GB backup',
    seats: '1 seat',
    aiLimit: 50,
    cloudLimitGb: 2,
    features: [
      '25 tools including Full Khata Ledger & AES-256 Vault',
      'Loan/EMI, Discount, Split Bill, Warranty & Mandi Bhav',
      'Auto Cloud Backup (2 GB) across device resets',
      '50 AI Copilot prompts/day + Kundli & Study Tracker',
      'GST tax invoice & priority app updates',
    ],
  },
  {
    id: 'max',
    name: 'Max',
    tagline: 'All 26 tools, 10 GB encrypted sync, and 5 family seats.',
    badge: 'Family & Power',
    monthly: 149,
    annual: 1499,
    tools: '26/26 tools',
    ai: '250 AI/day',
    cloud: '10 GB backup',
    seats: '5 seats',
    aiLimit: 250,
    cloudLimitGb: 10,
    features: [
      'All 26 tools + early access to beta releases',
      'Up to 5 family seats with independent device logins',
      'Priority encrypted Cloud Backup (10 GB) & multi-device sync',
      '250 AI Copilot prompts/day with priority routing',
      'Direct priority support & shared family warranty',
    ],
  },
];

const COMPARISON_ROWS = [
  { label: 'Guest Mode (No Login)', starter: 'Calc only', pro: 'Calc only', max: 'Calc only' },
  { label: 'Tools Unlocked', starter: '14 Core', pro: '25 Pro', max: '26 + Beta' },
  { label: 'Cloud Backup & Sync', starter: 'Local only', pro: '2 GB Auto', max: '10 GB Sync' },
  { label: 'Panchang, Notes, QR', starter: 'Included', pro: 'Included', max: 'Included' },
  { label: 'Khata & Budget Suite', starter: 'Budget only', pro: 'Full Khata', max: 'Shared Khata' },
  { label: 'Password & Doc Vault', starter: '—', pro: 'AES-256', max: 'Family Vault' },
  { label: 'EMI, Discount, Split Bill', starter: '—', pro: 'Included', max: 'Included' },
  { label: 'Mandi Bhav & Warranty', starter: '—', pro: 'Included', max: 'Shared' },
  { label: 'Kundli & Study Tracker', starter: '—', pro: 'Included', max: 'Included' },
  { label: 'AI Copilot Daily Quota', starter: '5 / day', pro: '50 / day', max: '250 / day' },
  { label: 'Sutradhaar Family Seats', starter: '1 seat', pro: '1 seat', max: '5 seats' },
  { label: 'GST Tax Invoice', starter: '—', pro: 'Included', max: 'Included' },
];

const PAYMENT_METHODS = [
  { id: 'upi_gpay', label: 'Google Pay (UPI)', sub: 'AutoPay enabled' },
  { id: 'upi_phonepe', label: 'PhonePe (UPI)', sub: 'Instant verification' },
  { id: 'upi_paytm', label: 'Paytm UPI', sub: 'Wallet & UPI' },
  { id: 'card', label: 'Visa / RuPay Card', sub: '•••• 4821' },
  { id: 'netbanking', label: 'Net Banking', sub: 'HDFC, SBI, ICICI' },
];

const formatINR = (num) => {
  const n = Math.round(Number(num) || 0);
  return '₹' + n.toLocaleString('en-IN');
};

const formatDateIN = (ts) => {
  if (!ts) return 'Lifetime';
  return new Date(ts).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatCodeInput = (raw) => {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  let body = clean;
  if (body.startsWith('SUTRA')) {
    body = body.slice(5);
  }
  const part1 = body.slice(0, 4);
  const part2 = body.slice(4, 8);
  if (clean.length === 0) return '';
  if (body.length === 0) return clean.slice(0, 5);
  if (part2.length > 0) return `SUTRA-${part1}-${part2}`;
  if (part1.length > 0) return `SUTRA-${part1}`;
  return 'SUTRA-';
};

const isValidSutraCode = (code) => /^SUTRA-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code);
const isValidUpiId = (upi) => /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(upi.trim());

const getTheme = (dark) =>
  dark
    ? {
        bg: '#0A0A0A',
        surface: '#111111',
        inset: '#171717',
        border: '#262626',
        borderStrong: '#404040',
        text: '#FAFAFA',
        textMuted: '#A3A3A3',
        textSubtle: '#737373',
        primaryBg: '#FAFAFA',
        primaryText: '#0A0A0A',
        statusActive: '#22C55E',
        statusWarn: '#F59E0B',
        statusError: '#EF4444',
        overlay: 'rgba(0,0,0,0.72)',
      }
    : {
        bg: '#FAFAFA',
        surface: '#FFFFFF',
        inset: '#F4F4F5',
        border: '#E5E5E5',
        borderStrong: '#171717',
        text: '#171717',
        textMuted: '#525252',
        textSubtle: '#737373',
        primaryBg: '#171717',
        primaryText: '#FFFFFF',
        statusActive: '#16A34A',
        statusWarn: '#D97706',
        statusError: '#DC2626',
        overlay: 'rgba(0,0,0,0.45)',
      };

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#0A0A0A', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <Text style={{ color: '#FAFAFA', fontSize: 16, fontWeight: '600', marginBottom: 8 }}>
            Something went wrong
          </Text>
          <TouchableOpacity
            onPress={() => this.setState({ hasError: false })}
            style={{ backgroundColor: '#FAFAFA', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 8 }}
          >
            <Text style={{ color: '#0A0A0A', fontWeight: '600' }}>Reload</Text>
          </TouchableOpacity>
        </SafeAreaView>
      );
    }
    return this.props.children;
  }
}

function AnimatedSheet({ visible, onClose, theme, title, subtitle, children }) {
  const slideAnim = useRef(new Animated.Value(400)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 180, useNativeDriver: true }),
        Animated.spring(slideAnim, {
          toValue: 0,
          damping: 26,
          stiffness: 260,
          mass: 0.9,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      slideAnim.setValue(400);
      fadeAnim.setValue(0);
    }
  }, [visible, fadeAnim, slideAnim]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 0, duration: 140, useNativeDriver: true }),
      Animated.timing(slideAnim, {
        toValue: 400,
        duration: 180,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => onClose());
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={handleClose}>
      <Animated.View style={[styles.modalBackdrop, { backgroundColor: theme.overlay, opacity: fadeAnim }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={[styles.sheetHandle, { backgroundColor: theme.border }]} />
          <View style={[styles.sheetHeader, { borderBottomColor: theme.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>{title}</Text>
              {subtitle ? (
                <Text style={[styles.sheetSubtitle, { color: theme.textMuted }]}>{subtitle}</Text>
              ) : null}
            </View>
            <TouchableOpacity
              onPress={handleClose}
              style={[styles.iconBtn, { borderColor: theme.border }]}
              hitSlop={8}
            >
              <X size={16} color={theme.textMuted} />
            </TouchableOpacity>
          </View>
          <ScrollView
            style={{ maxHeight: 520 }}
            contentContainerStyle={{ padding: 20, paddingBottom: 32 }}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

function UsageBar({ label, usedText, limitText, percent, theme, onUpgrade, showUpgrade }) {
  const widthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: Math.min(100, Math.max(0, percent)),
      duration: 500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [percent, widthAnim]);

  const barColor =
    percent >= 95 ? theme.statusError : percent >= 80 ? theme.statusWarn : theme.text;

  return (
    <View style={{ marginBottom: 14 }}>
      <View style={styles.rowBetween}>
        <Text style={[styles.usageLabel, { color: theme.text }]}>{label}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={[styles.tabular, { color: theme.textMuted, fontSize: 12 }]}>
            {usedText} / {limitText}
          </Text>
          {showUpgrade && percent >= 80 ? (
            <TouchableOpacity onPress={onUpgrade}>
              <Text style={{ fontSize: 11, fontWeight: '600', color: theme.text, textDecorationLine: 'underline' }}>
                Upgrade
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
      <View style={[styles.progressTrack, { backgroundColor: theme.inset }]}>
        <Animated.View
          style={[
            styles.progressFill,
            {
              backgroundColor: barColor,
              width: widthAnim.interpolate({
                inputRange: [0, 100],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        />
      </View>
    </View>
  );
}

function MembershipAppInner() {
  const [hydrated, setHydrated] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [activeTab, setActiveTab] = useState('plans');
  const [billingCycle, setBillingCycle] = useState('annual');
  const [activePlanId, setActivePlanId] = useState('starter');
  const [expiresAt, setExpiresAt] = useState(null);
  const [isTrial, setIsTrial] = useState(false);
  const [hasClaimedMaxTrial, setHasClaimedMaxTrial] = useState(false);
  const [autoRenew, setAutoRenew] = useState(true);
  const [paused, setPaused] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState('upi_gpay');
  const [customUpi, setCustomUpi] = useState('');
  const [userGstin, setUserGstin] = useState('');
  const [reminderDays, setReminderDays] = useState(3);
  const [usedCodes, setUsedCodes] = useState([]);
  const [redemptionHistory, setRedemptionHistory] = useState([]);

  // Sheet visibility
  const [redeemOpen, setRedeemOpen] = useState(false);
  const [targetPlanId, setTargetPlanId] = useState('pro');
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState('');
  const [trialSheetOpen, setTrialSheetOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [paymentSheetOpen, setPaymentSheetOpen] = useState(false);
  const [upiError, setUpiError] = useState('');
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  // Toast
  const [toast, setToast] = useState('');
  const toastAnim = useRef(new Animated.Value(-80)).current;

  // Toggle thumb animation
  const toggleAnim = useRef(new Animated.Value(billingCycle === 'annual' ? 1 : 0)).current;

  // Live countdown ticker
  const [now, setNow] = useState(Date.now());

  const theme = useMemo(() => getTheme(darkMode), [darkMode]);
  const activePlan = useMemo(
    () => PLANS.find((p) => p.id === activePlanId) || PLANS[0],
    [activePlanId]
  );
  const targetPlan = useMemo(
    () => PLANS.find((p) => p.id === targetPlanId) || PLANS[1],
    [targetPlanId]
  );

  const showToast = (msg) => {
    setToast(msg);
    Animated.sequence([
      Animated.spring(toastAnim, { toValue: 16, damping: 20, useNativeDriver: true }),
      Animated.delay(2400),
      Animated.timing(toastAnim, { toValue: -80, duration: 200, useNativeDriver: true }),
    ]).start();
  };

  // Load persisted state
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const s = JSON.parse(raw);
          if (typeof s.darkMode === 'boolean') setDarkMode(s.darkMode);
          if (s.activePlanId) setActivePlanId(s.activePlanId);
          if (s.billingCycle) setBillingCycle(s.billingCycle);
          if (s.expiresAt !== undefined) setExpiresAt(s.expiresAt);
          if (typeof s.isTrial === 'boolean') setIsTrial(s.isTrial);
          if (typeof s.hasClaimedMaxTrial === 'boolean') setHasClaimedMaxTrial(s.hasClaimedMaxTrial);
          if (typeof s.autoRenew === 'boolean') setAutoRenew(s.autoRenew);
          if (typeof s.paused === 'boolean') setPaused(s.paused);
          if (s.selectedPayment) setSelectedPayment(s.selectedPayment);
          if (s.customUpi) setCustomUpi(s.customUpi);
          if (s.userGstin) setUserGstin(s.userGstin);
          if (s.reminderDays) setReminderDays(s.reminderDays);
          if (Array.isArray(s.usedCodes)) setUsedCodes(s.usedCodes);
          if (Array.isArray(s.redemptionHistory)) setRedemptionHistory(s.redemptionHistory);
        }
      } catch (e) {
        // ignore storage errors
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  // Persist state
  useEffect(() => {
    if (!hydrated) return;
    const payload = {
      darkMode,
      activePlanId,
      billingCycle,
      expiresAt,
      isTrial,
      hasClaimedMaxTrial,
      autoRenew,
      paused,
      selectedPayment,
      customUpi,
      userGstin,
      reminderDays,
      usedCodes,
      redemptionHistory,
    };
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload)).catch(() => {});
  }, [
    hydrated,
    darkMode,
    activePlanId,
    billingCycle,
    expiresAt,
    isTrial,
    hasClaimedMaxTrial,
    autoRenew,
    paused,
    selectedPayment,
    customUpi,
    userGstin,
    reminderDays,
    usedCodes,
    redemptionHistory,
  ]);

  // Billing toggle animation
  useEffect(() => {
    Animated.spring(toggleAnim, {
      toValue: billingCycle === 'annual' ? 1 : 0,
      damping: 22,
      stiffness: 240,
      useNativeDriver: false,
    }).start();
  }, [billingCycle, toggleAnim]);

  // 1-second ticker for active trial or near expiry
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const remainingMs = expiresAt ? Math.max(0, expiresAt - now) : null;
  const remainingDays = remainingMs !== null ? Math.ceil(remainingMs / (24 * 60 * 60 * 1000)) : null;
  const isNearExpiry = activePlanId !== 'starter' && !isTrial && remainingDays !== null && remainingDays <= 3;

  const countdownText = useMemo(() => {
    if (!remainingMs || remainingMs <= 0) return 'Expired';
    const d = Math.floor(remainingMs / 86400000);
    const h = Math.floor((remainingMs % 86400000) / 3600000);
    const m = Math.floor((remainingMs % 3600000) / 60000);
    const s = Math.floor((remainingMs % 60000) / 1000);
    return `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s left`;
  }, [remainingMs]);

  const trialProgressPct = isTrial && remainingMs !== null
    ? Math.max(0, Math.min(100, (remainingMs / TRIAL_DURATION_MS) * 100))
    : 0;

  // Pricing breakdown for Redeem sheet (NO prefix auto-detect)
  const originalAnnualPrice = targetPlan.monthly * 12;
  const planPrice = billingCycle === 'annual' ? targetPlan.annual : targetPlan.monthly;
  const annualDiscount = billingCycle === 'annual' ? Math.max(0, originalAnnualPrice - targetPlan.annual) : 0;
  const codeIsValidFormat = isValidSutraCode(codeInput);
  const codeAlreadyUsed = usedCodes.includes(codeInput);
  const codeDiscount = codeIsValidFormat && !codeAlreadyUsed ? planPrice : 0;
  const finalPrice = Math.max(0, planPrice - codeDiscount);

  const openRedeemFor = (planId) => {
    setTargetPlanId(planId);
    setCodeInput('');
    setCodeError('');
    setRedeemOpen(true);
  };

  const handleActivateWithCode = () => {
    const trimmed = codeInput.trim().toUpperCase();
    if (!isValidSutraCode(trimmed)) {
      setCodeError('Enter a valid code formatted as SUTRA-XXXX-XXXX.');
      return;
    }
    if (usedCodes.includes(trimmed)) {
      setCodeError('This activation code has already been redeemed.');
      return;
    }
    const durationDays = billingCycle === 'annual' ? 365 : 30;
    const newExpiry = Date.now() + durationDays * 24 * 60 * 60 * 1000;
    const masked = `SUTRA-••••-${trimmed.slice(-4)}`;

    setActivePlanId(targetPlanId);
    setExpiresAt(newExpiry);
    setIsTrial(false);
    setPaused(false);
    setUsedCodes((prev) => [trimmed, ...prev]);
    setRedemptionHistory((prev) => [
      {
        id: Date.now().toString(),
        code: masked,
        plan: targetPlan.name,
        cycle: billingCycle === 'annual' ? 'Annual' : 'Monthly',
        date: Date.now(),
      },
      ...prev,
    ]);
    setRedeemOpen(false);
    showToast(`${targetPlan.name} activated until ${formatDateIN(newExpiry)}`);
  };

  const handleClaimTrial = () => {
    if (hasClaimedMaxTrial) return;
    setActivePlanId('max');
    setIsTrial(true);
    setHasClaimedMaxTrial(true);
    setPaused(false);
    setExpiresAt(Date.now() + TRIAL_DURATION_MS);
    setTrialSheetOpen(false);
    showToast('3-day Max trial activated (₹0)');
  };

  const handleDowngradeStarter = () => {
    setActivePlanId('starter');
    setIsTrial(false);
    setExpiresAt(null);
    setPaused(false);
    setCancelOpen(false);
    showToast('Switched to Starter (Free Lifetime)');
  };

  const handlePauseToggle = () => {
    setPaused((p) => {
      showToast(!p ? 'Subscription paused' : 'Subscription resumed');
      return !p;
    });
    setCancelOpen(false);
  };

  const requestCodeWhatsApp = () => {
    const msg = encodeURIComponent(
      `Hi Sutradhaar team, I need an activation code for ${targetPlan.name} (${billingCycle}). User ID: ${USER_ID}`
    );
    Linking.openURL(`https://wa.me/919999999999?text=${msg}`).catch(() =>
      showToast('WhatsApp link copied')
    );
  };

  const requestCodeEmail = () => {
    const subject = encodeURIComponent(`Activation Code Request - ${targetPlan.name}`);
    const body = encodeURIComponent(
      `Hello,\n\nPlease issue a SUTRA-XXXX-XXXX activation code for:\n- User ID: ${USER_ID}\n- Plan: ${targetPlan.name} (${billingCycle})\n`
    );
    Linking.openURL(`mailto:support@sutradhaar.app?subject=${subject}&body=${body}`).catch(() =>
      showToast('Email draft unavailable')
    );
  };

  const handleSaveUpi = () => {
    if (!customUpi.trim()) {
      setUpiError('Enter your UPI ID (e.g. name@okhdfcbank)');
      return;
    }
    if (!isValidUpiId(customUpi)) {
      setUpiError('Invalid UPI ID format. Use name@bankhandle');
      return;
    }
    setUpiError('');
    setSelectedPayment('custom_upi');
    setPaymentSheetOpen(false);
    showToast(`Verified & saved ${customUpi.trim()}`);
  };

  const handleShareInvoice = async () => {
    const base = activePlan.annual || 499;
    try {
      await Share.share({
        message: `Sutradhaar GST Invoice\nInvoice: INV-2026-0412\nUser ID: ${USER_ID}\nPlan: ${activePlan.name}\nTotal (incl. 18% GST): ${formatINR(base)}\nSupplier GSTIN: ${SUTRADHAAR_GSTIN}`,
      });
    } catch {
      showToast('Unable to share invoice');
    }
  };

  // Simulated usage meters synced to plan limits
  const aiUsed = activePlanId === 'starter' ? 4 : activePlanId === 'pro' ? 38 : 64;
  const cloudUsedGb = activePlanId === 'starter' ? 0 : activePlanId === 'pro' ? 1.65 : 2.4;

  // Invoice GST calculation (18% inclusive = 9% CGST + 9% SGST)
  const invGross = activePlanId === 'starter' ? 0 : billingCycle === 'annual' ? activePlan.annual : activePlan.monthly;
  const invBase = invGross > 0 ? invGross / 1.18 : 0;
  const invHalfGst = invGross > 0 ? (invGross - invBase) / 2 : 0;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} backgroundColor={theme.bg} />

      {/* Toast Banner */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.toast,
          {
            backgroundColor: theme.primaryBg,
            transform: [{ translateY: toastAnim }],
          },
        ]}
      >
        <Text style={[styles.toastText, { color: theme.primaryText }]}>{toast}</Text>
      </Animated.View>

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: theme.border, backgroundColor: theme.bg }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={[styles.logoMark, { backgroundColor: theme.primaryBg }]}>
            <Text style={{ color: theme.primaryText, fontWeight: '700', fontSize: 13 }}>S</Text>
          </View>
          <View>
            <Text style={[styles.headerTitle, { color: theme.text }]}>Membership</Text>
            <Text style={[styles.tabular, { color: theme.textSubtle, fontSize: 11 }]}>
              Sutradhaar · {USER_ID}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={() => setDarkMode((d) => !d)}
          style={[styles.iconBtn, { borderColor: theme.border, backgroundColor: theme.surface }]}
          accessibilityLabel="Toggle theme"
        >
          {darkMode ? <Sun size={16} color={theme.text} /> : <Moon size={16} color={theme.text} />}
        </TouchableOpacity>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: 104 }}
        showsVerticalScrollIndicator={false}
      >
        {/* HERO ACTIVE PLAN CARD */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: paused
                      ? theme.statusWarn
                      : isNearExpiry
                      ? theme.statusWarn
                      : theme.statusActive,
                  },
                ]}
              />
              <Text style={[styles.eyebrow, { color: theme.textMuted }]}>
                {paused
                  ? 'PAUSED'
                  : isTrial
                  ? '3-DAY FREE TRIAL'
                  : activePlanId === 'starter'
                  ? 'CURRENT PLAN · LIFETIME'
                  : 'ACTIVE PLAN'}
              </Text>
            </View>
            <Text style={[styles.tabular, { fontSize: 11, color: theme.textSubtle }]}>
              {activePlan.tools}
            </Text>
          </View>

          <View style={[styles.rowBetween, { marginTop: 10, alignItems: 'flex-end' }]}>
            <View>
              <Text style={[styles.heroPlanName, { color: theme.text }]}>
                Sutradhaar {activePlan.name}
              </Text>
              <Text style={[styles.heroMeta, { color: theme.textMuted }]}>
                {activePlan.ai} · {activePlan.cloud} · {activePlan.seats}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.heroPrice, styles.tabular, { color: theme.text }]}>
                {activePlanId === 'starter'
                  ? '₹0'
                  : isTrial
                  ? '₹0'
                  : formatINR(billingCycle === 'annual' ? activePlan.annual : activePlan.monthly)}
              </Text>
              <Text style={{ fontSize: 11, color: theme.textSubtle }}>
                {activePlanId === 'starter'
                  ? 'Lifetime'
                  : isTrial
                  ? 'for 3 days'
                  : billingCycle === 'annual'
                  ? 'per year'
                  : 'per month'}
              </Text>
            </View>
          </View>

          {/* Expiry / Trial Countdown Row */}
          <View style={[styles.insetStrip, { backgroundColor: theme.inset, marginTop: 14 }]}>
            <View style={styles.rowBetween}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {activePlanId === 'starter' ? (
                  <ShieldCheck size={14} color={theme.textMuted} />
                ) : (
                  <Clock size={14} color={theme.textMuted} />
                )}
                <Text style={{ fontSize: 12, color: theme.textMuted }}>
                  {activePlanId === 'starter'
                    ? 'Never expires · Local-first storage'
                    : `Expires ${formatDateIN(expiresAt)}`}
                </Text>
              </View>
              {activePlanId !== 'starter' ? (
                <Text
                  style={[
                    styles.tabular,
                    {
                      fontSize: 11,
                      fontWeight: '600',
                      color: isTrial || isNearExpiry ? theme.statusWarn : theme.text,
                    },
                  ]}
                >
                  {isTrial ? countdownText : `${remainingDays}d left`}
                </Text>
              ) : null}
            </View>

            {isTrial ? (
              <View style={[styles.progressTrack, { backgroundColor: theme.border, marginTop: 8, height: 3 }]}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${trialProgressPct}%`, backgroundColor: theme.text },
                  ]}
                />
              </View>
            ) : null}
          </View>

          {/* Hero Primary Action */}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <TouchableOpacity
              onPress={() => openRedeemFor(activePlanId === 'starter' ? 'pro' : activePlanId)}
              style={[styles.btnPrimary, { flex: 1, backgroundColor: theme.primaryBg }]}
            >
              <Text style={[styles.btnPrimaryText, { color: theme.primaryText }]}>
                {activePlanId === 'starter' ? 'Activate with Code' : 'Renew / Upgrade'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setCompareOpen(true)}
              style={[styles.btnSecondary, { borderColor: theme.border }]}
            >
              <Text style={[styles.btnSecondaryText, { color: theme.text }]}>Compare</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* GRACE PERIOD / RENEWAL BANNER */}
        {isNearExpiry ? (
          <View
            style={[
              styles.banner,
              {
                borderColor: theme.statusWarn,
                backgroundColor: theme.surface,
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text }}>
                Renewal due in {remainingDays} day{remainingDays === 1 ? '' : 's'}
              </Text>
              <Text style={{ fontSize: 12, color: theme.textMuted, marginTop: 2 }}>
                Redeem a code to keep cloud backup and Pro tools active.
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => openRedeemFor(activePlanId)}
              style={[styles.btnSmall, { backgroundColor: theme.primaryBg }]}
            >
              <Text style={{ color: theme.primaryText, fontSize: 12, fontWeight: '600' }}>Renew</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {activeTab === 'plans' ? (
          <View>
            {/* ONE-TIME 3-DAY MAX TRIAL BANNER */}
            {!hasClaimedMaxTrial && activePlanId !== 'max' ? (
              <TouchableOpacity
                onPress={() => setTrialSheetOpen(true)}
                style={[
                  styles.card,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  },
                ]}
              >
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <Text style={[styles.eyebrow, { color: theme.textMuted }]}>ONE-TIME OFFER</Text>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: theme.text, marginTop: 3 }}>
                    Try Max free for 3 days
                  </Text>
                  <Text style={{ fontSize: 12, color: theme.textMuted, marginTop: 2 }}>
                    All 26 tools, 10 GB sync & 5 family seats · ₹0 charged
                  </Text>
                </View>
                <View style={[styles.iconBtn, { borderColor: theme.border }]}>
                  <ArrowRight size={15} color={theme.text} />
                </View>
              </TouchableOpacity>
            ) : null}

            {/* BILLING CYCLE SEGMENTED CONTROL */}
            <View style={{ marginTop: 4, marginBottom: 14 }}>
              <View style={[styles.segmentWrap, { backgroundColor: theme.inset, borderColor: theme.border }]}>
                <Animated.View
                  style={[
                    styles.segmentThumb,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                      left: toggleAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['1.5%', '50%'],
                      }),
                    },
                  ]}
                />
                <TouchableOpacity
                  style={styles.segmentBtn}
                  onPress={() => setBillingCycle('monthly')}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: billingCycle === 'monthly' ? '600' : '500',
                      color: billingCycle === 'monthly' ? theme.text : theme.textMuted,
                    }}
                  >
                    Monthly
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.segmentBtn}
                  onPress={() => setBillingCycle('annual')}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: billingCycle === 'annual' ? '600' : '500',
                      color: billingCycle === 'annual' ? theme.text : theme.textMuted,
                    }}
                  >
                    Annual
                  </Text>
                </TouchableOpacity>
              </View>
              <Text style={[styles.tabular, { fontSize: 11, color: theme.textSubtle, textAlign: 'center', marginTop: 8 }]}>
                {billingCycle === 'annual'
                  ? 'Annual saves ₹209/yr on Pro · ₹289/yr on Max'
                  : 'Switch to Annual billing for lower effective rates'}
              </Text>
            </View>

            {/* 3 PLAN CARDS */}
            {PLANS.map((plan) => {
              const isCurrent = activePlanId === plan.id;
              const isRecommended = plan.id === 'pro';
              const price = billingCycle === 'annual' ? plan.annual : plan.monthly;
              return (
                <View
                  key={plan.id}
                  style={[
                    styles.card,
                    {
                      backgroundColor: theme.surface,
                      borderColor: isCurrent || isRecommended ? theme.borderStrong : theme.border,
                    },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      {plan.id === 'pro' ? (
                        <Gem size={15} color={theme.text} />
                      ) : plan.id === 'max' ? (
                        <Users size={15} color={theme.text} />
                      ) : (
                        <ShieldCheck size={15} color={theme.textMuted} />
                      )}
                      <Text style={[styles.planTitle, { color: theme.text }]}>{plan.name}</Text>
                    </View>
                    <Text style={[styles.eyebrow, { color: isCurrent ? theme.statusActive : theme.textMuted }]}>
                      {isCurrent ? 'CURRENT' : plan.badge.toUpperCase()}
                    </Text>
                  </View>

                  <Text style={{ fontSize: 13, color: theme.textMuted, marginTop: 6, lineHeight: 18 }}>
                    {plan.tagline}
                  </Text>

                  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 12 }}>
                    <Text style={[styles.planPrice, styles.tabular, { color: theme.text }]}>
                      {formatINR(price)}
                    </Text>
                    <Text style={{ fontSize: 12, color: theme.textSubtle }}>
                      {plan.id === 'starter'
                        ? '/ lifetime'
                        : billingCycle === 'annual'
                        ? '/ year'
                        : '/ month'}
                    </Text>
                  </View>

                  {/* Clean Middot Spec Line (no pill soup) */}
                  <Text style={[styles.tabular, { fontSize: 12, color: theme.textMuted, marginTop: 4 }]}>
                    {plan.tools} · {plan.ai} · {plan.cloud} · {plan.seats}
                  </Text>

                  <View style={[styles.divider, { backgroundColor: theme.border, marginVertical: 14 }]} />

                  {plan.features.map((feat, idx) => (
                    <View key={idx} style={styles.featureRow}>
                      <Check size={14} color={theme.textMuted} style={{ marginTop: 2 }} />
                      <Text style={{ flex: 1, fontSize: 13, color: theme.textMuted, lineHeight: 18 }}>
                        {feat}
                      </Text>
                    </View>
                  ))}

                  <View style={{ marginTop: 14, gap: 8 }}>
                    {isCurrent ? (
                      <View style={[styles.btnSecondary, { borderColor: theme.border, alignItems: 'center' }]}>
                        <Text style={{ fontSize: 13, fontWeight: '600', color: theme.textMuted }}>
                          Active Plan
                        </Text>
                      </View>
                    ) : plan.id === 'starter' ? (
                      <TouchableOpacity
                        onPress={() => setCancelOpen(true)}
                        style={[styles.btnSecondary, { borderColor: theme.border, alignItems: 'center' }]}
                      >
                        <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text }}>
                          Switch to Starter
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        onPress={() => openRedeemFor(plan.id)}
                        style={[
                          isRecommended ? styles.btnPrimary : styles.btnSecondary,
                          isRecommended
                            ? { backgroundColor: theme.primaryBg }
                            : { borderColor: theme.border, backgroundColor: theme.surface },
                        ]}
                      >
                        <Text
                          style={[
                            styles.btnPrimaryText,
                            { color: isRecommended ? theme.primaryText : theme.text },
                          ]}
                        >
                          Activate {plan.name} with Code
                        </Text>
                      </TouchableOpacity>
                    )}

                    {plan.id === 'max' && !isCurrent ? (
                      <TouchableOpacity
                        disabled={hasClaimedMaxTrial}
                        onPress={() => setTrialSheetOpen(true)}
                        style={{ alignItems: 'center', paddingVertical: 6 }}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '500',
                            color: hasClaimedMaxTrial ? theme.textSubtle : theme.text,
                            textDecorationLine: hasClaimedMaxTrial ? 'none' : 'underline',
                          }}
                        >
                          {hasClaimedMaxTrial ? '3-day trial claimed' : 'Or try free for 3 days'}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>
              );
            })}

            <TouchableOpacity
              onPress={() => setCompareOpen(true)}
              style={[styles.rowLink, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text }}>
                Compare all 12 features
              </Text>
              <ChevronRight size={16} color={theme.textMuted} />
            </TouchableOpacity>
          </View>
        ) : (
          /* MANAGE TAB */
          <View>
            {/* Usage Meters */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Usage & Cloud Backup</Text>
              <Text style={{ fontSize: 12, color: theme.textMuted, marginTop: 2, marginBottom: 14 }}>
                Synced to your Sutradhaar {activePlan.name} quotas.
              </Text>

              <UsageBar
                label="AI Copilot (today)"
                usedText={`${aiUsed}`}
                limitText={`${activePlan.aiLimit}`}
                percent={(aiUsed / activePlan.aiLimit) * 100}
                theme={theme}
                showUpgrade={activePlanId !== 'max'}
                onUpgrade={() => openRedeemFor(activePlanId === 'starter' ? 'pro' : 'max')}
              />

              {activePlan.cloudLimitGb > 0 ? (
                <UsageBar
                  label="Cloud Backup"
                  usedText={`${cloudUsedGb.toFixed(2)} GB`}
                  limitText={`${activePlan.cloudLimitGb} GB`}
                  percent={(cloudUsedGb / activePlan.cloudLimitGb) * 100}
                  theme={theme}
                  showUpgrade={activePlanId !== 'max'}
                  onUpgrade={() => openRedeemFor('max')}
                />
              ) : (
                <View style={[styles.insetStrip, { backgroundColor: theme.inset, marginBottom: 12 }]}>
                  <View style={styles.rowBetween}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Cloud size={14} color={theme.textMuted} />
                      <Text style={{ fontSize: 12, color: theme.textMuted }}>
                        Cloud backup disabled on Starter
                      </Text>
                    </View>
                    <TouchableOpacity onPress={() => openRedeemFor('pro')}>
                      <Text style={{ fontSize: 11, fontWeight: '600', color: theme.text, textDecorationLine: 'underline' }}>
                        Enable
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              <UsageBar
                label="Sutradhaar ID Seats"
                usedText="1"
                limitText={activePlan.seats.replace(' seat', '').replace(' seats', '')}
                percent={activePlanId === 'max' ? 20 : 100}
                theme={theme}
                showUpgrade={false}
              />
            </View>

            {/* Quick Actions */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, padding: 0, overflow: 'hidden' }]}>
              <TouchableOpacity
                onPress={() => setPaymentSheetOpen(true)}
                style={[styles.listRow, { borderBottomColor: theme.border }]}
              >
                <View style={styles.listRowLeft}>
                  <CreditCard size={16} color={theme.textMuted} />
                  <View>
                    <Text style={[styles.listRowTitle, { color: theme.text }]}>Payment Method</Text>
                    <Text style={{ fontSize: 12, color: theme.textSubtle }}>
                      {selectedPayment === 'custom_upi' && customUpi
                        ? customUpi
                        : (PAYMENT_METHODS.find((m) => m.id === selectedPayment) || PAYMENT_METHODS[0]).label}
                    </Text>
                  </View>
                </View>
                <ChevronRight size={16} color={theme.textSubtle} />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setInvoiceOpen(true)}
                style={[styles.listRow, { borderBottomColor: theme.border }]}
              >
                <View style={styles.listRowLeft}>
                  <FileText size={16} color={theme.textMuted} />
                  <View>
                    <Text style={[styles.listRowTitle, { color: theme.text }]}>GST Invoice Preview</Text>
                    <Text style={{ fontSize: 12, color: theme.textSubtle }}>9% CGST + 9% SGST breakdown</Text>
                  </View>
                </View>
                <ChevronRight size={16} color={theme.textSubtle} />
              </TouchableOpacity>

              <View style={[styles.listRow, { borderBottomColor: theme.border }]}>
                <View style={styles.listRowLeft}>
                  <RefreshCw size={16} color={theme.textMuted} />
                  <View>
                    <Text style={[styles.listRowTitle, { color: theme.text }]}>Auto-renew reminders</Text>
                    <Text style={{ fontSize: 12, color: theme.textSubtle }}>Notify before plan expires</Text>
                  </View>
                </View>
                <Switch
                  value={autoRenew}
                  onValueChange={(val) => {
                    setAutoRenew(val);
                    showToast(val ? 'Auto-renew reminders on' : 'Auto-renew reminders off');
                  }}
                  trackColor={{ false: theme.border, true: theme.text }}
                  thumbColor={theme.surface}
                />
              </View>

              <TouchableOpacity
                onPress={() => setCancelOpen(true)}
                style={[styles.listRow, { borderBottomWidth: 0 }]}
              >
                <View style={styles.listRowLeft}>
                  <PauseCircle size={16} color={theme.textMuted} />
                  <View>
                    <Text style={[styles.listRowTitle, { color: theme.text }]}>Pause or cancel plan</Text>
                    <Text style={{ fontSize: 12, color: theme.textSubtle }}>
                      {paused ? 'Currently paused' : 'Manage renewal or downgrade'}
                    </Text>
                  </View>
                </View>
                <ChevronRight size={16} color={theme.textSubtle} />
              </TouchableOpacity>
            </View>

            {/* Expiry Reminder Selector */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 10 }}>
                <Bell size={15} color={theme.textMuted} />
                <Text style={[styles.sectionTitle, { color: theme.text }]}>Expiry Reminder</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {[7, 3, 1].map((d) => {
                  const active = reminderDays === d;
                  return (
                    <TouchableOpacity
                      key={d}
                      onPress={() => {
                        setReminderDays(d);
                        showToast(`Reminder set to ${d} day${d > 1 ? 's' : ''} before expiry`);
                      }}
                      style={[
                        styles.chipBtn,
                        {
                          flex: 1,
                          borderColor: active ? theme.borderStrong : theme.border,
                          backgroundColor: active ? theme.primaryBg : theme.surface,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '600',
                          color: active ? theme.primaryText : theme.text,
                        }}
                      >
                        {d} day{d > 1 ? 's' : ''}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Redemption History */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: 10 }]}>
                Redemption History
              </Text>
              {redemptionHistory.length === 0 ? (
                <Text style={{ fontSize: 12, color: theme.textSubtle }}>
                  No activation codes redeemed yet.
                </Text>
              ) : (
                redemptionHistory.map((item, i) => (
                  <View
                    key={item.id}
                    style={[
                      styles.rowBetween,
                      {
                        paddingVertical: 8,
                        borderTopWidth: i === 0 ? 0 : StyleSheet.hairlineWidth,
                        borderTopColor: theme.border,
                      },
                    ]}
                  >
                    <View>
                      <Text style={[styles.tabular, { fontSize: 12, fontWeight: '600', color: theme.text }]}>
                        {item.code}
                      </Text>
                      <Text style={{ fontSize: 11, color: theme.textSubtle }}>
                        {item.plan} · {item.cycle}
                      </Text>
                    </View>
                    <Text style={[styles.tabular, { fontSize: 11, color: theme.textMuted }]}>
                      {formatDateIN(item.date)}
                    </Text>
                  </View>
                ))
              )}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom Tab Bar */}
      <View style={[styles.tabBar, { backgroundColor: theme.surface, borderTopColor: theme.border }]}>
        {[
          { id: 'plans', label: 'Plans', Icon: Award },
          { id: 'manage', label: 'Manage', Icon: SlidersHorizontal },
        ].map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <TouchableOpacity
              key={id}
              onPress={() => setActiveTab(id)}
              style={styles.tabItem}
            >
              <Icon size={18} color={active ? theme.text : theme.textSubtle} />
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: active ? '600' : '500',
                  color: active ? theme.text : theme.textSubtle,
                  marginTop: 3,
                }}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* SHEET: Redeem Code & Price Breakdown */}
      <AnimatedSheet
        visible={redeemOpen}
        onClose={() => setRedeemOpen(false)}
        theme={theme}
        title={`Activate ${targetPlan.name}`}
        subtitle="Enter an admin-issued SUTRA-XXXX-XXXX code"
      >
        {/* Manual Plan Selector (No auto-detect) */}
        <Text style={[styles.label, { color: theme.textMuted }]}>Selected Plan</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
          {['pro', 'max'].map((pid) => {
            const p = PLANS.find((x) => x.id === pid);
            const selected = targetPlanId === pid;
            return (
              <TouchableOpacity
                key={pid}
                onPress={() => setTargetPlanId(pid)}
                style={[
                  styles.chipBtn,
                  {
                    flex: 1,
                    borderColor: selected ? theme.borderStrong : theme.border,
                    backgroundColor: selected ? theme.primaryBg : theme.surface,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '600',
                    color: selected ? theme.primaryText : theme.text,
                  }}
                >
                  {p.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.label, { color: theme.textMuted }]}>Activation Code</Text>
        <TextInput
          value={codeInput}
          onChangeText={(txt) => {
            setCodeInput(formatCodeInput(txt));
            setCodeError('');
          }}
          placeholder="SUTRA-XXXX-XXXX"
          placeholderTextColor={theme.textSubtle}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={15}
          style={[
            styles.input,
            styles.tabular,
            {
              color: theme.text,
              borderColor: codeError ? theme.statusError : theme.border,
              backgroundColor: theme.inset,
            },
          ]}
        />
        {codeError ? (
          <Text style={{ fontSize: 12, color: theme.statusError, marginTop: 6 }}>{codeError}</Text>
        ) : (
          <Text style={{ fontSize: 11, color: theme.textSubtle, marginTop: 6 }}>
            Format: SUTRA-XXXX-XXXX (issued from your admin app)
          </Text>
        )}

        {/* Price Breakdown Card */}
        <View style={[styles.insetStrip, { backgroundColor: theme.inset, marginTop: 16 }]}>
          <View style={styles.priceRow}>
            <Text style={{ fontSize: 12, color: theme.textMuted }}>Original Price</Text>
            <Text
              style={[
                styles.tabular,
                {
                  fontSize: 12,
                  color: annualDiscount > 0 ? theme.textSubtle : theme.text,
                  textDecorationLine: annualDiscount > 0 ? 'line-through' : 'none',
                },
              ]}
            >
              {formatINR(billingCycle === 'annual' ? originalAnnualPrice : targetPlan.monthly)}
            </Text>
          </View>
          {annualDiscount > 0 ? (
            <View style={styles.priceRow}>
              <Text style={{ fontSize: 12, color: theme.textMuted }}>Annual Savings</Text>
              <Text style={[styles.tabular, { fontSize: 12, color: theme.statusActive }]}>
                −{formatINR(annualDiscount)}
              </Text>
            </View>
          ) : null}
          <View style={styles.priceRow}>
            <Text style={{ fontSize: 12, color: theme.textMuted }}>Code Discount</Text>
            <Text
              style={[
                styles.tabular,
                { fontSize: 12, color: codeDiscount > 0 ? theme.statusActive : theme.textSubtle },
              ]}
            >
              {codeDiscount > 0 ? `−${formatINR(codeDiscount)}` : '₹0'}
            </Text>
          </View>
          <View style={[styles.divider, { backgroundColor: theme.border, marginVertical: 8 }]} />
          <View style={styles.rowBetween}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text }}>Final Price</Text>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.tabular, { fontSize: 18, fontWeight: '600', color: theme.text }]}>
                {formatINR(finalPrice)}
              </Text>
              <Text style={{ fontSize: 10, color: theme.textSubtle }}>incl. 18% GST</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          onPress={handleActivateWithCode}
          style={[styles.btnPrimary, { backgroundColor: theme.primaryBg, marginTop: 16 }]}
        >
          <Text style={[styles.btnPrimaryText, { color: theme.primaryText }]}>
            Activate {targetPlan.name}
          </Text>
        </TouchableOpacity>

        {/* Request Code Shortcuts */}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <TouchableOpacity
            onPress={requestCodeWhatsApp}
            style={[styles.btnSecondary, { flex: 1, borderColor: theme.border, flexDirection: 'row', gap: 6, justifyContent: 'center' }]}
          >
            <MessageCircle size={14} color={theme.text} />
            <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text }}>WhatsApp</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={requestCodeEmail}
            style={[styles.btnSecondary, { flex: 1, borderColor: theme.border, flexDirection: 'row', gap: 6, justifyContent: 'center' }]}
          >
            <Mail size={14} color={theme.text} />
            <Text style={{ fontSize: 12, fontWeight: '500', color: theme.text }}>Email Support</Text>
          </TouchableOpacity>
        </View>
      </AnimatedSheet>

      {/* SHEET: 3-Day Free Trial Confirmation */}
      <AnimatedSheet
        visible={trialSheetOpen}
        onClose={() => setTrialSheetOpen(false)}
        theme={theme}
        title="Claim 3-Day Free Trial"
        subtitle="Sutradhaar Max · One-time offer"
      >
        <View style={[styles.insetStrip, { backgroundColor: theme.inset, marginBottom: 16 }]}>
          <Text style={{ fontSize: 13, color: theme.text, fontWeight: '600', marginBottom: 6 }}>
            What is included for 72 hours:
          </Text>
          <Text style={{ fontSize: 12, color: theme.textMuted, lineHeight: 19 }}>
            • All 26 tools + beta builds unlocked{'\n'}
            • 10 GB encrypted cloud backup & multi-device sync{'\n'}
            • 250 AI Copilot prompts/day & 5 family seats{'\n'}
            • ₹0 charged now · Auto-reverts to Starter Lifetime
          </Text>
        </View>
        <TouchableOpacity
          onPress={handleClaimTrial}
          style={[styles.btnPrimary, { backgroundColor: theme.primaryBg }]}
        >
          <Text style={[styles.btnPrimaryText, { color: theme.primaryText }]}>
            Start 3-Day Max Trial
          </Text>
        </TouchableOpacity>
      </AnimatedSheet>

      {/* SHEET: 12-Feature Comparison */}
      <AnimatedSheet
        visible={compareOpen}
        onClose={() => setCompareOpen(false)}
        theme={theme}
        title="Compare Plans"
        subtitle="12 features across Starter, Pro & Max"
      >
        <View style={[styles.compareHeader, { borderBottomColor: theme.border }]}>
          <Text style={{ flex: 1.5, fontSize: 11, fontWeight: '600', color: theme.textSubtle }}>FEATURE</Text>
          <Text style={{ flex: 1, fontSize: 11, fontWeight: '600', color: theme.textSubtle, textAlign: 'center' }}>STARTER</Text>
          <Text style={{ flex: 1, fontSize: 11, fontWeight: '600', color: theme.text, textAlign: 'center' }}>PRO</Text>
          <Text style={{ flex: 1, fontSize: 11, fontWeight: '600', color: theme.text, textAlign: 'center' }}>MAX</Text>
        </View>
        {COMPARISON_ROWS.map((row, idx) => (
          <View
            key={row.label}
            style={[
              styles.compareRow,
              { borderBottomColor: theme.border, borderBottomWidth: idx === COMPARISON_ROWS.length - 1 ? 0 : StyleSheet.hairlineWidth },
            ]}
          >
            <Text style={{ flex: 1.5, fontSize: 12, color: theme.text }}>{row.label}</Text>
            <Text style={{ flex: 1, fontSize: 11, color: theme.textSubtle, textAlign: 'center' }}>{row.starter}</Text>
            <Text style={{ flex: 1, fontSize: 11, color: theme.text, fontWeight: '500', textAlign: 'center' }}>{row.pro}</Text>
            <Text style={{ flex: 1, fontSize: 11, color: theme.text, fontWeight: '600', textAlign: 'center' }}>{row.max}</Text>
          </View>
        ))}
      </AnimatedSheet>

      {/* SHEET: Payment Methods & Custom UPI Validation */}
      <AnimatedSheet
        visible={paymentSheetOpen}
        onClose={() => setPaymentSheetOpen(false)}
        theme={theme}
        title="Payment Method"
        subtitle="Manage Indian UPI & card preferences"
      >
        {PAYMENT_METHODS.map((pm) => {
          const active = selectedPayment === pm.id;
          return (
            <TouchableOpacity
              key={pm.id}
              onPress={() => {
                setSelectedPayment(pm.id);
                setPaymentSheetOpen(false);
                showToast(`Selected ${pm.label}`);
              }}
              style={[
                styles.rowBetween,
                {
                  paddingVertical: 12,
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: theme.border,
                },
              ]}
            >
              <View>
                <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text }}>{pm.label}</Text>
                <Text style={{ fontSize: 11, color: theme.textSubtle }}>{pm.sub}</Text>
              </View>
              {active ? <Check size={16} color={theme.text} /> : null}
            </TouchableOpacity>
          );
        })}

        <Text style={[styles.label, { color: theme.textMuted, marginTop: 18 }]}>
          Add / Verify Custom UPI ID
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            value={customUpi}
            onChangeText={(t) => {
              setCustomUpi(t);
              setUpiError('');
            }}
            placeholder="name@okhdfcbank"
            placeholderTextColor={theme.textSubtle}
            autoCapitalize="none"
            autoCorrect={false}
            style={[
              styles.input,
              {
                flex: 1,
                color: theme.text,
                borderColor: upiError ? theme.statusError : theme.border,
                backgroundColor: theme.inset,
              },
            ]}
          />
          <TouchableOpacity
            onPress={handleSaveUpi}
            style={[styles.btnSmall, { backgroundColor: theme.primaryBg, justifyContent: 'center' }]}
          >
            <Text style={{ color: theme.primaryText, fontSize: 12, fontWeight: '600' }}>Verify</Text>
          </TouchableOpacity>
        </View>
        {upiError ? (
          <Text style={{ fontSize: 11, color: theme.statusError, marginTop: 6 }}>{upiError}</Text>
        ) : null}
      </AnimatedSheet>

      {/* SHEET: GST Invoice Preview */}
      <AnimatedSheet
        visible={invoiceOpen}
        onClose={() => setInvoiceOpen(false)}
        theme={theme}
        title="GST Tax Invoice"
        subtitle="INV-2026-0412 · Sutradhaar"
      >
        <View style={[styles.insetStrip, { backgroundColor: theme.inset, marginBottom: 14 }]}>
          <Text style={{ fontSize: 11, color: theme.textSubtle }}>Supplier GSTIN</Text>
          <Text style={[styles.tabular, { fontSize: 13, fontWeight: '600', color: theme.text, marginBottom: 10 }]}>
            {SUTRADHAAR_GSTIN}
          </Text>
          <Text style={{ fontSize: 11, color: theme.textSubtle, marginBottom: 4 }}>
            Your GSTIN (Optional)
          </Text>
          <TextInput
            value={userGstin}
            onChangeText={(t) => setUserGstin(t.toUpperCase())}
            placeholder="e.g. 09AAACH7409R1ZZ"
            placeholderTextColor={theme.textSubtle}
            autoCapitalize="characters"
            maxLength={15}
            style={[
              styles.input,
              styles.tabular,
              { color: theme.text, borderColor: theme.border, backgroundColor: theme.surface },
            ]}
          />
        </View>

        <View style={styles.priceRow}>
          <Text style={{ fontSize: 12, color: theme.textMuted }}>
            Sutradhaar {activePlan.name} (Taxable value)
          </Text>
          <Text style={[styles.tabular, { fontSize: 12, color: theme.text }]}>{formatINR(invBase)}</Text>
        </View>
        <View style={styles.priceRow}>
          <Text style={{ fontSize: 12, color: theme.textMuted }}>CGST (9%)</Text>
          <Text style={[styles.tabular, { fontSize: 12, color: theme.text }]}>{formatINR(invHalfGst)}</Text>
        </View>
        <View style={styles.priceRow}>
          <Text style={{ fontSize: 12, color: theme.textMuted }}>SGST (9%)</Text>
          <Text style={[styles.tabular, { fontSize: 12, color: theme.text }]}>{formatINR(invHalfGst)}</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: theme.border, marginVertical: 10 }]} />
        <View style={styles.rowBetween}>
          <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text }}>Total (incl. GST)</Text>
          <Text style={[styles.tabular, { fontSize: 16, fontWeight: '600', color: theme.text }]}>
            {formatINR(invGross)}
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleShareInvoice}
          style={[styles.btnPrimary, { backgroundColor: theme.primaryBg, marginTop: 18, flexDirection: 'row', gap: 6 }]}
        >
          <Download size={14} color={theme.primaryText} />
          <Text style={[styles.btnPrimaryText, { color: theme.primaryText }]}>Share / Save Invoice</Text>
        </TouchableOpacity>
      </AnimatedSheet>

      {/* SHEET: Pause / Cancel Retention Flow */}
      <AnimatedSheet
        visible={cancelOpen}
        onClose={() => setCancelOpen(false)}
        theme={theme}
        title="Manage Membership"
        subtitle="Pause temporarily or switch to Free Starter"
      >
        <Text style={{ fontSize: 13, color: theme.textMuted, lineHeight: 19, marginBottom: 16 }}>
          Switching to Starter keeps your 14 core tools forever for ₹0, but disables cloud backup and reduces AI Copilot quota to 5/day.
        </Text>
        <TouchableOpacity
          onPress={handlePauseToggle}
          style={[styles.btnPrimary, { backgroundColor: theme.primaryBg, marginBottom: 10 }]}
        >
          <Text style={[styles.btnPrimaryText, { color: theme.primaryText }]}>
            {paused ? 'Resume Membership' : 'Pause Instead (Keep Data)'}
          </Text>
        </TouchableOpacity>
        {activePlanId !== 'starter' ? (
          <TouchableOpacity
            onPress={handleDowngradeStarter}
            style={[styles.btnSecondary, { borderColor: theme.statusError }]}
          >
            <Text style={{ fontSize: 13, fontWeight: '600', color: theme.statusError }}>
              Switch to Free Starter
            </Text>
          </TouchableOpacity>
        ) : null}
      </AnimatedSheet>
    </SafeAreaView>
  );
}

export default function MembershipApp() {
  return (
    <AppErrorBoundary>
      <MembershipAppInner />
    </AppErrorBoundary>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  toast: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 44 : 12,
    left: 20,
    right: 20,
    zIndex: 99,
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  toastText: { fontSize: 12, fontWeight: '600' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  logoMark: {
    width: 28,
    height: 28,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 15, fontWeight: '600', letterSpacing: -0.2 },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  banner: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  eyebrow: { fontSize: 10, fontWeight: '600', letterSpacing: 0.7 },
  heroPlanName: { fontSize: 20, fontWeight: '600', letterSpacing: -0.4 },
  heroMeta: { fontSize: 12, marginTop: 2 },
  heroPrice: { fontSize: 24, fontWeight: '600', letterSpacing: -0.5 },
  insetStrip: { borderRadius: 8, padding: 12 },
  progressTrack: { height: 5, borderRadius: 3, overflow: 'hidden', marginTop: 6 },
  progressFill: { height: '100%', borderRadius: 3 },
  usageLabel: { fontSize: 12, fontWeight: '500' },
  tabular: { fontVariant: ['tabular-nums'] },
  btnPrimary: {
    height: 42,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  btnPrimaryText: { fontSize: 13, fontWeight: '600' },
  btnSecondary: {
    height: 42,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  btnSecondaryText: { fontSize: 13, fontWeight: '600' },
  btnSmall: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentWrap: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 10,
    padding: 3,
    position: 'relative',
    height: 40,
  },
  segmentThumb: {
    position: 'absolute',
    top: 3,
    bottom: 3,
    width: '48.5%',
    borderRadius: 7,
    borderWidth: 1,
  },
  segmentBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  planTitle: { fontSize: 16, fontWeight: '600', letterSpacing: -0.2 },
  planPrice: { fontSize: 26, fontWeight: '600', letterSpacing: -0.6 },
  divider: { height: StyleSheet.hairlineWidth },
  featureRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 8 },
  rowLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
  },
  sectionTitle: { fontSize: 14, fontWeight: '600', letterSpacing: -0.1 },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  listRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  listRowTitle: { fontSize: 13, fontWeight: '500' },
  chipBtn: {
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingTop: 10,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 8,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetTitle: { fontSize: 16, fontWeight: '600', letterSpacing: -0.2 },
  sheetSubtitle: { fontSize: 12, marginTop: 2 },
  label: { fontSize: 12, fontWeight: '500', marginBottom: 6 },
  input: {
    height: 42,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 13,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  compareHeader: {
    flexDirection: 'row',
    paddingBottom: 8,
    borderBottomWidth: 1,
  },
  compareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
});