import React, { useCallback, useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Delete, Fingerprint, Lock, X } from 'lucide-react-native';
import { useTheme } from '../dashboard/theme/ThemeContext';
import { FONTS, monoText } from '../dashboard/theme/tokens';
import { promptBiometricUnlock, verifyPin } from '../settings/securityStore';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'bio', '0', 'del'] as const;

export function AppLockGate({
  visible,
  toolName,
  pinHash,
  biometricEnabled,
  onSuccess,
  onCancel,
}: {
  visible: boolean;
  toolName: string;
  pinHash: string;
  biometricEnabled: boolean;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const { theme, isDark } = useTheme();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const shakeX = useSharedValue(0);

  const triggerShake = useCallback(() => {
    shakeX.value = withSequence(
      withTiming(-12, { duration: 55 }),
      withTiming(12, { duration: 55 }),
      withTiming(-8, { duration: 55 }),
      withTiming(8, { duration: 55 }),
      withTiming(0, { duration: 55 })
    );
  }, [shakeX]);

  const tryBiometric = useCallback(async () => {
    if (!biometricEnabled) return;
    const ok = await promptBiometricUnlock(`Unlock ${toolName}`);
    if (ok) {
      setPin('');
      setError('');
      onSuccess();
    }
  }, [biometricEnabled, toolName, onSuccess]);

  useEffect(() => {
    if (visible) {
      setPin('');
      setError('');
      if (biometricEnabled) {
        const t = setTimeout(() => {
          tryBiometric();
        }, 250);
        return () => clearTimeout(t);
      }
    }
  }, [visible, biometricEnabled, tryBiometric]);

  const handleDigit = async (digit: string) => {
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError('');

    if (next.length === 4) {
      const ok = await verifyPin(next, pinHash);
      if (ok) {
        setPin('');
        onSuccess();
      } else {
        setError('Incorrect PIN. Try again.');
        triggerShake();
        setTimeout(() => setPin(''), 180);
      }
    }
  };

  const dotsStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onCancel}>
      <View
        style={[
          styles.backdrop,
          { backgroundColor: isDark ? 'rgba(9, 11, 16, 0.96)' : 'rgba(248, 250, 252, 0.98)' },
        ]}
      >
        <Pressable onPress={onCancel} style={[styles.closeBtn, { borderColor: theme.border }]}>
          <X size={18} color={theme.text} />
        </Pressable>

        <View style={styles.content}>
          <View style={[styles.lockCircle, { backgroundColor: theme.limeBg, borderColor: theme.limeBorder }]}>
            <Lock size={26} color={theme.limeText} />
          </View>

          <Text style={[styles.title, { color: theme.text }]}>{toolName} is Locked</Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            Enter your 4-digit PIN{biometricEnabled ? ' or use biometric' : ''} to continue
          </Text>

          <Animated.View style={[styles.dotsRow, dotsStyle]}>
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < pin.length;
              return (
                <View
                  key={idx}
                  style={[
                    styles.dot,
                    {
                      borderColor: error ? theme.roseText : filled ? theme.limeText : theme.borderStrong,
                      backgroundColor: error ? theme.roseText : filled ? theme.limeText : 'transparent',
                    },
                  ]}
                />
              );
            })}
          </Animated.View>

          {Boolean(error) && (
            <Text style={[styles.errorText, { color: theme.roseText }]}>{error}</Text>
          )}

          <View style={styles.keypad}>
            {KEYS.map((k) => {
              if (k === 'bio') {
                return biometricEnabled ? (
                  <Pressable
                    key={k}
                    onPress={tryBiometric}
                    style={[styles.key, { backgroundColor: theme.limeBg, borderColor: theme.limeBorder }]}
                  >
                    <Fingerprint size={24} color={theme.limeText} />
                  </Pressable>
                ) : (
                  <View key={k} style={styles.keyEmpty} />
                );
              }
              if (k === 'del') {
                return (
                  <Pressable
                    key={k}
                    onPress={() => setPin((prev) => prev.slice(0, -1))}
                    style={[styles.key, { backgroundColor: theme.surfaceSubtle, borderColor: theme.border }]}
                  >
                    <Delete size={22} color={theme.text} />
                  </Pressable>
                );
              }
              return (
                <Pressable
                  key={k}
                  onPress={() => handleDigit(k)}
                  style={[styles.key, { backgroundColor: theme.surfaceSubtle, borderColor: theme.border }]}
                >
                  <Text style={monoText({ fontSize: 22, fontFamily: FONTS.monoExtraBold, color: theme.text })}>
                    {k}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  closeBtn: {
    position: 'absolute',
    top: 52,
    right: 20,
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { alignItems: 'center', width: '100%', maxWidth: 320, gap: 12 },
  lockCircle: {
    width: 64,
    height: 64,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: { fontFamily: FONTS.sansExtraBold, fontSize: 20, textAlign: 'center' },
  subtitle: { fontFamily: FONTS.sansMedium, fontSize: 12.5, textAlign: 'center' },
  dotsRow: { flexDirection: 'row', gap: 16, marginVertical: 14 },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2 },
  errorText: { fontFamily: FONTS.sansBold, fontSize: 12, marginTop: -4 },
  keypad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 14,
    marginTop: 10,
    width: '100%',
  },
  key: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyEmpty: { width: 72, height: 72 },
});
