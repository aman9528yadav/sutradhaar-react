import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  StyleSheet,
  StatusBar,
  AppState,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  FlatList,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WebView } from 'react-native-webview';
import * as ImagePicker from 'expo-image-picker';
import * as Clipboard from 'expo-clipboard';
import * as Crypto from 'expo-crypto';
import { useTheme } from '../../dashboard/theme/ThemeContext';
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
  Palette,
  Undo2,
  Redo2,
  MoreHorizontal,
  CheckSquare,
  Square,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Heading1,
  Calendar,
  Wallet,
  Link2,
  Eye,
  EyeOff,
  Copy,
  BarChart2,
  X,
  Check,
  KeyRound,
  ShieldCheck,
  Tag,
  Highlighter,
  Type,
  AlignLeft,
  AlignCenter,
  AlignRight,
  ListOrdered,
  Table2,
  Minus,
  Quote,
  RemoveFormatting,
  Image as ImageIcon,
  PenTool,
  Code,
  Superscript,
  Subscript,
  Indent,
  Outdent,
  ArrowUpDown,
  Replace,
} from 'lucide-react-native';

import { ThemePickerButton, TINT_STYLES, COLOR_THEMES, QUICK_TEMPLATES, TEXT_COLOR_PRESETS, HIGHLIGHT_PRESETS, formatDueBadge, extractCurrencyAmounts, evaluateLinesWithEquals, plainTextToHtml, type Note, type ChecklistItem } from '../note';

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
                          <TouchableOpacity onPress={() => onTogglePin(note.id)} style={styles.p4}>
                            <Pin size={14} color={note.pinned ? theme.accentText : theme.textMuted} />
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => onToggleArchive(note.id)} style={styles.p4}>
                            <Archive size={14} color={theme.textMuted} />
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => onMoveToTrash(note.id)} style={styles.p4}>
                            <Trash2 size={14} color={theme.textMuted} />
                          </TouchableOpacity>
                        </>
                      ) : (
                        <>
                          <TouchableOpacity onPress={() => onRestoreFromTrash(note.id)} style={[styles.row, { gap: 3, paddingHorizontal: 6, paddingVertical: 2 }]}>
                            <RotateCcw size={12} color={theme.accentText} />
                            <Text style={{ fontSize: 11, fontWeight: '600', color: theme.accentText }}>Restore</Text>
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => onDeleteForever(note.id)} style={styles.p4}>
                            <Trash2 size={14} color="#F43F5E" />
                          </TouchableOpacity>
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
// WORD-BY-WORD RICH-TEXT NOTE EDITOR SCREEN (WEBVIEW BRIDGE)
// ============================================================================
export function buildEditorHtml(initialHtml: string, textColor: string, accentColor: string, focusMode: boolean) {
  const escaped = JSON.stringify(initialHtml || '<p><br></p>');
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<style>
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  html, body { margin: 0; padding: 0; background: transparent; color: ${textColor}; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size: 15px; line-height: 1.55; }
  #editor { min-height: 220px; padding: 6px 2px 40px 2px; outline: none; word-wrap: break-word; }
  #editor ul { list-style-type: disc; padding-left: 1.4rem; margin: 0.35rem 0; }
  #editor ol { list-style-type: decimal; padding-left: 1.4rem; margin: 0.35rem 0; }
  #editor blockquote { border-left: 3px solid ${accentColor}; padding-left: 0.75rem; opacity: 0.85; margin: 0.5rem 0; }
  #editor hr { border: none; border-top: 1px solid rgba(100,116,139,0.4); margin: 0.75rem 0; }
  #editor table { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: 13px; }
  #editor th, #editor td { border: 1px solid rgba(100,116,139,0.4); padding: 6px; text-align: left; }
  #editor th { background: rgba(16,185,129,0.12); font-weight: 700; }
  #editor img { max-width: 100%; border-radius: 12px; margin: 6px 0; }
  #editor:empty:before { content: "Start writing..."; opacity: 0.45; }
</style>
</head>
<body>
  <div id="editor" contenteditable="${focusMode ? 'false' : 'true'}"></div>
  <script>
    const editor = document.getElementById('editor');
    editor.innerHTML = ${escaped};
    let lastRange = null;
    function saveRange() {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && editor.contains(sel.anchorNode)) {
        lastRange = sel.getRangeAt(0).cloneRange();
      }
    }
    function restoreRange() {
      editor.focus();
      const sel = window.getSelection();
      if (lastRange && sel) { sel.removeAllRanges(); sel.addRange(lastRange); }
    }
    function sendSync() {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'sync',
        html: editor.innerHTML,
        text: editor.innerText || ''
      }));
    }
    function sendState() {
      saveRange();
      const sel = window.getSelection();
      let node = sel ? sel.anchorNode : null;
      let inTable = false;
      while (node && node !== editor) {
        if (node.nodeName === 'TD' || node.nodeName === 'TH') { inTable = true; break; }
        node = node.parentNode;
      }
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'state',
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strike: document.queryCommandState('strikeThrough'),
        ul: document.queryCommandState('insertUnorderedList'),
        ol: document.queryCommandState('insertOrderedList'),
        inTable
      }));
    }
    editor.addEventListener('input', sendSync);
    document.addEventListener('selectionchange', sendState);
    window.__rnExec = function(cmd, val) {
      restoreRange();
      document.execCommand('styleWithCSS', false, true);
      document.execCommand(cmd, false, val);
      sendSync();
      sendState();
    };
    window.__rnSetHtml = function(html) {
      editor.innerHTML = html;
      sendSync();
    };
    window.__rnStepSize = function(delta) {
      restoreRange();
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
      const range = sel.getRangeAt(0);
      const p = sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode;
      const cur = parseFloat(window.getComputedStyle(p).fontSize) || 15;
      const next = Math.max(11, Math.min(30, Math.round(cur + delta)));
      const span = document.createElement('span');
      span.style.fontSize = next + 'px';
      try { span.appendChild(range.extractContents()); range.insertNode(span); } catch(e) {}
      sendSync();
    };
    window.__rnTableAction = function(action) {
      restoreRange();
      const sel = window.getSelection();
      let node = sel ? sel.anchorNode : null;
      let cell = null, row = null, table = null;
      while (node && node !== editor) {
        if (!cell && (node.nodeName === 'TD' || node.nodeName === 'TH')) cell = node;
        if (!row && node.nodeName === 'TR') row = node;
        if (node.nodeName === 'TABLE') { table = node; break; }
        node = node.parentNode;
      }
      if (!table || !row) return;
      if (action === 'addRow') {
        const nr = document.createElement('tr');
        for (let i = 0; i < row.cells.length; i++) {
          const td = document.createElement('td'); td.innerHTML = '&nbsp;'; nr.appendChild(td);
        }
        row.parentNode.insertBefore(nr, row.nextSibling);
      } else if (action === 'delRow') {
        if (table.rows.length <= 1) table.remove(); else row.remove();
      } else if (action === 'addCol') {
        Array.from(table.rows).forEach(r => {
          const c = document.createElement(r.parentNode.nodeName === 'THEAD' ? 'th' : 'td');
          c.innerHTML = r.parentNode.nodeName === 'THEAD' ? 'Col' : '&nbsp;';
          r.appendChild(c);
        });
      } else if (action === 'delCol' && cell) {
        const idx = cell.cellIndex;
        if (row.cells.length <= 1) table.remove();
        else Array.from(table.rows).forEach(r => r.cells[idx] && r.cells[idx].remove());
      } else if (action === 'delTable') {
        table.remove();
      }
      sendSync();
    };
    window.__rnReplaceAll = function(find, repl) {
      if (!find) return;
      const esc = find.replace(/[.*+?^$\{}()|[\\]\\\\]/g, '\\\\$&');
      editor.innerHTML = editor.innerHTML.replace(new RegExp(esc, 'gi'), repl);
      sendSync();
    };
  </script>
