// src/components/Keypad.tsx
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Binary, Calculator, Delete, Divide, Percent, Zap } from 'lucide-react-native';
import {
  GST_RATES,
  SPLIT_WAYS,
  CalcMode,
  KeyDensity,
  KeyShape,
  ProgBase,
  ThemeTokens,
} from './themeAndMath';

interface KeypadProps {
  theme: ThemeTokens;
  mode: CalcMode;
  keyShape: KeyShape;
  keyDensity: KeyDensity;
  angleUnit: 'DEG' | 'RAD';
  gstMode: 'add' | 'remove';
  splitPopoverOpen: boolean;
  hasMemory: boolean;
  progBase: ProgBase;
  progPendingOp: string | null;
  mainDisplayValue: string;
  formula: string;
  onSelectMode: (mode: CalcMode) => void;
  onToggleGstMode: () => void;
  onApplyGst: (rate: number) => void;
  onToggleSplitPopover: () => void;
  onQuickSplit: (ways: number) => void;
  onMemoryAction: (action: 'MC' | 'MR' | 'M+' | 'M-' | 'ANS') => void;
  onToggleAngleUnit: () => void;
  onScientificOp: (fnName: string) => void;
  onReciprocal: () => void;
  onParenthesis: (paren: '(' | ')') => void;
  onProgrammerNot: () => void;
  onDigit: (digit: string) => void;
  onOperator: (op: string) => void;
  onClearAll: () => void;
  onPercent: () => void;
  onSignToggle: () => void;
  onBackspace: () => void;
  onEquals: () => void;
  onCopy: (text: string, label: string) => void;
}

