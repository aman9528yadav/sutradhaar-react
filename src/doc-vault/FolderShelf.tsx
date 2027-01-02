import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { DocThumb } from './DocThumb';
import { maskReference } from './shelves';
import type { FolderLayout, FolderMode, ShelfVariant, VaultDoc } from './types';

const MAX_ITEMS = 6;
const SPREAD_TURN = [4, -5, 3, -6, 5, -3];
const SPREAD_DROP = [0.03, -0.04, 0.05, -0.02, 0.04, -0.05];
const PILE_TURN = [0.5, -1.1, 1.5, -0.7, 1.2, -1.6];

function measureFolder(mode: FolderMode, shelfWidth: number) {
  const book = mode === 'book';
  const aspect = book ? 232 / 180 : 176 / 224;
  const w = shelfWidth;
  const h = w * aspect;
  const scale = w / (book ? 180 : 224);
  const tabH = 20 * scale;
  const r = 12 * scale;
  const shoulder = tabH * 0.75;
  const frontTop = book ? tabH : tabH + h * 0.3;
  const frontH = tabH + h - frontTop;
  const tabW = w * 0.42;
  const tabX = book ? 5 * scale + shoulder : w - 5 * scale - shoulder - tabW;
  // Mini card: compact thumbnail + title.
  const docW = (book ? 0.56 : 0.4) * w;
  const docH = docW * 1.12;
  return { book, scale, w, h, tabH, r, shoulder, frontTop, frontH, tabW, tabX, docW, docH };
}

type Geometry = ReturnType<typeof measureFolder>;

function backPath(g: Geometry) {
  const { w, h, tabX, tabW, tabH, shoulder, r } = g;
  const top = tabH;
  const bottom = tabH + h;
  return [
    `M 0 ${top + r}`,
    `Q 0 ${top} ${r} ${top}`,
    `L ${tabX - shoulder} ${top}`,
    `C ${tabX} ${top} ${tabX} 0 ${tabX + shoulder} 0`,
    `L ${tabX + tabW - shoulder} 0`,
    `C ${tabX + tabW} 0 ${tabX + tabW} ${top} ${tabX + tabW + shoulder} ${top}`,
    `L ${w - r} ${top}`,
    `Q ${w} ${top} ${w} ${top + r}`,
    `L ${w} ${bottom - r}`,
    `Q ${w} ${bottom} ${w - r} ${bottom}`,
    `L ${r} ${bottom}`,
    `Q 0 ${bottom} 0 ${bottom - r}`,
    'Z',
  ].join(' ');
}

interface Slot {
  x: number;
  y: number;
  r: number;
  s: number;
}

