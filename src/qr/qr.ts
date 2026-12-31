const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(ecLen: number) {
  let poly = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsEncodeBlock(dataBytes: Uint8Array, ecLen: number) {
  const gen = rsGeneratorPoly(ecLen);
  const msg = new Uint8Array(dataBytes.length + ecLen);
  msg.set(dataBytes);
  for (let i = 0; i < dataBytes.length; i++) {
    const coef = msg[i];
    if (coef !== 0) {
      for (let j = 1; j < gen.length; j++) {
        msg[i + j] ^= gfMul(coef, gen[j]);
      }
    }
  }
  return msg.slice(dataBytes.length);
}

const QR_SPECS: Record<
  number,
  Array<{
    total: number;
    ecPerBlock: number;
    b1: number;
    d1: number;
    b2: number;
    d2: number;
    maxBytes: number;
  }>
> = {
  1: [
    { total: 26, ecPerBlock: 7, b1: 1, d1: 19, b2: 0, d2: 0, maxBytes: 17 },
    { total: 26, ecPerBlock: 10, b1: 1, d1: 16, b2: 0, d2: 0, maxBytes: 14 },
    { total: 26, ecPerBlock: 13, b1: 1, d1: 13, b2: 0, d2: 0, maxBytes: 11 },
    { total: 26, ecPerBlock: 17, b1: 1, d1: 9, b2: 0, d2: 0, maxBytes: 7 },
  ],
  2: [
    { total: 44, ecPerBlock: 10, b1: 1, d1: 34, b2: 0, d2: 0, maxBytes: 32 },
    { total: 44, ecPerBlock: 16, b1: 1, d1: 28, b2: 0, d2: 0, maxBytes: 26 },
    { total: 44, ecPerBlock: 22, b1: 1, d1: 22, b2: 0, d2: 0, maxBytes: 20 },
    { total: 44, ecPerBlock: 28, b1: 1, d1: 16, b2: 0, d2: 0, maxBytes: 14 },
  ],
  3: [
    { total: 70, ecPerBlock: 15, b1: 1, d1: 55, b2: 0, d2: 0, maxBytes: 53 },
    { total: 70, ecPerBlock: 26, b1: 1, d1: 44, b2: 0, d2: 0, maxBytes: 42 },
    { total: 70, ecPerBlock: 18, b1: 2, d1: 17, b2: 0, d2: 0, maxBytes: 32 },
    { total: 70, ecPerBlock: 22, b1: 2, d1: 13, b2: 0, d2: 0, maxBytes: 24 },
  ],
  4: [
    { total: 100, ecPerBlock: 20, b1: 1, d1: 80, b2: 0, d2: 0, maxBytes: 78 },
    { total: 100, ecPerBlock: 18, b1: 2, d1: 32, b2: 0, d2: 0, maxBytes: 62 },
    { total: 100, ecPerBlock: 26, b1: 2, d1: 24, b2: 0, d2: 0, maxBytes: 46 },
    { total: 100, ecPerBlock: 16, b1: 4, d1: 9, b2: 0, d2: 0, maxBytes: 34 },
  ],
  5: [
    { total: 134, ecPerBlock: 26, b1: 1, d1: 108, b2: 0, d2: 0, maxBytes: 106 },
    { total: 134, ecPerBlock: 16, b1: 2, d1: 43, b2: 1, d2: 44, maxBytes: 84 },
    { total: 134, ecPerBlock: 18, b1: 2, d1: 15, b2: 2, d2: 16, maxBytes: 60 },
    { total: 134, ecPerBlock: 22, b1: 2, d1: 11, b2: 2, d2: 12, maxBytes: 44 },
  ],
  6: [
    { total: 172, ecPerBlock: 18, b1: 2, d1: 68, b2: 0, d2: 0, maxBytes: 134 },
    { total: 172, ecPerBlock: 24, b1: 4, d1: 27, b2: 0, d2: 0, maxBytes: 106 },
    { total: 172, ecPerBlock: 16, b1: 4, d1: 19, b2: 1, d2: 20, maxBytes: 76 },
    { total: 172, ecPerBlock: 28, b1: 4, d1: 15, b2: 1, d2: 16, maxBytes: 58 },
  ],
  7: [
    { total: 196, ecPerBlock: 20, b1: 2, d1: 78, b2: 0, d2: 0, maxBytes: 154 },
    { total: 196, ecPerBlock: 18, b1: 4, d1: 31, b2: 1, d2: 32, maxBytes: 122 },
    { total: 196, ecPerBlock: 18, b1: 6, d1: 14, b2: 2, d2: 15, maxBytes: 88 },
    { total: 196, ecPerBlock: 26, b1: 4, d1: 13, b2: 1, d2: 14, maxBytes: 64 },
  ],
  8: [
    { total: 242, ecPerBlock: 24, b1: 2, d1: 97, b2: 0, d2: 0, maxBytes: 192 },
    { total: 242, ecPerBlock: 22, b1: 2, d1: 38, b2: 2, d2: 39, maxBytes: 152 },
    { total: 242, ecPerBlock: 22, b1: 4, d1: 18, b2: 4, d2: 19, maxBytes: 110 },
    { total: 242, ecPerBlock: 26, b1: 4, d1: 14, b2: 2, d2: 15, maxBytes: 86 },
  ],
  9: [
    { total: 292, ecPerBlock: 30, b1: 2, d1: 116, b2: 0, d2: 0, maxBytes: 230 },
    { total: 292, ecPerBlock: 22, b1: 3, d1: 36, b2: 2, d2: 37, maxBytes: 180 },
    { total: 292, ecPerBlock: 20, b1: 4, d1: 16, b2: 4, d2: 17, maxBytes: 132 },
    { total: 292, ecPerBlock: 24, b1: 4, d1: 12, b2: 4, d2: 13, maxBytes: 108 },
  ],
  10: [
    { total: 346, ecPerBlock: 18, b1: 2, d1: 68, b2: 2, d2: 69, maxBytes: 271 },
    { total: 346, ecPerBlock: 26, b1: 4, d1: 43, b2: 1, d2: 44, maxBytes: 213 },
    { total: 346, ecPerBlock: 24, b1: 6, d1: 19, b2: 2, d2: 20, maxBytes: 151 },
    { total: 346, ecPerBlock: 28, b1: 6, d1: 15, b2: 2, d2: 16, maxBytes: 121 },
  ],
};

const ALIGNMENT_CENTERS: Record<number, number[]> = {
  1: [],
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
  7: [6, 22, 38],
  8: [6, 24, 42],
  9: [6, 26, 46],
  10: [6, 28, 50],
};

const EC_LEVEL_MAP: Record<string, number> = { L: 0, M: 1, Q: 2, H: 3 };

const FORMAT_INFO_BITS = [
  [0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976],
  [0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0],
  [0x355f, 0x3068, 0x3f31, 0x3a06, 0x24b4, 0x2183, 0x2eda, 0x2bed],
  [0x1689, 0x13be, 0x1ce7, 0x19d0, 0x0762, 0x0255, 0x0d0c, 0x083b],
];

const VERSION_INFO_BITS: Record<number, number> = {
  7: 0x07c94,
  8: 0x085bc,
  9: 0x09a99,
  10: 0x0a4d3,
};

function encodeUtf8(str: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str);
  }
  const utf8: number[] = [];
  for (let i = 0; i < str.length; i++) {
    let c = str.charCodeAt(i);
    if (c < 0x80) utf8.push(c);
    else if (c < 0x800) utf8.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
    else utf8.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
  }
  return new Uint8Array(utf8);
}