</body>
</html>`;
}

export function NoteEditorScreen({
  theme,
  tags,
  colorThemeKey,
  setColorThemeKey,
  darkMode,
  note,
  allNotes,
  hasVaultPin,
  onRequestPinSetup,
  onClose,
  onUpdate,
  onTogglePin,
  onMoveToTrash,
  onOpenLinkedNote,
  triggerToast,
}: any) {
  const webViewRef = useRef<WebView>(null);
  const sketchWebRef = useRef<WebView>(null);
  const insets = useSafeAreaInsets();
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (event) => {
      setKeyboardHeight(event.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardHeight(0));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const [historyMap, setHistoryMap] = useState<Record<string, { undo: string[]; redo: string[] }>>({});
  const currentHistory = historyMap[note.id] || { undo: [], redo: [] };

  const [toolbarTab, setToolbarTab] = useState<'format' | 'insert'>('format');
  const [activeFormats, setActiveFormats] = useState({ bold: false, italic: false, underline: false, strike: false, ul: false, ol: false, inTable: false });

  const [colorSheetMode, setColorSheetMode] = useState<'text' | 'highlight' | null>(null);
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [tableRows, setTableRows] = useState('3');
  const [tableCols, setTableCols] = useState('3');
  const [sketchOpen, setSketchOpen] = useState(false);
  const [dueModalOpen, setDueModalOpen] = useState(false);
  const [dueInput, setDueInput] = useState(note.dueDate || '');

  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');

  const [menuOpen, setMenuOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [statsModalOpen, setStatsModalOpen] = useState(false);
  const [pulseAccount, setPulseAccount] = useState('Bank');

  const exec = (cmd: string, value: string | null = null) => {
    setHistoryMap((prev) => {
      const h = prev[note.id] || { undo: [], redo: [] };
      return { ...prev, [note.id]: { undo: [...h.undo.slice(-20), note.contentHtml || plainTextToHtml(note.body)], redo: [] } };
    });
    webViewRef.current?.injectJavaScript(`window.__rnExec(${JSON.stringify(cmd)}, ${JSON.stringify(value)}); true;`);
  };

  const handleUndo = () => {
    if (currentHistory.undo.length === 0) return;
    const prevHtml = currentHistory.undo[currentHistory.undo.length - 1];
    setHistoryMap((prev) => ({
      ...prev,
      [note.id]: { undo: currentHistory.undo.slice(0, -1), redo: [...currentHistory.redo, note.contentHtml || plainTextToHtml(note.body)] },
    }));
    webViewRef.current?.injectJavaScript(`window.__rnSetHtml(${JSON.stringify(prevHtml)}); true;`);
  };

  const handleRedo = () => {
    if (currentHistory.redo.length === 0) return;
    const nextHtml = currentHistory.redo[currentHistory.redo.length - 1];
    setHistoryMap((prev) => ({
      ...prev,
      [note.id]: { undo: [...currentHistory.undo, note.contentHtml || plainTextToHtml(note.body)], redo: currentHistory.redo.slice(0, -1) },
    }));
    webViewRef.current?.injectJavaScript(`window.__rnSetHtml(${JSON.stringify(nextHtml)}); true;`);
  };

  const handleInsertTable = (rows: number, cols: number) => {
    const header = `<tr>${Array.from({ length: cols }, (_, i) => `<th>Col ${i + 1}</th>`).join('')}</tr>`;
    const body = Array.from({ length: Math.max(1, rows - 1) }, () => `<tr>${Array.from({ length: cols }, () => `<td>Text</td>`).join('')}</tr>`).join('');
    exec('insertHTML', `<table><thead>${header}</thead><tbody>${body}</tbody></table><p><br></p>`);
    setTableModalOpen(false);
    triggerToast(`Inserted ${rows}×${cols} table`);
  };

  const handlePickImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      base64: true,
      quality: 0.7,
    });
    if (!res.canceled && res.assets?.[0]?.base64) {
      const mime = res.assets[0].mimeType || 'image/jpeg';
      exec('insertHTML', `<p><img src="data:${mime};base64,${res.assets[0].base64}" /></p><p><br></p>`);
      triggerToast('Image inserted');
    }
  };

  const handleEvaluateEquals = () => {
    const { text, evaluatedCount } = evaluateLinesWithEquals(note.body);
    if (evaluatedCount > 0) {
      const nextHtml = plainTextToHtml(text);
      webViewRef.current?.injectJavaScript(`window.__rnSetHtml(${JSON.stringify(nextHtml)}); true;`);
      onUpdate({ body: text, contentHtml: nextHtml });
      triggerToast(`Evaluated ${evaluatedCount} expression(s)`);
    } else {
      triggerToast('End a line with "=" (e.g. 180 + 260 =)');
    }
  };

  const backlinks = useMemo(() => [...new Set([...(note.body || '').matchAll(/\[\[([^\]]+)\]\]/g)].map((m) => m[1].trim()))], [note.body]);
  const currencyInfo = useMemo(() => extractCurrencyAmounts(note.title, note.body), [note.title, note.body]);
  const docStats = useMemo(() => {
    const full = `${note.title} ${note.body} ${note.checklist.map((c: ChecklistItem) => c.text).join(' ')}`.trim();
    const words = full ? full.split(/\s+/).filter(Boolean).length : 0;
    return { words, chars: full.length, readMin: Math.max(1, Math.ceil(words / 200)) };
  }, [note.title, note.body, note.checklist]);

  const handleCopyMarkdown = async () => {
    await Clipboard.setStringAsync(`# ${note.title || 'Untitled'}\n\n${note.body}`);
    setMenuOpen(false);
    triggerToast('Copied as Markdown');
  };

  const editorHtml = useMemo(
    () => buildEditorHtml(note.contentHtml || plainTextToHtml(note.body), theme.textPrimary, theme.accentBg, focusMode),
    [note.id, focusMode, theme.textPrimary]
  );

  return (
    <KeyboardAvoidingView
      style={[styles.flex1, { paddingBottom: keyboardHeight > 0 ? 0 : insets.bottom }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {/* Editor Header */}
      {!focusMode ? (
        <View style={[styles.header, { backgroundColor: theme.headerBg, borderBottomColor: theme.headerBorder }]}>
          <View style={[styles.row, { gap: 2 }]}>
            <TouchableOpacity onPress={onClose} style={[styles.row, { paddingHorizontal: 4, paddingVertical: 6 }]}>
              <ChevronLeft size={18} color={theme.accentText} />
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.accentText }}>Notes</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleUndo} disabled={currentHistory.undo.length === 0} style={[styles.iconCircle, currentHistory.undo.length === 0 && { opacity: 0.3 }]}>
              <Undo2 size={15} color={theme.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleRedo} disabled={currentHistory.redo.length === 0} style={[styles.iconCircle, currentHistory.redo.length === 0 && { opacity: 0.3 }]}>
              <Redo2 size={15} color={theme.textPrimary} />
            </TouchableOpacity>
          </View>
          <View style={[styles.row, { gap: 4 }]}>
            <TouchableOpacity onPress={handleEvaluateEquals} style={[styles.eqBtn, { backgroundColor: theme.accentSoftBg }]}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: theme.accentSoftText }}>=</Text>
            </TouchableOpacity>
            <ThemePickerButton theme={theme} colorThemeKey={colorThemeKey} setColorThemeKey={setColorThemeKey} darkMode={darkMode} triggerToast={triggerToast} />
            <TouchableOpacity onPress={onClose} style={[styles.doneBtn, { backgroundColor: theme.accentBg }]}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#FFFFFF' }}>Done</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setMenuOpen(true)} style={styles.iconCircle}>
              <MoreHorizontal size={16} color={theme.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={[styles.header, { backgroundColor: theme.headerBg, borderBottomColor: theme.headerBorder, paddingHorizontal: 16 }]}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: theme.accentText }}>Focus Reading Mode</Text>
          <TouchableOpacity onPress={() => setFocusMode(false)} style={[styles.doneBtn, { backgroundColor: theme.accentBg, flexDirection: 'row', gap: 4, alignItems: 'center' }]}>
            <EyeOff size={13} color="#FFFFFF" />
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#FFFFFF' }}>Exit</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Find & Replace */}
      {findOpen && !focusMode && (
        <View style={[styles.findBar, { backgroundColor: theme.subSurface, borderBottomColor: theme.headerBorder }]}>
          <TextInput value={findQuery} onChangeText={setFindQuery} placeholder="Find..." placeholderTextColor={theme.textMuted} style={[styles.findInput, { backgroundColor: theme.inputBg, borderColor: theme.shellBorder, color: theme.textPrimary }]} />
          <TextInput value={replaceQuery} onChangeText={setReplaceQuery} placeholder="Replace..." placeholderTextColor={theme.textMuted} style={[styles.findInput, { backgroundColor: theme.inputBg, borderColor: theme.shellBorder, color: theme.textPrimary }]} />
          <TouchableOpacity
            onPress={() => {
              webViewRef.current?.injectJavaScript(`window.__rnReplaceAll(${JSON.stringify(findQuery)}, ${JSON.stringify(replaceQuery)}); true;`);
              triggerToast(`Replaced "${findQuery}"`);
            }}
            style={[styles.findBtn, { backgroundColor: theme.accentBg }]}
          >
            <Text style={{ fontSize: 11, fontWeight: '600', color: '#FFFFFF' }}>All</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setFindOpen(false)}><X size={15} color={theme.textPrimary} /></TouchableOpacity>
        </View>
      )}

      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={[styles.flex1, { backgroundColor: theme.shellBg }]}
        contentContainerStyle={{ padding: 16, paddingBottom: keyboardHeight > 0 ? keyboardHeight + 70 : 80 }}
      >
        <TextInput
          value={note.title}
          onChangeText={(t) => onUpdate({ title: t })}
          placeholder="Note title"
          placeholderTextColor={theme.textMuted}
          style={{ fontSize: 22, fontWeight: '700', color: theme.textPrimary }}
        />

        {/* Meta Row */}
        <View style={{ marginTop: 8, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: theme.shellBorder, gap: 8 }}>
          <View style={styles.rowBetween}>
            <View style={[styles.row, { gap: 6 }]}>
              <TouchableOpacity onPress={() => { setDueInput(note.dueDate || ''); setDueModalOpen(true); }} style={[styles.metaPill, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
                <Calendar size={11} color={theme.textPrimary} />
                <Text style={{ fontSize: 10, fontWeight: '600', color: theme.textPrimary }}>{note.dueLabel || 'Set Due'}</Text>
              </TouchableOpacity>
              {note.locked && (
                <View style={[styles.metaPill, { backgroundColor: 'rgba(245, 158, 11, 0.15)', borderColor: 'transparent' }]}>
                  <Lock size={10} color="#F59E0B" />
                  <Text style={{ fontSize: 10, fontWeight: '600', color: '#F59E0B' }}>Locked</Text>
                </View>
              )}
            </View>
            <TouchableOpacity
              onPress={() => onUpdate({ tag: tags[(tags.indexOf(note.tag) + 1) % tags.length] })}
              style={[styles.metaPill, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}
            >
              <Tag size={11} color={theme.accentText} />
              <Text style={{ fontSize: 10, fontWeight: '600', color: theme.accentText }}>{note.tag}</Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.row, { gap: 8 }]}>
            {Object.entries(TINT_STYLES).map(([key, item]: any) => {
              const bg = key === 'default' ? (COLOR_THEMES[colorThemeKey] || COLOR_THEMES.emerald).swatch : item.dot;
              const selected = note.tint === key;
              return (
                <TouchableOpacity
                  key={key}
                  onPress={() => onUpdate({ tint: key })}
                  style={[styles.tintDot, { backgroundColor: bg, opacity: selected ? 1 : 0.7, borderWidth: selected ? 2 : 0, borderColor: theme.textPrimary }]}
                >
                  {selected && <Check size={10} color="#FFFFFF" strokeWidth={3} />}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Spending Pulse Card */}
        {currencyInfo.total > 0 && !focusMode && (
          <View style={[styles.pulseCard, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
            <View style={[styles.row, { gap: 8, flex: 1 }]}>
              <View style={[styles.pulseIcon, { backgroundColor: theme.accentBg }]}>
                <Wallet size={16} color="#FFFFFF" />
              </View>
              <View>
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>₹{currencyInfo.total.toLocaleString('en-IN')} detected</Text>
                <View style={[styles.row, { gap: 4, marginTop: 2 }]}>
                  {['Bank', 'Cash'].map((acc) => (
                    <TouchableOpacity key={acc} onPress={() => setPulseAccount(acc)} style={[styles.accBtn, { backgroundColor: pulseAccount === acc ? theme.accentBg : theme.subSurface }]}>
                      <Text style={{ fontSize: 9, fontWeight: '700', color: pulseAccount === acc ? '#FFFFFF' : theme.textPrimary }}>{acc}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
            <TouchableOpacity onPress={() => triggerToast(`Logged ₹${currencyInfo.total.toLocaleString('en-IN')} (${pulseAccount})`)} style={[styles.logBtn, { backgroundColor: theme.accentBg }]}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#FFFFFF' }}>Log</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Rich Text Editor WebView */}
        <View style={{ height: 280, marginTop: 12 }}>
        {/* @ts-ignore — react-native-webview v11 types produce 'never' for all props; runtime OK */}
        <WebView
            ref={webViewRef}
            originWhitelist={['*']}
            source={{ html: editorHtml }}
            style={{ backgroundColor: 'transparent', flex: 1 }}
            scrollEnabled={true}
            onMessage={(e: any) => {
              try {
                const msg = JSON.parse(e.nativeEvent?.data);
                if (msg?.type === 'sync') onUpdate({ contentHtml: msg.html, body: msg.text.trim() });
                if (msg?.type === 'state') setActiveFormats(msg);
              } catch {}
            }}
          />
          </View>

        {/* Checklist */}
        {note.checklist.length > 0 && (
          <View style={[styles.checklistCard, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
            <View style={[styles.rowBetween, { marginBottom: 8 }]}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.accentText, textTransform: 'uppercase' }}>
                Checklist ({note.checklist.filter((c: ChecklistItem) => c.done).length}/{note.checklist.length})
              </Text>
              {!focusMode && (
                <TouchableOpacity onPress={() => onUpdate({ checklist: [...note.checklist, { id: `chk-${Date.now()}`, text: '', done: false }] })} style={[styles.row, { gap: 2 }]}>
                  <Plus size={12} color={theme.accentText} />
                  <Text style={{ fontSize: 11, fontWeight: '600', color: theme.accentText }}>Add</Text>
                </TouchableOpacity>
              )}
            </View>
            {note.checklist.map((item: ChecklistItem) => (
              <View key={item.id} style={[styles.row, { gap: 8, paddingVertical: 3 }]}>
                <TouchableOpacity onPress={() => onUpdate({ checklist: note.checklist.map((c: ChecklistItem) => (c.id === item.id ? { ...c, done: !c.done } : c)) })}>
                  {item.done ? <CheckSquare size={16} color={theme.accentText} /> : <Square size={16} color={theme.textMuted} />}
                </TouchableOpacity>
                <TextInput
                  value={item.text}
                  onChangeText={(t) => onUpdate({ checklist: note.checklist.map((c: ChecklistItem) => (c.id === item.id ? { ...c, text: t } : c)) })}
                  placeholder="Task item..."
                  placeholderTextColor={theme.textMuted}
                  style={{ flex: 1, fontSize: 13, color: item.done ? theme.textMuted : theme.textPrimary, textDecorationLine: item.done ? 'line-through' : 'none' }}
                />
                {!focusMode && (
                  <TouchableOpacity onPress={() => onUpdate({ checklist: note.checklist.filter((c: ChecklistItem) => c.id !== item.id) })}>
                    <X size={13} color={theme.textMuted} />
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Linked Notes */}
        {backlinks.length > 0 && (
          <View style={{ marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: theme.shellBorder }}>
            <View style={[styles.row, { gap: 4, marginBottom: 6 }]}>
              <Link2 size={12} color={theme.textMuted} />
              <Text style={{ fontSize: 10, fontWeight: '700', color: theme.textMuted, textTransform: 'uppercase' }}>Linked Notes</Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {backlinks.map((title) => (
                <TouchableOpacity key={title} onPress={() => onOpenLinkedNote(title)} style={[styles.linkPill, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
                  <FileText size={12} color={theme.accentText} />
                  <Text style={{ fontSize: 12, fontWeight: '600', color: theme.accentText }}>{title}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Contextual Table Bar */}
      {activeFormats.inTable && !focusMode && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 6, gap: 6, alignItems: 'center' }} style={{ backgroundColor: theme.subSurface, borderTopWidth: 1, borderTopColor: theme.headerBorder, flexGrow: 0 }}>
          <Text style={{ fontSize: 10, fontWeight: '700', color: theme.accentText, textTransform: 'uppercase' }}>Table:</Text>
          {[['addRow', '+ Row'], ['addCol', '+ Col'], ['delRow', '− Row'], ['delCol', '− Col'], ['delTable', 'Delete']].map(([act, lbl]) => (
            <TouchableOpacity
              key={act}
              onPress={() => webViewRef.current?.injectJavaScript(`window.__rnTableAction('${act}'); true;`)}
              style={[styles.tableActionBtn, { backgroundColor: theme.cardBg, borderColor: act === 'delTable' ? 'rgba(244,63,94,0.4)' : theme.cardBorder }]}
            >
              <Text style={{ fontSize: 11, fontWeight: '600', color: act === 'delTable' ? '#F43F5E' : theme.textPrimary }}>{lbl}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Rich Toolbar */}
      {!focusMode && (
        <View style={{ backgroundColor: theme.headerBg, borderTopWidth: 1, borderTopColor: theme.headerBorder }}>
          <View style={[styles.rowBetween, { paddingHorizontal: 12, paddingTop: 6, paddingBottom: 4, borderBottomWidth: 1, borderBottomColor: theme.shellBorder }]}>
            <View style={[styles.row, { gap: 4 }]}>
              {(['format', 'insert'] as const).map((tab) => (
                <TouchableOpacity
                  key={tab}
                  onPress={() => setToolbarTab(tab)}
                  style={[styles.tabPill, toolbarTab === tab && { backgroundColor: theme.accentBg }]}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', textTransform: 'capitalize', color: toolbarTab === tab ? '#FFFFFF' : theme.textSecondary }}>{tab}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              onPress={() => {
                if (!note.locked && !hasVaultPin) { onRequestPinSetup(); return; }
                onUpdate({ locked: !note.locked });
                triggerToast(!note.locked ? 'Vault lock enabled' : 'Vault lock removed');
              }}
              style={styles.p6}
            >
              {note.locked ? <Lock size={16} color="#F59E0B" /> : <Unlock size={16} color={theme.textMuted} />}
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 8, gap: 6, alignItems: 'center' }}>
            {toolbarTab === 'format' ? (
              <>
                <ToolBtn active={activeFormats.bold} theme={theme} onPress={() => exec('bold')}><Bold size={16} color={activeFormats.bold ? '#FFF' : theme.textSecondary} /></ToolBtn>
                <ToolBtn active={activeFormats.italic} theme={theme} onPress={() => exec('italic')}><Italic size={16} color={activeFormats.italic ? '#FFF' : theme.textSecondary} /></ToolBtn>
                <ToolBtn active={activeFormats.underline} theme={theme} onPress={() => exec('underline')}><Underline size={16} color={activeFormats.underline ? '#FFF' : theme.textSecondary} /></ToolBtn>
                <ToolBtn active={activeFormats.strike} theme={theme} onPress={() => exec('strikeThrough')}><Strikethrough size={16} color={activeFormats.strike ? '#FFF' : theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => exec('insertHTML', '<code style="padding:1px 4px;border-radius:4px;background:rgba(100,116,139,0.2);font-family:monospace;">code</code>')}><Code size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => exec('superscript')}><Superscript size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => exec('subscript')}><Subscript size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => setColorSheetMode('text')}><Type size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => setColorSheetMode('highlight')}><Highlighter size={16} color={theme.textSecondary} /></ToolBtn>
                <TouchableOpacity onPress={() => webViewRef.current?.injectJavaScript('window.__rnStepSize(-2); true;')} style={[styles.sizeBtn, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>A-</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => webViewRef.current?.injectJavaScript('window.__rnStepSize(2); true;')} style={[styles.sizeBtn, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>A+</Text>
                </TouchableOpacity>
                <ToolBtn active={false} theme={theme} onPress={() => exec('removeFormat')}><RemoveFormatting size={16} color={theme.textSecondary} /></ToolBtn>
              </>
            ) : (
              <>
                <ToolBtn active={false} theme={theme} onPress={() => exec('formatBlock', 'H1')}><Heading1 size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={activeFormats.ul} theme={theme} onPress={() => exec('insertUnorderedList')}><ListIcon size={16} color={activeFormats.ul ? '#FFF' : theme.textSecondary} /></ToolBtn>
                <ToolBtn active={activeFormats.ol} theme={theme} onPress={() => exec('insertOrderedList')}><ListOrdered size={16} color={activeFormats.ol ? '#FFF' : theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => exec('indent')}><Indent size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => exec('outdent')}><Outdent size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => exec('justifyLeft')}><AlignLeft size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => exec('justifyCenter')}><AlignCenter size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => exec('justifyRight')}><AlignRight size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => exec('formatBlock', 'BLOCKQUOTE')}><Quote size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => exec('insertHorizontalRule')}><Minus size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => setTableModalOpen(true)}><Table2 size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={handlePickImage}><ImageIcon size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => setSketchOpen(true)}><PenTool size={16} color={theme.textSecondary} /></ToolBtn>
                <ToolBtn active={note.checklist.length > 0} theme={theme} onPress={() => onUpdate({ checklist: [...note.checklist, { id: `chk-${Date.now()}`, text: '', done: false }] })}><CheckSquare size={16} color={note.checklist.length > 0 ? '#FFF' : theme.textSecondary} /></ToolBtn>
                <ToolBtn active={false} theme={theme} onPress={() => { const other = allNotes.find((n: Note) => n.id !== note.id && !n.trashed); exec('insertText', ` [[${other ? other.title : 'Note'}]] `); }}><Link2 size={16} color={theme.textSecondary} /></ToolBtn>
              </>
            )}
          </ScrollView>
        </View>
      )}

      {/* Overflow Menu Modal */}
      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setMenuOpen(false)} style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxWidth: 260, backgroundColor: theme.modalBg, borderColor: theme.shellBorder, paddingVertical: 8 }]}>
            {[
              { icon: Pin, label: note.pinned ? 'Unpin Note' : 'Pin Note', onPress: () => { onTogglePin(); setMenuOpen(false); } },
              {
                icon: note.locked ? Unlock : Lock,
                color: '#F59E0B',
                label: note.locked ? 'Unlock Note' : 'Lock with Vault PIN',
                onPress: () => {
                  setMenuOpen(false);
                  if (!note.locked && !hasVaultPin) { onRequestPinSetup(); return; }
                  onUpdate({ locked: !note.locked });
                  triggerToast(!note.locked ? 'Locked with Vault PIN' : 'Unlocked');
                },
              },
              { icon: Replace, label: 'Find & Replace', onPress: () => { setFindOpen(!findOpen); setMenuOpen(false); } },
              { icon: Eye, label: 'Focus Reading Mode', onPress: () => { setFocusMode(true); setMenuOpen(false); } },
              { icon: BarChart2, label: 'Word Count & Stats', onPress: () => { setStatsModalOpen(true); setMenuOpen(false); } },
              { icon: Copy, label: 'Copy Markdown', onPress: handleCopyMarkdown },
              { icon: Trash2, color: '#F43F5E', label: 'Move to Trash', onPress: () => { setMenuOpen(false); onMoveToTrash(); } },
            ].map((item: any, idx) => (
              <TouchableOpacity key={idx} onPress={item.onPress} style={[styles.row, { gap: 10, paddingHorizontal: 14, paddingVertical: 10 }]}>
                <item.icon size={15} color={item.color || theme.textPrimary} />
                <Text style={{ fontSize: 13, fontWeight: '500', color: item.color === '#F43F5E' ? '#F43F5E' : theme.textPrimary }}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Color Sheet */}
      <Modal visible={Boolean(colorSheetMode)} transparent animationType="slide" onRequestClose={() => setColorSheetMode(null)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setColorSheetMode(null)} style={styles.sheetBackdrop}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={[styles.sheetCard, { backgroundColor: theme.modalBg, borderColor: theme.shellBorder }]}>
            <View style={[styles.rowBetween, { marginBottom: 12 }]}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>{colorSheetMode === 'text' ? 'Text Color' : 'Highlight'}</Text>
              <TouchableOpacity onPress={() => setColorSheetMode(null)}><X size={16} color={theme.textPrimary} /></TouchableOpacity>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
              {(colorSheetMode === 'text' ? TEXT_COLOR_PRESETS : HIGHLIGHT_PRESETS).map((hex) => (
                <TouchableOpacity key={hex} onPress={() => { exec(colorSheetMode === 'text' ? 'foreColor' : 'hiliteColor', hex); setColorSheetMode(null); }} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: hex, borderWidth: 1, borderColor: 'rgba(0,0,0,0.15)' }} />
              ))}
            </View>
            <TouchableOpacity onPress={() => { exec(colorSheetMode === 'text' ? 'foreColor' : 'hiliteColor', colorSheetMode === 'text' ? 'inherit' : 'transparent'); setColorSheetMode(null); }} style={[styles.modalBtn, { borderWidth: 1, borderColor: theme.shellBorder }]}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: theme.textPrimary }}>Reset</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Insert Table Modal */}
      <Modal visible={tableModalOpen} transparent animationType="fade" onRequestClose={() => setTableModalOpen(false)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setTableModalOpen(false)} style={styles.modalBackdrop}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={[styles.modalCard, { backgroundColor: theme.modalBg, borderColor: theme.shellBorder }]}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary, marginBottom: 12 }}>Insert Table</Text>
            <View style={[styles.row, { gap: 8, marginBottom: 12 }]}>
              {[[2, 2], [3, 3], [4, 3]].map(([r, c]) => (
                <TouchableOpacity key={`${r}x${c}`} onPress={() => handleInsertTable(r, c)} style={[styles.modalBtn, { backgroundColor: theme.cardBg, borderWidth: 1, borderColor: theme.cardBorder }]}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>{r} × {c}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={[styles.row, { gap: 8, marginBottom: 12 }]}>
              <TextInput value={tableRows} onChangeText={setTableRows} keyboardType="number-pad" style={[styles.textInputSm, { flex: 1, textAlign: 'center', backgroundColor: theme.inputBg, borderColor: theme.shellBorder, color: theme.textPrimary }]} />
              <Text style={{ color: theme.textPrimary }}>×</Text>
              <TextInput value={tableCols} onChangeText={setTableCols} keyboardType="number-pad" style={[styles.textInputSm, { flex: 1, textAlign: 'center', backgroundColor: theme.inputBg, borderColor: theme.shellBorder, color: theme.textPrimary }]} />
            </View>
            <TouchableOpacity onPress={() => handleInsertTable(Number(tableRows) || 2, Number(tableCols) || 2)} style={[styles.modalBtn, { backgroundColor: theme.accentBg }]}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#FFFFFF' }}>Insert Custom Table</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Due Date Modal */}
      <Modal visible={dueModalOpen} transparent animationType="fade" onRequestClose={() => setDueModalOpen(false)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setDueModalOpen(false)} style={styles.modalBackdrop}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={[styles.modalCard, { backgroundColor: theme.modalBg, borderColor: theme.shellBorder }]}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary, marginBottom: 8 }}>Set Due Date (YYYY-MM-DD)</Text>
            <TextInput value={dueInput} onChangeText={setDueInput} placeholder="2026-12-31" placeholderTextColor={theme.textMuted} style={[styles.textInputSm, { backgroundColor: theme.inputBg, borderColor: theme.shellBorder, color: theme.textPrimary, marginBottom: 12 }]} />
            <View style={[styles.row, { gap: 8 }]}>
              <TouchableOpacity onPress={() => { onUpdate({ dueDate: '', dueLabel: '' }); setDueModalOpen(false); }} style={[styles.modalBtn, { borderWidth: 1, borderColor: theme.shellBorder }]}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: theme.textPrimary }}>Clear</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { onUpdate({ dueDate: dueInput, dueLabel: formatDueBadge(dueInput, '') }); setDueModalOpen(false); }} style={[styles.modalBtn, { backgroundColor: theme.accentBg }]}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#FFFFFF' }}>Save</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Quick Sketch Modal */}
      <Modal visible={sketchOpen} transparent animationType="fade" onRequestClose={() => setSketchOpen(false)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setSketchOpen(false)} style={styles.modalBackdrop}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={[styles.modalCard, { backgroundColor: theme.modalBg, borderColor: theme.shellBorder }]}>
            <View style={[styles.rowBetween, { marginBottom: 8 }]}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>Quick Sketch</Text>
              <TouchableOpacity onPress={() => setSketchOpen(false)}><X size={16} color={theme.textPrimary} /></TouchableOpacity>
            </View>
            <View style={{ height: 200, borderRadius: 16, overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
              {/* @ts-ignore — react-native-webview v11 types produce 'never' for all props; runtime OK */}
              <WebView
                ref={sketchWebRef}
                originWhitelist={['*']}
                source={{
                  html: `<!DOCTYPE html><html><body style="margin:0;overflow:hidden;touch-action:none;"><canvas id="c" width="320" height="200"></canvas><script>
                    const c=document.getElementById('c'),x=c.getContext('2d');let d=false;x.lineWidth=2.5;x.lineCap='round';x.strokeStyle='#059669';
                    c.addEventListener('pointerdown',e=>{d=true;x.beginPath();x.moveTo(e.offsetX,e.offsetY);});
                    c.addEventListener('pointermove',e=>{if(!d)return;x.lineTo(e.offsetX,e.offsetY);x.stroke();});
                    c.addEventListener('pointerup',()=>d=false);
                    window.__clear=()=>x.clearRect(0,0,c.width,c.height);
                    window.__export=()=>window.ReactNativeWebView.postMessage(c.toDataURL('image/png'));
                  </script></body></html>`,
                }}
                onMessage={(e: any) => {
                  exec('insertHTML', `<p><img src="${e.nativeEvent?.data}" /></p><p><br></p>`);
                  setSketchOpen(false);
                  triggerToast('Sketch inserted');
                }}
              />
            </View>
            <View style={[styles.rowBetween, { marginTop: 10 }]}>
              <TouchableOpacity onPress={() => sketchWebRef.current?.injectJavaScript('window.__clear(); true;')} style={[styles.smallChipBtn, { borderColor: theme.shellBorder }]}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: theme.textPrimary }}>Clear</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => sketchWebRef.current?.injectJavaScript('window.__export(); true;')} style={[styles.doneBtn, { backgroundColor: theme.accentBg }]}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#FFFFFF' }}>Insert</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Stats Modal */}
      <Modal visible={statsModalOpen} transparent animationType="fade" onRequestClose={() => setStatsModalOpen(false)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setStatsModalOpen(false)} style={styles.modalBackdrop}>
          <TouchableOpacity activeOpacity={1} onPress={() => {}} style={[styles.modalCard, { backgroundColor: theme.modalBg, borderColor: theme.shellBorder }]}>
            <View style={[styles.rowBetween, { marginBottom: 12 }]}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>Document Statistics</Text>
              <TouchableOpacity onPress={() => setStatsModalOpen(false)}><X size={16} color={theme.textPrimary} /></TouchableOpacity>
            </View>
            <View style={[styles.row, { gap: 8 }]}>
              <View style={[styles.statBox, { backgroundColor: theme.accentSoftBg }]}>
                <Text style={{ fontSize: 18, fontWeight: '700', color: theme.textPrimary }}>{docStats.words}</Text>
                <Text style={{ fontSize: 10, color: theme.textMuted }}>Words</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: theme.cardBg }]}>
                <Text style={{ fontSize: 18, fontWeight: '700', color: theme.textPrimary }}>{docStats.chars}</Text>
                <Text style={{ fontSize: 10, color: theme.textMuted }}>Chars</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: theme.accentSoftBg }]}>
                <Text style={{ fontSize: 18, fontWeight: '700', color: theme.textPrimary }}>{docStats.readMin}m</Text>
                <Text style={{ fontSize: 10, color: theme.textMuted }}>Read</Text>
              </View>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </KeyboardAvoidingView>
  );
}

export function ToolBtn({ active, theme, onPress, children }: any) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.toolBtn, { backgroundColor: active ? theme.accentBg : theme.cardBg }]}
    >
      {children}
    </TouchableOpacity>
  );
}

// ============================================================================
// STYLES
// ============================================================================

