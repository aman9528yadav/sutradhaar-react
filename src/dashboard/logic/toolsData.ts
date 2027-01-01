import { ComponentType } from 'react';
import {
  Calculator,
  Calendar,
  ArrowLeftRight,
  Wallet,
  Timer,
  Watch,
  BookOpen,
  Shield,
  Percent,
  Tag,
  Users,
  FolderLock,
  ShieldCheck,
  Sprout,
  QrCode,
  CalendarDays,
  History,
  FileText,
  ListChecks,
  ListTodo,
} from 'lucide-react-native';

export type ToolCategory = 'Finance' | 'Productivity' | 'Utilities';

export interface ToolItem {
  id: string;
  name: string;
  category: ToolCategory;
  component: string;
  icon: ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
}

export const ALL_TOOLS: ToolItem[] = [
  { id: 'calculator', name: 'Calculator', category: 'Utilities', component: 'CalculatorTool', icon: Calculator },
  { id: 'calendar', name: 'Calendar', category: 'Productivity', component: 'CalendarTool', icon: Calendar },
  { id: 'converter', name: 'Unit & FX', category: 'Finance', component: 'UnitConvertorTool', icon: ArrowLeftRight },
  { id: 'budget', name: 'Budget Tracker', category: 'Finance', component: 'BudgetTrackerTool', icon: Wallet },
  { id: 'timer', name: 'Timer', category: 'Productivity', component: 'TimerTool', icon: Timer },
  { id: 'stopwatch', name: 'Stopwatch', category: 'Productivity', component: 'StopwatchTool', icon: Watch },
  { id: 'khata', name: 'Khata', category: 'Finance', component: 'KhataTool', icon: BookOpen },
  { id: 'vault', name: 'Vault', category: 'Utilities', component: 'VaultTool', icon: Shield },
  { id: 'emi', name: 'Loan EMI', category: 'Finance', component: 'LoanEmiTool', icon: Percent },
  { id: 'discount', name: 'Discount', category: 'Finance', component: 'DiscountTool', icon: Tag },
  { id: 'split', name: 'Split Bill', category: 'Finance', component: 'SplitBillTool', icon: Users },
  { id: 'warranty', name: 'Warranty', category: 'Utilities', component: 'WarrantyTool', icon: ShieldCheck },
  { id: 'mandi', name: 'Mandi Bhav', category: 'Finance', component: 'MandiBhavTool', icon: Sprout },
  { id: 'qr', name: 'QR Hub', category: 'Utilities', component: 'QrHubTool', icon: QrCode },
  { id: 'datecalc', name: 'Date Calc', category: 'Productivity', component: 'DateCalcTool', icon: CalendarDays },
  { id: 'history', name: 'History', category: 'Utilities', component: 'HistoryTool', icon: History },
  { id: 'notes', name: 'Notes', category: 'Productivity', component: 'NotesTool', icon: FileText },
  { id: 'habit', name: 'Habit Hub', category: 'Productivity', component: 'HabitTool', icon: ListChecks },
  { id: 'todo', name: 'Todo', category: 'Productivity', component: 'TodoTool', icon: ListTodo },
  { id: 'docvault', name: 'Doc Vault', category: 'Utilities', component: 'DocVaultTool', icon: FolderLock },
];

export const DEFAULT_PINNED_IDS = [
  'calculator',
  'khata',
  'budget',
  'notes',
  'vault',
  'qr',
  'timer',
];

export type WidgetId =
  | 'quickApps'
  | 'ticker'
  | 'calendar'
  | 'financeBento'
  | 'focusRadar'
  | 'vaultMandi'
  | 'pinnedNotes'
  | 'activityFeed';

export interface WidgetConfigItem {
  id: WidgetId;
  label: string;
  visible: boolean;
}

