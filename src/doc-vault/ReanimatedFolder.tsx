import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { FileText } from 'lucide-react-native';
import type { VaultDoc } from './types';

const MAX_ITEMS = 6;
const SPREAD_TURN = [4, -5, 3, -6, 5, -3];

const maskReference = (ref?: string, reveal = false) => {
  const clean = (ref || '').trim();
  if (!clean) return 'No ref';
  if (reveal) return clean;
  const last4 = clean.slice(-4);
  return `•••• ${last4}`;
};

type FolderVariant = 'glass' | 'solid' | 'matte';

interface ReanimatedFolderProps {
  docs: VaultDoc[];
  label: string;
  mode?: 'flap';
  variant: FolderVariant;
  color: string;
  masked: boolean;
  isLight: boolean;
  onItemPress: (doc: VaultDoc) => void;
  onItemDrop?: (doc: VaultDoc, inside: boolean) => void;
}

function clamp(n: number, min: number, max: number) {
  'worklet';
  return Math.min(max, Math.max(min, n));
}

function measureFolder(size: number) {
  const w = 190 * size;
  const h = 120 * size;
  const tabH = 18 * size;
  const frontTop = tabH + 10 * size;
  const frontH = h - 10 * size;
  const docW = w * 0.44;
  const docH = h * 0.58;
  return { w, h, tabH, frontTop, frontH, docW, docH, scale: size };
}

function backPath(g: ReturnType<typeof measureFolder>) {
  const r = 10 * g.scale;
  const tabW = g.w * 0.42;
  const tabX = 16 * g.scale;
  const y = g.tabH;
  return {
    d: [
      `M ${r} ${y}`,
      `L ${tabX} ${y}`,
      `L ${tabX + 10 * g.scale} ${4 * g.scale}`,
      `Q ${tabX + 14 * g.scale} 0 ${tabX + 22 * g.scale} 0`,
      `L ${tabX + tabW - 18 * g.scale} 0`,
      `Q ${tabX + tabW - 8 * g.scale} 0 ${tabX + tabW} ${y}`,
      `L ${g.w - r} ${y}`,
      `Q ${g.w} ${y} ${g.w} ${y + r}`,
      `L ${g.w} ${y + g.h - r}`,
      `Q ${g.w} ${y + g.h} ${g.w - r} ${y + g.h}`,
      `L ${r} ${y + g.h}`,
      `Q 0 ${y + g.h} 0 ${y + g.h - r}`,
      `L 0 ${y + r}`,
      `Q 0 ${y} ${r} ${y} Z`,
    ].join(' '),
  };
}

interface ReanimatedCardProps {
  doc: VaultDoc;
  index: number;
  count: number;
  isOpen: boolean;
  g: ReturnType<typeof measureFolder>;
  masked: boolean;
  onPress: (doc: VaultDoc) => void;
  onDrop: (doc: VaultDoc, inside: boolean) => void;
}

function ReanimatedCard({ doc, index, count, isOpen, g, masked, onPress, onDrop }: ReanimatedCardProps) {
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const dragging = useSharedValue(0);

  const slot = useMemo(() => {
    const mid = (count - 1) / 2;
    if (!isOpen) {
      return {
        x: g.w / 2 + ((index % 3) - 1) * 12 * g.scale - g.docW / 2,
        y: g.frontTop + 10 * g.scale,
        r: (index % 2 === 0 ? 1 : -1) * 2.5,
        s: 0.9,
      };
    }
    const gap = 8 * g.scale;
    const fit = clamp((g.w - 16 * g.scale - gap * (count - 1)) / Math.max(1, count * g.docW), 0.62, 0.84);
    const step = g.docW * fit + gap;
    return {
      x: g.w / 2 + (index - mid) * step - g.docW / 2,
      y: Math.max(2, g.tabH - 8 * g.scale),
      r: SPREAD_TURN[index % 6] * 0.45,
      s: fit,
    };
  }, [count, g, index, isOpen]);

  const tap = Gesture.Tap()
    .maxDuration(250)
    .onEnd(() => {
      runOnJS(onPress)(doc);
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
      const distance = Math.sqrt(e.translationX * e.translationX + e.translationY * e.translationY);
      const inside = distance < g.h * 0.55;
      dragX.value = withSpring(0, { damping: 18, stiffness: 240 });
      dragY.value = withSpring(0, { damping: 18, stiffness: 240 });
      dragging.value = 0;
      runOnJS(onDrop)(doc, inside);
    })
    .onFinalize(() => {
      dragX.value = withSpring(0, { damping: 18, stiffness: 240 });
      dragY.value = withSpring(0, { damping: 18, stiffness: 240 });
      dragging.value = 0;
    });

  const gesture = Gesture.Exclusive(pan, tap);

  const animStyle = useAnimatedStyle(() => {
    const lift = dragging.value ? 1.04 : 1;
    const tilt = dragging.value ? clamp(dragX.value * 0.06, -10, 10) : 0;
    return {
      transform: [
        { translateX: withSpring(slot.x, { damping: 18, stiffness: 220 }) + dragX.value },
        { translateY: withSpring(slot.y, { damping: 18, stiffness: 220 }) + dragY.value },
        { rotate: `${slot.r + tilt}deg` },
        { scale: withSpring(slot.s * lift, { damping: 16, stiffness: 260 }) },
      ],
      zIndex: dragging.value ? 90 : isOpen ? 20 + index : 10,
    };
  });

  const isPdf = doc.mimeType === 'application/pdf' || doc.docType === 'PDF';

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[styles.card, { width: g.docW, height: g.docH, borderRadius: 7 * g.scale, padding: 7 * g.scale }, animStyle]}>
        <View style={{ flex: 1, justifyContent: 'space-between' }}>
          <View style={{ flex: 1, borderRadius: 5 * g.scale, backgroundColor: doc.accent || '#e2e8f0', opacity: masked ? 0.45 : 0.92, alignItems: 'center', justifyContent: 'center' }}>
            <FileText size={18 * g.scale} color={isPdf ? '#d97706' : '#ffffff'} />
          </View>
          <View style={{ marginTop: 4 }}>
            <Text numberOfLines={1} style={{ fontSize: 7.5 * g.scale, fontWeight: '700', color: '#2563eb' }}>{doc.docType.toUpperCase()}</Text>
            <Text numberOfLines={1} style={{ fontSize: 9.5 * g.scale, fontWeight: '600', color: '#0f172a' }}>{doc.title}</Text>
            <Text numberOfLines={1} ellipsizeMode="clip" style={{ fontSize: 8 * g.scale, color: '#475569' }}>{maskReference(doc.reference, !masked)}</Text>
          </View>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

