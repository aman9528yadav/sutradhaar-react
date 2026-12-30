// src/components/DisplayHeader.tsx
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  GestureResponderEvent,
} from 'react-native';
import {
  ArrowLeft,
  History,
  Moon,
  Plus,
  Sliders,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import {
  CalcMode,
  NumberGrouping,
  ProgBase,
  ThemeTokens,
  formatGroupedNumber,
  formatNumberRaw,
  formatSignedCurrency,
} from './themeAndMath';

interface DisplayHeaderProps {
  theme: ThemeTokens;
  isDarkTheme: boolean;
  soundEnabled: boolean;
  statusBanner: string;
  hasUndo: boolean;
  historyCount: number;
  mode: CalcMode;
  formula: string;
  effectiveCursorPos: number;
  mainDisplayValue: string;
  livePreview: string;
  availableBalance: number;
  hasMemory: boolean;
  memoryValue: number;
  decimalPrecision: string;
  numberGrouping: NumberGrouping;
  progBase: ProgBase;
  progValue: number;
  activeNumericAmount: number;
  formatInBase: (num: number, base: ProgBase) => string;
  onBack: () => void;
  onToggleSound: () => void;
  onOpenCustomize: () => void;
  onToggleTheme: () => void;
  onClose: () => void;
  onUndo: () => void;
  onOpenHistory: () => void;
  onOpenBudget: (amount: number) => void;
  onRecallMemory: () => void;
  onCopy: (text: string, label: string) => void;
  onPlaceCursor: (idx: number) => void;
  onSwipeBackspace: () => void;
  onSelectProgBase: (base: ProgBase) => void;
}

export const DisplayHeader: React.FC<DisplayHeaderProps> = ({
  theme,
  isDarkTheme,
  soundEnabled,
  statusBanner,
  hasUndo,
  historyCount,
  mode,
  formula,
  effectiveCursorPos,
  mainDisplayValue,
  livePreview,
  availableBalance,
  hasMemory,
  memoryValue,
  decimalPrecision,
  numberGrouping,
  progBase,
  progValue,
  activeNumericAmount,
  formatInBase,
  onBack,
  onToggleSound,
  onOpenCustomize,
  onToggleTheme,
  onClose,
  onUndo,
  onOpenHistory,
  onOpenBudget,
  onRecallMemory,
  onCopy,
  onPlaceCursor,
  onSwipeBackspace,
  onSelectProgBase,
}) => {
  const isCompactMode = mode === 'scientific' || mode === 'programmer';
  const touchStartX = useRef<number | null>(null);
  const cursorOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(cursorOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(cursorOpacity, { toValue: 0, duration: 50, useNativeDriver: true }),
        Animated.timing(cursorOpacity, { toValue: 0, duration: 450, useNativeDriver: true }),
        Animated.timing(cursorOpacity, { toValue: 1, duration: 50, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [cursorOpacity]);

  const handleTouchStart = (e: GestureResponderEvent) => {
    touchStartX.current = e.nativeEvent.pageX;
  };

  const handleTouchEnd = (e: GestureResponderEvent) => {
    if (touchStartX.current === null) return;
    const deltaX = e.nativeEvent.pageX - touchStartX.current;
    touchStartX.current = null;
    if (deltaX < -36) onSwipeBackspace();
  };

  const formulaFontSize = isCompactMode
    ? formula.length > 12
      ? 24
      : 32
    : formula.length > 13
    ? 30
    : 44;

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.headerRow}>
        <Pressable
          onPress={onBack}
          style={[styles.iconBtn, { backgroundColor: theme.pillBg, borderColor: theme.pillBorder }]}
        >
          <ArrowLeft size={16} color={theme.accentText} />
        </Pressable>

        <View style={styles.titleRow}>
          <View style={[styles.dot, { backgroundColor: theme.accentHex }]} />
          <Text style={[styles.title, { color: theme.textPrimary }]}>Calculator</Text>
        </View>

        <View style={styles.headerActions}>
          <Pressable
            onPress={onToggleSound}
            style={[styles.iconBtn, { backgroundColor: theme.pillBg, borderColor: theme.pillBorder }]}
          >
            {soundEnabled ? (
              <Volume2 size={15} color={theme.accentText} />
            ) : (
              <VolumeX size={15} color={theme.textMuted} />
            )}
          </Pressable>
          <Pressable
            onPress={onOpenCustomize}
            style={[styles.iconBtn, { backgroundColor: theme.pillBg, borderColor: theme.pillBorder }]}
          >
            <Sliders size={15} color={theme.accentText} />
          </Pressable>
          <Pressable
            onPress={onToggleTheme}
            style={[styles.iconBtn, { backgroundColor: theme.pillBg, borderColor: theme.pillBorder }]}
          >
            {isDarkTheme ? (
              <Sun size={15} color={theme.accentText} />
            ) : (
              <Moon size={15} color={theme.accentText} />
            )}
          </Pressable>
          <Pressable
            onPress={onClose}
            style={[styles.iconBtn, { backgroundColor: theme.pillBg, borderColor: theme.pillBorder }]}
          >
            <X size={15} color={theme.textMuted} />
          </Pressable>
        </View>
      </View>

      {/* Status / Undo Toast Banner */}
      {!!statusBanner && (
        <View
          style={[
            styles.banner,
            { backgroundColor: theme.accentSoftBg, borderColor: theme.accentSoftBorder },
          ]}
        >
          <Text numberOfLines={1} style={[styles.bannerText, { color: theme.accentSoftText }]}>
            {statusBanner}
          </Text>
          {hasUndo && (
            <Pressable
              onPress={onUndo}
              style={[styles.undoBtn, { backgroundColor: theme.primaryBtnBg }]}
            >
              <Text style={[styles.undoText, { color: theme.primaryBtnText }]}>Undo</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* Action Row */}
      <View style={styles.actionRow}>
        <Pressable
          onPress={onOpenHistory}
          style={[
            styles.pillAction,
            { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
          ]}
        >
          <History size={14} color={theme.accentText} />
          <Text style={[styles.pillActionText, { color: theme.textPrimary }]}>History</Text>
          <Text style={[styles.historyCount, { color: theme.accentText }]}>{historyCount}</Text>
        </Pressable>

        <Pressable
          onPress={() => onOpenBudget(activeNumericAmount)}
          style={[styles.primaryAction, { backgroundColor: theme.primaryBtnBg }]}
        >
          <Plus size={14} color={theme.primaryBtnText} strokeWidth={2.5} />
          <Text style={[styles.primaryActionText, { color: theme.primaryBtnText }]}>
            Add to Budget
          </Text>
        </Pressable>
      </View>

      {/* Display Area */}
      <View
        style={[styles.displaySection, isCompactMode ? styles.displayCompact : styles.displayNormal]}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <View style={styles.metaRow}>
          <View style={styles.metaLeft}>
            <View
              style={[
                styles.balBadge,
                availableBalance < -0.004
                  ? { backgroundColor: theme.expenseSoftBg, borderColor: theme.expenseSoftBorder }
                  : { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
              ]}
            >
              <Text
                style={[
                  styles.balText,
                  {
                    color:
                      availableBalance < -0.004 ? theme.expenseAmountText : theme.textPrimary,
                  },
                ]}
              >
                Bal: {formatSignedCurrency(availableBalance, numberGrouping)}
              </Text>
            </View>

            {hasMemory && mode !== 'scientific' && (
              <Pressable
                onPress={onRecallMemory}
                style={[
                  styles.memBadge,
                  { backgroundColor: theme.accentSoftBg, borderColor: theme.accentSoftBorder },
                ]}
              >
                <Text style={[styles.memText, { color: theme.accentSoftText }]}>
                  M ={' '}
                  {formatGroupedNumber(
                    formatNumberRaw(memoryValue, decimalPrecision),
                    numberGrouping
                  )}
                </Text>
              </Pressable>
            )}
          </View>

          {!!livePreview && (
            <Pressable
              onPress={() => {
                const clean = livePreview.replace(/^=\s*/, '');
                onCopy(clean, `Copied ${clean}`);
              }}
            >
              <Text numberOfLines={1} style={[styles.previewText, { color: theme.accentText }]}>
                {livePreview}
              </Text>
            </Pressable>
          )}
        </View>

        {mode === 'programmer' ? (
          <Pressable
            onPress={() => onCopy(mainDisplayValue, `Copied ${mainDisplayValue}`)}
            style={styles.progDisplayWrap}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[
                styles.progDisplayText,
                { color: theme.textPrimary, fontSize: mainDisplayValue.length > 10 ? 26 : 36 },
              ]}
            >
              {mainDisplayValue}
            </Text>
          </Pressable>
        ) : (
          <View style={styles.exprRow}>
            <Text style={[styles.rupeeSign, { color: theme.accentText }]}>₹</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.exprScrollContent}
            >
              <Pressable onPress={() => onPlaceCursor(0)} style={styles.cursorEdge} />
              {effectiveCursorPos === 0 && (
                <Animated.View
                  style={[
                    styles.cursorBar,
                    {
                      backgroundColor: theme.accentHex,
                      opacity: cursorOpacity,
                      height: formulaFontSize * 0.9,
                    },
                  ]}
                />
              )}

              {Array.from(formula).map((ch, idx) => {
                const isOp = /[+\-×÷^()%]/.test(ch);
                return (
                  <React.Fragment key={`${idx}-${ch}`}>
                    <Pressable onPress={() => onPlaceCursor(idx + 1)}>
                      <Text
                        style={[
                          styles.exprChar,
                          {
                            fontSize: formulaFontSize,
                            color: isOp ? theme.accentText : theme.textPrimary,
                          },
                        ]}
                      >
                        {ch}
                      </Text>
                    </Pressable>
                    {effectiveCursorPos === idx + 1 && (
                      <Animated.View
                        style={[
                          styles.cursorBar,
                          {
                            backgroundColor: theme.accentHex,
                            opacity: cursorOpacity,
                            height: formulaFontSize * 0.9,
                          },
                        ]}
                      />
                    )}
                  </React.Fragment>
                );
              })}

              <Pressable onPress={() => onPlaceCursor(formula.length)} style={styles.cursorEdge} />
            </ScrollView>
          </View>
        )}

        {mode === 'programmer' && (
          <View
            style={[
              styles.progBasesGrid,
              { backgroundColor: theme.pillBg, borderColor: theme.pillBorder },
            ]}
          >
            {(['HEX', 'DEC', 'OCT', 'BIN'] as ProgBase[]).map((b) => {
              const selected = progBase === b;
              return (
                <Pressable
                  key={b}
                  onPress={() => onSelectProgBase(b)}
                  style={[
                    styles.progBaseItem,
                    selected && {
                      backgroundColor: theme.accentSoftBg,
                      borderColor: theme.accentSoftBorder,
                      borderWidth: 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.progBaseLabel,
                      { color: selected ? theme.accentSoftText : theme.textSecondary },
                    ]}
                  >
                    {b}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.progBaseVal, { color: theme.textPrimary }]}
                  >
                    {formatInBase(progValue, b)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'space-between' },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  title: { fontSize: 15, fontWeight: '600', letterSpacing: -0.2 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  iconBtn: {
    padding: 7,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  banner: {
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  bannerText: { fontSize: 11, fontWeight: '500', flex: 1 },
  undoBtn: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  undoText: { fontSize: 10, fontWeight: '700' },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    gap: 8,
  },
  pillAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  pillActionText: { fontSize: 12, fontWeight: '500' },
  historyCount: { fontSize: 12, fontWeight: '700' },
  primaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  primaryActionText: { fontSize: 12, fontWeight: '600' },
  displaySection: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: 4 },
  displayNormal: { paddingTop: 12, paddingBottom: 8 },
  displayCompact: { paddingTop: 6, paddingBottom: 4 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    gap: 8,
  },
  metaLeft: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  balBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, borderWidth: 1 },
  balText: { fontSize: 11, fontWeight: '600', fontVariant: ['tabular-nums'] },
  memBadge: { paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
  memText: { fontSize: 10, fontWeight: '600' },
  previewText: { fontSize: 12, fontWeight: '600' },
  progDisplayWrap: { width: '100%', alignItems: 'flex-end', paddingVertical: 4 },
  progDisplayText: { fontWeight: '600', fontVariant: ['tabular-nums'] },
  exprRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'flex-end',
    gap: 4,
  },
  rupeeSign: { fontSize: 18, fontWeight: '600', opacity: 0.85 },
  exprScrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingVertical: 2,
  },
  cursorEdge: { width: 8, height: 32 },
  cursorBar: { width: 2.5, borderRadius: 2, marginHorizontal: 1 },
  exprChar: { fontWeight: '600', fontVariant: ['tabular-nums'] },
  progBasesGrid: {
    marginTop: 6,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    padding: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  progBaseItem: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  progBaseLabel: { fontSize: 10, fontWeight: '600' },
  progBaseVal: { fontSize: 10, fontWeight: '600', flexShrink: 1, marginLeft: 6 },
});