// Budget constants, default (empty) state & pure formatting/math utilities.

// ============================================================================
// 1. CONSTANTS, CURRENCIES & DEFAULTS
// ============================================================================

export const STORAGE_KEY = 'arthaflow_fintech_v3';

export const CURRENCIES: Record<string, { symbol: string; code: string; name: string; locale: string; rateToINR: number }> = {
  INR: { symbol: '₹', code: 'INR', name: 'Indian Rupee', locale: 'en-IN', rateToINR: 1 },
  USD: { symbol: '$', code: 'USD', name: 'US Dollar', locale: 'en-US', rateToINR: 84.2 },
  EUR: { symbol: '€', code: 'EUR', name: 'Euro', locale: 'de-DE', rateToINR: 91.5 },
  GBP: { symbol: '£', code: 'GBP', name: 'British Pound', locale: 'en-GB', rateToINR: 107.1 },
  AED: { symbol: 'د.إ', code: 'AED', name: 'UAE Dirham', locale: 'en-AE', rateToINR: 22.9 },
  SGD: { symbol: 'S$', code: 'SGD', name: 'Singapore Dollar', locale: 'en-SG', rateToINR: 62.8 },
};

export const DEFAULT_CATEGORIES = [
  { id: 'cat_food', name: 'Food & Dining', type: 'expense', icon: 'Utensils', color: '#f97316', bgLight: '#ffedd5', bgDark: '#431407', subs: ['Groceries', 'Swiggy/Zomato', 'Restaurants', 'Coffee & Snacks'], bucket: 'needs' },
  { id: 'cat_housing', name: 'Housing & Rent', type: 'expense', icon: 'Home', color: '#6366f1', bgLight: '#e0e7ff', bgDark: '#1e1b4b', subs: ['House Rent', 'Maintenance', 'Home Repairs', 'Furnishing'], bucket: 'needs' },
  { id: 'cat_transport', name: 'Transportation', type: 'expense', icon: 'Car', color: '#0ea5e9', bgLight: '#e0f2fe', bgDark: '#082f49', subs: ['Fuel / Petrol', 'Metro / Train', 'Uber / Ola', 'Vehicle Service'], bucket: 'needs' },
  { id: 'cat_bills', name: 'Bills & Utilities', type: 'expense', icon: 'Zap', color: '#eab308', bgLight: '#fef3c7', bgDark: '#451a03', subs: ['Electricity', 'Jio/Airtel Fiber', 'Mobile Recharge', 'Water & Gas'], bucket: 'needs' },
  { id: 'cat_shopping', name: 'Shopping', type: 'expense', icon: 'ShoppingBag', color: '#ec4899', bgLight: '#fce7f3', bgDark: '#500724', subs: ['Clothing', 'Electronics', 'Amazon/Flipkart', 'Home Decor'], bucket: 'wants' },
  { id: 'cat_health', name: 'Healthcare', type: 'expense', icon: 'HeartPulse', color: '#10b981', bgLight: '#d1fae5', bgDark: '#022c22', subs: ['Medicines', 'Doctor Visit', 'Lab Tests', 'Fitness & Gym'], bucket: 'needs' },
  { id: 'cat_entertainment', name: 'Entertainment', type: 'expense', icon: 'Film', color: '#8b5cf6', bgLight: '#ede9fe', bgDark: '#2e1065', subs: ['Movies', 'Events', 'Gaming', 'Outings'], bucket: 'wants' },
  { id: 'cat_subscriptions', name: 'Subscriptions', type: 'expense', icon: 'Tv', color: '#14b8a6', bgLight: '#ccfbf1', bgDark: '#042f2e', subs: ['Netflix / Prime', 'Spotify / YouTube', 'iCloud / Google One', 'News & Apps'], bucket: 'wants' },
  { id: 'cat_education', name: 'Education', type: 'expense', icon: 'GraduationCap', color: '#3b82f6', bgLight: '#dbeafe', bgDark: '#172554', subs: ['Courses', 'Books', 'Certifications', 'Tuition'], bucket: 'needs' },
  { id: 'cat_travel', name: 'Travel', type: 'expense', icon: 'Plane', color: '#f43f5e', bgLight: '#ffe4e6', bgDark: '#4c0519', subs: ['Flights / IRCTC', 'Hotels', 'Holiday Packages', 'Weekend Trips'], bucket: 'wants' },
  { id: 'cat_personal', name: 'Personal & Gifts', type: 'expense', icon: 'User', color: '#64748b', bgLight: '#f1f5f9', bgDark: '#1e293b', subs: ['Salon & Grooming', 'Gifts', 'Donations', 'Misc'], bucket: 'wants' },
  { id: 'cat_salary', name: 'Salary', type: 'income', icon: 'Briefcase', color: '#10b981', bgLight: '#d1fae5', bgDark: '#022c22', subs: ['Monthly Salary', 'Annual Bonus', 'Reimbursement'] },
  { id: 'cat_freelance', name: 'Freelancing', type: 'income', icon: 'Smartphone', color: '#6366f1', bgLight: '#e0e7ff', bgDark: '#1e1b4b', subs: ['Consulting', 'Design/Dev Project', 'Retainer'] },
  { id: 'cat_business', name: 'Business Income', type: 'income', icon: 'Building2', color: '#0ea5e9', bgLight: '#e0f2fe', bgDark: '#082f49', subs: ['Sales Revenue', 'Commission', 'Profit Share'] },
  { id: 'cat_investments', name: 'Investments & Interest', type: 'income', icon: 'TrendingUp', color: '#8b5cf6', bgLight: '#ede9fe', bgDark: '#2e1065', subs: ['Mutual Fund / Dividend', 'FD / Savings Interest', 'Stock Gains'] },
  { id: 'cat_rental', name: 'Rental & Cashback', type: 'income', icon: 'Percent', color: '#f59e0b', bgLight: '#fef3c7', bgDark: '#451a03', subs: ['House Rent Received', 'UPI / Card Cashback', 'Other Income'] },
];