export const DEFAULT_WIDGET_CONFIG: WidgetConfigItem[] = [
  { id: 'quickApps', label: 'Quick Apps Launcher', visible: true },
  { id: 'ticker', label: "Today's Todo", visible: true },
  { id: 'calendar', label: 'Calendar, Panchang & Events', visible: true },
  { id: 'financeBento', label: 'Budget, Khata, EMI & Split', visible: true },
  { id: 'focusRadar', label: 'Daily Focus & Alerts Radar', visible: true },
  { id: 'vaultMandi', label: 'Vault & Mandi Bhav Cards', visible: true },
  { id: 'pinnedNotes', label: 'Pinned Quick Notes', visible: true },
  { id: 'activityFeed', label: 'Recent Tool Activity', visible: true },
];

export interface HabitItem {
  id: string;
  label: string;
  meta: string;
  emoji: string;
  done: boolean;
  color: string;
}

export const INITIAL_HABITS: HabitItem[] = [
  { id: 'hydrate', label: 'Hydrate', meta: '2.5L', emoji: '💧', done: true, color: '#38BDF8' },
  { id: 'study', label: 'Study 2h', meta: '2 hrs', emoji: '🧠', done: false, color: '#A3E635' },
  { id: 'workout', label: 'Workout', meta: '45m', emoji: '💪', done: false, color: '#FBBF24' },
  { id: 'read', label: 'Read', meta: '20 pgs', emoji: '📖', done: false, color: '#F43F5E' },
];

export interface NotificationItem {
  id: string;
  title: string;
  desc: string;
  tag: 'WARRANTY' | 'PANCHANG' | 'FINANCE' | 'MANDI';
  toolId: string;
}

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-warranty',
    title: 'Lenovo ThinkPad Warranty Expiring',
    desc: 'Expires in 6 days (10 Dec 2026) • Tap to view bill',
    tag: 'WARRANTY',
    toolId: 'warranty',
  },
  {
    id: 'notif-panchang',
    title: 'Utpanna Ekadashi Vrat Today',
    desc: 'Abhijit Muhurat: 11:48 AM – 12:30 PM • Parana tomorrow',
    tag: 'PANCHANG',
    toolId: 'calendar',
  },
  {
    id: 'notif-emi',
    title: 'Upcoming Loan EMI Reminder',
    desc: 'Next installment due on 10 Dec • Check amortization',
    tag: 'FINANCE',
    toolId: 'emi',
  },
  {
    id: 'notif-mandi',
    title: 'UP Mandi Bhav Updated',
    desc: 'Wheat ₹2,425/qtl (+1.4%) • Mustard ₹5,650/qtl',
    tag: 'MANDI',
    toolId: 'mandi',
  },
];

export interface QuickNoteItem {
  id: string;
  title: string;
  snippet: string;
  tag: string;
  pinned: boolean;
  locked: boolean;
  words: number;
  updated: string;
}

export const INITIAL_QUICK_NOTES: QuickNoteItem[] = [
  {
    id: 'note-1',
    title: 'Welcome to Samsung Notes Style 🚀',
    snippet: 'Tap here to explore full-screen editor & biometric lock...',
    tag: 'Ideas',
    pinned: true,
    locked: false,
    words: 45,
    updated: '8:14 AM',
  },
  {
    id: 'note-2',
    title: 'Confidential Passwords & Codes',
    snippet: 'Sensitive server access credentials and private recovery...',
    tag: 'Personal',
    pinned: true,
    locked: true,
    words: 45,
    updated: '8:14 AM',
  },
];

export interface ActivityItem {
  id: string;
  toolId: string;
  label: string;
  meta: string;
  time: string;
}

export const INITIAL_ACTIVITY_FEED: ActivityItem[] = [
  { id: 'act-1', toolId: 'budget', label: 'Opened Budget Tracker', meta: '₹0 balance synced', time: '9:38 AM' },
  { id: 'act-2', toolId: 'qr', label: 'Copied UPI ID', meta: 'amanyadav@okaxis', time: '9:15 AM' },
  { id: 'act-3', toolId: 'warranty', label: 'Warranty Alert Triggered', meta: 'Lenovo ThinkPad • 6d left', time: '8:45 AM' },
];