function buildCodewords(text: string, ecLevel = 'M') {
  const bytes = encodeUtf8(text || ' ');
  const ecIdx = EC_LEVEL_MAP[ecLevel] ?? 1;

  let chosenVersion = 10;
  for (let v = 1; v <= 10; v++) {
    if (bytes.length <= QR_SPECS[v][ecIdx].maxBytes) {
      chosenVersion = v;
      break;
    }
  }

  const spec = QR_SPECS[chosenVersion][ecIdx];
  const totalDataCodewords = spec.b1 * spec.d1 + spec.b2 * spec.d2;
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4);
  pushBits(bytes.length, chosenVersion < 10 ? 8 : 16);
  for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

  const maxDataBits = totalDataCodewords * 8;
  pushBits(0, Math.min(4, Math.max(0, maxDataBits - bits.length)));
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCodewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i + b];
    dataCodewords.push(byte);
  }

  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (dataCodewords.length < totalDataCodewords) {
    dataCodewords.push(padBytes[padIdx % 2]);
    padIdx++;
  }

  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  let offset = 0;
  for (let b = 0; b < spec.b1; b++) {
    const chunk = dataCodewords.slice(offset, offset + spec.d1);
    offset += spec.d1;
    dataBlocks.push(chunk);
    ecBlocks.push(Array.from(rsEncodeBlock(new Uint8Array(chunk), spec.ecPerBlock)));
  }
  for (let b = 0; b < spec.b2; b++) {
    const chunk = dataCodewords.slice(offset, offset + spec.d2);
    offset += spec.d2;
    dataBlocks.push(chunk);
    ecBlocks.push(Array.from(rsEncodeBlock(new Uint8Array(chunk), spec.ecPerBlock)));
  }

  const interleaved: number[] = [];
  const maxDataLen = Math.max(spec.d1, spec.d2);
  for (let i = 0; i < maxDataLen; i++) {
    for (let blk = 0; blk < dataBlocks.length; blk++) {
      if (i < dataBlocks[blk].length) interleaved.push(dataBlocks[blk][i]);
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (let blk = 0; blk < ecBlocks.length; blk++) {
      interleaved.push(ecBlocks[blk][i]);
    }
  }

  return { version: chosenVersion, ecIdx, codewords: interleaved };
}