export const PAYMENT_METHODS = ['UPI', 'Debit Card', 'Credit Card', 'NetBanking', 'Cash', 'Auto-Debit / NACH'];

export const DEFAULT_WIDGET_ORDER = [
  { id: 'quick_actions', label: 'Quick Actions', visible: true },
  { id: 'cashflow_chart', label: 'Income vs Expense Trend', visible: true },
  { id: 'budget_overview', label: 'Monthly Budget Progress', visible: true },
  { id: 'smart_insights', label: 'Smart Financial Insights', visible: true },
  { id: 'category_donut', label: 'Expense Category Breakdown', visible: true },
  { id: 'goals_preview', label: 'Savings Goals Progress', visible: true },
  { id: 'upcoming_bills', label: 'Upcoming Bills', visible: true },
  { id: 'recent_txns', label: 'Recent Transactions', visible: true },
];

export function getRelativeDateStr(daysOffset: number) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().split('T')[0];
}


export function createEmptyState() {
  return {
    settings: {
      currency: 'INR',
      dateFormat: 'DD MMM YYYY',
      theme: 'light',
      smartInsights: true,
      budgetRollover: false,
      dailyLimit: 2000,
    },
    widgetOrder: DEFAULT_WIDGET_ORDER,
    categories: DEFAULT_CATEGORIES,
    accounts: [
      { id: 'acc_default_bank', name: 'Primary Bank Account', type: 'Bank Account', institution: 'Main Savings/Salary', openingBalance: 0, balance: 0, color: '#0284c7' },
      { id: 'acc_default_cash', name: 'Cash Wallet', type: 'Cash', institution: 'Physical Cash', openingBalance: 0, balance: 0, color: '#10b981' },
    ],
    transactions: [],
    budgets: { monthlyTotal: 50000, weeklyLimit: 12500, dailyLimit: 2000, categoryBudgets: {} },
    bills: [],
    goals: [],
  };
}

// ============================================================================
// 2. FINANCIAL MATH & FORMATTING UTILITIES
// ============================================================================

export function formatMoney(amount: number, currencyCode = 'INR', compact = false) {
  const curr = CURRENCIES[currencyCode] || CURRENCIES.INR;
  const converted = (Number(amount) || 0) / curr.rateToINR;
  const absVal = Math.abs(converted);
  const sign = converted < 0 ? '-' : '';

  if (compact && currencyCode === 'INR') {
    if (absVal >= 10000000) return `${sign}₹${(absVal / 10000000).toFixed(2)}Cr`;
    if (absVal >= 100000) return `${sign}₹${(absVal / 100000).toFixed(2)}L`;
    if (absVal >= 1000) return `${sign}₹${(absVal / 1000).toFixed(1)}K`;
  } else if (compact) {
    if (absVal >= 1000000) return `${sign}${curr.symbol}${(absVal / 1000000).toFixed(2)}M`;
    if (absVal >= 1000) return `${sign}${curr.symbol}${(absVal / 1000).toFixed(1)}K`;
  }

  try {
    return `${sign}${curr.symbol}${absVal.toLocaleString(curr.locale, {
      minimumFractionDigits: absVal % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    })}`;
  } catch {
    return `${sign}${curr.symbol}${absVal.toFixed(0)}`;
  }
}

export function formatDateDisplay(dateStr: string, format = 'DD MMM YYYY') {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  if (isNaN(d.getTime())) return dateStr;
  const day = String(d.getDate()).padStart(2, '0');
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthNum = String(d.getMonth() + 1).padStart(2, '0');
  const monthShort = monthNames[d.getMonth()];
  const year = d.getFullYear();

  if (format === 'DD/MM/YYYY') return `${day}/${monthNum}/${year}`;
  if (format === 'YYYY-MM-DD') return `${year}-${monthNum}-${day}`;
  return `${day} ${monthShort} ${year}`;
}

export function getIndianFinancialYearRange() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const fyStartYear = month >= 3 ? year : year - 1;
  return {
    start: `${fyStartYear}-04-01`,
    end: `${fyStartYear + 1}-03-31`,
    label: `FY ${fyStartYear}-${String(fyStartYear + 1).slice(-2)}`,
  };
}