export default function ReanimatedFolder({
  docs,
  label,
  mode = 'flap',
  variant,
  color,
  masked,
  isLight,
  onItemPress,
  onItemDrop,
}: ReanimatedFolderProps) {
  void mode; // flap-only
  const [isOpen, setIsOpen] = useState(false);
  const g = useMemo(() => measureFolder(0.86), []);
  const shape = useMemo(() => backPath(g), [g]);
  const items = docs.slice(0, MAX_ITEMS);
  const open = useSharedValue(0);

  const toggle = () => {
    const next = !isOpen;
    setIsOpen(next);
    open.value = withSpring(next ? 1 : 0, { damping: 16, stiffness: 180, mass: 0.8 });
  };

  const frontStyle = useAnimatedStyle(() => {
    const deg = -62 * open.value;
    return {
      transform: [
        { perspective: 900 },
        { translateY: -g.frontH / 2 },
        { rotateX: `${deg}deg` },
        { translateY: g.frontH / 2 },
      ],
    };
  });

  const frontBg = variant === 'glass' ? (isLight ? 'rgba(255,255,255,0.72)' : 'rgba(24,24,27,0.72)') : color;
  const frontBorder = isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.12)';

  return (
    <View style={{ width: g.w, height: g.tabH + g.h, alignSelf: 'center' }}>
      <Pressable onPress={toggle} style={StyleSheet.absoluteFill}>
        <View style={[StyleSheet.absoluteFill, { zIndex: 4 }]}>
          <Svg width={g.w} height={g.tabH + g.h} viewBox={`0 0 ${g.w} ${g.tabH + g.h}`}>
            <Path d={shape.d} fill={isLight ? '#dbe4f0' : '#1f2937'} stroke={frontBorder} strokeWidth={1} />
          </Svg>
        </View>

        <Animated.View
          style={[
            {
              position: 'absolute',
              left: 0,
              top: g.frontTop,
              width: g.w,
              height: g.frontH,
              borderRadius: 12 * g.scale,
              backgroundColor: frontBg,
              borderWidth: 1,
              borderColor: frontBorder,
              zIndex: 30,
              padding: 12 * g.scale,
              justifyContent: 'space-between',
              backfaceVisibility: 'hidden',
            },
            frontStyle,
          ]}
        >
          <View style={{ maxWidth: '100%' }}>
            <Text style={{ color: isLight ? '#0f172a' : '#f8fafc', fontSize: 13 * g.scale, fontWeight: '700' }} numberOfLines={1}>{label}</Text>
            <Text style={{ color: isLight ? '#475569' : '#cbd5e1', fontSize: 9 * g.scale, marginTop: 4 }} numberOfLines={1}>{items.length} item{items.length === 1 ? '' : 's'}</Text>
          </View>
          <Text style={{ color: isLight ? '#334155' : '#e2e8f0', fontSize: 8.5 * g.scale }} numberOfLines={1}>{isOpen ? 'Tap to close' : 'Tap to open'}</Text>
        </Animated.View>
      </Pressable>

      {items.map((doc, index) => (
        <ReanimatedCard
          key={doc.id}
          doc={doc}
          index={index}
          count={items.length}
          isOpen={isOpen}
          g={g}
          masked={masked}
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
    backgroundColor: '#ffffff',
  },
});
