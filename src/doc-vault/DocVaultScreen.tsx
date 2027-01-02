import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Folder,
  KeyRound,
  Lock,
  Moon,
  Plus,
  Search,
  ShieldCheck,
  Smartphone,
  Sun,
  X,
} from 'lucide-react-native';
import { useTheme } from '../dashboard/theme/ThemeContext';
import { AddDocumentSheet, type NewDocInput } from './AddDocumentSheet';
import { DocumentViewerModal } from './DocumentViewerModal';
import { FolderShelf } from './FolderShelf';
import { ShelfGridModal } from './ShelfGridModal';
import { VaultLockScreen } from './VaultLockScreen';
import {
  CATEGORY_CHIPS,
  PAGE_SIZE,
  SHELVES,
  matchesCategory,
  shelvesForCategory,
} from './shelves';
import { getVaultTheme } from './theme';
import { hasVaultPin } from './vaultPin';
import {
  copyIntoVault,
  deleteVaultBinary,
  loadDocs,
  loadMaskPreference,
  saveDocs,
  saveMaskPreference,
} from './vaultStorage';
import type { FolderLayout, FolderMode, ShelfId, VaultDoc } from './types';

type Category = 'all' | 'ids' | 'tax' | 'pdfs';

export default function DocVaultScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDark, toggleTheme } = useTheme();
  const theme = useMemo(() => getVaultTheme(isDark), [isDark]);
  const isLight = !isDark;

  const [docs, setDocs] = useState<VaultDoc[]>([]);
  const [locked, setLocked] = useState(true);
  const [hasPin, setHasPin] = useState<boolean | null>(null);
  const [changingPin, setChangingPin] = useState(false);
  const [maskThumbs, setMaskThumbs] = useState(true);
  const [activeTab, setActiveTab] = useState<'folders' | 'privacy'>('folders');
  const [category, setCategory] = useState<Category>('all');
  const [search, setSearch] = useState('');
  const [pageByShelf, setPageByShelf] = useState<Record<string, number>>({});
  const [folderMode, setFolderMode] = useState<FolderMode>('flap');
  const [folderLayout, setFolderLayout] = useState<FolderLayout>('spread');
  const [shelfWidth, setShelfWidth] = useState(280);
  const [viewerDoc, setViewerDoc] = useState<VaultDoc | null>(null);
  const [gridShelfId, setGridShelfId] = useState<ShelfId | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addShelfId, setAddShelfId] = useState<ShelfId>('identity');
  const [toast, setToast] = useState('');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [storedDocs, storedMask, pinSet] = await Promise.all([loadDocs(), loadMaskPreference(), hasVaultPin()]);
      if (!cancelled) {
        setDocs(storedDocs);
        setMaskThumbs(storedMask);
        setHasPin(pinSet);
      }
    })();
    return () => {
      cancelled = true;
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  }, []);

  const persist = useCallback((next: VaultDoc[]) => {
    setDocs(next);
    saveDocs(next).catch(() => {});
  }, []);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return docs.filter((d) => {
      if (!matchesCategory(d.docType, category)) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.docType.toLowerCase().includes(q) ||
        d.reference.toLowerCase().includes(q)
      );
    });
  }, [docs, category, search]);

  const visibleShelves = useMemo(() => shelvesForCategory(category), [category]);

  const toggleMask = useCallback(() => {
    setMaskThumbs((prev) => {
      const next = !prev;
      saveMaskPreference(next).catch(() => {});
      return next;
    });
  }, []);

  const handleSaveNew = useCallback(
    async (input: NewDocInput) => {
      const storedUri = await copyIntoVault(input.uri, input.fileName, 'doc');
      const shelf = SHELVES.find((s) => s.id === input.shelfId);
      const next: VaultDoc = {
        id: `doc-${Date.now()}`,
        title: input.title,
        docType: input.docType,
        shelfId: input.shelfId,
        reference: input.reference,
        mimeType: input.mimeType,
        fileName: input.fileName,
        uri: storedUri,
        accent: shelf?.color || '#3b82f6',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      persist([next, ...docs]);
      setAddOpen(false);
      setActiveTab('folders');
      setCategory('all');
      setSearch('');
      showToast(`Saved "${next.title}" to local vault`);
    },
    [docs, persist, showToast]
  );

  const handleDelete = useCallback(
    (doc: VaultDoc) => {
      persist(docs.filter((d) => d.id !== doc.id));
      deleteVaultBinary(doc.uri).catch(() => {});
      setViewerDoc(null);
      showToast('Document removed from vault');
    },
    [docs, persist, showToast]
  );

  const handleMove = useCallback(
    (doc: VaultDoc, shelfId: ShelfId) => {
      const shelf = SHELVES.find((s) => s.id === shelfId);
      persist(docs.map((d) => (d.id === doc.id ? { ...d, shelfId } : d)));
      setViewerDoc({ ...doc, shelfId });
      showToast(`Moved to ${shelf?.label || shelfId}`);
    },
    [docs, persist, showToast]
  );

  const openAdd = useCallback((shelfId: ShelfId) => {
    setAddShelfId(shelfId);
    setAddOpen(true);
  }, []);

  const openDoc = useCallback((doc: VaultDoc) => {
    setViewerDoc(doc);
  }, []);

  const lockVault = useCallback(() => {
    setViewerDoc(null);
    setGridShelfId(null);
    setAddOpen(false);
    setLocked(true);
  }, []);

  const modalOpen = addOpen || Boolean(viewerDoc) || Boolean(gridShelfId);
  const gridShelf = SHELVES.find((s) => s.id === gridShelfId) || null;
  const gridDocs = useMemo(
    () => (gridShelfId ? docs.filter((d) => d.shelfId === gridShelfId) : []),
    [docs, gridShelfId]
  );

  if (locked) {
    if (hasPin === null) {
      return (
        <SafeAreaView style={[styles.flex1, { backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center' }]}>
          <View style={[styles.brandBadge, { backgroundColor: theme.accent, width: 54, height: 54, borderRadius: 18 }]}>
            <ShieldCheck size={24} color="#ffffff" />
          </View>
          <Text style={{ color: theme.text, fontSize: 20, fontWeight: '800', marginTop: 12 }}>DocVault</Text>
          <Text style={{ color: theme.muted, fontSize: 12, marginTop: 4 }}>Loading...</Text>
        </SafeAreaView>
      );
    }
    return (
      <VaultLockScreen
        mode={hasPin ? 'unlock' : 'setup'}
        onDone={() => {
          setHasPin(true);
          setLocked(false);
        }}
        theme={theme}
        isLight={isLight}
      />
    );
  }

  if (changingPin) {
    return (
      <VaultLockScreen
        mode="change"
        onDone={() => {
          setChangingPin(false);
          showToast('PIN updated.');
        }}
        onCancel={() => setChangingPin(false)}
        theme={theme}
        isLight={isLight}
      />
    );
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.flex1, { backgroundColor: theme.bg }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <Pressable
              onPress={() => {
                if (router.canGoBack()) router.back();
                else router.replace('/');
              }}
              style={[styles.backBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
              accessibilityLabel="Back to tools"
            >
              <ChevronLeft size={18} color={theme.text} />
            </Pressable>
            <View style={[styles.brandBadge, { backgroundColor: theme.accent }]}>
              <ShieldCheck size={18} color="#ffffff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.brandTitle, { color: theme.text }]}>DocVault</Text>
              <Text style={{ color: theme.muted, fontSize: 10 }} numberOfLines={1}>
                {docs.length} private docs · Local-only
              </Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => {
                toggleMask();
                showToast(maskThumbs ? 'Thumbnails unmasked' : 'Thumbnails masked');
              }}
              style={[styles.iconBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
              accessibilityLabel={maskThumbs ? 'Unmask thumbnails' : 'Mask thumbnails'}
            >
              {maskThumbs ? <EyeOff size={15} color={theme.accent} /> : <Eye size={15} color={theme.muted} />}
            </Pressable>
            <Pressable
              onPress={toggleTheme}
              style={[styles.iconBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
              accessibilityLabel={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
            >
              {isLight ? <Moon size={15} color={theme.text} /> : <Sun size={15} color={theme.text} />}
            </Pressable>
            <Pressable
              onPress={lockVault}
              style={[styles.iconBtn, { backgroundColor: theme.roseSoft, borderColor: 'rgba(244,63,94,0.3)' }]}
              accessibilityLabel="Lock vault"
            >
              <Lock size={15} color={theme.rose} />
            </Pressable>
          </View>
        </View>

        <View style={[styles.searchBox, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
          <Search size={14} color={theme.muted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search title, type, or reference..."
            placeholderTextColor={theme.muted}
            style={[styles.searchInput, { color: theme.text }]}
            autoCorrect={false}
          />
          {!!search && (
            <Pressable onPress={() => setSearch('')} hitSlop={8} accessibilityLabel="Clear search">
              <X size={14} color={theme.muted} />
            </Pressable>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {CATEGORY_CHIPS.map((chip) => {
            const active = category === chip.id;
            return (
              <Pressable
                key={chip.id}
                onPress={() => setCategory(chip.id)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? theme.accent : theme.surfaceAlt,
                    borderColor: active ? theme.accent : theme.border,
                  },
                ]}
              >
                <Text style={{ color: active ? '#ffffff' : theme.muted, fontSize: 11, fontWeight: '700' }}>
                  {chip.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        scrollEnabled={!modalOpen}
        style={styles.flex1}
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 112, gap: 16 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'folders' ? (
          <>
            {/* Folder mode & layout controls */}
            <View style={[styles.controlCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.controlGroup}>
                <Text style={[styles.controlLabel, { color: theme.muted }]}>FOLDER</Text>
                <View style={styles.controlOptions}>
                  <Pressable
                    onPress={() => setFolderMode('flap')}
                    style={[styles.controlChip, { backgroundColor: folderMode === 'flap' ? theme.accent : theme.surfaceAlt }]}
                  >
                    <Folder size={12} color={folderMode === 'flap' ? '#ffffff' : theme.muted} />
                    <Text style={{ color: folderMode === 'flap' ? '#ffffff' : theme.muted, fontSize: 10, fontWeight: '700' }}>
                      Flap
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setFolderMode('book')}
                    style={[styles.controlChip, { backgroundColor: folderMode === 'book' ? theme.accent : theme.surfaceAlt }]}
                  >
                    <BookOpen size={12} color={folderMode === 'book' ? '#ffffff' : theme.muted} />
                    <Text style={{ color: folderMode === 'book' ? '#ffffff' : theme.muted, fontSize: 10, fontWeight: '700' }}>
                      Book
                    </Text>
                  </Pressable>
                </View>
              </View>
              <View style={styles.controlGroup}>
                <Text style={[styles.controlLabel, { color: theme.muted }]}>LAYOUT</Text>
                <View style={styles.controlOptions}>
                  {(['spread', 'row', 'stack'] as FolderLayout[]).map((layout) => {
                    const active = folderLayout === layout;
                    return (
                      <Pressable
                        key={layout}
                        onPress={() => setFolderLayout(layout)}
                        style={[styles.controlChip, { backgroundColor: active ? theme.accent : theme.surfaceAlt }]}
                      >
                        <Text style={{ color: active ? '#ffffff' : theme.muted, fontSize: 10, fontWeight: '700' }}>
                          {layout === 'spread' ? 'Spread' : layout === 'row' ? 'Row' : 'Stack'}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>

            {visibleShelves.map((shelf) => {
              const shelfDocs = filteredDocs.filter((d) => d.shelfId === shelf.id);
              const totalPages = Math.max(1, Math.ceil(shelfDocs.length / PAGE_SIZE));
              const page = Math.min(pageByShelf[shelf.id] || 0, totalPages - 1);
              const startIdx = page * PAGE_SIZE;
              const pageDocs = shelfDocs.slice(startIdx, startIdx + PAGE_SIZE);

              return (
                <View
                  key={shelf.id}
                  style={[styles.shelfCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
                >
                  <View style={styles.shelfHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.shelfTitle, { color: theme.text }]}>{shelf.label}</Text>
                      <Text style={{ color: theme.muted, fontSize: 10, marginTop: 2 }}>
                        {shelf.subtitle} · {shelfDocs.length} doc{shelfDocs.length === 1 ? '' : 's'}
                      </Text>
                    </View>
                    <View style={styles.shelfActions}>
                      {shelfDocs.length > 0 && (
                        <Pressable
                          onPress={() => setGridShelfId(shelf.id)}
                          style={[styles.smallBtn, { backgroundColor: theme.accentSoft }]}
                        >
                          <Text style={{ color: theme.accent, fontSize: 10, fontWeight: '700' }}>
                            View All ({shelfDocs.length})
                          </Text>
                        </Pressable>
                      )}
                      <Pressable
                        onPress={() => openAdd(shelf.id)}
                        style={[styles.smallBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.border, borderWidth: 1 }]}
                      >
                        <Plus size={11} color={theme.text} />
                        <Text style={{ color: theme.text, fontSize: 10, fontWeight: '700' }}>Add</Text>
                      </Pressable>
                    </View>
                  </View>

                  <View
                    style={{ paddingVertical: 14, alignItems: 'center' }}
                    onLayout={(e) => {
                      const w = Math.floor(e.nativeEvent.layout.width);
                      if (w > 0 && Math.abs(w - shelfWidth) > 2) setShelfWidth(w);
                    }}
                  >
                    <FolderShelf
                      docs={pageDocs}
                      label={shelf.label}
                      mode={folderMode}
                      layout={folderLayout}
                      variant={shelf.variant}
                      color={shelf.color}
                      masked={maskThumbs}
                      isLight={isLight}
                      shelfWidth={shelfWidth}
                      onItemPress={openDoc}
                      onItemDrop={(doc, inside) =>
                        showToast(inside ? `Returned "${doc.title}" to ${shelf.label}` : `Detached "${doc.title}"`)
                      }
                    />
                  </View>

                  {totalPages > 1 && (
                    <View style={styles.pagination}>
                      <Pressable
                        disabled={page === 0}
                        onPress={() => setPageByShelf((p) => ({ ...p, [shelf.id]: Math.max(0, page - 1) }))}
                        style={[
                          styles.pageBtn,
                          {
                            backgroundColor: page === 0 ? theme.surfaceAlt : theme.accentSoft,
                            borderColor: page === 0 ? theme.border : theme.accent,
                          },
                        ]}
                        accessibilityLabel="Previous page"
                      >
                        <ChevronLeft size={16} color={page === 0 ? theme.muted : theme.accent} />
                      </Pressable>
                      <Text style={{ color: theme.text, fontSize: 10, fontWeight: '700' }}>
                        {startIdx + 1}–{Math.min(startIdx + PAGE_SIZE, shelfDocs.length)} of {shelfDocs.length}
                      </Text>
                      <Pressable
                        disabled={page >= totalPages - 1}
                        onPress={() =>
                          setPageByShelf((p) => ({ ...p, [shelf.id]: Math.min(totalPages - 1, page + 1) }))
                        }
                        style={[
                          styles.pageBtn,
                          {
                            backgroundColor: page >= totalPages - 1 ? theme.surfaceAlt : theme.accentSoft,
                            borderColor: page >= totalPages - 1 ? theme.border : theme.accent,
                          },
                        ]}
                        accessibilityLabel="Next page"
                      >
                        <ChevronRight size={16} color={page >= totalPages - 1 ? theme.muted : theme.accent} />
                      </Pressable>
                    </View>
                  )}
                </View>
              );
            })}

            {filteredDocs.length === 0 && (
              <View style={styles.emptyState}>
                <Search size={24} color={theme.muted} />
                <Text style={{ color: theme.muted, fontSize: 12, fontWeight: '600', marginTop: 8 }}>
                  No documents match your search.
                </Text>
              </View>
            )}
          </>
        ) : (
          <>
            <View style={[styles.privacyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.privacyRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.shelfTitle, { color: theme.text }]}>Mask Thumbnails & IDs</Text>
                  <Text style={{ color: theme.muted, fontSize: 11, marginTop: 3, lineHeight: 16 }}>
                    Blurs previews and shows references as •••• •••• last4.
                  </Text>
                </View>
                <Switch
                  value={maskThumbs}
                  onValueChange={toggleMask}
                  trackColor={{ false: theme.border, true: theme.accent }}
                  thumbColor="#ffffff"
                />
              </View>

              <Pressable onPress={lockVault} style={[styles.primaryBtn, { backgroundColor: theme.accent }]}>
                <Lock size={15} color="#ffffff" />
                <Text style={{ color: '#ffffff', fontSize: 13, fontWeight: '800' }}>Lock Vault Now</Text>
              </Pressable>

              <Pressable onPress={() => setChangingPin(true)} style={[styles.primaryBtn, { backgroundColor: theme.surfaceAlt, borderWidth: 1, borderColor: theme.border }]}>
                <KeyRound size={15} color={theme.text} />
                <Text style={{ color: theme.text, fontSize: 13, fontWeight: '800' }}>Change PIN</Text>
              </Pressable>
            </View>

            <View style={[styles.privacyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                <Smartphone size={16} color={theme.accent} />
                <Text style={[styles.shelfTitle, { color: theme.text }]}>Local-only prototype security</Text>
              </View>
              <Text style={{ color: theme.muted, fontSize: 11.5, lineHeight: 18, marginTop: 8 }}>
                Files live in this app&apos;s sandboxed documents folder and metadata in local storage. The PIN is a
                local gate, not encryption.
              </Text>
              <View style={[styles.noticeList, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
                <Text style={{ color: theme.text, fontSize: 11.5, lineHeight: 19 }}>
                  For production KYC:{'\n'}
                  • Store secrets/PIN in OS Keychain / Keystore.{'\n'}
                  • Use envelope encryption: AES-GCM data keys wrapped by a master key.{'\n'}
                  • Keep biometric unlock (Face ID / fingerprint) as a second factor.
                </Text>
              </View>
            </View>

            <View style={[styles.privacyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.shelfTitle, { color: theme.text }]}>Vault Summary</Text>
              <View style={styles.summaryRow}>
                {[
                  { label: 'Documents', value: docs.length },
                  { label: 'Shelves', value: SHELVES.length },
                  { label: 'Masked', value: maskThumbs ? 'On' : 'Off' },
                ].map((item) => (
                  <View key={item.label} style={[styles.summaryBox, { backgroundColor: theme.surfaceAlt }]}>
                    <Text style={{ color: theme.text, fontSize: 17, fontWeight: '800' }}>{item.value}</Text>
                    <Text style={{ color: theme.muted, fontSize: 10, fontWeight: '600', marginTop: 2 }}>{item.label}</Text>
                  </View>
                ))}
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* Bottom Tab Bar */}
      <View
        style={[
          styles.bottomNav,
          { backgroundColor: theme.surface, borderTopColor: theme.border, paddingBottom: insets.bottom + 8 },
        ]}
      >
        <Pressable onPress={() => setActiveTab('folders')} style={styles.tabBtn} accessibilityLabel="Folders">
          <Folder size={20} color={activeTab === 'folders' ? theme.accent : theme.muted} />
          <Text style={{ fontSize: 10, fontWeight: '700', color: activeTab === 'folders' ? theme.accent : theme.muted }}>
            Folders
          </Text>
        </Pressable>
        <Pressable
          onPress={() => openAdd('identity')}
          style={[styles.fab, { backgroundColor: theme.accent }]}
          accessibilityLabel="Quick add document"
        >
          <Plus size={25} color="#ffffff" />
        </Pressable>
        <Pressable onPress={() => setActiveTab('privacy')} style={styles.tabBtn} accessibilityLabel="Privacy">
          <ShieldCheck size={20} color={activeTab === 'privacy' ? theme.accent : theme.muted} />
          <Text style={{ fontSize: 10, fontWeight: '700', color: activeTab === 'privacy' ? theme.accent : theme.muted }}>
            Privacy
          </Text>
        </Pressable>
      </View>

      {/* Toast banner */}
      {!!toast && (
        <View pointerEvents="none" style={[styles.toast, { bottom: insets.bottom + 96, backgroundColor: theme.accent }]}>
          <Text style={{ color: '#ffffff', fontSize: 12, fontWeight: '700' }}>{toast}</Text>
        </View>
      )}

      <AddDocumentSheet
        visible={addOpen}
        initialShelfId={addShelfId}
        theme={theme}
        isLight={isLight}
        onClose={() => setAddOpen(false)}
        onSave={handleSaveNew}
        onToast={showToast}
      />

      <ShelfGridModal
        visible={Boolean(gridShelfId)}
        shelf={gridShelf}
        docs={gridDocs}
        masked={maskThumbs}
        theme={theme}
        isLight={isLight}
        onToggleMask={toggleMask}
        onClose={() => setGridShelfId(null)}
        onPressDoc={(doc) => {
          setGridShelfId(null);
          openDoc(doc);
        }}
        onAdd={(shelfId) => {
          setGridShelfId(null);
          openAdd(shelfId);
        }}
      />

      <DocumentViewerModal
        doc={viewerDoc}
        masked={maskThumbs}
        theme={theme}
        isLight={isLight}
        onClose={() => setViewerDoc(null)}
        onMove={handleMove}
        onDelete={handleDelete}
        onToast={showToast}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  header: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8, borderBottomWidth: 1 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  backBtn: { width: 34, height: 34, borderRadius: 11, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  brandBadge: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  brandTitle: { fontSize: 16, fontWeight: '800' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconBtn: { width: 34, height: 34, borderRadius: 11, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 13,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 12, padding: 0 },
  chipRow: { gap: 6, paddingTop: 9, paddingBottom: 2 },
  filterChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  controlCard: { borderRadius: 16, borderWidth: 1, padding: 10, gap: 8 },
  controlGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  controlLabel: { fontSize: 9, fontWeight: '800', letterSpacing: 0.6, width: 48 },
  controlOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, flex: 1 },
  controlChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 9 },
  shelfCard: { borderRadius: 20, borderWidth: 1, padding: 14 },
  shelfHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  shelfTitle: { fontSize: 14, fontWeight: '800' },
  shelfActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  smallBtn: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 9 },
  pagination: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  pageBtn: { width: 30, height: 30, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 28 },
  privacyCard: { borderRadius: 20, borderWidth: 1, padding: 16, gap: 10 },
  privacyRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 13,
    borderRadius: 14,
  },
  noticeList: { borderRadius: 13, borderWidth: 1, padding: 11, marginTop: 2 },
  summaryRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  summaryBox: { flex: 1, borderRadius: 13, paddingVertical: 12, alignItems: 'center' },
  bottomNav: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingHorizontal: 28,
    borderTopWidth: 1,
  },
  tabBtn: { alignItems: 'center', justifyContent: 'center', gap: 3, width: 72 },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -30,
    marginHorizontal: 18,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: '88%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    zIndex: 100,
    elevation: 12,
  },
});