function placeFinderPattern(matrix: boolean[][], reserved: boolean[][], r: number, c: number, size: number) {
  for (let dr = -1; dr <= 7; dr++) {
    for (let dc = -1; dc <= 7; dc++) {
      const rr = r + dr;
      const cc = c + dc;
      if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
      let dark = false;
      if (dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6) {
        if (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)) {
          dark = true;
        }
      }
      matrix[rr][cc] = dark;
      reserved[rr][cc] = true;
    }
  }
}

function placeAlignmentPattern(matrix: boolean[][], reserved: boolean[][], centerR: number, centerC: number) {
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const dist = Math.max(Math.abs(dr), Math.abs(dc));
      matrix[centerR + dr][centerC + dc] = dist === 2 || dist === 0;
      reserved[centerR + dr][centerC + dc] = true;
    }
  }
}

function reserveFormatAndVersionAreas(reserved: boolean[][], size: number, version: number) {
  for (let i = 0; i <= 8; i++) {
    if (i < size) {
      reserved[8][i] = true;
      reserved[i][8] = true;
    }
  }
  for (let i = 0; i < 8; i++) reserved[8][size - 1 - i] = true;
  for (let i = 0; i < 7; i++) reserved[size - 1 - i][8] = true;
  if (version >= 7) {
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 3; j++) {
        reserved[i][size - 11 + j] = true;
        reserved[size - 11 + j][i] = true;
      }
    }
  }
}

function applyMaskBit(mask: number, r: number, c: number) {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return false;
  }
}

function writeFormatInfo(matrix: boolean[][], size: number, ecIdx: number, mask: number) {
  const info = FORMAT_INFO_BITS[ecIdx][mask];
  const bits = Array.from({ length: 15 }, (_, i) => ((info >> (14 - i)) & 1) === 1);
  for (let i = 0; i <= 5; i++) matrix[8][i] = bits[i];
  matrix[8][7] = bits[6];
  matrix[8][8] = bits[7];
  matrix[7][8] = bits[8];
  for (let i = 9; i <= 14; i++) matrix[14 - i][8] = bits[i];
  for (let i = 0; i <= 6; i++) matrix[size - 1 - i][8] = bits[i];
  for (let i = 7; i <= 14; i++) matrix[8][size - 15 + i] = bits[i];
}