function hexToRgba(hex: string, alpha: number) {
  const clean = hex.replace('#', '');
  const value = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(value, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

function closedSlot(index: number, g: Geometry): Slot {
  const s = 0.82;
  return {
    x: g.w / 2 - g.docW / 2 + ((index % 3) - 1) * 4 * g.scale,
    y: g.frontTop + 10 * g.scale + index * 1.5 * g.scale,
    r: (index % 2 === 0 ? 1 : -1) * 1.8,
    s,
  };
}

function openSlot(index: number, count: number, g: Geometry, layout: FolderLayout): Slot {
  const mid = (count - 1) / 2;
  const pad = 10 * g.scale;
  const innerW = g.w - pad * 2;

  if (layout === 'stack') {
    const s = Math.min(0.72, (innerW / g.docW) * 0.72);
    return {
      x: g.w / 2 - (g.docW * s) / 2 + (index - mid) * 6 * g.scale,
      y: g.tabH + 10 * g.scale + index * 9 * g.scale,
      r: PILE_TURN[index % 6] * 1.2,
      s,
    };
  }

  const gap = 6 * g.scale;
  // Clamp card size so the whole fan/row stays inside the folder width.
  const fit = Math.min(0.9, (innerW - gap * (count - 1)) / Math.max(1, count * g.docW));
  const cardW = g.docW * fit;
  const step = cardW + gap;
  const totalW = cardW + step * (count - 1);
  const startX = (g.w - totalW) / 2;
  const x = startX + index * step;

  if (layout === 'row') {
    const baseY = g.tabH + 10 * g.scale;
    return { x, y: baseY, r: 0, s: fit };
  }

  // spread: small rotation/drop, but keep x within bounds.
  const maxTilt = 4;
  const turn = SPREAD_TURN[index % 6] * 0.35;
  const clampedTurn = Math.max(-maxTilt, Math.min(maxTilt, turn));
  const yBase = g.tabH + 2 * g.scale;
  return {
    x,
    y: yBase + SPREAD_DROP[index % 6] * g.h * 0.12,
    r: clampedTurn,
    s: fit,
  };
}

interface ShelfCardProps {
  doc: VaultDoc;
  index: number;
  count: number;
  g: Geometry;
  isOpen: boolean;
  open: SharedValue<number>;
  mode: FolderMode;
  layout: FolderLayout;
  masked: boolean;
  isLight: boolean;
  offsetX: number;
  onPress: (doc: VaultDoc) => void;
  onDrop: (doc: VaultDoc, inside: boolean) => void;
}

function ShelfCard({ doc, index, count, g, isOpen, open, mode, layout, masked, isLight, offsetX, onPress, onDrop }: ShelfCardProps) {
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const dragging = useSharedValue(0);

  const closed = closedSlot(index, g);
  const opened = openSlot(index, count, g, layout);
  const isPdf = doc.mimeType === 'application/pdf' || doc.docType === 'PDF';

  const tap = Gesture.Tap()
    .maxDuration(260)
    .onEnd((_e, success) => {
      if (success) runOnJS(onPress)(doc);
    });

  const pan = Gesture.Pan()
    .minDistance(10)
    .onStart(() => {
      dragging.value = 1;
    })
    .onUpdate((e) => {
      dragX.value = e.translationX;
      dragY.value = e.translationY;
    })
    .onEnd((e) => {
      const inside = Math.sqrt(e.translationX * e.translationX + e.translationY * e.translationY) < g.h * 0.55;
      runOnJS(onDrop)(doc, inside);
    })
    .onFinalize(() => {
      dragX.value = withSpring(0, { damping: 18, stiffness: 240 });
      dragY.value = withSpring(0, { damping: 18, stiffness: 240 });
      dragging.value = 0;
    });

  const gesture = Gesture.Exclusive(pan, tap);

  const animStyle = useAnimatedStyle(() => {
    const p = open.value;
    const lift = dragging.value ? 1.04 : 1;
    const tilt = dragging.value ? Math.max(-10, Math.min(10, dragX.value * 0.06)) : 0;
    const openedUp = p > 0.25;
    const pocket = mode !== 'book';
    return {
      transform: [
        { translateX: offsetX + closed.x + (opened.x - closed.x) * p + dragX.value },
        { translateY: closed.y + (opened.y - closed.y) * p + dragY.value },
        { rotate: `${closed.r + (opened.r - closed.r) * p + tilt}deg` },
        { scale: (closed.s + (opened.s - closed.s) * p) * lift },
      ],
      zIndex: dragging.value ? 90 : pocket ? 10 + index : openedUp ? 20 + index : 2 + index,
      elevation: dragging.value ? 12 : pocket ? 2 : openedUp ? 6 : 0,
      opacity: 1,
    };
  });

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[
          styles.card,
          {
            width: g.docW,
            height: g.docH,
            borderRadius: 8 * g.scale,
            padding: 5 * g.scale,
          },
          animStyle,
        ]}
      >
        <View style={[styles.cardPreview, { borderRadius: 5 * g.scale }]}>
          <DocThumb
            doc={doc}
            masked={masked}
            blurRadius={10}
            style={StyleSheet.absoluteFill}
          />
          {isPdf && (
            <View style={styles.pdfBadge}>
              <Text style={styles.pdfBadgeText}>PDF</Text>
            </View>
          )}
        </View>
        <View style={{ marginTop: 4 * g.scale }}>
          <Text numberOfLines={1} style={[styles.cardType, { fontSize: Math.max(6, 7 * g.scale), color: doc.accent || '#2563eb' }]}>
            {doc.docType.toUpperCase()}
          </Text>
          <Text numberOfLines={1} style={[styles.cardTitle, { fontSize: Math.max(7.5, 8.5 * g.scale) }]}>
            {doc.title}
          </Text>
          <Text numberOfLines={1} style={[styles.cardRef, { fontSize: Math.max(6, 7 * g.scale) }]}>
            {maskReference(doc.reference, !masked)}
          </Text>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

interface FolderShelfProps {
  docs: VaultDoc[];
  label: string;
  mode: FolderMode;
  layout: FolderLayout;
  variant: ShelfVariant;
  color: string;
  masked: boolean;
  isLight: boolean;
  shelfWidth: number;
  onItemPress: (doc: VaultDoc) => void;
  onItemDrop?: (doc: VaultDoc, inside: boolean) => void;
}

export function FolderShelf({
  docs,
  label,
  mode,
  layout,
  variant,
  color,
  masked,
  isLight,
  shelfWidth,
  onItemPress,
  onItemDrop,
}: FolderShelfProps) {
  const [isOpen, setIsOpen] = useState(false);
  const open = useSharedValue(0);

  const g = useMemo(() => {
    const base = mode === 'book' ? 210 : 280;
    const w = Math.max(200, Math.min(shelfWidth || 300, base + 40));
    return measureFolder(mode, w);
  }, [mode, shelfWidth]);
  const shape = useMemo(() => backPath(g), [g]);

  const items = docs.slice(0, MAX_ITEMS);

  const toggle = () => {
    if (items.length === 0) return;
    const next = !isOpen;
    setIsOpen(next);
    open.value = withSpring(next ? 1 : 0, { damping: 17, stiffness: 190, mass: 0.85 });
  };

  const frontStyle = useAnimatedStyle(() => {
    // Pocket: front stays put; cards slide up behind it.
    return { transform: [{ translateY: 0 }] };
  });

  const backFill =
    variant === 'glass'
      ? hexToRgba(color, isLight ? 0.22 : 0.28)
      : variant === 'solid'
        ? color
        : '#334155';

  const frontColors: readonly [string, string] =
    variant === 'glass'
      ? isLight
        ? [hexToRgba(color, 0.18), hexToRgba(color, 0.08)]
        : [hexToRgba(color, 0.42), hexToRgba(color, 0.22)]
      : variant === 'solid'
        ? [color, hexToRgba(color, 0.82)]
        : [hexToRgba(color, 0.9), '#1f2937'];

  const frontBorder =
    variant === 'glass'
      ? hexToRgba(color, isLight ? 0.35 : 0.45)
      : isLight
        ? 'rgba(15,23,42,0.12)'
        : 'rgba(255,255,255,0.16)';

  const tabText = isLight ? '#0f172a' : '#e2e8f0';

  const panelW = g.w;
  const totalW = mode === 'book' && isOpen ? panelW * 2 : panelW;
  const rightX = mode === 'book' && isOpen ? panelW : 0;

  return (
    <View style={{ width: totalW, height: g.tabH + g.h, alignSelf: 'center' }}>
      {mode === 'book' && isOpen && (
        <Pressable
          onPress={toggle}
          style={{
            position: 'absolute',
            left: 0,
            top: g.frontTop,
            width: panelW,
            height: g.frontH,
            borderTopLeftRadius: 12 * g.scale,
            borderBottomLeftRadius: 12 * g.scale,
            borderWidth: 1,
            borderColor: frontBorder,
            backgroundColor: hexToRgba(color, 0.55),
            overflow: 'hidden',
            zIndex: 20,
          }}
        >
          <LinearGradient colors={[hexToRgba(color, 0.7), hexToRgba(color, 0.45)]} style={StyleSheet.absoluteFill} />
          <View style={[styles.frontFooter, { paddingHorizontal: 14 * g.scale, paddingBottom: 12 * g.scale }]}>
            <Text style={{ color: 'rgba(255,255,255,0.92)', fontSize: Math.max(9, 11 * g.scale), fontWeight: '700' }}>Tap to close</Text>
            <View style={styles.countBadge}>
              <Text style={{ color: '#ffffff', fontSize: Math.max(8, 10 * g.scale), fontWeight: '800' }}>{items.length}</Text>
            </View>
          </View>
        </Pressable>
      )}

      {/* Folder back + tab */}
      <View style={{ position: 'absolute', left: rightX, top: 0, width: panelW, height: g.tabH + g.h, zIndex: 4 }} pointerEvents="none">
        <Svg width={panelW} height={g.tabH + g.h} viewBox={`0 0 ${g.w} ${g.tabH + g.h}`}>
          <Path d={shape} fill={backFill} stroke={isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.12)'} strokeWidth={1} />
        </Svg>
      </View>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: rightX + g.tabX + g.shoulder * 0.6,
          width: Math.max(24, g.tabW - g.shoulder * 1.2),
          height: g.tabH,
          justifyContent: 'center',
          zIndex: 40,
        }}
      >
        <Text numberOfLines={1} style={{ fontSize: Math.max(7, 9 * g.scale), fontWeight: '800', letterSpacing: 0.4, color: tabText }}>
          {label}
        </Text>
      </View>

      {/* Folder front cover */}
      <Animated.View
        style={[
          {
            position: 'absolute',
            left: rightX,
            top: g.frontTop,
            width: g.w,
            height: g.frontH,
            borderRadius: 12 * g.scale,
            borderWidth: 1,
            borderColor: frontBorder,
            overflow: 'hidden',
            zIndex: 30,
            elevation: 8,
            backfaceVisibility: 'hidden',
          },
          frontStyle,
        ]}
      >
        <LinearGradient
          colors={frontColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        {variant === 'glass' && (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: hexToRgba(color, isLight ? 0.06 : 0.12) }]} />
        )}
        {variant === 'matte' && <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(15,23,42,0.18)' }]} />}
        <View pointerEvents="none" style={[styles.frontFooter, { paddingHorizontal: 14 * g.scale, paddingBottom: 12 * g.scale }]}>
          <Text style={{ color: 'rgba(255,255,255,0.92)', fontSize: Math.max(9, 11 * g.scale), fontWeight: '700' }}>
            {items.length === 0 ? 'Empty' : isOpen ? 'Tap a card' : 'Tap to open'}
          </Text>
          <View style={styles.countBadge}>
            <Text style={{ color: '#ffffff', fontSize: Math.max(8, 10 * g.scale), fontWeight: '800' }}>{items.length}</Text>
          </View>
        </View>
        <Pressable
          onPress={toggle}
          disabled={items.length === 0}
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={`${label} folder, ${items.length} documents, ${isOpen ? 'open' : 'closed'}`}
        />
      </Animated.View>

      {/* Documents */}
      {items.map((doc, index) => (
        <ShelfCard
          key={doc.id}
          doc={doc}
          index={index}
          count={items.length}
          g={g}
          isOpen={isOpen}
          open={open}
          mode={mode}
          layout={layout}
          masked={masked}
          isLight={isLight}
          offsetX={rightX}
          onPress={onItemPress}
          onDrop={(d, inside) => onItemDrop?.(d, inside)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    left: 0,
    top: 0,
    backgroundColor: '#ffffff',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 5,
  },
  cardPreview: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: '#e2e8f0',
  },
  pdfBadge: {
    position: 'absolute',
    right: 4,
    top: 4,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: 'rgba(217,119,6,0.92)',
  },
  pdfBadgeText: { color: '#ffffff', fontSize: 6.5, fontWeight: '800', letterSpacing: 0.4 },
  cardType: { fontWeight: '800', letterSpacing: 0.3 },
  cardTitle: { color: '#0f172a', fontWeight: '700', marginTop: 1 },
  cardRef: { color: '#475569', fontWeight: '600', marginTop: 1 },
  frontFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  countBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(15,23,42,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
});
