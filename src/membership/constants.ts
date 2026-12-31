import { ShieldCheck, Gem, Crown, Smartphone, CreditCard, Building2 } from 'lucide-react-native';

export const PLANS = [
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

export const PAYMENT_METHODS = [
  { id: 'gpay', brand: 'GPay', label: 'Google Pay', sub: 'arjun@okaxis', status: 'AutoPay Active', icon: Smartphone },
  { id: 'phonepe', brand: 'Pe', label: 'PhonePe', sub: '98XXXXXX14@ybl', status: 'AutoPay Ready', icon: Smartphone },
  { id: 'paytm', brand: 'Paytm', label: 'Paytm UPI', sub: 'arjun.k@paytm', status: 'AutoPay Ready', icon: Smartphone },
  { id: 'card', brand: 'CARD', label: 'Visa / RuPay Card', sub: '•••• 4821', status: 'e-Mandate Active', icon: CreditCard },
  { id: 'netbanking', brand: 'NB', label: 'Net Banking', sub: 'HDFC / ICICI / SBI', status: 'Manual', icon: Building2 },
];

export const COMPARISON_ROWS = [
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

export const INITIAL_HISTORY = [
  {
    id: 'INV-2026-001',
    date: '15 Dec 2026',
    plan: 'Starter (Free on Login)',
    method: 'No Charge',
    amount: 0,
    status: 'Lifetime',
  },
];

export const REMINDER_OPTIONS = [
  { id: '7d', label: '7 days' },
  { id: '3d', label: '3 days' },
  { id: '1d', label: '1 day' },
  { id: 'off', label: 'Off' },
];