function writeVersionInfo(matrix: boolean[][], size: number, version: number) {
  if (version < 7) return;
  const info = VERSION_INFO_BITS[version];
  for (let i = 0; i < 18; i++) {
    const bit = ((info >> i) & 1) === 1;
    matrix[Math.floor(i / 3)][size - 11 + (i % 3)] = bit;
    matrix[size - 11 + (i % 3)][Math.floor(i / 3)] = bit;
  }
}

function scoreMatrix(matrix: boolean[][], size: number) {
  let penalty = 0;
  for (let r = 0; r < size; r++) {
    let run = 1;
    for (let c = 1; c < size; c++) {
      if (matrix[r][c] === matrix[r][c - 1]) run++;
      else {
        if (run >= 5) penalty += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) penalty += 3 + (run - 5);
  }
  for (let c = 0; c < size; c++) {
    let run = 1;
    for (let r = 1; r < size; r++) {
      if (matrix[r][c] === matrix[r - 1][c]) run++;
      else {
        if (run >= 5) penalty += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) penalty += 3 + (run - 5);
  }
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = matrix[r][c];
      if (v === matrix[r][c + 1] && v === matrix[r + 1][c] && v === matrix[r + 1][c + 1]) penalty += 3;
    }
  }
  return penalty;
}

export function generateQRMatrix(payload: string, ecLevel = 'M') {
  try {
    const { version, ecIdx, codewords } = buildCodewords(payload || ' ', ecLevel);
    const size = version * 4 + 17;
    const baseMatrix = Array.from({ length: size }, () => new Array(size).fill(false));
    const reserved = Array.from({ length: size }, () => new Array(size).fill(false));

    placeFinderPattern(baseMatrix, reserved, 0, 0, size);
    placeFinderPattern(baseMatrix, reserved, 0, size - 7, size);
    placeFinderPattern(baseMatrix, reserved, size - 7, 0, size);

    for (const r of ALIGNMENT_CENTERS[version] || []) {
      for (const c of ALIGNMENT_CENTERS[version] || []) {
        if (!(r <= 8 && c <= 8) && !(r <= 8 && c >= size - 9) && !(r >= size - 9 && c <= 8)) {
          placeAlignmentPattern(baseMatrix, reserved, r, c);
        }
      }
    }

    for (let i = 8; i < size - 8; i++) {
      const dark = i % 2 === 0;
      if (!reserved[6][i]) { baseMatrix[6][i] = dark; reserved[6][i] = true; }
      if (!reserved[i][6]) { baseMatrix[i][6] = dark; reserved[i][6] = true; }
    }

    const darkRow = 4 * version + 9;
    baseMatrix[darkRow][8] = true;
    reserved[darkRow][8] = true;
    reserveFormatAndVersionAreas(reserved, size, version);

    const dataBits: boolean[] = [];
    for (const cw of codewords) {
      for (let b = 7; b >= 0; b--) dataBits.push(((cw >> b) & 1) === 1);
    }

    let bitIndex = 0;
    let upward = true;
    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col = 5;
      for (let step = 0; step < size; step++) {
        const row = upward ? size - 1 - step : step;
        for (let dCol = 0; dCol <= 1; dCol++) {
          const c = col - dCol;
          if (!reserved[row][c]) {
            baseMatrix[row][c] = bitIndex < dataBits.length ? dataBits[bitIndex] : false;
            bitIndex++;
          }
        }
      }
      upward = !upward;
    }

    let bestMask = 0;
    let bestScore = Infinity;
    let bestMatrix: boolean[][] | null = null;
    for (let mask = 0; mask < 8; mask++) {
      const candidate = baseMatrix.map((row) => [...row]);
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!reserved[r][c] && applyMaskBit(mask, r, c)) candidate[r][c] = !candidate[r][c];
        }
      }
      writeFormatInfo(candidate, size, ecIdx, mask);
      writeVersionInfo(candidate, size, version);
      const score = scoreMatrix(candidate, size);
      if (score < bestScore) {
        bestScore = score;
        bestMask = mask;
        bestMatrix = candidate;
      }
    }

    return { matrix: bestMatrix, size, version, mask: bestMask, error: null as string | null };
  } catch (err: any) {
    return { matrix: null, size: 0, version: 1, mask: 0, error: err?.message || 'QR error' };
  }
}

