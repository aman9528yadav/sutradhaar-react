import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  Pressable,
  Animated,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { styles } from '../styles';
import {
  FileText,
  Lock,
  Unlock,
  Pin,
  Archive,
  Trash2,
  RotateCcw,
  Plus,
  Search,
  LayoutGrid,
  List as ListIcon,
  Sparkles,
  ChevronLeft,
  ArrowLeft,
  ArrowUpDown,
  MoreHorizontal,
  CheckSquare,
  Square,
  Calendar,
  Wallet,
  Link2,
  X,
  Check,
  KeyRound,
  Tag,
} from 'lucide-react-native';
import { ThemePickerButton, TINT_STYLES, QUICK_TEMPLATES, formatDueBadge, extractCurrencyAmounts, type Note } from '../note';

function HoldDeleteButton({ onConfirm }: { onConfirm: () => void }) {
  const [progress] = useState(() => new Animated.Value(0));
  const animRef = useRef<Animated.CompositeAnimation | null>(null);
  const doneRef = useRef(false);
  useEffect(() => () => { animRef.current?.stop(); }, [progress]);

  const start = () => {
    doneRef.current = false;
    progress.setValue(0);
    const anim = Animated.timing(progress, { toValue: 1, duration: 900, useNativeDriver: false });
    animRef.current = anim;
    anim.start(({ finished }) => {
      if (finished && !doneRef.current) {
        doneRef.current = true;
        onConfirm();
      }
    });
  };
  const cancel = () => {
    if (doneRef.current) return;
    animRef.current?.stop();
    Animated.timing(progress, { toValue: 0, duration: 120, useNativeDriver: false }).start();
  };
  const width = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <Pressable
      onPressIn={start}
      onPressOut={cancel}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(244,63,94,0.35)', backgroundColor: 'rgba(244,63,94,0.08)', overflow: 'hidden' }}
      accessibilityRole="button"
      accessibilityLabel="Hold to delete permanently"
    >
      <Animated.View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width, backgroundColor: 'rgba(244,63,94,0.28)' }} />
      <Trash2 size={14} color="#F43F5E" />
      <Text style={{ fontSize: 12, fontWeight: '700', color: '#F43F5E' }}>Hold to Delete</Text>
    </Pressable>
  );
}

