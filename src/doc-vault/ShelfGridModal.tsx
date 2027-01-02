import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Eye, EyeOff, FileText, Plus, Search, X } from 'lucide-react-native';
import { DocThumb } from './DocThumb';
import { maskReference } from './shelves';
import type { Shelf, VaultDoc } from './types';
import type { VaultTheme } from './theme';

interface ShelfGridModalProps {
  visible: boolean;
  shelf: Shelf | null;
  docs: VaultDoc[];
  masked: boolean;
  theme: VaultTheme;
  isLight: boolean;
  onToggleMask: () => void;
  onClose: () => void;
  onPressDoc: (doc: VaultDoc) => void;
  onAdd: (shelfId: Shelf['id']) => void;
}

export function ShelfGridModal({
  visible,
  shelf,
  docs,
  masked,
  theme,
  isLight,
  onToggleMask,
  onClose,
  onPressDoc,
  onAdd,
}: ShelfGridModalProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (visible) setQuery('');
  }, [visible, shelf?.id]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return docs.filter(
      (d) =>
        !q ||
        d.title.toLowerCase().includes(q) ||
        d.docType.toLowerCase().includes(q) ||
        d.reference.toLowerCase().includes(q)
    );
  }, [docs, query]);

  const tileWidth = Math.floor((width - 64 - 16) / 3);

  return (
    <Modal visible={visible && Boolean(shelf)} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: theme.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close shelf grid" />
        {shelf && (
          <View
            style={[
              styles.sheet,
              { backgroundColor: theme.surface, borderColor: theme.border, paddingBottom: insets.bottom + 14 },
            ]}
          >
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.sheetTitle, { color: theme.text }]}>{shelf.label}</Text>
                <Text style={{ color: theme.muted, fontSize: 11, marginTop: 2 }}>
                  {docs.length} document{docs.length === 1 ? '' : 's'} · {shelf.subtitle}
                </Text>
              </View>
              <View style={styles.headerActions}>
                <Pressable
                  onPress={onToggleMask}
                  style={[styles.smallBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
                  accessibilityLabel={masked ? 'Unmask thumbnails' : 'Mask thumbnails'}
                >
                  {masked ? <EyeOff size={14} color={theme.accent} /> : <Eye size={14} color={theme.muted} />}
                  <Text style={{ color: masked ? theme.accent : theme.muted, fontSize: 11, fontWeight: '700' }}>
                    {masked ? 'Masked' : 'Visible'}
                  </Text>
                </Pressable>
                <Pressable onPress={() => onAdd(shelf.id)} style={[styles.smallBtn, { backgroundColor: theme.accent }]}>
                  <Plus size={14} color="#ffffff" />
                  <Text style={{ color: '#ffffff', fontSize: 11, fontWeight: '700' }}>Add</Text>
                </Pressable>
                <Pressable onPress={onClose} style={[styles.closeBtn, { backgroundColor: theme.surfaceAlt }]}>
                  <X size={16} color={theme.muted} />
                </Pressable>
              </View>
            </View>

            <View style={[styles.searchBox, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
              <Search size={14} color={theme.muted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={`Search in ${shelf.label}...`}
                placeholderTextColor={theme.muted}
                style={[styles.searchInput, { color: theme.text }]}
              />
              {!!query && (
                <Pressable onPress={() => setQuery('')} hitSlop={8}>
                  <X size={14} color={theme.muted} />
                </Pressable>
              )}
            </View>

            <FlatList
              data={filtered}
              keyExtractor={(item) => item.id}
              numColumns={3}
              columnWrapperStyle={{ gap: 8 }}
              contentContainerStyle={{ gap: 10, paddingTop: 12, paddingBottom: 20 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <View style={styles.empty}>
                  <FileText size={26} color={theme.muted} />
                  <Text style={{ color: theme.muted, fontSize: 12, fontWeight: '600', marginTop: 8 }}>
                    {query ? 'No matching documents in this shelf.' : 'This shelf is empty. Tap + Add to fill it.'}
                  </Text>
                </View>
              }
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => onPressDoc(item)}
                  style={[styles.tile, { width: tileWidth, backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
                >
                  <View style={[styles.thumbWrap, { height: Math.round(tileWidth * 1.15) }]}>
                    <DocThumb
                      doc={item}
                      masked={masked}
                      blurRadius={10}
                      resizeMode="cover"
                      style={[StyleSheet.absoluteFill, { borderRadius: 10 }]}
                    />
                  </View>
                  <Text numberOfLines={1} style={{ color: theme.text, fontSize: 10, fontWeight: '700', marginTop: 6 }}>
                    {item.title}
                  </Text>
                  <Text numberOfLines={1} style={{ color: theme.muted, fontSize: 9, marginTop: 1 }}>
                    {item.docType} · {maskReference(item.reference, !masked)}
                  </Text>
                </Pressable>
              )}
            />
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    height: '86%',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    borderBottomWidth: 0,
    padding: 16,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sheetTitle: { fontSize: 17, fontWeight: '800' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  closeBtn: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 13,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 12, padding: 0 },
  tile: { padding: 6, borderRadius: 13, borderWidth: 1 },
  thumbWrap: { width: '100%', borderRadius: 10, overflow: 'hidden', backgroundColor: '#0f172a' },
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, paddingHorizontal: 20 },
});