function hexToRgb(hex = '#000000') {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 0, g: 0, b: 0 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function relativeLuminance({ r, g, b }: { r: number; g: number; b: number }) {
  const f = (c: number) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : Math.pow((c / 255 + 0.055) / 1.055, 2.4));
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function getContrastRatio(fgHex: string, bgHex: string) {
  const l1 = relativeLuminance(hexToRgb(fgHex));
  const l2 = relativeLuminance(hexToRgb(bgHex));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function parseQuery(queryString: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!queryString) return out;
  for (const part of queryString.split('&')) {
    if (!part) continue;
    const [k, v = ''] = part.split('=');
    out[decodeURIComponent(k.replace(/\+/g, ' '))] = decodeURIComponent(v.replace(/\+/g, ' '));
  }
  return out;
}

export function buildUpiPayload({ vpa, name, amount, note, trId, currency = 'INR' }: any) {
  const pairs: string[] = [];
  if (vpa?.trim()) pairs.push(`pa=${encodeURIComponent(vpa.trim())}`);
  if (name?.trim()) pairs.push(`pn=${encodeURIComponent(name.trim())}`);
  if (amount && Number(amount) > 0) pairs.push(`am=${encodeURIComponent(Number(amount).toFixed(2).replace(/\.00$/, ''))}`);
  if (note?.trim()) pairs.push(`tn=${encodeURIComponent(note.trim())}`);
  if (trId?.trim()) pairs.push(`tr=${encodeURIComponent(trId.trim())}`);
  pairs.push(`cu=${encodeURIComponent(currency || 'INR')}`);
  return `upi://pay?${pairs.join('&')}`;
}

export function buildWifiPayload({ ssid, password, security, hidden }: any) {
  const esc = (s = '') => s.replace(/([\\;,:])/g, '\\$1');
  const sec = security || 'WPA';
  return `WIFI:T:${sec};S:${esc((ssid || '').trim())};P:${sec === 'nopass' ? '' : esc(password || '')};H:${hidden ? 'true' : 'false'};;`;
}

export function buildUrlPayload(rawUrl: string) {
  const t = (rawUrl || '').trim();
  if (!t) return '';
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

export function buildVCardPayload({ fullName, phone, email, orgTitle }: any) {
  const n = (fullName || '').trim();
  return [
    'BEGIN:VCARD', 'VERSION:3.0', `FN:${n}`, `N:${n};;;;`,
    orgTitle?.trim() ? `ORG:${orgTitle.trim()}` : '',
    phone?.trim() ? `TEL;TYPE=CELL:${phone.trim()}` : '',
    email?.trim() ? `EMAIL;TYPE=INTERNET:${email.trim()}` : '',
    'END:VCARD',
  ].filter(Boolean).join('\n');
}

export function buildEventPayload({ title, startAt, endAt, location, description }: any) {
  const esc = (s = '') => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
  const fmt = (raw?: string) => {
    if (!raw) return '';
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return raw.replace(/[^0-9T]/g, '');
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  };
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//QR Suite RN//EN', 'BEGIN:VEVENT',
    fmt(startAt) ? `DTSTART:${fmt(startAt)}` : '',
    fmt(endAt || startAt) ? `DTEND:${fmt(endAt || startAt)}` : '',
    `SUMMARY:${esc((title || '').trim())}`,
    location?.trim() ? `LOCATION:${esc(location.trim())}` : '',
    description?.trim() ? `DESCRIPTION:${esc(description.trim())}` : '',
    'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean).join('\r\n');
}

export function buildGeoPayload({ lat, lng, label }: any) {
  const la = (lat || '').trim();
  const lo = (lng || '').trim();
  if (!la && !lo) return '';
  const q = (label || '').trim();
  return q ? `geo:${la || '0'},${lo || '0'}?q=${encodeURIComponent(q)}` : `geo:${la || '0'},${lo || '0'}`;
}

export function buildChatPayload({ channel = 'whatsapp', phone, message }: any) {
  const digits = String(phone || '').replace(/[^\d]/g, '');
  const text = (message || '').trim();
  if (!digits && !text) return '';
  if (channel === 'sms') return `sms:${digits}${text ? `?body=${encodeURIComponent(text)}` : ''}`;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export function decodeQrPayload(rawText: string) {
  const text = String(rawText || '').trim();
  if (/^upi:\/\/pay/i.test(text)) {
    const sp = parseQuery(text.split('?')[1] || '');
    return {
      category: 'upi', categoryLabel: 'UPI Payment', raw: text,
      fields: { vpa: sp.pa || '', payeeName: sp.pn || '', amount: sp.am || '', note: sp.tn || '', trId: sp.tr || '', currency: sp.cu || 'INR' },
    };
  }
  if (/^WIFI:/i.test(text)) {
    const tag = (t: string) => (text.match(new RegExp(`${t}:((?:\\\\.|[^;])*);`, 'i'))?.[1] || '').replace(/\\([\\;,:])/g, '$1');
    return {
      category: 'wifi', categoryLabel: 'Wi-Fi Network', raw: text,
      fields: { security: tag('T') || 'WPA', ssid: tag('S'), password: tag('P'), hidden: tag('H').toLowerCase() === 'true' },
    };
  }
  if (/BEGIN:VCARD/i.test(text)) {
    return {
      category: 'vcard', categoryLabel: 'Contact vCard', raw: text,
      fields: {
        fullName: (text.match(/^FN:(.*)$/im)?.[1] || '').trim(),
        org: (text.match(/^ORG:(.*)$/im)?.[1] || '').trim(),
        phone: (text.match(/^TEL[^:]*:(.*)$/im)?.[1] || '').trim(),
        email: (text.match(/^EMAIL[^:]*:(.*)$/im)?.[1] || '').trim(),
      },
    };
  }
  if (/^https?:\/\/(wa\.me|api\.whatsapp\.com)\b/i.test(text)) {
    const [base, qs] = text.split('?');
    const sp = parseQuery(qs || '');
    return { category: 'chat', categoryLabel: 'WhatsApp Chat', raw: text, fields: { channel: 'whatsapp', phone: base.split('/').pop() || '', message: sp.text || '', url: text } };
  }
  if (/^sms:/i.test(text)) {
    const [p, qs] = text.replace(/^sms:/i, '').split('?');
    const sp = parseQuery(qs || '');
    return { category: 'chat', categoryLabel: 'SMS Message', raw: text, fields: { channel: 'sms', phone: p || '', message: sp.body || '' } };
  }
  if (/BEGIN:VEVENT/i.test(text)) {
    const unesc = (s = '') => s.replace(/\\n/gi, '\n').replace(/\\([\\;,])/g, '$1').trim();
    return {
      category: 'event', categoryLabel: 'Calendar Event', raw: text,
      fields: {
        title: unesc(text.match(/^SUMMARY:(.*)$/im)?.[1]),
        startRaw: (text.match(/^DTSTART[^:]*:(.*)$/im)?.[1] || '').trim(),
        endRaw: (text.match(/^DTEND[^:]*:(.*)$/im)?.[1] || '').trim(),
        location: unesc(text.match(/^LOCATION:(.*)$/im)?.[1]),
        description: unesc(text.match(/^DESCRIPTION:(.*)$/im)?.[1]),
      },
    };
  }
  if (/^geo:/i.test(text)) {
    const [coords, qs] = text.replace(/^geo:/i, '').split('?');
    const [lat, lng] = (coords || '').split(',');
    return { category: 'geo', categoryLabel: 'Geo Location', raw: text, fields: { lat: lat || '', lng: lng || '', label: parseQuery(qs || '').q || '' } };
  }
  if (/^https?:\/\/\S+/i.test(text)) {
    return { category: 'url', categoryLabel: 'Website Link', raw: text, fields: { url: text } };
  }
  return { category: 'text', categoryLabel: 'Text / Note', raw: text, fields: { content: text } };
}