export function AllNotesScreen({
  theme,
  colorThemeKey,
  setColorThemeKey,
  darkMode,
  notes,
  trashCount,
  filterChips,
  layoutMode,
  setLayoutMode,
  activeFilter,
  setActiveFilter,
  sortBy,
  setSortBy,
  searchOpen,
  setSearchOpen,
  searchQuery,
  setSearchQuery,
  templatesOpen,
  setTemplatesOpen,
  selectMode,
  setSelectMode,
  selectedIds,
  onBulkAction,
  onOpenTagManager,
  onHeaderBack,
  onOpenPinSettings,
  onTapCard,
  onCreateNote,
  onTogglePin,
  onToggleArchive,
  onMoveToTrash,
  onRestoreFromTrash,
  onDeleteForever,
  triggerToast,
}: any) {
  return (
    <View style={styles.flex1}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.headerBg, borderBottomColor: theme.headerBorder }]}>
        <View style={[styles.row, { gap: 6 }]}>
          <TouchableOpacity onPress={onHeaderBack} style={styles.iconCircle}>
            <ArrowLeft size={16} color={theme.textPrimary} />
          </TouchableOpacity>
          <View style={[styles.brandBox, { backgroundColor: theme.accentSoftBg }]}>
            <FileText size={14} color={theme.accentSoftText} />
          </View>
          <Text style={{ fontSize: 16, fontWeight: '700', color: theme.textPrimary }}>Notes</Text>
        </View>
        <View style={[styles.row, { gap: 2 }]}>
          <TouchableOpacity
            onPress={() => setActiveFilter(activeFilter === 'Trash' ? 'All' : 'Trash')}
            style={[styles.iconCircle, activeFilter === 'Trash' && { backgroundColor: 'rgba(244, 63, 94, 0.2)' }]}
          >
            <Trash2 size={16} color={activeFilter === 'Trash' ? '#F43F5E' : theme.textSecondary} />
            {trashCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{trashCount}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setLayoutMode(layoutMode === 'list' ? 'grid' : 'list')} style={styles.iconCircle}>
            {layoutMode === 'list' ? <LayoutGrid size={16} color={theme.textPrimary} /> : <ListIcon size={16} color={theme.textPrimary} />}
          </TouchableOpacity>
          <TouchableOpacity onPress={onOpenPinSettings} style={styles.iconCircle}>
            <KeyRound size={16} color="#F59E0B" />
          </TouchableOpacity>
          <ThemePickerButton theme={theme} colorThemeKey={colorThemeKey} setColorThemeKey={setColorThemeKey} darkMode={darkMode} triggerToast={triggerToast} />
        </View>
      </View>

      {/* Subheader */}
      <View style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 }}>
        <View style={styles.rowBetween}>
          <View style={[styles.row, { gap: 8, flexShrink: 1 }]}>
            <Text numberOfLines={1} style={{ fontSize: 20, fontWeight: '700', color: theme.textPrimary }}>
              {activeFilter === 'All' ? 'All notes' : activeFilter}
            </Text>
            <View style={[styles.countPill, { backgroundColor: theme.accentSoftBg }]}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: theme.accentSoftText }}>{notes.length}</Text>
            </View>
          </View>
          <View style={[styles.row, { gap: 4 }]}>
            <TouchableOpacity
              onPress={() => {
                const order: ('recent' | 'title' | 'due')[] = ['recent', 'title', 'due'];
                const next = order[(order.indexOf(sortBy) + 1) % order.length];
                setSortBy(next);
                triggerToast(`Sorted by ${next === 'recent' ? 'Recent' : next === 'title' ? 'A–Z' : 'Due Date'}`);
              }}
              style={[styles.smallChipBtn, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}
            >
              <ArrowUpDown size={12} color={theme.textPrimary} />
              <Text style={{ fontSize: 11, fontWeight: '600', color: theme.textPrimary }}>
                {sortBy === 'recent' ? 'Recent' : sortBy === 'title' ? 'A–Z' : 'Due'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setSelectMode(!selectMode)}
              style={[
                styles.smallChipBtn,
                selectMode ? { backgroundColor: theme.accentBg, borderColor: 'transparent' } : { backgroundColor: theme.cardBg, borderColor: theme.cardBorder },
              ]}
            >
              <Text style={{ fontSize: 11, fontWeight: '600', color: selectMode ? '#FFFFFF' : theme.textPrimary }}>{selectMode ? 'Done' : 'Select'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setTemplatesOpen(true)} style={[styles.smallCircleBtn, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
              <Sparkles size={14} color={theme.accentText} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => { setSearchOpen(!searchOpen); if (searchOpen) setSearchQuery(''); }}
              style={[styles.smallCircleBtn, searchOpen ? { backgroundColor: theme.accentBg, borderColor: 'transparent' } : { borderColor: 'transparent' }]}
            >
              {searchOpen ? <X size={14} color="#FFFFFF" /> : <Search size={14} color={theme.textPrimary} />}
            </TouchableOpacity>
          </View>
        </View>
        {searchOpen && (
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoFocus
            placeholder="Search unlocked notes..."
            placeholderTextColor={theme.textMuted}
            style={[styles.searchInput, { backgroundColor: theme.inputBg, borderColor: theme.shellBorder, color: theme.textPrimary }]}
          />
        )}
      </View>

      {/* Filter Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 6, gap: 6, alignItems: 'center' }} style={{ flexGrow: 0 }}>
        {filterChips.map((chip: string) => {
          const active = activeFilter === chip;
          return (
            <TouchableOpacity
              key={chip}
              onPress={() => setActiveFilter(chip)}
              style={[
                styles.filterChip,
                active
                  ? { backgroundColor: theme.accentBg, borderColor: 'transparent' }
                  : { backgroundColor: theme.chipInactiveBg, borderColor: theme.chipInactiveBorder },
              ]}
            >
              {chip === 'Locked' && <Lock size={11} color={active ? '#FFFFFF' : theme.chipInactiveText} />}
              {chip === 'Trash' && <Trash2 size={11} color={active ? '#FFFFFF' : theme.chipInactiveText} />}
              <Text style={{ fontSize: 12, fontWeight: '500', color: active ? '#FFFFFF' : theme.chipInactiveText }}>{chip}</Text>
            </TouchableOpacity>
          );
        })}
        <TouchableOpacity onPress={onOpenTagManager} style={[styles.filterChip, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
          <Tag size={11} color={theme.accentText} />
          <Text style={{ fontSize: 12, fontWeight: '600', color: theme.accentText }}>+ Tag</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Notes List / Grid */}
      {notes.length === 0 ? (
        <View style={styles.emptyState}>
          <FileText size={32} color={theme.textMuted} />
          <Text style={{ fontSize: 14, fontWeight: '600', color: theme.textPrimary, marginTop: 8 }}>No notes in {activeFilter}</Text>
        </View>
      ) : (
        <FlatList
          key={layoutMode}
          data={notes}
          numColumns={layoutMode === 'grid' ? 2 : 1}
          keyExtractor={(item: Note) => item.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 96, gap: 10 }}
          columnWrapperStyle={layoutMode === 'grid' ? { gap: 10 } : undefined}
          renderItem={({ item: note }: { item: Note }) => {
            const tint = TINT_STYLES[note.tint] || TINT_STYLES.default;
            const surface = darkMode ? tint.dark : tint.light;
            const bg = surface?.bg || theme.cardBg;
            const border = surface?.border || theme.cardBorder;
            const isSelected = selectedIds.includes(note.id);
            const doneCount = note.checklist.filter((c) => c.done).length;
            return (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => onTapCard(note)}
                style={[
                  styles.noteCard,
                  { backgroundColor: bg, borderColor: isSelected ? '#10B981' : border, borderWidth: isSelected ? 2 : 1 },
                  layoutMode === 'grid' && { flex: 1 },
                ]}
              >
                <View style={styles.rowBetween}>
                  <View style={[styles.row, { gap: 5, flex: 1, marginRight: 6 }]}>
                    {selectMode && (isSelected ? <CheckSquare size={15} color="#10B981" /> : <Square size={15} color={theme.textMuted} />)}
                    {note.pinned && <Pin size={13} color={theme.accentText} />}
                    {note.locked && <Lock size={13} color="#F59E0B" />}
                    <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary, flexShrink: 1 }}>
                      {note.locked ? 'Protected Vault Note' : note.title || 'Untitled Note'}
                    </Text>
                  </View>
                  <View style={[styles.noteTagBadge, { backgroundColor: theme.accentSoftBg }]}>
                    <Text style={{ fontSize: 9, fontWeight: '700', color: theme.accentSoftText, textTransform: 'uppercase' }}>{note.tag}</Text>
                  </View>
                </View>

                {note.locked ? (
                  <View style={styles.lockedBanner}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: darkMode ? '#FCD34D' : '#D97706' }}>PIN Locked — Tap to unlock</Text>
                  </View>
                ) : (
                  <>
                    {Boolean(note.body) && (
                      <Text numberOfLines={2} style={{ fontSize: 12, color: theme.textSecondary, marginTop: 6 }}>{note.body}</Text>
                    )}
                    {Boolean(note.dueLabel) && (
                      <View style={[styles.dueBadge, { backgroundColor: note.dueLabel.startsWith('Overdue') ? 'rgba(244,63,94,0.15)' : theme.accentSoftBg }]}>
                        <Calendar size={11} color={note.dueLabel.startsWith('Overdue') ? '#F43F5E' : theme.accentSoftText} />
                        <Text style={{ fontSize: 10, fontWeight: '600', color: note.dueLabel.startsWith('Overdue') ? '#F43F5E' : theme.accentSoftText }}>{note.dueLabel}</Text>
                      </View>
                    )}
                    {note.checklist.length > 0 && (
                      <View style={[styles.row, { gap: 4, marginTop: 8 }]}>
                        <CheckSquare size={12} color={theme.accentText} />
                        <Text style={{ fontSize: 10, fontWeight: '600', color: theme.textMuted }}>{doneCount}/{note.checklist.length} tasks</Text>
                      </View>
                    )}
                  </>
                )}

                <View style={[styles.cardFooter, { borderTopColor: theme.shellBorder }]}>
                  <Text style={{ fontSize: 11, color: theme.textMuted }}>{note.updatedAt}</Text>
                  {!selectMode && (
                    <View style={[styles.row, { gap: 4 }]}>
                      {!note.trashed ? (
                        <>
                          <TouchableOpacity onPress={() => onTogglePin(note.id)} style={styles.p4} hitSlop={6}>
                            <Pin size={20} color={note.pinned ? theme.accentText : theme.textMuted} />
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => onToggleArchive(note.id)} style={styles.p4} hitSlop={6}>
                            <Archive size={20} color={theme.textMuted} />
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => onMoveToTrash(note.id)} style={styles.p4} hitSlop={6}>
                            <Trash2 size={20} color={theme.textMuted} />
                          </TouchableOpacity>
                        </>
                      ) : (
                        <>
                          <TouchableOpacity onPress={() => onRestoreFromTrash(note.id)} style={[styles.row, { gap: 4, paddingHorizontal: 8, paddingVertical: 6 }]}>
                            <RotateCcw size={14} color={theme.accentText} />
                            <Text style={{ fontSize: 12, fontWeight: '600', color: theme.accentText }}>Restore</Text>
                          </TouchableOpacity>
                          <HoldDeleteButton onConfirm={() => onDeleteForever(note.id)} />
                        </>
                      )}
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* Bulk Bar or FAB */}
      {selectMode && selectedIds.length > 0 ? (
        <View style={[styles.bulkBar, { backgroundColor: theme.modalBg, borderColor: theme.shellBorder }]}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary, paddingLeft: 8 }}>{selectedIds.length} selected</Text>
          <View style={[styles.row, { gap: 6 }]}>
            <TouchableOpacity onPress={() => onBulkAction('pin')} style={[styles.bulkBtn, { backgroundColor: theme.accentSoftBg }]}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: theme.accentSoftText }}>Pin</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => onBulkAction('archive')} style={[styles.bulkBtn, { backgroundColor: theme.cardBg }]}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: theme.textPrimary }}>Archive</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => onBulkAction('trash')} style={[styles.bulkBtn, { backgroundColor: 'rgba(244,63,94,0.15)' }]}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#F43F5E' }}>Trash</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity onPress={() => onCreateNote(null)} style={[styles.fab, { backgroundColor: theme.accentBg }]}>
          <Plus size={24} color="#FFFFFF" />
        </TouchableOpacity>
      )}

      {/* Quick Templates Modal */}
      <Modal visible={templatesOpen} transparent animationType="slide" onRequestClose={() => setTemplatesOpen(false)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setTemplatesOpen(false)} style={styles.sheetBackdrop}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={[styles.sheetCard, { backgroundColor: theme.modalBg, borderColor: theme.shellBorder }]}>
            <View style={[styles.rowBetween, { marginBottom: 12 }]}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: theme.textPrimary }}>Quick Templates</Text>
              <TouchableOpacity onPress={() => setTemplatesOpen(false)}><X size={18} color={theme.textPrimary} /></TouchableOpacity>
            </View>
            <View style={{ gap: 8 }}>
              {QUICK_TEMPLATES.map((tpl) => (
                <TouchableOpacity
                  key={tpl.id}
                  onPress={() => onCreateNote(tpl)}
                  style={[styles.tplCard, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>{tpl.name}</Text>
                    <Text style={{ fontSize: 11, color: theme.textMuted }}>{tpl.desc}</Text>
                  </View>
                  <View style={[styles.noteTagBadge, { backgroundColor: theme.accentSoftBg }]}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: theme.accentSoftText, textTransform: 'uppercase' }}>{tpl.tag}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

// ============================================================================
