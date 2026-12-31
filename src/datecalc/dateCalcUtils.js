export const THEMES = {
  dark: {
    bg: '#06110e',
    surface: '#0c1f1a',
    surfaceElevated: '#122b24',
    border: '#1b3f35',
    borderLight: '#245245',
    text: '#ecfdf5',
    textMuted: '#6ee7b7',
    textDim: '#4b8270',
    primary: '#10b981',
    primaryDark: '#059669',
    primarySoft: 'rgba(16, 185, 129, 0.16)',
    heroGrad: ['#059669', '#0f766e', '#064e3b'],
    amber: '#f59e0b',
    amberSoft: 'rgba(245, 158, 11, 0.18)',
    weekendBg: 'rgba(100, 116, 139, 0.25)',
    weekendText: '#94a3b8',
    danger: '#f43f5e',
    navBg: '#091713',
  },
  light: {
    bg: '#f0fdf9',
    surface: '#ffffff',
    surfaceElevated: '#ecfdf5',
    border: '#d1fae5',
    borderLight: '#a7f3d0',
    text: '#064e3b',
    textMuted: '#059669',
    textDim: '#5b8276',
    primary: '#059669',
    primaryDark: '#047857',
    primarySoft: 'rgba(5, 150, 105, 0.12)',
    heroGrad: ['#10b981', '#059669', '#0f766e'],
    amber: '#d97706',
    amberSoft: 'rgba(217, 119, 6, 0.14)',
    weekendBg: '#e2e8f0',
    weekendText: '#64748b',
    danger: '#e11d48',
    navBg: '#ffffff',
  },
};

// ============================================================
// HOLIDAY PRESETS (2026 - 2027)
// ============================================================
export const HOLIDAY_PRESETS = {
  IN: [
    { date: '2026-01-26', name: 'Republic Day' },
    { date: '2026-03-04', name: 'Holi' },
    { date: '2026-08-15', name: 'Independence Day' },
    { date: '2026-10-02', name: 'Gandhi Jayanti' },
    { date: '2026-11-08', name: 'Diwali' },
    { date: '2026-12-25', name: 'Christmas' },
    { date: '2027-01-26', name: 'Republic Day' },
  ],
  US: [
    { date: '2026-01-01', name: "New Year's Day" },
    { date: '2026-07-04', name: 'Independence Day' },
    { date: '2026-09-07', name: 'Labor Day' },
    { date: '2026-11-26', name: 'Thanksgiving' },
    { date: '2026-12-25', name: 'Christmas' },
    { date: '2027-01-01', name: "New Year's Day" },
  ],
  UK: [
    { date: '2026-01-01', name: "New Year's Day" },
    { date: '2026-04-03', name: 'Good Friday' },
    { date: '2026-05-25', name: 'Spring Bank Holiday' },
    { date: '2026-08-31', name: 'Summer Bank Holiday' },
    { date: '2026-12-25', name: 'Christmas Day' },
    { date: '2026-12-28', name: 'Boxing Day' },
  ],
};

export const WORKWEEK_OPTIONS = [
  { id: 'std', label: 'Mon–Fri', offDays: [0, 6] },
  { id: 'me', label: 'Sun–Thu', offDays: [5, 6] },
  { id: 'six', label: '6-Day (Sun Off)', offDays: [0] },
  { id: 'four', label: '4-Day (Mon–Thu)', offDays: [0, 5, 6] },
  { id: 'shift', label: 'Rotating Shift', offDays: [] },
];

export const TIMEZONES = [
  { label: 'IST (India +5:30)', offset: 5.5 },
  { label: 'UTC (+0:00)', offset: 0 },
  { label: 'EST (New York -5:00)', offset: -5 },
  { label: 'PST (LA -8:00)', offset: -8 },
  { label: 'GMT (London +0:00)', offset: 0 },
  { label: 'GST (Dubai +4:00)', offset: 4 },
  { label: 'SGT (Singapore +8:00)', offset: 8 },
  { label: 'JST (Tokyo +9:00)', offset: 9 },
];

// ============================================================
// SAFE UTC DATE HELPERS
// ============================================================
export const toISO = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const toTimeStr = (d) => {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
};

export const parseISO = (str) => {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const toUTCms = (str) => {
  const [y, m, d] = str.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

export const formatDisplayDate = (str) => {
  if (!str) return '';
  const d = parseISO(str);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const addDaysToISO = (str, days) => {
  const d = parseISO(str);
  d.setDate(d.getDate() + days);
  return toISO(d);
};

export const calcYMD = (startStr, endStr) => {
  let d1 = parseISO(startStr);
  let d2 = parseISO(endStr);
  if (d1 > d2) [d1, d2] = [d2, d1];
  let years = d2.getFullYear() - d1.getFullYear();
  let months = d2.getMonth() - d1.getMonth();
  let days = d2.getDate() - d1.getDate();
  if (days < 0) {
    months--;
    const prevMonth = new Date(d2.getFullYear(), d2.getMonth(), 0);
    days += prevMonth.getDate();
  }
  if (months < 0) {
    years--;
    months += 12;
  }
  return { years, months, days };
};

// ============================================================
// REUSABLE MINI CALENDAR GRID
// ============================================================
