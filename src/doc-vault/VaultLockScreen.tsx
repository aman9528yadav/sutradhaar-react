import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as LocalAuthentication from 'expo-local-authentication';
import { Fingerprint, Lock, ShieldCheck } from 'lucide-react-native';
import { setVaultPin, verifyVaultPin } from './vaultPin';
import type { VaultTheme } from './theme';

type Mode = 'unlock' | 'setup' | 'change';
type Step = 'old' | 'new' | 'confirm';

interface VaultLockScreenProps {
  mode: Mode;
  onDone: () => void;
  onCancel?: () => void;
  theme: VaultTheme;
  isLight: boolean;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', 'Del'];

function firstStep(mode: Mode): Step {
  if (mode === 'unlock') return 'old';
  if (mode === 'change') return 'old';
  return 'new';
}

export function VaultLockScreen({ mode, onDone, onCancel, theme, isLight }: VaultLockScreenProps) {
  const [step, setStep] = useState<Step>(firstStep(mode));
  const [pin, setPin] = useState('');
  const [pendingPin, setPendingPin] = useState('');
  const [error, setError] = useState('');
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (mode === 'unlock') {
      (async () => {
        try {
          const [hasHardware, enrolled] = await Promise.all([
            LocalAuthentication.hasHardwareAsync(),
            LocalAuthentication.isEnrolledAsync(),
          ]);
          if (!cancelled) setBiometricAvailable(hasHardware && enrolled);
        } catch {
          // Biometrics unavailable; PIN pad still works.
        }
      })();
    }
    return () => {
      cancelled = true;
      if (resetTimer.current) clearTimeout(resetTimer.current);
    };
  }, [mode]);

  const resetInput = (msg = '') => {
    setError(msg);
    if (resetTimer.current) clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setPin(''), 350);
  };

  const finish = async (next: string) => {
    if (mode === 'unlock') {
      const ok = await verifyVaultPin(next);
      if (ok) onDone();
      else resetInput('Incorrect PIN. Try again.');
      return;
    }

    if (mode === 'change' && step === 'old') {
      const ok = await verifyVaultPin(next);
      if (ok) {
        setPin('');
        setError('');
        setStep('new');
      } else {
        resetInput('Current PIN is incorrect.');
      }
      return;
    }

    if (step === 'new') {
      setPendingPin(next);
      setPin('');
      setError('');
      setStep('confirm');
      return;
    }

    // confirm
    if (next !== pendingPin) {
      setPendingPin('');
      setStep('new');
      resetInput('PINs did not match. Try again.');
      return;
    }
    const saved = await setVaultPin(next);
    if (saved) onDone();
    else resetInput('Could not save PIN. Try again.');
  };

  const handleDigit = (digit: string) => {
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError('');
    if (next.length === 4) void finish(next);
  };

  const handleBiometric = async () => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock DocVault',
        cancelLabel: 'Use PIN',
      });
      if (result.success) onDone();
    } catch {
      setError('Biometric unlock failed. Use your PIN.');
    }
  };

  const title =
    mode === 'unlock' ? 'DocVault Locked'
    : mode === 'change' ? (step === 'old' ? 'Change PIN' : step === 'new' ? 'New PIN' : 'Confirm New PIN')
    : (step === 'new' ? 'Set Vault PIN' : 'Confirm PIN');

  const subtitle =
    mode === 'unlock' ? 'Enter your 4-digit PIN to open private IDs & PDFs.'
    : mode === 'change' && step === 'old' ? 'Enter your current PIN first.'
    : step === 'new' ? 'Enter a new 4-digit PIN.'
    : 'Enter the same PIN again to confirm.';

  const keyBg = isLight ? '#ffffff' : '#18181b';
  const keyBorder = isLight ? '#e2e8f0' : '#27272a';

  return (
    <SafeAreaView style={[styles.flex1, styles.center, { backgroundColor: theme.bg }]}>
      <View style={[styles.lockCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.center}>
          <View style={[styles.lockBadge, { backgroundColor: theme.accentSoft }]}>
            <Lock size={24} color={theme.accent} />
          </View>
          <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
          <Text style={[styles.subtitle, { color: theme.muted }]}>{subtitle}</Text>
        </View>

        <View style={styles.pinDots}>
          {[0, 1, 2, 3].map((i) => (
            <View
              key={i}
              style={[styles.pinDot, { backgroundColor: i < pin.length ? theme.accent : isLight ? '#e2e8f0' : '#27272a' }]}
            />
          ))}
        </View>
        <Text style={[styles.errorText, { color: theme.rose }]}>{error}</Text>

        <View style={styles.keypad}>
          {KEYS.map((k) => (
            <Pressable
              key={k}
              onPress={() => {
                if (k === 'Clear') { setPin(''); setError(''); }
                else if (k === 'Del') setPin((p) => p.slice(0, -1));
                else handleDigit(k);
              }}
              style={({ pressed }) => [styles.keyBtn, { backgroundColor: keyBg, borderColor: keyBorder, opacity: pressed ? 0.7 : 1 }]}
              accessibilityRole="button"
              accessibilityLabel={k === 'Del' ? 'Backspace' : k}
            >
              <Text style={{ color: theme.text, fontWeight: '700', fontSize: k.length > 1 ? 12 : 17 }}>{k}</Text>
            </Pressable>
          ))}
        </View>

        {mode === 'unlock' && biometricAvailable && (
          <Pressable onPress={handleBiometric} style={[styles.secondaryBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}>
            <Fingerprint size={16} color={theme.accent} />
            <Text style={{ color: theme.text, fontSize: 12, fontWeight: '700' }}>Unlock with biometrics</Text>
          </Pressable>
        )}

        {onCancel && (
          <Pressable onPress={onCancel} style={[styles.secondaryBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.border, marginTop: 8 }]}>
            <Text style={{ color: theme.text, fontSize: 12, fontWeight: '700' }}>Cancel</Text>
          </Pressable>
        )}

        <View style={styles.footerRow}>
          <ShieldCheck size={12} color={theme.muted} />
          <Text style={[styles.footerText, { color: theme.muted }]}>
            {mode === 'unlock' ? 'Local-only prototype' : 'PIN is stored locally on this device'}
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  lockCard: { width: '88%', maxWidth: 380, borderRadius: 26, borderWidth: 1, padding: 24 },
  lockBadge: { width: 54, height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontWeight: '800', marginTop: 12 },
  subtitle: { fontSize: 12, textAlign: 'center', marginTop: 5, lineHeight: 18, paddingHorizontal: 8 },
  pinDots: { flexDirection: 'row', justifyContent: 'center', gap: 14, marginTop: 22, marginBottom: 6 },
  pinDot: { width: 14, height: 14, borderRadius: 7 },
  errorText: { fontSize: 11, fontWeight: '600', textAlign: 'center', minHeight: 20, marginBottom: 4 },
  keypad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8, marginBottom: 14 },
  keyBtn: { width: '31%', height: 50, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
  },
  footerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 14 },
  footerText: { fontSize: 10, fontWeight: '600' },
});
