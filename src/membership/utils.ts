export const STORAGE_KEY = 'sutradhaar_membership_v2';
export const USER_ID = 'SUT-84921';
export const COMPANY_GSTIN = '29ABCDE1234F1Z5';
export const CODE_REGEX = /^SUTRA-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
export const UPI_REGEX = /^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{2,}$/;
export const TRIAL_DURATION_MS = 3 * 24 * 60 * 60 * 1000;

export const formatINR = (amount: number) => {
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

export const formatDisplayDate = (isoString: string | null) => {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const getDaysRemaining = (isoString: string | null) => {
  if (!isoString) return 0;
  const diffMs = new Date(isoString).getTime() - Date.now();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
};

export const getLiveCountdown = (isoString: string | null) => {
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

export const computeExpiryIso = (cycle: string, daysOverride: number | null = null) => {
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

export const formatActivationInput = (raw: string) => {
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

export const maskCode = (code: string) => {
  const parts = String(code || '').split('-');
  if (parts.length !== 3) return code;
  return `${parts[0]}-••••-${parts[2]}`;
};
