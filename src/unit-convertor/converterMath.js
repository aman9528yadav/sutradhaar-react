import { Vibration } from 'react-native';
import { UNITS_DATA, UNIT_ALIASES } from './unitsData';

export function triggerHaptic(ms = 10) {
  try {
    if (Platform.OS === 'android') Vibration.vibrate(ms);
  } catch {
    // Ignore
  }
}

export function formatSyncTime(ts) {
  if (!ts || typeof ts !== 'number' || !Number.isFinite(ts)) return 'Offline cached';
  try {
    const d = new Date(ts);
    const hrs = String(d.getHours()).padStart(2, '0');
    const mins = String(d.getMinutes()).padStart(2, '0');
    return `${hrs}:${mins}`;
  } catch {
    return 'Synced';
  }
}

export function parseMathExpressionWithStatus(raw) {
  if (raw === null || raw === undefined) return { value: NaN, status: 'empty' };
  const cleaned = String(raw).replace(/,/g, '').trim();
  if (!cleaned) return { value: NaN, status: 'empty' };
  if (/^[+\-*/^]+$/.test(cleaned)) return { value: NaN, status: 'incomplete' };
  if (!/^[0-9+\-*/().^\s]+$/.test(cleaned)) return { value: NaN, status: 'invalid' };
  if (/[+\-*/^.(]\s*$/.test(cleaned)) return { value: NaN, status: 'incomplete' };

  const tokens = [];
  let i = 0;
  while (i < cleaned.length) {
    const ch = cleaned[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (i < cleaned.length && /[0-9.]/.test(cleaned[i])) {
        if (cleaned[i] === '.') dotCount += 1;
        numStr += cleaned[i];
        i += 1;
      }
      if (dotCount > 1 || numStr === '.') return { value: NaN, status: 'invalid' };
      const parsedNum = Number(numStr);
      if (!Number.isFinite(parsedNum)) return { value: NaN, status: 'invalid' };
      tokens.push({ type: 'num', value: parsedNum });
      continue;
    }
    if ('+-*/^()'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }
    return { value: NaN, status: 'invalid' };
  }

  let pos = 0;
  let hadSyntaxError = false;
  const peek = () => tokens[pos] || null;
  const consume = () => {
    const t = tokens[pos] || null;
    pos += 1;
    return t;
  };

  function parsePrimary() {
    const tok = peek();
    if (!tok) {
      hadSyntaxError = true;
      return NaN;
    }
    if (tok.type === 'num') {
      consume();
      return tok.value;
    }
    if (tok.type === 'op' && tok.value === '(') {
      consume();
      const inner = parseExpression();
      const closeTok = peek();
      if (!closeTok || closeTok.type !== 'op' || closeTok.value !== ')') {
        hadSyntaxError = true;
        return NaN;
      }
      consume();
      return inner;
    }
    hadSyntaxError = true;
    return NaN;
  }

  function parseUnary() {
    const tok = peek();
    if (tok && tok.type === 'op' && (tok.value === '+' || tok.value === '-')) {
      consume();
      const operand = parseUnary();
      return tok.value === '-' ? -operand : operand;
    }
    return parsePrimary();
  }

  function parsePower() {
    const base = parseUnary();
    const tok = peek();
    if (tok && tok.type === 'op' && tok.value === '^') {
      consume();
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseTerm() {
    let left = parsePower();
    while (peek() && peek().type === 'op' && (peek().value === '*' || peek().value === '/')) {
      const op = consume().value;
      const right = parsePower();
      if (op === '*') left *= right;
      else {
        if (right === 0) return NaN;
        left /= right;
      }
    }
    return left;
  }

  function parseExpression() {
    let left = parseTerm();
    while (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  const out = parseExpression();
  if (hadSyntaxError || pos !== tokens.length) return { value: NaN, status: 'incomplete' };
  return typeof out === 'number' && Number.isFinite(out)
    ? { value: out, status: 'valid' }
    : { value: NaN, status: 'invalid' };
}

export function evaluateMathExpression(raw) {
  return parseMathExpressionWithStatus(raw).value;
}

export function convertValue(value, fromUnit, toUnit, category, densityGPerMl = 1.0) {
  if (typeof value !== 'number' || !Number.isFinite(value) || !fromUnit || !toUnit) return NaN;
  if (fromUnit.id === toUnit.id) return value;

  try {
    if (category === 'temperature') {
      let c = value;
      if (fromUnit.id === 'f') c = (value - 32) * (5 / 9);
      else if (fromUnit.id === 'k') c = value - 273.15;

      if (toUnit.id === 'c') return c;
      if (toUnit.id === 'f') return c * (9 / 5) + 32;
      if (toUnit.id === 'k') return c + 273.15;
      return c;
    }

    if (category === 'fuel') {
      if (value <= 0) return 0;
      let kml = value;
      if (fromUnit.id === 'l100km') kml = 100 / value;
      else if (fromUnit.id === 'mpg_us') kml = value * 0.425144;
      else if (fromUnit.id === 'mpg_uk') kml = value * 0.354006;

      if (!Number.isFinite(kml) || kml <= 0) return 0;
      if (toUnit.id === 'kml') return kml;
      if (toUnit.id === 'l100km') return 100 / kml;
      if (toUnit.id === 'mpg_us') return kml / 0.425144;
      if (toUnit.id === 'mpg_uk') return kml / 0.354006;
      return kml;
    }

    const fromFactor =
      typeof fromUnit.factor === 'number' && Number.isFinite(fromUnit.factor) ? fromUnit.factor : 1;
    const toFactor =
      typeof toUnit.factor === 'number' && Number.isFinite(toUnit.factor) && toUnit.factor !== 0
        ? toUnit.factor
        : 1;

    if (category === 'cooking') {
      const safeDensity =
        typeof densityGPerMl === 'number' && Number.isFinite(densityGPerMl) && densityGPerMl > 0
          ? densityGPerMl
          : 1.0;
      let mlVal = value * fromFactor;
      if (fromUnit.kind === 'mass') mlVal = (value * fromFactor) / safeDensity;
      const out = toUnit.kind === 'mass' ? (mlVal * safeDensity) / toFactor : mlVal / toFactor;
      return Number.isFinite(out) ? out : NaN;
    }

    const out = (value * fromFactor) / toFactor;
    return Number.isFinite(out) ? out : NaN;
  } catch {
    return NaN;
  }
}

export function formatConvertedNumber(num, { precision = 'auto', scientific = false, locale = 'en-IN' } = {}) {
  if (typeof num !== 'number' || !Number.isFinite(num)) return '—';
  if (num === 0) return '0';
  const safeLocale = locale === 'en-IN' || locale === 'en-US' ? locale : 'en-IN';
  const abs = Math.abs(num);

  try {
    if (scientific || (precision === 'auto' && (abs >= 1e12 || (abs > 0 && abs < 1e-7)))) {
      const rawExp = precision === 'auto' ? 4 : Number(precision);
      const expDec = Number.isFinite(rawExp) ? Math.min(8, Math.max(0, Math.floor(rawExp))) : 4;
      const expStr = num.toExponential(expDec);
      const parts = expStr.split('e');
      if (parts.length === 2) {
        const mant = parseFloat(parts[0]);
        const exp = parseInt(parts[1], 10);
        if (Number.isFinite(mant) && Number.isFinite(exp)) return `${mant} × 10^${exp}`;
      }
      return expStr;
    }

    if (precision === 'auto') {
      if (abs >= 1) {
        const rounded = Number(num.toPrecision(10));
        return Number.isFinite(rounded)
          ? rounded.toLocaleString(safeLocale, { maximumFractionDigits: 6 })
          : String(num);
      }
      const small = Number(num.toPrecision(6));
      return Number.isFinite(small) ? small.toString() : String(num);
    }

    const pNum = Number(precision);
    const dec = Number.isFinite(pNum) ? Math.min(8, Math.max(0, Math.floor(pNum))) : 2;
    const factor = 10 ** dec;
    const rounded = Math.round(num * factor) / factor;
    return Number.isFinite(rounded)
      ? rounded.toLocaleString(safeLocale, { minimumFractionDigits: dec, maximumFractionDigits: dec })
      : '—';
  } catch {
    return String(num);
  }
}

export function formatIndianWords(num) {
  if (typeof num !== 'number' || !Number.isFinite(num)) return null;
  const abs = Math.abs(num);
  if (abs < 1000 || abs >= 1e13) return null;
  try {
    const whole = Math.floor(abs);
    const crore = Math.floor(whole / 10000000);
    const lakh = Math.floor((whole % 10000000) / 100000);
    const thousand = Math.floor((whole % 100000) / 1000);
    const rest = whole % 1000;
    const parts = [];
    if (crore > 0) parts.push(`${crore.toLocaleString('en-IN')} Crore`);
    if (lakh > 0) parts.push(`${lakh} Lakh`);
    if (thousand > 0) parts.push(`${thousand} Thousand`);
    if (rest > 0 && parts.length < 3) parts.push(`${rest}`);
    if (parts.length === 0) return null;
    return `${num < 0 ? 'Minus ' : ''}${parts.join(' ')}`;
  } catch {
    return null;
  }
}

export function getCompoundOutput(value, fromUnit, category) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || !fromUnit) return null;
  const factor = typeof fromUnit.factor === 'number' && Number.isFinite(fromUnit.factor) ? fromUnit.factor : 1;
  if (category === 'length') {
    const meters = value * factor;
    const totalInches = meters / 0.0254;
    if (totalInches >= 12 && totalInches <= 12000) {
      const feet = Math.floor(totalInches / 12);
      const inches = Number((totalInches % 12).toFixed(2));
      return `${feet} ft ${inches} in`;
    }
    if (meters >= 1 && meters <= 10000) {
      const mW = Math.floor(meters);
      const cmR = Number(((meters - mW) * 100).toFixed(1));
      return cmR > 0 ? `${mW} m ${cmR} cm` : null;
    }
  }
  if (category === 'weight') {
    const grams = value * factor;
    if (grams >= 1000 && grams <= 1000000) {
      const kg = Math.floor(grams / 1000);
      const remG = Number((grams % 1000).toFixed(1));
      return remG > 0 ? `${kg} kg ${remG} g` : null;
    }
  }
  if (category === 'time') {
    const sec = value * factor;
    if (sec >= 60 && sec <= 86400 * 30) {
      const hrs = Math.floor(sec / 3600);
      const mins = Number(((sec % 3600) / 60).toFixed(1));
      if (hrs > 0 && mins > 0) return `${hrs} hr ${mins} min`;
    }
  }
  return null;
}

export function getRealWorldScaleCue(value, fromUnit, category) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || !fromUnit) return null;
  const factor = typeof fromUnit.factor === 'number' && Number.isFinite(fromUnit.factor) ? fromUnit.factor : 1;
  if (category === 'area') {
    const sqm = value * factor;
    if (sqm >= 180 && sqm <= 1500) return `≈ ${(sqm / 261.29).toFixed(2)} standard tennis courts`;
    if (sqm > 1500 && sqm <= 35000) return `≈ ${(sqm / 7140).toFixed(2)} international football fields`;
    if (sqm >= 10 && sqm < 180) return `≈ ${(sqm / 13.5).toFixed(1)} car parking spaces`;
  }
  if (category === 'length') {
    const meters = value * factor;
    if (meters >= 15 && meters <= 250) return `≈ ${(meters / 72.5).toFixed(2)}× height of Qutub Minar (72.5 m)`;
    if (meters > 250 && meters <= 5000) return `≈ ${(meters / 50).toFixed(1)} Olympic swimming pool lengths`;
  }
  if (category === 'weight') {
    const grams = value * factor;
    if (grams >= 5 && grams <= 500) return `≈ ${(grams / 11.6638).toFixed(2)} Indian Gold Tolas`;
    if (grams >= 10000 && grams <= 250000) return `≈ ${(grams / 50000).toFixed(2)} standard 50 kg cement bags`;
  }
  if (category === 'volume') {
    const liters = value * factor;
    if (liters >= 250 && liters <= 15000) return `≈ ${(liters / 1000).toFixed(2)} overhead home water tanks (1,000 L)`;
  }
  return null;
}

export function parseNaturalLanguageConversion(queryStr, customUnitsByCat = {}) {
  const cleaned = String(queryStr || '')
    .trim()
    .toLowerCase()
    .replace(/\bsq\.?\s*(ft|feet)\b/g, 'sqft')
    .replace(/\bsq\.?\s*(yd|yard|yards|gaj)\b/g, 'sqyd')
    .replace(/\bsq\.?\s*(m|meter|meters)\b/g, 'sqm')
    .replace(/\bkm\/h\b/g, 'kmph')
    .replace(/\bkm\/l\b/g, 'kml');
  if (!cleaned) return null;

  const compoundMatch = cleaned.match(
    /^([0-9.]+)\s*(?:ft|foot|feet|')\s*([0-9.]+)\s*(?:in|inch|inches|")?\s*(?:to|in|into|as|=)\s*([a-z0-9²³°/]+)$/
  );
  if (compoundMatch) {
    const ftVal = parseFloat(compoundMatch[1]) || 0;
    const inVal = parseFloat(compoundMatch[2]) || 0;
    const resolvedTo = UNIT_ALIASES[compoundMatch[3].trim()];
    if (resolvedTo && resolvedTo[0] === 'length') {
      const totalFt = ftVal + inVal / 12;
      return {
        category: 'length',
        fromUnitId: 'ft',
        toUnitId: resolvedTo[1],
        rawInput: String(Number(totalFt.toPrecision(8))),
        compound: { major: String(ftVal), minor: String(inVal) },
      };
    }
  }

  const stdMatch = cleaned.match(
    /^([0-9.+\-*/^()\s]+?)\s*([a-z²³°/]+)\s*(?:to|in|into|as|=|->|→)\s*([a-z²³°/]+)$/
  );
  if (!stdMatch) return null;

  const numPart = stdMatch[1].trim();
  const fromToken = stdMatch[2].trim();
  const toToken = stdMatch[3].trim();

  const resolveUnitToken = (token, preferredCat = null) => {
    if (preferredCat && UNITS_DATA[preferredCat]) {
      const directInCat = UNITS_DATA[preferredCat].find(
        (u) => u.id === token || u.symbol.toLowerCase() === token || u.name.toLowerCase() === token
      );
      if (directInCat) return [preferredCat, directInCat.id];
    }
    if (UNIT_ALIASES[token]) return UNIT_ALIASES[token];
    for (const [catKey, list] of Object.entries(UNITS_DATA)) {
      const customList = Array.isArray(customUnitsByCat?.[catKey]) ? customUnitsByCat[catKey] : [];
      const found = [...list, ...customList].find(
        (u) => u.id === token || u.symbol.toLowerCase() === token || u.name.toLowerCase() === token
      );
      if (found) return [catKey, found.id];
    }
    return null;
  };

  const fromRes = resolveUnitToken(fromToken);
  if (!fromRes) return null;
  const toRes = resolveUnitToken(toToken, fromRes[0]);
  if (!toRes || fromRes[0] !== toRes[0]) return null;

  return {
    category: fromRes[0],
    fromUnitId: fromRes[1],
    toUnitId: toRes[1],
    rawInput: numPart,
    compound: null,
  };
}

// ============================================================================
// 6. MAIN REACT NATIVE COMPONENT
// ============================================================================

/**
 * @param {{ onBack?: () => void, isDark?: boolean }} props
 */
