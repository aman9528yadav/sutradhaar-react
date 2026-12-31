// src/components/Modals.tsx
import React, { useState } from 'react';
import {
  FlatList,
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
import DateTimePicker from '@react-native-community/datetimepicker';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  History,
  Palette,
  Pin,
  Plus,
  Repeat,
  RotateCcw,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react-native';
import {
  ACCENT_PALETTES,
  REPEAT_OPTIONS,
  AccentId,
  HistoryItem,
  KeyDensity,
  KeyShape,
  NumberGrouping,
  ThemeTokens,
  formatGroupedNumber,
  formatSignedCurrency,
} from './themeAndMath';

/* ============================================================================
 * 1. Customize Modal
 * ============================================================================ */
interface CustomizeModalProps {
  visible: boolean;
  theme: ThemeTokens;
  accentId: AccentId;
  soundEnabled: boolean;
  hapticEnabled: boolean;
  keyShape: KeyShape;
  keyDensity: KeyDensity;
  numberGrouping: NumberGrouping;
  decimalPrecision: string;
  onClose: () => void;
  onSelectAccent: (id: AccentId) => void;
  onToggleSound: () => void;
  onToggleHaptic: () => void;
  onSelectShape: (s: KeyShape) => void;
  onSelectDensity: (d: KeyDensity) => void;
  onSelectGrouping: (g: NumberGrouping) => void;
  onSelectPrecision: (p: string) => void;
}

export const CustomizeModal: React.FC<CustomizeModalProps> = ({
  visible,
  theme,
  accentId,
  soundEnabled,
  hapticEnabled,
  keyShape,
  keyDensity,
  numberGrouping,
  decimalPrecision,
  onClose,
  onSelectAccent,
  onToggleSound,
  onToggleHaptic,
  onSelectShape,
  onSelectDensity,
  onSelectGrouping,
  onSelectPrecision,
}) => (
  <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <View style={styles.backdrop}>
      <View
        style={[
          styles.sheet,
          { backgroundColor: theme.frameBg, borderColor: theme.frameBorder },
        ]}
      >
        <View style={[styles.sheetHeader, { borderBottomColor: theme.pillBorder }]}>
          <View style={styles.rowGap8}>
            <Palette size={18} color={theme.accentText} />
            <View>
              <Text style={[styles.sheetTitle, { color: theme.textPrimary }]}>Customize</Text>
              <Text style={[styles.sheetSub, { color: theme.textSecondary }]}>
                Themes, keypad layout, formatting &amp; feedback
              </Text>
            </View>
          </View>
          <Pressable
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: theme.pillBg }]}
          >
            <X size={16} color={theme.textSecondary} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.sheetBody} showsVerticalScrollIndicator={false}>
          {/* Color Palette */}
          <View>
            <Text style={[styles.label, { color: theme.textSecondary }]}>COLOR PALETTE</Text>
            <View style={styles.row5}>
              {Object.values(ACCENT_PALETTES).map((pal) => {
                const selected = accentId === pal.id;
                return (
                  <Pressable
                    key={pal.id}
                    onPress={() => onSelectAccent(pal.id)}
                    style={[
                      styles.paletteCard,
                      {
                        backgroundColor: selected ? theme.menuItemActiveBg : theme.pillBg,
                        borderColor: selected ? theme.menuItemActiveBorder : theme.pillBorder,
                      },
                    ]}
                  >
                    <View style={[styles.swatch, { backgroundColor: pal.swatch }]}>
                      {selected && <Check size={12} color="#fff" strokeWidth={3} />}
                    </View>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.paletteLabel,
                        { color: selected ? theme.menuItemActiveText : theme.textSecondary },
                      ]}
                    >
                      {pal.label.split(' ')[0]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Audio & Haptics */}
          <View style={styles.row2}>
            <Pressable
              onPress={onToggleSound}
              style={[
                styles.toggleCard,
                { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
              ]}
            >
              <Text style={[styles.toggleLabel, { color: theme.textPrimary }]}>Click Audio</Text>
              <View
                style={[
                  styles.statusBadge,
                  soundEnabled && { backgroundColor: theme.primaryBtnBg },
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeText,
                    { color: soundEnabled ? theme.primaryBtnText : theme.textMuted },
                  ]}
                >
                  {soundEnabled ? 'On' : 'Off'}
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={onToggleHaptic}
              style={[
                styles.toggleCard,
                { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
              ]}
            >
              <Text style={[styles.toggleLabel, { color: theme.textPrimary }]}>Haptics</Text>
              <View
                style={[
                  styles.statusBadge,
                  hapticEnabled && { backgroundColor: theme.primaryBtnBg },
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeText,
                    { color: hapticEnabled ? theme.primaryBtnText : theme.textMuted },
                  ]}
                >
                  {hapticEnabled ? 'On' : 'Off'}
                </Text>
              </View>
            </Pressable>
          </View>

          {/* Shape & Density */}
          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>KEYCAP SHAPE</Text>
              <View
                style={[
                  styles.segGroup,
                  { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
                ]}
              >
                {(
                  [
                    { id: 'squircle', label: 'Soft' },
                    { id: 'pill', label: 'Pill' },
                    { id: 'sharp', label: 'Sharp' },
                  ] as const
                ).map((s) => (
                  <Pressable
                    key={s.id}
                    onPress={() => onSelectShape(s.id)}
                    style={[
                      styles.segBtn,
                      keyShape === s.id && { backgroundColor: theme.primaryBtnBg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segText,
                        { color: keyShape === s.id ? theme.primaryBtnText : theme.textSecondary },
                      ]}
                    >
                      {s.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>KEYPAD DENSITY</Text>
              <View
                style={[
                  styles.segGroup,
                  { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
                ]}
              >
                {(
                  [
                    { id: 'compact', label: 'Compact' },
                    { id: 'spacious', label: 'Spacious' },
                  ] as const
                ).map((d) => (
                  <Pressable
                    key={d.id}
                    onPress={() => onSelectDensity(d.id)}
                    style={[
                      styles.segBtn,
                      keyDensity === d.id && { backgroundColor: theme.primaryBtnBg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segText,
                        { color: keyDensity === d.id ? theme.primaryBtnText : theme.textSecondary },
                      ]}
                    >
                      {d.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          {/* Format & Decimals */}
          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>NUMBER FORMAT</Text>
              <View
                style={[
                  styles.segGroup,
                  { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
                ]}
              >
                {(
                  [
                    { id: 'indian', label: '1,23,456' },
                    { id: 'international', label: '123,456' },
                  ] as const
                ).map((g) => (
                  <Pressable
                    key={g.id}
                    onPress={() => onSelectGrouping(g.id)}
                    style={[
                      styles.segBtn,
                      numberGrouping === g.id && { backgroundColor: theme.primaryBtnBg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segText,
                        {
                          color:
                            numberGrouping === g.id ? theme.primaryBtnText : theme.textSecondary,
                        },
                      ]}
                    >
                      {g.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>DECIMALS</Text>
              <View
                style={[
                  styles.segGroup,
                  { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
                ]}
              >
                {['auto', '2', '4', '6'].map((p) => (
                  <Pressable
                    key={p}
                    onPress={() => onSelectPrecision(p)}
                    style={[
                      styles.segBtn,
                      decimalPrecision === p && { backgroundColor: theme.primaryBtnBg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segText,
                        {
                          textTransform: 'uppercase',
                          color:
                            decimalPrecision === p ? theme.primaryBtnText : theme.textSecondary,
                        },
                      ]}
                    >
                      {p}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          <Pressable
            onPress={onClose}
            style={[styles.primaryFullBtn, { backgroundColor: theme.primaryBtnBg }]}
          >
            <Text style={[styles.primaryFullBtnText, { color: theme.primaryBtnText }]}>Done</Text>
          </Pressable>
        </ScrollView>
      </View>
    </View>
  </Modal>
);

/* ============================================================================
 * 2. History Modal
 * ============================================================================ */
interface HistoryModalProps {
  visible: boolean;
  theme: ThemeTokens;
  items: HistoryItem[];
  totalCount: number;
  searchQuery: string;
  numberGrouping: NumberGrouping;
  onChangeSearch: (q: string) => void;
  onClearAll: () => void;
  onClose: () => void;
  onInsertResult: (val: string) => void;
  onTogglePin: (id: string) => void;
  onCopy: (text: string, label: string) => void;
  onDelete: (id: string) => void;
}

export const HistoryModal: React.FC<HistoryModalProps> = ({
  visible,
  theme,
  items,
  totalCount,
  searchQuery,
  numberGrouping,
  onChangeSearch,
  onClearAll,
  onClose,
  onInsertResult,
  onTogglePin,
  onCopy,
  onDelete,
}) => (
  <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <View style={styles.backdrop}>
      <View
        style={[
          styles.sheet,
          styles.historySheet,
          { backgroundColor: theme.frameBg, borderColor: theme.frameBorder },
        ]}
      >
        <View style={[styles.sheetHeader, { borderBottomColor: theme.pillBorder }]}>
          <View style={styles.rowGap8}>
            <History size={18} color={theme.accentText} />
            <Text style={[styles.sheetTitle, { color: theme.textPrimary }]}>
              Calculation History
            </Text>
            <View
              style={[
                styles.countPill,
                { backgroundColor: theme.accentSoftBg, borderColor: theme.accentSoftBorder },
              ]}
            >
              <Text style={[styles.countPillText, { color: theme.accentSoftText }]}>
                {totalCount}
              </Text>
            </View>
          </View>

          <View style={styles.rowGap6}>
            {totalCount > 0 && (
              <Pressable
                onPress={onClearAll}
                style={[
                  styles.iconSquare,
                  { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
                ]}
              >
                <RotateCcw size={14} color={theme.textSecondary} />
              </Pressable>
            )}
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: theme.pillBg }]}
            >
              <X size={16} color={theme.textSecondary} />
            </Pressable>
          </View>
        </View>

        <View
          style={[
            styles.searchWrap,
            { backgroundColor: theme.inputBg, borderColor: theme.inputBorder },
          ]}
        >
          <Search size={14} color={theme.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={onChangeSearch}
            placeholder="Search expression, result, or badge..."
            placeholderTextColor={theme.placeholder}
            style={[styles.searchInput, { color: theme.textPrimary }]}
          />
          {!!searchQuery && (
            <Pressable onPress={() => onChangeSearch('')}>
              <X size={14} color={theme.textMuted} />
            </Pressable>
          )}
        </View>

        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingVertical: 10, gap: 8 }}
          ListEmptyComponent={
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No calculation history yet.
            </Text>
          }
          renderItem={({ item }) => (
            <View
              style={[
                styles.historyCard,
                {
                  backgroundColor: item.pinned ? theme.opBg : theme.pillBg,
                  borderColor: item.pinned ? theme.opBorder : theme.pillBorder,
                },
              ]}
            >
              <Pressable onPress={() => onInsertResult(item.result)} style={{ flex: 1 }}>
                <View style={styles.rowGap6}>
                  <Text
                    numberOfLines={1}
                    style={[styles.historyExpr, { color: theme.textSecondary }]}
                  >
                    {item.expression}
                  </Text>
                  {!!item.tag && (
                    <View style={[styles.tagChip, { backgroundColor: theme.accentSoftBg }]}>
                      <Text style={[styles.tagChipText, { color: theme.accentSoftText }]}>
                        {item.tag}
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.historyRes, { color: theme.textPrimary }]}>
                  {formatGroupedNumber(item.result, numberGrouping)}
                </Text>
                <Text style={[styles.historyTime, { color: theme.accentText }]}>
                  {item.timestamp}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => onTogglePin(item.id)}
                style={[
                  styles.iconSquare,
                  { backgroundColor: theme.frameBg, borderColor: theme.pillBorder },
                ]}
              >
                <Pin
                  size={14}
                  color={item.pinned ? theme.accentText : theme.textMuted}
                  fill={item.pinned ? theme.accentText : 'none'}
                />
              </Pressable>

              <Pressable
                onPress={() =>
                  onCopy(`${item.expression} = ${item.result}`, 'Copied calculation')
                }
                style={[
                  styles.iconSquare,
                  { backgroundColor: theme.frameBg, borderColor: theme.pillBorder },
                ]}
              >
                <Copy size={14} color={theme.textSecondary} />
              </Pressable>

              <Pressable
                onPress={() => onDelete(item.id)}
                style={[
                  styles.iconSquare,
                  { backgroundColor: theme.frameBg, borderColor: theme.pillBorder },
                ]}
              >
                <Trash2 size={14} color="#ef4444" />
              </Pressable>
            </View>
          )}
        />
      </View>
    </View>
  </Modal>
);

/* ============================================================================
 * 3. Add to Budget Modal
 * ============================================================================ */
interface BudgetModalProps {
  visible: boolean;
  theme: ThemeTokens;
  numberGrouping: NumberGrouping;
  availableBalance: number;
  projectedBalanceAfter: number;
  txType: 'expense' | 'income';
  txAmount: string;
  txDescription: string;
  txTag: string;
  txCategory: string;
  txAccount: string;
  txDate: string;
  txRepeat: string;
  customCategories: string[];
  customAccounts: string[];
  accountBalances?: Record<string, number>;
  addingInlineType: 'category' | 'account' | null;
  inlineNewLabel: string;
  onClose: () => void;
  onChangeType: (t: 'expense' | 'income') => void;
  onChangeAmount: (v: string) => void;
  onStepAmount: (delta: number) => void;
  onChangeDescription: (v: string) => void;
  onChangeTag: (v: string) => void;
  onChangeCategory: (v: string) => void;
  onChangeAccount: (v: string) => void;
  onChangeDate: (v: string) => void;
  onChangeRepeat: (v: string) => void;
  onSetAddingInline: (t: 'category' | 'account' | null) => void;
  onChangeInlineLabel: (v: string) => void;
  onSaveInlineItem: () => void;
  onDeleteCategory?: (name: string) => void;
  onDeleteAccount?: (name: string) => void;
  onSubmit: () => void;
}

export const BudgetModal: React.FC<BudgetModalProps> = ({
  visible,
  theme,
  numberGrouping,
  availableBalance,
  projectedBalanceAfter,
  txType,
  txAmount,
  txDescription,
  txTag,
  txCategory,
  txAccount,
  txDate,
  txRepeat,
  customCategories,
  customAccounts,
  accountBalances,
  addingInlineType,
  inlineNewLabel,
  onClose,
  onChangeType,
  onChangeAmount,
  onStepAmount,
  onChangeDescription,
  onChangeTag,
  onChangeCategory,
  onChangeAccount,
  onChangeDate,
  onChangeRepeat,
  onSetAddingInline,
  onChangeInlineLabel,
  onSaveInlineItem,
  onDeleteCategory,
  onDeleteAccount,
  onSubmit,
}) => {
  const [openPicker, setOpenPicker] = useState<'category' | 'account' | 'repeat' | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const parsedDate = (() => {
    try {
      const d = new Date(txDate);
      return isNaN(d.getTime()) ? new Date() : d;
    } catch {
      return new Date();
    }
  })();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View
          style={[
            styles.sheet,
            { backgroundColor: theme.frameBg, borderColor: theme.frameBorder },
          ]}
        >
          <View style={styles.sheetHeaderPlain}>
            <View>
              <Text style={[styles.sheetTitle, { color: theme.textPrimary }]}>Add to Budget</Text>
              <Text style={[styles.sheetSub, { color: theme.textSecondary }]}>
                Balance starts at ₹0.00 (supports negative)
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: theme.pillBg }]}
            >
              <X size={16} color={theme.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.sheetBody}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Balance Summary */}
            <View
              style={[
                styles.balanceBox,
                projectedBalanceAfter < -0.004
                  ? { backgroundColor: theme.expenseSoftBg, borderColor: theme.expenseSoftBorder }
                  : { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
              ]}
            >
              <View>
                <Text style={[styles.balLabel, { color: theme.textSecondary }]}>
                  AVAILABLE BALANCE
                </Text>
                <Text
                  style={[
                    styles.balVal,
                    {
                      color:
                        availableBalance < -0.004
                          ? theme.expenseAmountText
                          : availableBalance > 0.004
                          ? theme.accentText
                          : theme.textPrimary,
                    },
                  ]}
                >
                  {formatSignedCurrency(availableBalance, numberGrouping)}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.balLabel, { color: theme.textSecondary }]}>
                  BALANCE AFTER TX
                </Text>
                <Text
                  style={[
                    styles.balVal,
                    {
                      color:
                        projectedBalanceAfter < -0.004
                          ? theme.expenseAmountText
                          : projectedBalanceAfter > 0.004
                          ? theme.accentText
                          : theme.textPrimary,
                    },
                  ]}
                >
                  {formatSignedCurrency(projectedBalanceAfter, numberGrouping)}
                </Text>
              </View>
            </View>

            {/* Expense / Income Toggle */}
            <View
              style={[
                styles.segGroup,
                { backgroundColor: theme.pillBg, borderColor: theme.pillBorder, padding: 4 },
              ]}
            >
              <Pressable
                onPress={() => onChangeType('expense')}
                style={[
                  styles.typeBtn,
                  txType === 'expense' && { backgroundColor: theme.expenseActiveBg },
                ]}
              >
                <ArrowUpRight
                  size={15}
                  color={txType === 'expense' ? theme.expenseActiveText : theme.textSecondary}
                />
                <Text
                  style={[
                    styles.typeBtnText,
                    { color: txType === 'expense' ? theme.expenseActiveText : theme.textSecondary },
                  ]}
                >
                  Expense (−)
                </Text>
              </Pressable>

              <Pressable
                onPress={() => onChangeType('income')}
                style={[
                  styles.typeBtn,
                  txType === 'income' && { backgroundColor: theme.primaryBtnBg },
                ]}
              >
                <ArrowDownLeft
                  size={15}
                  color={txType === 'income' ? theme.primaryBtnText : theme.textSecondary}
                />
                <Text
                  style={[
                    styles.typeBtnText,
                    { color: txType === 'income' ? theme.primaryBtnText : theme.textSecondary },
                  ]}
                >
                  Income (+)
                </Text>
              </Pressable>
            </View>

            {/* Amount Box with Stepper */}
            <View
              style={[
                styles.amountBox,
                txType === 'expense'
                  ? { backgroundColor: theme.expenseSoftBg, borderColor: theme.expenseSoftBorder }
                  : { backgroundColor: theme.incomeSoftBg, borderColor: theme.incomeSoftBorder },
              ]}
            >
              <View style={styles.amountLeft}>
                <Text
                  style={[
                    styles.amountPrefix,
                    { color: txType === 'expense' ? theme.expenseAmountText : theme.accentText },
                  ]}
                >
                  {txType === 'expense' ? '−₹' : '+₹'}
                </Text>
                <TextInput
                  value={txAmount}
                  onChangeText={onChangeAmount}
                  keyboardType="decimal-pad"
                  style={[
                    styles.amountInput,
                    { color: txType === 'expense' ? theme.expenseAmountText : theme.textPrimary },
                  ]}
                />
              </View>
              <View style={{ gap: 4 }}>
                <Pressable
                  onPress={() => onStepAmount(10)}
                  style={[
                    styles.stepBtn,
                    { backgroundColor: theme.frameBg, borderColor: theme.pillBorder },
                  ]}
                >
                  <ChevronUp size={14} color={theme.textPrimary} />
                </Pressable>
                <Pressable
                  onPress={() => onStepAmount(-10)}
                  style={[
                    styles.stepBtn,
                    { backgroundColor: theme.frameBg, borderColor: theme.pillBorder },
                  ]}
                >
                  <ChevronDown size={14} color={theme.textPrimary} />
                </Pressable>
              </View>
            </View>

            {/* Description & Tag */}
            <View style={styles.row2}>
              <View style={{ flex: 2 }}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>DESCRIPTION</Text>
                <TextInput
                  value={txDescription}
                  onChangeText={onChangeDescription}
                  placeholder="What is this for?"
                  placeholderTextColor={theme.placeholder}
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.textPrimary,
                    },
                  ]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.rowGap4}>
                  <Tag size={11} color={theme.accentText} />
                  <Text style={[styles.label, { color: theme.textSecondary, marginBottom: 0 }]}>
                    TAG
                  </Text>
                </View>
                <TextInput
                  value={txTag}
                  onChangeText={onChangeTag}
                  placeholder="shared"
                  placeholderTextColor={theme.placeholder}
                  style={[
                    styles.input,
                    {
                      marginTop: 5,
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.textPrimary,
                    },
                  ]}
                />
              </View>
            </View>

            {/* Category & Account Selectors (open floating popover modal) */}
            <View style={styles.row2}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  {txType === 'income' ? 'INCOME CATEGORY' : 'EXPENSE CATEGORY'}
                </Text>
                <Pressable
                  onPress={() => {
                    onSetAddingInline(null);
                    setOpenPicker((p) => (p === 'category' ? null : 'category'));
                  }}
                  style={[
                    styles.selectBtn,
                    { backgroundColor: theme.inputBg, borderColor: theme.inputBorder },
                  ]}
                >
                  <Text numberOfLines={1} style={[styles.selectText, { color: theme.textPrimary }]}>
                    {txCategory}
                  </Text>
                  <ChevronDown size={15} color={theme.textSecondary} />
                </Pressable>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>ACCOUNT</Text>
                <Pressable
                  onPress={() => {
                    onSetAddingInline(null);
                    setOpenPicker((p) => (p === 'account' ? null : 'account'));
                  }}
                  style={[
                    styles.selectBtn,
                    { backgroundColor: theme.inputBg, borderColor: theme.inputBorder },
                  ]}
                >
                  <Text numberOfLines={1} style={[styles.selectText, { color: theme.textPrimary }]}>
                    {txAccount}
                  </Text>
                  <ChevronDown size={15} color={theme.textSecondary} />
                </Pressable>
              </View>
            </View>

            {addingInlineType && (
              <View
                style={[
                  styles.inlineAddBox,
                  { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
                ]}
              >
                <TextInput
                  autoFocus
                  value={inlineNewLabel}
                  onChangeText={onChangeInlineLabel}
                  placeholder={`New ${addingInlineType} name...`}
                  placeholderTextColor={theme.placeholder}
                  style={[
                    styles.inlineInput,
                    {
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.textPrimary,
                    },
                  ]}
                />
                <Pressable
                  onPress={onSaveInlineItem}
                  style={[styles.saveInlineBtn, { backgroundColor: theme.primaryBtnBg }]}
                >
                  <Text style={[styles.saveInlineText, { color: theme.primaryBtnText }]}>Save</Text>
                </Pressable>
                <Pressable onPress={() => onSetAddingInline(null)} style={{ padding: 4 }}>
                  <X size={15} color={theme.textSecondary} />
                </Pressable>
              </View>
            )}

            {/* Date & Repeat */}
            <View style={styles.row2}>
              <View style={{ flex: 1 }}>
                <View style={styles.rowGap4}>
                  <Calendar size={11} color={theme.accentText} />
                  <Text style={[styles.label, { color: theme.textSecondary, marginBottom: 0 }]}>
                    DATE
                  </Text>
                </View>
                <Pressable
                  onPress={() => setShowDatePicker(true)}
                  style={[
                    styles.selectBtn,
                    {
                      marginTop: 5,
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                    },
                  ]}
                >
                  <Text style={[styles.selectText, { color: theme.textPrimary }]}>{txDate}</Text>
                  <ChevronDown size={15} color={theme.textSecondary} />
                </Pressable>
              </View>

              <View style={{ flex: 1 }}>
                <View style={styles.rowGap4}>
                  <Repeat size={11} color={theme.accentText} />
                  <Text style={[styles.label, { color: theme.textSecondary, marginBottom: 0 }]}>
                    REPEAT
                  </Text>
                </View>
                <Pressable
                  onPress={() => setOpenPicker((p) => (p === 'repeat' ? null : 'repeat'))}
                  style={[
                    styles.selectBtn,
                    {
                      marginTop: 5,
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                    },
                  ]}
                >
                  <Text style={[styles.selectText, { color: theme.textPrimary }]}>{txRepeat}</Text>
                  <ChevronDown size={15} color={theme.textSecondary} />
                </Pressable>
              </View>
            </View>

            {openPicker === 'repeat' && (
              <View
                style={[
                  styles.pickerMenu,
                  { backgroundColor: theme.menuBg, borderColor: theme.menuBorder },
                ]}
              >
                {REPEAT_OPTIONS.map((opt) => {
                  const sel = txRepeat === opt;
                  return (
                    <Pressable
                      key={opt}
                      onPress={() => {
                        onChangeRepeat(opt);
                        setOpenPicker(null);
                      }}
                      style={[
                        styles.pickerOption,
                        sel && {
                          backgroundColor: theme.menuItemActiveBg,
                          borderColor: theme.menuItemActiveBorder,
                          borderWidth: 1,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.pickerOptionText,
                          { color: sel ? theme.menuItemActiveText : theme.menuItemIdleText },
                        ]}
                      >
                        {opt}
                      </Text>
                      {sel && <Check size={14} color={theme.accentText} />}
                    </Pressable>
                  );
                })}
              </View>
            )}

            {/* Action Buttons */}
            <View style={styles.row2}>
              <Pressable
                onPress={onClose}
                style={[
                  styles.cancelBtn,
                  { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
                ]}
              >
                <Text style={[styles.cancelBtnText, { color: theme.textSecondary }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={onSubmit}
                style={[
                  styles.submitBtn,
                  {
                    backgroundColor:
                      txType === 'expense' ? theme.expenseActiveBg : theme.primaryBtnBg,
                  },
                ]}
              >
                <Check
                  size={16}
                  color={txType === 'expense' ? theme.expenseActiveText : theme.primaryBtnText}
                  strokeWidth={2.5}
                />
                <Text
                  style={[
                    styles.submitBtnText,
                    {
                      color:
                        txType === 'expense' ? theme.expenseActiveText : theme.primaryBtnText,
                    },
                  ]}
                >
                  Add Transaction
                </Text>
              </Pressable>
            </View>
          </ScrollView>

          {/* Floating Popover Modal for Category & Account (unclipped, native scroll) */}
          <Modal
            visible={openPicker === 'category' || openPicker === 'account'}
            transparent
            animationType="fade"
            onRequestClose={() => setOpenPicker(null)}
          >
            <Pressable
              onPress={() => setOpenPicker(null)}
              style={{
                flex: 1,
                backgroundColor: 'rgba(0,0,0,0.45)',
                justifyContent: 'center',
                paddingHorizontal: 24,
              }}
            >
              <Pressable
                onPress={(e) => e.stopPropagation()}
                style={[
                  styles.pickerMenu,
                  {
                    backgroundColor: theme.menuBg,
                    borderColor: theme.menuBorder,
                    maxHeight: '65%',
                    padding: 10,
                    elevation: 20,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 10 },
                    shadowOpacity: 0.3,
                    shadowRadius: 18,
                  },
                ]}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingHorizontal: 6,
                    paddingBottom: 8,
                    borderBottomWidth: 1,
                    borderBottomColor: theme.pillBorder,
                    marginBottom: 4,
                  }}
                >
                  <Text style={[styles.label, { color: theme.textSecondary, marginBottom: 0 }]}>
                    {openPicker === 'category'
                      ? txType === 'income'
                        ? 'INCOME CATEGORIES'
                        : 'EXPENSE CATEGORIES'
                      : 'ACCOUNTS'}
                  </Text>
                  <Pressable onPress={() => setOpenPicker(null)} hitSlop={8}>
                    <X size={16} color={theme.textSecondary} />
                  </Pressable>
                </View>

                <ScrollView
                  showsVerticalScrollIndicator={true}
                  persistentScrollbar={true}
                  keyboardShouldPersistTaps="handled"
                  style={{ maxHeight: 360 }}
                >
                  {(openPicker === 'category' ? customCategories : customAccounts).map((item) => {
                    const isCat = openPicker === 'category';
                    const sel = isCat ? txCategory === item : txAccount === item;
                    const canDelete = isCat
                      ? Boolean(onDeleteCategory)
                      : Boolean(onDeleteAccount && customAccounts.length > 1);
                    return (
                      <View
                        key={item}
                        style={[
                          styles.pickerOption,
                          sel && {
                            backgroundColor: theme.menuItemActiveBg,
                            borderColor: theme.menuItemActiveBorder,
                            borderWidth: 1,
                          },
                        ]}
                      >
                        <Pressable
                          onPress={() => {
                            if (isCat) onChangeCategory(item);
                            else onChangeAccount(item);
                            setOpenPicker(null);
                          }}
                          style={{
                            flex: 1,
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 8,
                            paddingVertical: 4,
                          }}
                        >
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.pickerOptionText,
                              { flexShrink: 1, color: sel ? theme.menuItemActiveText : theme.menuItemIdleText },
                            ]}
                          >
                            {item}
                          </Text>
                          {!isCat && accountBalances && accountBalances[item] !== undefined && (
                            <Text
                              numberOfLines={1}
                              style={{
                                fontSize: 12,
                                fontWeight: '600',
                                marginLeft: 'auto',
                                marginRight: 4,
                                color: accountBalances[item] < 0 ? '#ef4444' : '#10b981',
                              }}
                            >
                              {formatSignedCurrency(accountBalances[item], numberGrouping)}
                            </Text>
                          )}
                          {sel && <Check size={14} color={theme.accentText} />}
                        </Pressable>
                        {canDelete && (
                          <Pressable
                            hitSlop={8}
                            onPress={() => {
                              if (isCat) onDeleteCategory?.(item);
                              else onDeleteAccount?.(item);
                            }}
                            style={{ padding: 6 }}
                          >
                            <Trash2 size={15} color="#ef4444" />
                          </Pressable>
                        )}
                      </View>
                    );
                  })}
                </ScrollView>

                <Pressable
                  onPress={() => {
                    const targetType = openPicker === 'category' ? 'category' : 'account';
                    setOpenPicker(null);
                    onSetAddingInline(targetType);
                    onChangeInlineLabel('');
                  }}
                  style={[styles.addNewRow, { borderTopColor: theme.pillBorder, marginTop: 4 }]}
                >
                  <Plus size={14} color={theme.accentText} />
                  <Text style={[styles.addNewText, { color: theme.accentText }]}>
                    {openPicker === 'category'
                      ? `New ${txType === 'income' ? 'Income' : 'Expense'} Category`
                      : 'New Account'}
                  </Text>
                </Pressable>
              </Pressable>
            </Pressable>
          </Modal>

        {/* DateTimePicker */}
        {showDatePicker && (
          <DateTimePicker
            mode="date"
            value={parsedDate}
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={(_event, selectedDate) => {
              if (selectedDate) {
                const y = selectedDate.getFullYear();
                const m = String(selectedDate.getMonth() + 1).padStart(2, '0');
                const d = String(selectedDate.getDate()).padStart(2, '0');
                onChangeDate(`${y}-${m}-${d}`);
              }
              if (Platform.OS === 'android') {
                setShowDatePicker(false);
              }
            }}
          />
        )}
      </View>
    </KeyboardAvoidingView>
  </Modal>
);
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '88%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 24,
  },
  historySheet: { height: '80%' },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  sheetHeaderPlain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
  },
  sheetTitle: { fontSize: 16, fontWeight: '700' },
  sheetSub: { fontSize: 11 },
  sheetBody: { gap: 12, paddingTop: 12, paddingBottom: 8 },
  closeBtn: { padding: 7, borderRadius: 999 },
  rowGap4: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rowGap6: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowGap8: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  row2: { flexDirection: 'row', gap: 8 },
  row5: { flexDirection: 'row', gap: 6 },
  label: { fontSize: 10, fontWeight: '700', letterSpacing: 0.6, marginBottom: 5 },
  paletteCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  swatch: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paletteLabel: { fontSize: 10, fontWeight: '600' },
  toggleCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  toggleLabel: { fontSize: 12, fontWeight: '600' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  statusBadgeText: { fontSize: 10, fontWeight: '700' },
  segGroup: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 14,
    borderWidth: 1,
    gap: 3,
  },
  segBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 10,
  },
  segText: { fontSize: 10, fontWeight: '700' },
  primaryFullBtn: {
    paddingVertical: 13,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryFullBtnText: { fontSize: 14, fontWeight: '700' },
  countPill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999, borderWidth: 1 },
  countPillText: { fontSize: 11, fontWeight: '700' },
  iconSquare: { padding: 8, borderRadius: 10, borderWidth: 1 },
  searchWrap: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 12, paddingVertical: 0 },
  emptyText: { textAlign: 'center', paddingVertical: 40, fontSize: 13 },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  historyExpr: { fontSize: 11, flexShrink: 1 },
  tagChip: { paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4 },
  tagChipText: { fontSize: 9, fontWeight: '700' },
  historyRes: { fontSize: 16, fontWeight: '700', marginTop: 2 },
  historyTime: { fontSize: 10, marginTop: 2 },
  balanceBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  balLabel: { fontSize: 9, fontWeight: '700', letterSpacing: 0.6 },
  balVal: { fontSize: 14, fontWeight: '700', marginTop: 2, fontVariant: ['tabular-nums'] },
  typeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 11,
  },
  typeBtnText: { fontSize: 12, fontWeight: '700' },
  amountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
  },
  amountLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  amountPrefix: { fontSize: 20, fontWeight: '700' },
  amountInput: { flex: 1, fontSize: 28, fontWeight: '700', paddingVertical: 0 },
  stepBtn: { padding: 5, borderRadius: 8, borderWidth: 1 },
  input: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 13,
  },
  selectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  selectText: { fontSize: 13, fontWeight: '600', flexShrink: 1 },
  pickerMenu: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 6,
    gap: 2,
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  pickerOptionText: { fontSize: 12, fontWeight: '600' },
  addNewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 4,
    marginTop: 4,
    borderTopWidth: 1,
  },
  addNewText: { fontSize: 12, fontWeight: '700' },
  inlineAddBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  inlineInput: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    fontSize: 12,
  },
  saveInlineBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  saveInlineText: { fontSize: 12, fontWeight: '700' },
  cancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  cancelBtnText: { fontSize: 14, fontWeight: '700' },
  submitBtn: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 16,
  },
  submitBtnText: { fontSize: 14, fontWeight: '700' },
});