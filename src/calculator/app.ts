// App.tsx
import React from 'react';
import { Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from './src/themeAndMath';
import { useCalculator } from './src/useCalculator';
import { DisplayHeader } from './src/components/DisplayHeader';
import { Keypad } from './src/components/Keypad';
import { BudgetModal, CustomizeModal, HistoryModal } from './src/components/Modals';

// ============================================================================
// Error Boundary
// ============================================================================
class CalculatorErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; errorMessage: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected calculator runtime error',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView style={styles.errorContainer}>
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>Sutradhaar Calculator</Text>
            <Text style={styles.errorMsg}>{this.state.errorMessage}</Text>
            <Pressable
              onPress={async () => {
                try {
                  await AsyncStorage.removeItem(STORAGE_KEYS.PREFS);
                } catch {
                  // Ignore
                }
                this.setState({ hasError: false, errorMessage: '' });
              }}
              style={styles.errorBtn}
            >
              <Text style={styles.errorBtnText}>Reset Calculator</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      );
    }
    return this.props.children;
  }
}

// ============================================================================
// Main Screen
// ============================================================================
function SutradhaarCalculatorScreen() {
  const calc = useCalculator();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: calc.theme.outerBg }]}>
      <StatusBar
        barStyle={calc.isDarkTheme ? 'light-content' : 'dark-content'}
        backgroundColor={calc.theme.outerBg}
      />

      <View
        style={[
          styles.frame,
          { backgroundColor: calc.theme.frameBg, borderColor: calc.theme.frameBorder },
        ]}
      >
        <DisplayHeader
          theme={calc.theme}
          isDarkTheme={calc.isDarkTheme}
          soundEnabled={calc.soundEnabled}
          statusBanner={calc.statusBanner}
          hasUndo={Boolean(calc.undoPayload)}
          historyCount={calc.historyItems.length}
          mode={calc.mode}
          formula={calc.formula}
          effectiveCursorPos={calc.effectiveCursorPos}
          mainDisplayValue={calc.mainDisplayValue}
          livePreview={calc.livePreview}
          availableBalance={calc.availableBalance}
          hasMemory={calc.hasMemory}
          memoryValue={calc.memoryValue}
          decimalPrecision={calc.decimalPrecision}
          numberGrouping={calc.numberGrouping}
          progBase={calc.progBase}
          progValue={calc.progValue}
          activeNumericAmount={calc.activeNumericAmount}
          formatInBase={calc.formatInBase}
          onBack={() => {
            calc.triggerKeyFeedback('tap');
            calc.showToast('Returning to Hub');
          }}
          onToggleSound={() => {
            const next = !calc.soundEnabled;
            calc.setSoundEnabled(next);
            calc.showToast(next ? 'Key sound on' : 'Key sound muted');
          }}
          onOpenCustomize={() => {
            calc.triggerKeyFeedback('tap');
            calc.setCustomizeOpen(true);
          }}
          onToggleTheme={() => {
            calc.triggerKeyFeedback('tap');
            const next = !calc.isDarkTheme;
            calc.setIsDarkTheme(next);
            calc.showToast(next ? 'Dark theme enabled' : 'Light theme enabled');
          }}
          onClose={() => {
            calc.triggerKeyFeedback('tap');
            calc.showToast('Closed Calculator tool');
          }}
          onUndo={calc.handleUndoAction}
          onOpenHistory={() => {
            calc.triggerKeyFeedback('tap');
            calc.setHistoryOpen(true);
          }}
          onOpenBudget={(amt) => calc.openBudgetWithAmount(amt)}
          onRecallMemory={() => calc.handleMemoryAction('MR')}
          onCopy={calc.copyTextToClipboard}
          onPlaceCursor={calc.placeCursor}
          onSwipeBackspace={() => {
            calc.handleBackspace();
            calc.showToast('Backspace');
          }}
          onSelectProgBase={(b) => {
            calc.triggerKeyFeedback('tap');
            calc.setProgBase(b);
          }}
        />

        <Keypad
          theme={calc.theme}
          mode={calc.mode}
          keyShape={calc.keyShape}
          keyDensity={calc.keyDensity}
          angleUnit={calc.angleUnit}
          gstMode={calc.gstMode}
          splitPopoverOpen={calc.splitPopoverOpen}
          hasMemory={calc.hasMemory}
          progBase={calc.progBase}
          progPendingOp={calc.progPendingOp}
          mainDisplayValue={calc.mainDisplayValue}
          formula={calc.formula}
          onSelectMode={(m) => {
            calc.triggerKeyFeedback('tap');
            calc.setMode(m);
          }}
          onToggleGstMode={() => {
            calc.triggerKeyFeedback('tap');
            calc.setGstMode((m) => (m === 'add' ? 'remove' : 'add'));
          }}
          onApplyGst={calc.handleApplyGst}
          onToggleSplitPopover={() => {
            calc.triggerKeyFeedback('tap');
            calc.setSplitPopoverOpen((o) => !o);
          }}
          onQuickSplit={calc.handleQuickSplit}
          onMemoryAction={calc.handleMemoryAction}
          onToggleAngleUnit={() => {
            calc.triggerKeyFeedback('tap');
            calc.setAngleUnit((u) => (u === 'DEG' ? 'RAD' : 'DEG'));
          }}
          onScientificOp={calc.handleScientificOp}
          onReciprocal={calc.handleReciprocal}
          onParenthesis={calc.handleParenthesis}
          onProgrammerNot={calc.handleProgrammerNot}
          onDigit={calc.handleDigitInput}
          onOperator={calc.handleOperator}
          onClearAll={calc.handleClearAll}
          onPercent={calc.handlePercent}
          onSignToggle={calc.handleSignToggle}
          onBackspace={calc.handleBackspace}
          onEquals={calc.handleEquals}
          onCopy={calc.copyTextToClipboard}
        />
      </View>

      <CustomizeModal
        visible={calc.customizeOpen}
        theme={calc.theme}
        accentId={calc.accentId}
        soundEnabled={calc.soundEnabled}
        hapticEnabled={calc.hapticEnabled}
        keyShape={calc.keyShape}
        keyDensity={calc.keyDensity}
        numberGrouping={calc.numberGrouping}
        decimalPrecision={calc.decimalPrecision}
        onClose={() => calc.setCustomizeOpen(false)}
        onSelectAccent={calc.setAccentId}
        onToggleSound={() => calc.setSoundEnabled((v) => !v)}
        onToggleHaptic={() => calc.setHapticEnabled((v) => !v)}
        onSelectShape={calc.setKeyShape}
        onSelectDensity={calc.setKeyDensity}
        onSelectGrouping={calc.setNumberGrouping}
        onSelectPrecision={calc.setDecimalPrecision}
      />

      <HistoryModal
        visible={calc.historyOpen}
        theme={calc.theme}
        items={calc.filteredHistory}
        totalCount={calc.historyItems.length}
        searchQuery={calc.historySearch}
        numberGrouping={calc.numberGrouping}
        onChangeSearch={calc.setHistorySearch}
        onClearAll={() => calc.setHistoryItems([])}
        onClose={() => calc.setHistoryOpen(false)}
        onInsertResult={calc.handleInsertHistoryResult}
        onTogglePin={calc.togglePinHistoryItem}
        onCopy={calc.copyTextToClipboard}
        onDelete={calc.handleDeleteHistoryItem}
      />

      <BudgetModal
        visible={calc.budgetModalOpen}
        theme={calc.theme}
        numberGrouping={calc.numberGrouping}
        availableBalance={calc.availableBalance}
        projectedBalanceAfter={calc.projectedBalanceAfter}
        txType={calc.txType}
        txAmount={calc.txAmount}
        txDescription={calc.txDescription}
        txTag={calc.txTag}
        txCategory={calc.txCategory}
        txAccount={calc.txAccount}
        txDate={calc.txDate}
        txRepeat={calc.txRepeat}
        customCategories={calc.customCategories}
        customAccounts={calc.customAccounts}
        addingInlineType={calc.addingInlineType}
        inlineNewLabel={calc.inlineNewLabel}
        onClose={() => calc.setBudgetModalOpen(false)}
        onChangeType={calc.setTxType}
        onChangeAmount={calc.setTxAmount}
        onStepAmount={calc.stepBudgetAmount}
        onChangeDescription={calc.setTxDescription}
        onChangeTag={calc.setTxTag}
        onChangeCategory={calc.setTxCategory}
        onChangeAccount={calc.setTxAccount}
        onChangeDate={calc.setTxDate}
        onChangeRepeat={calc.setTxRepeat}
        onSetAddingInline={calc.setAddingInlineType}
        onChangeInlineLabel={calc.setInlineNewLabel}
        onSaveInlineItem={calc.handleSaveInlineCustomItem}
        onSubmit={calc.handleAddTransaction}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <CalculatorErrorBoundary>
        <SutradhaarCalculatorScreen />
      </CalculatorErrorBoundary>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  frame: {
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
    justifyContent: 'space-between',
  },
  errorContainer: {
    flex: 1,
    backgroundColor: '#f2fbf7',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  errorCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#fff',
    borderColor: '#a7f3d0',
    borderWidth: 1,
    borderRadius: 24,
    padding: 20,
    gap: 10,
  },
  errorTitle: { fontSize: 16, fontWeight: '700', color: '#06281e' },
  errorMsg: { fontSize: 12, color: '#dc2626' },
  errorBtn: {
    backgroundColor: '#059669',
    paddingVertical: 11,
    borderRadius: 14,
    alignItems: 'center',
  },
  errorBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
});