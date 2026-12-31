export const STORAGE_KEYS = {
  tasks: 'taskflow_v14_tasks',
  projects: 'taskflow_v14_projects',
  smartLists: 'taskflow_v14_smartlists',
  settings: 'taskflow_v14_settings',
};

// --- Constants ---
export const PRIORITIES: Record<string, { label: string; color: string; bg: string }> = {
  high: { label: 'High', color: '#f43f5e', bg: 'rgba(244, 63, 94, 0.14)' },
  medium: { label: 'Medium', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.14)' },
  low: { label: 'Low', color: '#059669', bg: 'rgba(16, 185, 129, 0.14)' },
};

export const REPEAT_OPTIONS = [
  { id: 'none', label: 'One-time' },
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'yearly', label: 'Yearly' },
  { id: 'custom', label: 'Custom' },
];

export const WEEKDAYS = [
  { value: 1, short: 'Mon' },
  { value: 2, short: 'Tue' },
  { value: 3, short: 'Wed' },
  { value: 4, short: 'Thu' },
  { value: 5, short: 'Fri' },
  { value: 6, short: 'Sat' },
  { value: 0, short: 'Sun' },
];

export const KANBAN_COLUMNS = [
  { id: 'todo', label: 'To Do', color: '#94a3b8' },
  { id: 'in_progress', label: 'In Progress', color: '#10b981' },
  { id: 'done', label: 'Done', color: '#047857' },
];

export const TIMELINE_HOURS = Array.from({ length: 24 }, (_, i) => i);
export const PX_PER_MIN = 2;
export const HOUR_HEIGHT = 60 * PX_PER_MIN; // 120
export const TIMELINE_TOTAL_HEIGHT = 24 * HOUR_HEIGHT; // 2880

export const getInitialSettings = () => ({
  darkMode: true,
  compactView: false,
});

// --- Safe Date & Time Helpers ---
