import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS, ThemeTokens } from '../utils/theme';
import { CloseIcon } from './Icons';

interface KeypadModalProps {
  visible: boolean;
  digits: string;
  theme: ThemeTokens;
  onChangeDigits: (next: string) => void;
  onApply: () => void;
  onClose: () => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', 'Del'];

export function KeypadModal({
  visible,
  digits,
  theme,
  onChangeDigits,
  onApply,
  onClose,
}: KeypadModalProps) {
  const padded = digits.padStart(6, '0');
  const formatted = `${padded.slice(0, 2)}:${padded.slice(2, 4)}:${padded.slice(4, 6)}`;

  const handlePress = (key: string) => {
    if (key === 'Clear') onChangeDigits('');
    else if (key === 'Del') onChangeDigits(digits.slice(0, -1));
    else if (digits.length < 6) onChangeDigits(digits + key);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: theme.bgCard, borderColor: theme.border }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.accentText }]}>
              SET DURATION (HH:MM:SS)
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <CloseIcon size={18} color={theme.textSub} />
            </TouchableOpacity>
          </View>

          <View style={styles.display}>
            <Text style={styles.displayText}>{formatted}</Text>
          </View>

          <View style={styles.grid}>
            {KEYS.map((key) => (
              <TouchableOpacity
                key={key}
                activeOpacity={0.75}
                onPress={() => handlePress(key)}
                style={[
                  styles.keyBtn,
                  { backgroundColor: theme.bgTile, borderColor: theme.borderTile },
                ]}
              >
                <Text style={[styles.keyText, { color: theme.textPrimary }]}>{key}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity activeOpacity={0.85} onPress={onApply} style={styles.applyBtn}>
            <Text style={styles.applyText}>Apply Time</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 320,
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  closeBtn: {
    padding: 4,
  },
  display: {
    backgroundColor: '#0F172A',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  displayText: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  keyBtn: {
    width: '31%',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  keyText: {
    fontSize: 15,
    fontWeight: '700',
  },
  applyBtn: {
    backgroundColor: COLORS.emerald,
    borderRadius: 16,
    paddingVertical: 13,
    alignItems: 'center',
  },
  applyText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
