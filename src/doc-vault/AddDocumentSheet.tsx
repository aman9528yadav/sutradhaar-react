import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Camera, FileText, Image as ImageIcon, Upload, X } from 'lucide-react-native';
import { DOC_TYPES, SHELVES } from './shelves';
import type { DocType, ShelfId } from './types';
import type { VaultTheme } from './theme';

export interface NewDocInput {
  title: string;
  docType: DocType;
  shelfId: ShelfId;
  reference: string;
  uri: string;
  mimeType: string;
  fileName: string;
}

interface AddDocumentSheetProps {
  visible: boolean;
  initialShelfId: ShelfId;
  theme: VaultTheme;
  isLight: boolean;
  onClose: () => void;
  onSave: (input: NewDocInput) => void | Promise<void>;
  onToast: (message: string) => void;
}

interface PickedAsset {
  uri: string;
  fileName: string;
  mimeType: string;
  isPdf: boolean;
}

function defaultTypeForShelf(shelfId: ShelfId): DocType {
  if (shelfId === 'pdfs') return 'PDF';
  if (shelfId === 'tax') return 'PAN';
  if (shelfId === 'travel') return 'Driving License';
  return 'Aadhaar';
}

function titleFromFileName(name: string): string {
  return name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Scanned Document';
}

export function AddDocumentSheet({
  visible,
  initialShelfId,
  theme,
  isLight,
  onClose,
  onSave,
  onToast,
}: AddDocumentSheetProps) {
  const [asset, setAsset] = useState<PickedAsset | null>(null);
  const [title, setTitle] = useState('');
  const [reference, setReference] = useState('');
  const [docType, setDocType] = useState<DocType>('Aadhaar');
  const [shelfId, setShelfId] = useState<ShelfId>('identity');
  const [saving, setSaving] = useState(false);
  const autoTitleRef = useRef('');

  useEffect(() => {
    if (!visible) return;
    setAsset(null);
    setTitle('');
    setReference('');
    setShelfId(initialShelfId);
    setDocType(defaultTypeForShelf(initialShelfId));
    setSaving(false);
    autoTitleRef.current = '';
  }, [visible, initialShelfId]);

  const applyAsset = (next: PickedAsset) => {
    setAsset(next);
    const auto = titleFromFileName(next.fileName);
    setTitle((prev) => (!prev.trim() || prev === autoTitleRef.current ? auto : prev));
    autoTitleRef.current = auto;
    if (next.isPdf) {
      setDocType('PDF');
      setShelfId('pdfs');
    } else if (docType === 'PDF') {
      setDocType(defaultTypeForShelf(shelfId));
    }
  };

  const pickCamera = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        onToast('Camera permission is needed to scan a document.');
        return;
      }
      const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.85 });
      if (!res.canceled && res.assets?.[0]?.uri) {
        const a = res.assets[0];
        applyAsset({
          uri: a.uri,
          fileName: a.fileName || `scan-${Date.now()}.jpg`,
          mimeType: a.mimeType || 'image/jpeg',
          isPdf: false,
        });
      }
    } catch {
      onToast('Could not open the camera.');
    }
  };

  const pickLibrary = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
      if (!res.canceled && res.assets?.[0]?.uri) {
        const a = res.assets[0];
        applyAsset({
          uri: a.uri,
          fileName: a.fileName || `photo-${Date.now()}.jpg`,
          mimeType: a.mimeType || 'image/jpeg',
          isPdf: false,
        });
      }
    } catch {
      onToast('Could not open the photo library.');
    }
  };

  const pickPdf = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });
      if (!res.canceled && res.assets?.[0]) {
        const a = res.assets[0];
        applyAsset({
          uri: a.uri,
          fileName: a.name || `document-${Date.now()}.pdf`,
          mimeType: 'application/pdf',
          isPdf: true,
        });
      }
    } catch {
      onToast('Could not open the PDF picker.');
    }
  };

  const handleSave = async () => {
    if (!asset || !title.trim() || saving) return;
    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        docType,
        shelfId,
        reference: reference.trim(),
        uri: asset.uri,
        mimeType: asset.mimeType,
        fileName: asset.fileName,
      });
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.backdrop, { backgroundColor: theme.overlay }]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close add document" />
        <View style={[styles.sheet, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>Add Private Document</Text>
              <Text style={{ color: theme.muted, fontSize: 11, marginTop: 2 }}>
                Stored on this device only
              </Text>
            </View>
            <Pressable onPress={onClose} style={[styles.closeBtn, { backgroundColor: theme.surfaceAlt }]}>
              <X size={16} color={theme.muted} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={styles.sourceRow}>
              <Pressable onPress={pickCamera} style={[styles.sourceBtn, { backgroundColor: theme.accent }]}>
                <Camera size={16} color="#ffffff" />
                <Text style={styles.sourceBtnText}>Camera</Text>
              </Pressable>
              <Pressable onPress={pickLibrary} style={[styles.sourceBtn, { backgroundColor: theme.accent }]}>
                <ImageIcon size={16} color="#ffffff" />
                <Text style={styles.sourceBtnText}>Photos</Text>
              </Pressable>
              <Pressable
                onPress={pickPdf}
                style={[styles.sourceBtn, { backgroundColor: isLight ? '#fef3c7' : 'rgba(245,158,11,0.16)' }]}
              >
                <FileText size={16} color={theme.amber} />
                <Text style={[styles.sourceBtnText, { color: theme.amber }]}>PDF</Text>
              </Pressable>
            </View>

            {asset ? (
              <View style={[styles.assetRow, { backgroundColor: theme.accentSoft, borderColor: theme.border }]}>
                <Upload size={15} color={theme.accent} />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ color: theme.text, fontSize: 12, fontWeight: '700' }}>
                    {asset.fileName}
                  </Text>
                  <Text style={{ color: theme.muted, fontSize: 10, marginTop: 1 }}>
                    {asset.isPdf ? 'PDF · routed to PDFs & Bills' : 'Image ready to save'}
                  </Text>
                </View>
                <Pressable onPress={() => setAsset(null)} hitSlop={8}>
                  <X size={15} color={theme.muted} />
                </Pressable>
              </View>
            ) : (
              <Text style={{ color: theme.muted, fontSize: 11, marginTop: 10 }}>
                Pick a scan, photo, or PDF to continue.
              </Text>
            )}

            <Text style={[styles.label, { color: theme.muted }]}>Title</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Auto-filled from filename"
              placeholderTextColor={theme.muted}
              style={inputStyle}
            />

            <Text style={[styles.label, { color: theme.muted }]}>Document Type</Text>
            <View style={styles.chipWrap}>
              {DOC_TYPES.map((t) => {
                const active = docType === t;
                return (
                  <Pressable
                    key={t}
                    onPress={() => setDocType(t)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? theme.accent : theme.surfaceAlt,
                        borderColor: active ? theme.accent : theme.border,
                      },
                    ]}
                  >
                    <Text style={{ color: active ? '#ffffff' : theme.text, fontSize: 11, fontWeight: '700' }}>
                      {t}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: theme.muted }]}>Shelf</Text>
            <View style={styles.chipWrap}>
              {SHELVES.map((s) => {
                const active = shelfId === s.id;
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => {
                      setShelfId(s.id);
                      if (s.id === 'pdfs') setDocType('PDF');
                      else if (docType === 'PDF') setDocType(defaultTypeForShelf(s.id));
                    }}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? s.color : theme.surfaceAlt,
                        borderColor: active ? s.color : theme.border,
                      },
                    ]}
                  >
                    <Text style={{ color: active ? '#ffffff' : theme.text, fontSize: 11, fontWeight: '700' }}>
                      {s.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: theme.muted }]}>Reference / ID (optional)</Text>
            <TextInput
              value={reference}
              onChangeText={setReference}
              placeholder="e.g. Aadhaar last 4 or policy no."
              placeholderTextColor={theme.muted}
              autoCapitalize="characters"
              style={inputStyle}
            />
            <Text style={{ color: theme.muted, fontSize: 10, marginTop: 4 }}>
              Masked as •••• •••• last4 in thumbnails and lists.
            </Text>

            <Pressable
              onPress={handleSave}
              disabled={!asset || !title.trim() || saving}
              style={[
                styles.saveBtn,
                {
                  backgroundColor: asset && title.trim() ? theme.accent : theme.surfaceAlt,
                  opacity: !asset || !title.trim() || saving ? 0.65 : 1,
                },
              ]}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={{ color: asset && title.trim() ? '#ffffff' : theme.muted, fontSize: 13, fontWeight: '800' }}>
                  Save to DocVault
                </Text>
              )}
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    borderBottomWidth: 0,
    padding: 18,
    paddingBottom: 26,
    maxHeight: '90%',
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { fontSize: 16, fontWeight: '800' },
  closeBtn: { width: 32, height: 32, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  sourceRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  sourceBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
  },
  sourceBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  assetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 10,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  label: { fontSize: 11, fontWeight: '700', marginTop: 14, marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.4 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  saveBtn: { marginTop: 18, paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