export const Keypad: React.FC<KeypadProps> = ({
  theme,
  mode,
  keyShape,
  keyDensity,
  angleUnit,
  gstMode,
  splitPopoverOpen,
  hasMemory,
  progBase,
  progPendingOp,
  mainDisplayValue,
  formula,
  onSelectMode,
  onToggleGstMode,
  onApplyGst,
  onToggleSplitPopover,
  onQuickSplit,
  onMemoryAction,
  onToggleAngleUnit,
  onScientificOp,
  onReciprocal,
  onParenthesis,
  onProgrammerNot,
  onDigit,
  onOperator,
  onClearAll,
  onPercent,
  onSignToggle,
  onBackspace,
  onEquals,
  onCopy,
}) => {
  const isCompactMode = mode === 'scientific' || mode === 'programmer';

  const keyHeight = isCompactMode
    ? keyDensity === 'compact'
      ? 36
      : 40
    : keyDensity === 'compact'
    ? 44
    : 56;

  const keyRadius = keyShape === 'pill' ? 999 : keyShape === 'sharp' ? 8 : 16;

  const renderKey = (
    label: React.ReactNode,
    onPress: () => void,
    variant: 'digit' | 'op' | 'pill' | 'primary' = 'digit',
    onLongPress?: () => void
  ) => {
    const bg =
      variant === 'primary'
        ? theme.primaryBtnBg
        : variant === 'op'
        ? theme.opBg
        : variant === 'pill'
        ? theme.pillBg
        : theme.digitBg;
    const border =
      variant === 'primary'
        ? 'transparent'
        : variant === 'op'
        ? theme.opBorder
        : theme.pillBorder;
    const textColor =
      variant === 'primary'
        ? theme.primaryBtnText
        : variant === 'op'
        ? theme.opText
        : theme.textPrimary;

    return (
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        delayLongPress={450}
        style={({ pressed }) => [
          styles.keyBase,
          {
            height: keyHeight,
            borderRadius: keyRadius,
            backgroundColor: bg,
            borderColor: border,
            borderWidth: variant === 'primary' ? 0 : 1,
            opacity: pressed ? 0.78 : 1,
            transform: [{ scale: pressed ? 0.96 : 1 }],
          },
        ]}
      >
        {typeof label === 'string' ? (
          <Text
            style={[
              variant === 'primary' || variant === 'op' ? styles.keyTextStrong : styles.keyText,
              {
                color: textColor,
                fontSize:
                  label === 'AC'
                    ? 14
                    : label === '±'
                    ? 16
                    : ['÷', '×', '−', '+', '=', '.'].includes(label)
                    ? 22
                    : 18,
              },
            ]}
          >
            {label}
          </Text>
        ) : (
          label
        )}
      </Pressable>
    );
  };

  return (
    <View style={styles.wrapper}>
      {/* 3-Mode Segmented Control */}
      <View
        style={[
          styles.modeBar,
          { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
        ]}
      >
        {[
          { id: 'standard' as CalcMode, label: 'Standard', Icon: Calculator },
          { id: 'scientific' as CalcMode, label: 'Scientific', Icon: Zap },
          { id: 'programmer' as CalcMode, label: 'Programmer', Icon: Binary },
        ].map(({ id, label, Icon }) => {
          const active = mode === id;
          return (
            <Pressable
              key={id}
              onPress={() => onSelectMode(id)}
              style={[
                styles.modeBtn,
                active && { backgroundColor: theme.primaryBtnBg },
              ]}
            >
              <Icon size={14} color={active ? theme.primaryBtnText : theme.textSecondary} />
              <Text
                style={[
                  styles.modeLabel,
                  { color: active ? theme.primaryBtnText : theme.textSecondary },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* GST & Split Row (Standard Mode) */}
      {mode === 'standard' && (
        <View style={styles.gstWrap}>
          <View style={styles.gstRow}>
            <Pressable
              onPress={onToggleGstMode}
              style={[
                styles.gstModeBtn,
                { backgroundColor: theme.opBg, borderColor: theme.opBorder },
              ]}
            >
              <Percent size={11} color={theme.opText} />
              <Text style={[styles.gstModeText, { color: theme.opText }]}>
                {gstMode === 'add' ? '+GST' : '−GST'}
              </Text>
            </Pressable>

            {GST_RATES.map((rate) => (
              <Pressable
                key={rate}
                onPress={() => onApplyGst(rate)}
                style={[
                  styles.gstRateBtn,
                  { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
                ]}
              >
                <Text style={[styles.gstRateText, { color: theme.textPrimary }]}>
                  {gstMode === 'add' ? `+${rate}%` : `−${rate}%`}
                </Text>
              </Pressable>
            ))}

            <Pressable
              onPress={onToggleSplitPopover}
              style={[
                styles.gstModeBtn,
                splitPopoverOpen
                  ? { backgroundColor: theme.primaryBtnBg, borderColor: 'transparent' }
                  : { backgroundColor: theme.opBg, borderColor: theme.opBorder },
              ]}
            >
              <Divide
                size={11}
                color={splitPopoverOpen ? theme.primaryBtnText : theme.opText}
              />
              <Text
                style={[
                  styles.gstModeText,
                  { color: splitPopoverOpen ? theme.primaryBtnText : theme.opText },
                ]}
              >
                Split
              </Text>
            </Pressable>
          </View>

          {splitPopoverOpen && (
            <View
              style={[
                styles.splitPopover,
                { backgroundColor: theme.menuBg, borderColor: theme.menuBorder },
              ]}
            >
              <Text style={[styles.splitLabel, { color: theme.textSecondary }]}>Split ÷</Text>
              <View style={styles.splitBtnsRow}>
                {SPLIT_WAYS.map((ways) => (
                  <Pressable
                    key={ways}
                    onPress={() => onQuickSplit(ways)}
                    style={[
                      styles.splitWayBtn,
                      { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
                    ]}
                  >
                    <Text style={[styles.splitWayText, { color: theme.textPrimary }]}>{ways}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </View>
      )}

      {/* Memory Row (Standard Mode) */}
      {mode === 'standard' && (
        <View style={styles.row5}>
          {[
            { id: 'MC' as const, label: 'MC', disabled: !hasMemory },
            { id: 'MR' as const, label: 'MR', disabled: !hasMemory },
            { id: 'M+' as const, label: 'M+', disabled: false },
            { id: 'M-' as const, label: 'M−', disabled: false },
            { id: 'ANS' as const, label: 'Ans', disabled: false },
          ].map((mBtn) => (
            <Pressable
              key={mBtn.id}
              disabled={mBtn.disabled}
              onPress={() => onMemoryAction(mBtn.id)}
              style={[
                styles.memBtn,
                {
                  backgroundColor: theme.pillBg,
                  borderColor: theme.pillBorder,
                  opacity: mBtn.disabled ? 0.4 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.memBtnText,
                  { color: mBtn.id === 'ANS' ? theme.opText : theme.textSecondary },
                ]}
              >
                {mBtn.label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* Scientific Function Grid */}
      {mode === 'scientific' && (
        <View style={styles.sciWrap}>
          <View style={styles.row5}>
            <Pressable
              onPress={onToggleAngleUnit}
              style={[
                styles.sciBtn,
                { backgroundColor: theme.opBg, borderColor: theme.opBorder },
              ]}
            >
              <Text style={[styles.sciBtnTextStrong, { color: theme.opText }]}>{angleUnit}</Text>
            </Pressable>
            {[
              { key: 'sin', label: 'sin' },
              { key: 'cos', label: 'cos' },
              { key: 'tan', label: 'tan' },
              { key: 'sqrt', label: '√x' },
            ].map((item) => (
              <Pressable
                key={item.key}
                onPress={() => onScientificOp(item.key)}
                style={[
                  styles.sciBtn,
                  { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
                ]}
              >
                <Text style={[styles.sciBtnText, { color: theme.textPrimary }]}>{item.label}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.row5}>
            {[
              { key: 'log', label: 'log' },
              { key: 'ln', label: 'ln' },
              { key: 'sq', label: 'x²' },
            ].map((item) => (
              <Pressable
                key={item.key}
                onPress={() => onScientificOp(item.key)}
                style={[
                  styles.sciBtn,
                  { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
                ]}
              >
                <Text style={[styles.sciBtnText, { color: theme.opText }]}>{item.label}</Text>
              </Pressable>
            ))}
            <Pressable
              onPress={() => onOperator('^')}
              style={[
                styles.sciBtn,
                { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
              ]}
            >
              <Text style={[styles.sciBtnText, { color: theme.opText }]}>xʸ</Text>
            </Pressable>
            <Pressable
              onPress={onReciprocal}
              style={[
                styles.sciBtn,
                { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
              ]}
            >
              <Text style={[styles.sciBtnText, { color: theme.opText }]}>1/x</Text>
            </Pressable>
          </View>

          <View style={styles.row5}>
            <Pressable
              onPress={() => onParenthesis('(')}
              style={[
                styles.sciBtn,
                { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
              ]}
            >
              <Text style={[styles.sciBtnText, { color: theme.textPrimary }]}>(</Text>
            </Pressable>
            <Pressable
              onPress={() => onParenthesis(')')}
              style={[
                styles.sciBtn,
                { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
              ]}
            >
              <Text style={[styles.sciBtnText, { color: theme.textPrimary }]}>)</Text>
            </Pressable>
            {[
              { key: 'fact', label: 'n!' },
              { key: 'pi', label: 'π' },
              { key: 'e', label: 'e' },
            ].map((item) => (
              <Pressable
                key={item.key}
                onPress={() => onScientificOp(item.key)}
                style={[
                  styles.sciBtn,
                  { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
                ]}
              >
                <Text style={[styles.sciBtnText, { color: theme.opText }]}>{item.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* Programmer Bitwise & HEX Rows */}
      {mode === 'programmer' && (
        <View style={styles.sciWrap}>
          <View style={styles.row6}>
            {[
              { op: '&', label: 'AND' },
              { op: '|', label: 'OR' },
              { op: '^', label: 'XOR' },
              { op: '<<', label: 'LSH' },
              { op: '>>', label: 'RSH' },
            ].map((bOp) => {
              const isPending = progPendingOp === bOp.op;
              return (
                <Pressable
                  key={bOp.op}
                  onPress={() => onOperator(bOp.op)}
                  style={[
                    styles.sciBtn,
                    isPending
                      ? { backgroundColor: theme.primaryBtnBg, borderColor: 'transparent' }
                      : { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
                  ]}
                >
                  <Text
                    style={[
                      styles.progBtnText,
                      { color: isPending ? theme.primaryBtnText : theme.opText },
                    ]}
                  >
                    {bOp.label}
                  </Text>
                </Pressable>
              );
            })}
            <Pressable
              onPress={onProgrammerNot}
              style={[
                styles.sciBtn,
                { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
              ]}
            >
              <Text style={[styles.progBtnText, { color: theme.opText }]}>NOT</Text>
            </Pressable>
          </View>

          {progBase === 'HEX' && (
            <View style={styles.row6}>
              {['A', 'B', 'C', 'D', 'E', 'F'].map((hexChar) => (
                <Pressable
                  key={hexChar}
                  onPress={() => onDigit(hexChar)}
                  style={[
                    styles.sciBtn,
                    { backgroundColor: theme.pillBg, borderColor: theme.opBorder },
                  ]}
                >
                  <Text style={[styles.sciBtnTextStrong, { color: theme.opText }]}>{hexChar}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      )}

      {/* Primary 4x5 Keypad */}
      <View style={styles.grid}>
        <View style={styles.row4}>
          {renderKey('AC', onClearAll, 'op', () =>
            onCopy(formula, `Copied ${mainDisplayValue}`)
          )}
          {renderKey('%', onPercent, 'pill', onSignToggle)}
          {renderKey(<Delete size={18} color={theme.textPrimary} />, onBackspace, 'pill')}
          {renderKey('÷', () => onOperator('÷'), 'op')}
        </View>

        <View style={styles.row4}>
          {renderKey('7', () => onDigit('7'), 'digit')}
          {renderKey('8', () => onDigit('8'), 'digit')}
          {renderKey('9', () => onDigit('9'), 'digit')}
          {renderKey('×', () => onOperator('×'), 'op')}
        </View>

        <View style={styles.row4}>
          {renderKey('4', () => onDigit('4'), 'digit')}
          {renderKey('5', () => onDigit('5'), 'digit')}
          {renderKey('6', () => onDigit('6'), 'digit')}
          {renderKey('−', () => onOperator('-'), 'op')}
        </View>

        <View style={styles.row4}>
          {renderKey('1', () => onDigit('1'), 'digit')}
          {renderKey('2', () => onDigit('2'), 'digit')}
          {renderKey('3', () => onDigit('3'), 'digit')}
          {renderKey('+', () => onOperator('+'), 'op')}
        </View>

        <View style={styles.row4}>
          {renderKey('±', onSignToggle, 'digit')}
          {renderKey('0', () => onDigit('0'), 'digit')}
          {renderKey('.', () => onDigit('.'), 'digit')}
          {renderKey('=', onEquals, 'primary', () =>
            onCopy(formula, `Copied ${mainDisplayValue}`)
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  modeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 4,
    borderRadius: 16,
    borderWidth: 1,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 6,
    borderRadius: 12,
  },
  modeLabel: { fontSize: 12, fontWeight: '600' },
  gstWrap: { gap: 4 },
  gstRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  gstModeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  gstModeText: { fontSize: 10, fontWeight: '700' },
  gstRateBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  gstRateText: { fontSize: 10, fontWeight: '600' },
  splitPopover: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  splitLabel: { fontSize: 10, fontWeight: '600', paddingLeft: 6 },
  splitBtnsRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  splitWayBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  splitWayText: { fontSize: 11, fontWeight: '700' },
  sciWrap: { gap: 4 },
  row5: { flexDirection: 'row', gap: 4 },
  row6: { flexDirection: 'row', gap: 4 },
  memBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  memBtnText: { fontSize: 10, fontWeight: '700' },
  sciBtn: {
    flex: 1,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
  },
  sciBtnText: { fontSize: 11, fontWeight: '500' },
  sciBtnTextStrong: { fontSize: 10, fontWeight: '700' },
  progBtnText: { fontSize: 10, fontWeight: '700' },
  grid: { gap: 6 },
  row4: { flexDirection: 'row', gap: 6 },
  keyBase: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: { fontWeight: '500' },
  keyTextStrong: { fontWeight: '700' },
});