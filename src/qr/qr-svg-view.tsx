import React, { useMemo, forwardRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Rect, Circle, G } from 'react-native-svg';
import ViewShot, { type ViewShotRef } from 'react-native-view-shot';
import { generateQRMatrix } from './qr';

interface Props {
  payload: string;
  fgColor?: string;
  bgColor?: string;
  ecLevel?: string;
  shape?: 'square' | 'rounded' | 'dots';
  badge?: string;
  customBadgeText?: string;
  sizePx?: number;
}

export function buildSvgMarkup(
  payload: string,
  fgColor = '#0f172a',
  bgColor = '#ffffff',
  ecLevel = 'M',
  shape: 'square' | 'rounded' | 'dots' = 'square',
  badge = 'none',
  customBadgeText = 'QR'
) {
  const effectiveEc = badge !== 'none' && (ecLevel === 'L' || ecLevel === 'M') ? 'Q' : ecLevel;
  const { matrix, size } = generateQRMatrix(payload, effectiveEc);
  if (!matrix) return '';

  const quiet = 4;
  const total = size + quiet * 2;
  const centerMin = Math.floor(size * 0.38);
  const centerMax = Math.ceil(size * 0.62);

  let modules = '';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (badge !== 'none' && r >= centerMin && r < centerMax && c >= centerMin && c < centerMax) continue;
      if (matrix[r][c]) {
        const x = c + quiet;
        const y = r + quiet;
        if (shape === 'dots') {
          modules += `<circle cx="${(x + 0.5).toFixed(2)}" cy="${(y + 0.5).toFixed(2)}" r="0.44" fill="${fgColor}"/>`;
        } else if (shape === 'rounded') {
          modules += `<rect x="${x}" y="${y}" width="1.02" height="1.02" rx="0.32" fill="${fgColor}"/>`;
        } else {
          modules += `<rect x="${x}" y="${y}" width="1.03" height="1.03" fill="${fgColor}"/>`;
        }
      }
    }
  }

  let badgeMarkup = '';
  if (badge !== 'none') {
    const bSize = total * 0.22;
    const bPos = (total - bSize) / 2;
    const glyph =
      badge === 'upi' ? '₹'
      : badge === 'wifi' ? 'WiFi'
      : badge === 'event' ? 'CAL'
      : badge === 'geo' ? 'PIN'
      : badge === 'chat' ? 'MSG'
      : badge === 'custom' ? (customBadgeText || 'QR').trim().slice(0, 3).toUpperCase()
      : 'QR';
    badgeMarkup = `
      <rect x="${bPos.toFixed(2)}" y="${bPos.toFixed(2)}" width="${bSize.toFixed(2)}" height="${bSize.toFixed(2)}" rx="2.2" fill="#eef2ff" stroke="#c7d2fe" stroke-width="0.4"/>
      <text x="${(total / 2).toFixed(2)}" y="${(total / 2 + bSize * 0.13).toFixed(2)}" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="${(bSize * 0.36).toFixed(2)}" fill="#3730a3">${glyph}</text>
    `;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="1024" height="1024">
  <rect width="${total}" height="${total}" fill="${bgColor}"/>
  ${modules}
  ${badgeMarkup}
</svg>`;
}

export const QrSvgView = forwardRef<ViewShotRef, Props>(function QrSvgView(
  {
    payload,
    fgColor = '#0f172a',
    bgColor = '#ffffff',
    ecLevel = 'M',
    shape = 'square',
    badge = 'none',
    customBadgeText = 'QR',
    sizePx = 192,
  },
  ref
) {
  const effectiveEc = badge !== 'none' && (ecLevel === 'L' || ecLevel === 'M') ? 'Q' : ecLevel;
  const qr = useMemo(() => generateQRMatrix(payload, effectiveEc), [payload, effectiveEc]);

  if (!qr.matrix) {
    return (
      <View style={[styles.errorBox, { width: sizePx, height: sizePx }]}>
        <Text style={styles.errorText}>{qr.error || 'QR Error'}</Text>
      </View>
    );
  }

  const quiet = 4;
  const total = qr.size + quiet * 2;
  const centerMin = Math.floor(qr.size * 0.38);
  const centerMax = Math.ceil(qr.size * 0.62);

  const glyph =
    badge === 'upi' ? '₹'
    : badge === 'wifi' ? 'WiFi'
    : badge === 'event' ? 'CAL'
    : badge === 'geo' ? 'PIN'
    : badge === 'chat' ? 'MSG'
    : badge === 'custom' ? (customBadgeText || 'QR').trim().slice(0, 3).toUpperCase()
    : 'QR';

  return (
    <ViewShot
      ref={ref}
      options={{ format: 'png', quality: 1, result: 'tmpfile' }}
      style={[styles.wrap, { width: sizePx, height: sizePx, backgroundColor: bgColor }]}
    >
      <Svg width={sizePx} height={sizePx} viewBox={`0 0 ${total} ${total}`}>
        <Rect width={total} height={total} fill={bgColor} />
        <G fill={fgColor}>
          {qr.matrix.map((row, r) =>
            row.map((dark, c) => {
              if (!dark) return null;
              if (badge !== 'none' && r >= centerMin && r < centerMax && c >= centerMin && c < centerMax) return null;
              const x = c + quiet;
              const y = r + quiet;
              if (shape === 'dots') return <Circle key={`${r}-${c}`} cx={x + 0.5} cy={y + 0.5} r={0.44} />;
              if (shape === 'rounded') return <Rect key={`${r}-${c}`} x={x} y={y} width={1.02} height={1.02} rx={0.32} />;
              return <Rect key={`${r}-${c}`} x={x} y={y} width={1.03} height={1.03} />;
            })
          )}
        </G>
      </Svg>
      {badge !== 'none' && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{glyph}</Text>
        </View>
      )}
    </ViewShot>
  );
});

const styles = StyleSheet.create({
  wrap: { borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  errorBox: { borderRadius: 16, backgroundColor: '#fff1f2', alignItems: 'center', justifyContent: 'center', padding: 12 },
  errorText: { color: '#be123c', fontSize: 12, fontWeight: '600', textAlign: 'center' },
  badge: {
    position: 'absolute',
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#eef2ff',
    borderWidth: 1.5,
    borderColor: '#c7d2fe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#3730a3', fontSize: 10, fontWeight: '800' },
});