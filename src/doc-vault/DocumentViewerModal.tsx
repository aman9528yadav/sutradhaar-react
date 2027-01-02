import React, { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import {
  ArrowRightLeft,
  ChevronDown,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Printer,
  RotateCw,
  Save,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react-native';
import { HoldToDeleteButton } from './HoldToDeleteButton';
import { DocThumb } from './DocThumb';
import { SHELVES, maskReference } from './shelves';
import { copyIntoVault } from './vaultStorage';
import type { ShelfId, VaultDoc } from './types';
import type { VaultTheme } from './theme';

interface DocumentViewerModalProps {
  doc: VaultDoc | null;
  masked: boolean;
  theme: VaultTheme;
  isLight: boolean;
  onClose: () => void;
  onMove: (doc: VaultDoc, shelfId: ShelfId) => void;
  onDelete: (doc: VaultDoc) => void;
  onToast: (message: string) => void;
}

export function DocumentViewerModal({
  doc,
  masked,
  theme,
  isLight,
  onClose,
  onMove,
  onDelete,
  onToast,
}: DocumentViewerModalProps) {
  const insets = useSafeAreaInsets();
  const [zoom, setZoom] = useState(1);
  const [revealRef, setRevealRef] = useState(false);
  const [moveShelf, setMoveShelf] = useState<ShelfId>('identity');
  const [fullScreen, setFullScreen] = useState(false);
  const scale = useSharedValue(1);
  const rotation = useSharedValue(0);
  const startScale = useSharedValue(1);

  useEffect(() => {
    if (!doc) return;
    scale.value = 1;
    rotation.value = 0;
    startScale.value = 1;
    setZoom(1);
    setRevealRef(false);
    setMoveShelf(doc.shelfId);
    setFullScreen(false);
  }, [doc?.id]);

  const pinch = Gesture.Pinch()
    .onStart(() => {
      startScale.value = scale.value;
    })
    .onUpdate((e) => {
      const next = startScale.value * e.scale;
      scale.value = Math.min(2.5, Math.max(0.6, next));
    })
    .onEnd(() => {
      startScale.value = scale.value;
      runOnJS(setZoom)(Math.round(scale.value * 100) / 100);
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      const next = scale.value > 1.1 ? 1 : 2;
      scale.value = withTiming(next);
      startScale.value = next;
      runOnJS(setZoom)(next);
    });

  const closeTap = Gesture.Tap()
    .numberOfTaps(1)
    .maxDistance(10)
    .onEnd(() => {
      runOnJS(setFullScreen)(false);
    });

  const previewGesture = Gesture.Simultaneous(pinch, doubleTap);
  const fullScreenGesture = Gesture.Simultaneous(pinch, Gesture.Exclusive(doubleTap, closeTap));

  const zoomStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { rotate: `${rotation.value}deg` }],
  }));

  if (!doc) return null;

  const isPdf = doc.mimeType === 'application/pdf' || doc.docType === 'PDF';
  const hasImage = Boolean(doc.uri) && !isPdf;
  const inlinePdf = isPdf && Boolean(doc.uri) && Platform.OS === 'ios';

  const setZoomLevel = (next: number) => {
    const clamped = Math.min(2.5, Math.max(0.6, Math.round(next * 100) / 100));
    setZoom(clamped);
    scale.value = withTiming(clamped, { duration: 160 });
  };

  const rotate = () => {
    rotation.value = withTiming(rotation.value + 90, { duration: 180 });
  };

  const copyReference = async () => {
    await Clipboard.setStringAsync(maskReference(doc.reference, revealRef));
    onToast(revealRef ? 'Reference copied.' : 'Masked reference copied.');
  };

  const share = async () => {
    if (!doc.uri) {
      onToast('No file attached — add a real file to share or print.');
      return;
    }
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(doc.uri, {
          mimeType: doc.mimeType,
          dialogTitle: `Share or print ${doc.title}`,
          UTI: isPdf ? 'com.adobe.pdf' : undefined,
        });
      } else {
        onToast('Sharing is unavailable on this device.');
      }
    } catch {
      onToast('Could not open the share sheet.');
    }
  };

  const saveCopy = async () => {
    if (!doc.uri) {
      onToast('This document has no file to copy.');
      return;
    }
    const saved = await copyIntoVault(doc.uri, doc.fileName, 'saved');
    onToast(saved === doc.uri ? 'Could not save a copy.' : 'Saved a copy in app documents.');
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => (fullScreen ? setFullScreen(false) : onClose())}>
      {fullScreen ? (
        <View style={styles.fullScreen}>
          {hasImage ? (
            <GestureDetector gesture={fullScreenGesture}>
              <Animated.View style={[styles.fullScreenInner, zoomStyle]}>
                <Image source={{ uri: doc.uri }} style={styles.fullScreenImage} resizeMode="contain" blurRadius={revealRef ? 0 : 40} />
              </Animated.View>
            </GestureDetector>
          ) : isPdf && doc.uri ? (
            /* @ts-ignore — react-native-webview types produce never for props on this version */
            <WebView source={{ uri: doc.uri }} style={{ flex: 1, backgroundColor: '#000' }} originWhitelist={['*']} startInLoadingState scalesPageToFit bouncesZoom setBuiltInZoomControls setDisplayZoomControls={false} />
          ) : (
            <GestureDetector gesture={fullScreenGesture}>
              <Animated.View style={[styles.fullScreenInner, zoomStyle]}>
                <DocThumb doc={doc} masked={!revealRef} blurRadius={40} style={styles.fullScreenImage} resizeMode="contain" />
              </Animated.View>
            </GestureDetector>
          )}
        </View>
      ) : (
      <View style={[styles.backdrop, { backgroundColor: theme.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close document viewer" />
        <View style={[styles.sheet, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.accent, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 }}>
                {doc.docType.toUpperCase()}
              </Text>
              <Text numberOfLines={1} style={[styles.title, { color: theme.text }]}>{doc.title}</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close">
              <X size={20} color={theme.text} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 18 }}>
            <Pressable onPress={() => setFullScreen(true)} accessibilityLabel="Open full screen image">
            <View style={[styles.preview, { backgroundColor: '#0f172a' }]}>
              {inlinePdf ? (
                /* @ts-ignore — react-native-webview types produce never for props on this version */
                <WebView
                  source={{ uri: doc.uri ?? '' }}
                  style={{ flex: 1, backgroundColor: '#0f172a' }}
                  originWhitelist={['*']}
                  startInLoadingState
                  scalesPageToFit
                  bouncesZoom
                  setBuiltInZoomControls
                  setDisplayZoomControls={false}
                />
              ) : hasImage ? (
                <GestureDetector gesture={previewGesture}>
                  <Animated.View style={[styles.previewInner, zoomStyle]}>
                    <Image
                      source={{ uri: doc.uri }}
                      style={styles.previewImage}
                      resizeMode="contain"
                      blurRadius={revealRef ? 0 : 40}
                    />
                  </Animated.View>
                </GestureDetector>
              ) : isPdf ? (
                <View style={styles.pdfFallback}>
                  <FileText size={44} color={theme.amber} />
                  <Text numberOfLines={1} style={{ color: '#e5e7eb', fontSize: 12, fontWeight: '700', marginTop: 10 }}>
                    {doc.fileName}
                  </Text>
                  <Text style={{ color: '#94a3b8', fontSize: 10, marginTop: 4, textAlign: 'center' }}>
                    {doc.uri ? 'Inline PDF preview unavailable — use Share / Print below.' : 'No PDF file attached'}
                  </Text>
                  {Boolean(doc.uri) && (
                    <Pressable onPress={share} style={[styles.openPdfBtn, { backgroundColor: theme.accent }]}>
                      <Printer size={13} color="#ffffff" />
                      <Text style={{ color: '#ffffff', fontSize: 11, fontWeight: '700' }}>Open / Share PDF</Text>
                    </Pressable>
                  )}
                </View>
              ) : (
                <GestureDetector gesture={previewGesture}>
                  <Animated.View style={[styles.previewInner, zoomStyle]}>
                    <DocThumb doc={doc} masked={!revealRef} blurRadius={40} style={styles.demoPreview} resizeMode="contain" />
                  </Animated.View>
                </GestureDetector>
              )}
              {!revealRef && !isPdf && (
                <View pointerEvents="none" style={styles.maskOverlay}>
                  <View style={styles.maskPill}>
                    <Text style={styles.maskPillText}>Masked preview</Text>
                  </View>
                </View>
              )}
            </View>
            </Pressable>

            <View style={styles.toolRow}>
              <View style={styles.zoomGroup}>
                <Pressable onPress={() => setZoomLevel(zoom - 0.25)} style={[styles.iconBtn, { borderColor: theme.border }]} accessibilityLabel="Zoom out">
                  <ZoomOut size={16} color={theme.text} />
                </Pressable>
                <Text style={{ color: theme.text, fontSize: 13, fontWeight: '700', minWidth: 46, textAlign: 'center' }}>
                  {Math.round(zoom * 100)}%
                </Text>
                <Pressable onPress={() => setZoomLevel(zoom + 0.25)} style={[styles.iconBtn, { borderColor: theme.border }]} accessibilityLabel="Zoom in">
                  <ZoomIn size={16} color={theme.text} />
                </Pressable>
                <Pressable onPress={rotate} style={[styles.iconBtn, { borderColor: theme.border }]} accessibilityLabel="Rotate">
                  <RotateCw size={16} color={theme.text} />
                </Pressable>
              </View>
              <Pressable
                onPress={() => setRevealRef((v) => !v)}
                style={[styles.iconBtn, { borderColor: theme.border }]}
                accessibilityLabel={revealRef ? 'Mask reference' : 'Reveal reference'}
              >
                {revealRef ? <EyeOff size={16} color={theme.text} /> : <Eye size={16} color={theme.text} />}
              </Pressable>
            </View>

            <View style={styles.actionRow}>
              <Pressable onPress={saveCopy} style={[styles.actionBtn, { borderColor: theme.border }]}>
                <Save size={15} color={theme.text} />
                <Text style={{ color: theme.text, fontSize: 13, fontWeight: '700' }}>Save</Text>
              </Pressable>
              <Pressable onPress={share} style={[styles.actionBtn, { borderColor: theme.border }]}>
                <Printer size={15} color={theme.text} />
                <Text style={{ color: theme.text, fontSize: 13, fontWeight: '700' }}>Print</Text>
              </Pressable>
            </View>

            <View style={[styles.refBox, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
              <Text style={{ color: theme.text, fontSize: 14, fontWeight: '700', flex: 1 }} numberOfLines={1}>
                {maskReference(doc.reference, revealRef)}
              </Text>
              <Pressable onPress={() => setRevealRef((v) => !v)} style={styles.refIconBtn} accessibilityLabel="Toggle reveal">
                {revealRef ? <EyeOff size={16} color={theme.muted} /> : <Eye size={16} color={theme.muted} />}
              </Pressable>
              <Pressable onPress={copyReference} style={styles.refIconBtn} accessibilityLabel="Copy reference">
                <Copy size={16} color={theme.muted} />
              </Pressable>
            </View>

            <View style={styles.moveRow}>
              <Pressable
                onPress={() => {
                  const idx = SHELVES.findIndex((s) => s.id === moveShelf);
                  setMoveShelf(SHELVES[(idx + 1) % SHELVES.length].id);
                }}
                style={[styles.movePicker, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
                accessibilityLabel="Select shelf"
              >
                <ArrowRightLeft size={14} color={theme.muted} />
                <Text style={{ color: theme.text, fontSize: 12, fontWeight: '600', flex: 1 }} numberOfLines={1}>
                  Move to {SHELVES.find((s) => s.id === moveShelf)?.label || 'Shelf'}
                </Text>
                <ChevronDown size={16} color={theme.muted} />
              </Pressable>
              <Pressable
                onPress={() => onMove(doc, moveShelf)}
                style={[styles.moveBtn, { backgroundColor: theme.accent }]}
                accessibilityLabel="Move document"
              >
                <Text style={{ color: '#ffffff', fontSize: 13, fontWeight: '800' }}>Move</Text>
              </Pressable>
              <HoldToDeleteButton onConfirm={() => onDelete(doc)} theme={theme} isLight={isLight} />
            </View>
          </ScrollView>
        </View>
      </View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: 16 },
  fullScreen: { flex: 1, backgroundColor: '#000000', justifyContent: 'center', alignItems: 'center' },
  fullScreenInner: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
  fullScreenImage: { width: '100%', height: '100%' },
  sheet: {
    maxHeight: '92%',
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  title: { fontSize: 22, fontWeight: '800', marginTop: 2 },
  closeBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  preview: { height: 300, borderRadius: 18, overflow: 'hidden', marginTop: 14 },
  previewInner: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  previewImage: { width: '100%', height: '100%' },
  demoPreview: { width: '82%', height: '82%', borderRadius: 14 },
  pdfFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 18 },
  openPdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  maskOverlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(15,23,42,0.18)' },
  maskPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(15,23,42,0.45)' },
  maskPillText: { color: '#e2e8f0', fontSize: 10, fontWeight: '700' },
  toolRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  zoomGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  refBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  refIconBtn: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  moveRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, flexWrap: 'wrap' },
  movePicker: {
    flexGrow: 1,
    minWidth: 160,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  moveBtn: { paddingHorizontal: 18, paddingVertical: 12, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
