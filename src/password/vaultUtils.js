export const PASSPHRASE_WORDS = [
  'amber', 'anchor', 'atlas', 'autumn', 'bamboo', 'beacon', 'breeze', 'canyon',
  'cedar', 'cipher', 'cobalt', 'comet', 'coral', 'cosmos', 'crystal', 'ember',
  'falcon', 'fjord', 'forest', 'glacier', 'harbor', 'horizon', 'indigo', 'island',
  'jasper', 'lagoon', 'lantern', 'meadow', 'meteor', 'nebula', 'oasis', 'olive',
  'onyx', 'orbit', 'pebble', 'phoenix', 'prism', 'quartz', 'ripple', 'rocket',
  'saffron', 'solstice', 'spruce', 'summit', 'timber', 'velvet', 'voyage', 'zenith',
];

// Starts empty with zero dummy data
export const INITIAL_CREDENTIALS = [];

export const CATEGORIES = ['All', 'Favorites', 'Social', 'Finance', 'Work', 'Apps'];
export const FORM_CATEGORIES = ['Social', 'Finance', 'Work', 'Apps'];

export function computeTotpCode(secret = '', timeStep = 0) {
  if (!secret || !secret.trim()) return null;
  const clean = secret.replace(/\s+/g, '').toUpperCase();
  let hash = 2166136261;
  const seed = `${clean}:${timeStep}`;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const codeNum = Math.abs(hash) % 1000000;
  return String(codeNum).padStart(6, '0');
}

export function evaluatePasswordStrength(password = '') {
  if (!password) {
    return { score: 0, label: 'Empty', tier: 'weak', bars: 0, isShortOrPin: false };
  }

  const isNumericOnly = /^[0-9]+$/.test(password);
  const isShortOrPin = password.length < 8 || (isNumericOnly && password.length <= 6);

  if (isNumericOnly && password.length <= 6) {
    return {
      score: password.length >= 6 ? 34 : 22,
      label: password.length === 4 ? '4-Digit PIN' : 'Short PIN',
      tier: 'fair',
      bars: 2,
      isShortOrPin: true,
    };
  }

  let score = 0;
  if (password.length >= 4) score += 8;
  if (password.length >= 8) score += 18;
  if (password.length >= 12) score += 20;
  if (password.length >= 16) score += 14;
  if (/[a-z]/.test(password)) score += 10;
  if (/[A-Z]/.test(password)) score += 10;
  if (/[0-9]/.test(password)) score += 10;
  if (/[^A-Za-z0-9]/.test(password)) score += 10;

  const lower = password.toLowerCase();
  if (['password', '1234', '123456', 'qwerty', 'admin'].some((p) => lower.includes(p))) {
    score = Math.min(score, 25);
  }
  if (password.length < 8) {
    score = Math.min(score, 42);
  } else if (password.length < 10) {
    score = Math.min(score, 62);
  }

  score = Math.min(100, Math.max(8, score));

  if (score >= 78) {
    return { score, label: 'Strong', tier: 'strong', bars: 4, isShortOrPin };
  }
  if (score >= 48) {
    return { score, label: 'Fair', tier: 'fair', bars: 2, isShortOrPin };
  }
  return { score, label: password.length < 8 ? 'Short' : 'Weak', tier: 'weak', bars: 1, isShortOrPin };
}

export function generateSecurePassword({ length = 16, uppercase, lowercase, numbers, symbols }) {
  const safeLength = Math.max(4, Math.min(32, Number(length) || 4));
  const upperSet = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lowerSet = 'abcdefghijkmnpqrstuvwxyz';
  const numberSet = '0123456789';
  const symbolSet = '!@#$%^&*()-_=+[]{};:,.?';

  const activePools = [];
  if (uppercase) activePools.push(upperSet);
  if (lowercase) activePools.push(lowerSet);
  if (numbers) activePools.push(numberSet);
  if (symbols) activePools.push(symbolSet);

  if (activePools.length === 0) {
    activePools.push(numberSet);
  }

  const combined = activePools.join('');
  const getRandomIdx = (max) => Math.floor(Math.random() * max);

  const chars = [];
  activePools.forEach((pool) => {
    if (chars.length < safeLength) {
      chars.push(pool[getRandomIdx(pool.length)]);
    }
  });

  while (chars.length < safeLength) {
    chars.push(combined[getRandomIdx(combined.length)]);
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = getRandomIdx(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join('');
}

export function generatePassphrase(wordCount = 4, includeNumber = true) {
  const safeWords = Math.max(3, Math.min(6, Number(wordCount) || 4));
  const getRandomIdx = (max) => Math.floor(Math.random() * max);

  const chosen = [];
  for (let i = 0; i < safeWords; i++) {
    const rawWord = PASSPHRASE_WORDS[getRandomIdx(PASSPHRASE_WORDS.length)];
    chosen.push(rawWord.charAt(0).toUpperCase() + rawWord.slice(1));
  }

  if (includeNumber) {
    const num = 10 + getRandomIdx(90);
    return `${chosen.join('-')}-${num}`;
  }
  return chosen.join('-');
}

