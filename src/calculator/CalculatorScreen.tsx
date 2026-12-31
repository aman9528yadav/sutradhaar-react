import React, { useEffect } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRestoreHistoryItem } from '../history/restore';
import { useCalculator } from './usecalculator';
import { getThemeTokens } from './themeAndMath';
import { DisplayHeader } from './display header';
import { Keypad } from './componet keyboard';
import {
  CustomizeModal,
  HistoryModal,
  BudgetModal,
} from './componet model';

interface CalculatorScreenProps {
  onBack?: () => void;
  isDarkTheme?: boolean;
}

export const CalculatorScreen: React.FC<CalculatorScreenProps> = ({ onBack, isDarkTheme: controlledIsDarkTheme }) => {
  const {
    theme: hookTheme,
    isDarkTheme: hookIsDarkTheme,
    setIsDarkTheme: hookSetIsDarkTheme,
    accentId,
    setAccentId,
    soundEnabled,
    setSoundEnabled,
    hapticEnabled,
    setHapticEnabled,
    keyShape,
    keyDensity,
    numberGrouping,
    decimalPrecision,
    setKeyShape,
    setKeyDensity,
    setNumberGrouping,
    setDecimalPrecision,
    statusBanner,
    undoPayload,
    restoreFromHistory,
    mode,
    setMode,
    formula,
    effectiveCursorPos,
    mainDisplayValue,
    livePreview,
    availableBalance,
    hasMemory,
    memoryValue,
    progBase,
    setProgBase,
    progValue,
    activeNumericAmount,
    formatInBase,
    angleUnit,
    setAngleUnit,
    gstMode,
    setGstMode,
    splitPopoverOpen,
    setSplitPopoverOpen,
    progPendingOp,
    customizeOpen,
    setCustomizeOpen,
    historyOpen,
    setHistoryOpen,
    historySearch,
    setHistorySearch,
    historyItems,
    budgetModalOpen,
    setBudgetModalOpen,
    txType,
    setTxType,
    txAmount,
    setTxAmount,
    txDescription,
    setTxDescription,
    txTag,
    setTxTag,
    txCategory,
    setTxCategory,
    txAccount,
    setTxAccount,
    txDate,
    setTxDate,
    txRepeat,
    setTxRepeat,
    customCategories,
    customAccounts,
    accountBalances,
    addingInlineType,
    inlineNewLabel,
    setAddingInlineType,
    setInlineNewLabel,
    handleUndoAction,
    handleDigitInput,
    handleOperator,
    handleParenthesis,
    handleSignToggle,
    handleClearAll,
    handleBackspace,
    handlePercent,
    handleEquals,
    handleApplyGst,
    handleQuickSplit,
    handleMemoryAction,
    handleScientificOp,
    handleReciprocal,
    handleProgrammerNot,
    placeCursor,
    handleInsertHistoryResult,
    togglePinHistoryItem,
    handleDeleteHistoryItem,
    copyTextToClipboard,
    openBudgetWithAmount,
    stepBudgetAmount,
    handleSaveInlineCustomItem,
    handleDeleteCategory,
    handleDeleteAccount,
    handleAddTransaction,
  } = useCalculator();

  const { restoreItem, clearRestore } = useRestoreHistoryItem();

  useEffect(() => {
    if (!restoreItem) return;
    restoreFromHistory(restoreItem);
    clearRestore();
  }, [restoreItem, clearRestore, restoreFromHistory]);

  const isDarkTheme = controlledIsDarkTheme ?? hookIsDarkTheme;
  const theme = controlledIsDarkTheme !== undefined
    ? getThemeTokens(accentId, isDarkTheme)
    : hookTheme;

  const handleClose = () => {
    onBack?.();
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={handleClose}>
      <Pressable style={styles.backdrop}>
        <View style={[styles.backdropInner, { flex: 1 }]}>
          <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
            <View style={[styles.screen, { backgroundColor: theme.outerBg }]}>

            {/* Display Header */}
            <DisplayHeader
              theme={theme}
              isDarkTheme={isDarkTheme}
              soundEnabled={soundEnabled}
              statusBanner={statusBanner}
              hasUndo={!!undoPayload}
              historyCount={historyItems.length}
              mode={mode}
              formula={formula}
              effectiveCursorPos={effectiveCursorPos}
              mainDisplayValue={mainDisplayValue}
              livePreview={livePreview}
              availableBalance={availableBalance}
              hasMemory={hasMemory}
              memoryValue={memoryValue}
              decimalPrecision={decimalPrecision}
              numberGrouping={numberGrouping}
              progBase={progBase}
              progValue={progValue}
              activeNumericAmount={activeNumericAmount}
              formatInBase={formatInBase}
              onBack={handleClose}
              onToggleSound={() => setSoundEnabled(!soundEnabled)}
              onOpenCustomize={() => setCustomizeOpen(true)}
              onToggleTheme={() => hookSetIsDarkTheme(!isDarkTheme)}
              onClose={handleClose}
              onUndo={handleUndoAction}
              onOpenHistory={() => setHistoryOpen(true)}
              onOpenBudget={openBudgetWithAmount}
              onRecallMemory={() => handleMemoryAction('MR')}
              onCopy={copyTextToClipboard}
              onPlaceCursor={placeCursor}
              onSwipeBackspace={handleBackspace}
              onSelectProgBase={setProgBase}
            />

            {/* Keypad */}
            <Keypad
              theme={theme}
              mode={mode}
              keyShape={keyShape}
              keyDensity={keyDensity}
              angleUnit={angleUnit}
              gstMode={gstMode}
              splitPopoverOpen={splitPopoverOpen}
              hasMemory={hasMemory}
              progBase={progBase}
              progPendingOp={progPendingOp}
              mainDisplayValue={mainDisplayValue}
              formula={formula}
              onSelectMode={setMode}
              onToggleGstMode={() => setGstMode(gstMode === 'add' ? 'remove' : 'add')}
              onApplyGst={handleApplyGst}
              onToggleSplitPopover={() => setSplitPopoverOpen((o) => !o)}
              onQuickSplit={handleQuickSplit}
              onMemoryAction={handleMemoryAction}
              onToggleAngleUnit={() => setAngleUnit(angleUnit === 'DEG' ? 'RAD' : 'DEG')}
              onScientificOp={handleScientificOp}
              onReciprocal={handleReciprocal}
              onParenthesis={handleParenthesis}
              onProgrammerNot={handleProgrammerNot}
              onDigit={handleDigitInput}
              onOperator={handleOperator}
              onClearAll={handleClearAll}
              onPercent={handlePercent}
              onSignToggle={handleSignToggle}
              onBackspace={handleBackspace}
              onEquals={handleEquals}
              onCopy={copyTextToClipboard}
            />

            {/* Customize Modal */}
            <CustomizeModal
              visible={customizeOpen}
              theme={theme}
              accentId={accentId}
              soundEnabled={soundEnabled}
              hapticEnabled={hapticEnabled}
              keyShape={keyShape}
              keyDensity={keyDensity}
              numberGrouping={numberGrouping}
              decimalPrecision={decimalPrecision}
              onClose={() => setCustomizeOpen(false)}
              onSelectAccent={setAccentId}
              onToggleSound={() => setSoundEnabled((s) => !s)}
              onToggleHaptic={() => setHapticEnabled((h) => !h)}
              onSelectShape={setKeyShape}
              onSelectDensity={setKeyDensity}
              onSelectGrouping={setNumberGrouping}
              onSelectPrecision={setDecimalPrecision}
            />

            {/* History Modal */}
            <HistoryModal
              visible={historyOpen}
              theme={theme}
              items={historyItems}
              totalCount={historyItems.length}
              searchQuery={historySearch}
              numberGrouping={numberGrouping}
              onChangeSearch={setHistorySearch}
              onClearAll={() => {}}
              onClose={() => setHistoryOpen(false)}
              onInsertResult={handleInsertHistoryResult}
              onTogglePin={togglePinHistoryItem}
              onCopy={copyTextToClipboard}
              onDelete={handleDeleteHistoryItem}
            />

            {/* Budget Modal */}
            <BudgetModal
              visible={budgetModalOpen}
              theme={theme}
              numberGrouping={numberGrouping}
              availableBalance={availableBalance}
              projectedBalanceAfter={0}
              txType={txType}
              txAmount={txAmount}
              txDescription={txDescription}
              txTag={txTag}
              txCategory={txCategory}
              txAccount={txAccount}
              txDate={txDate}
              txRepeat={txRepeat}
              customCategories={customCategories}
              customAccounts={customAccounts}
              accountBalances={accountBalances}
              addingInlineType={addingInlineType}
              inlineNewLabel={inlineNewLabel}
              onClose={() => setBudgetModalOpen(false)}
              onChangeType={setTxType}
              onChangeAmount={setTxAmount}
              onStepAmount={stepBudgetAmount}
              onChangeDescription={setTxDescription}
              onChangeTag={setTxTag}
              onChangeCategory={setTxCategory}
              onChangeAccount={setTxAccount}
              onChangeDate={setTxDate}
              onChangeRepeat={setTxRepeat}
              onSetAddingInline={setAddingInlineType}
              onChangeInlineLabel={setInlineNewLabel}
              onSaveInlineItem={handleSaveInlineCustomItem}
              onDeleteCategory={handleDeleteCategory}
              onDeleteAccount={handleDeleteAccount}
              onSubmit={handleAddTransaction}
            />
          </View>
        </SafeAreaView>
      </View>
    </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
  },
  backdropInner: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  screen: {
    flex: 1,
  },
});
