import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Trash2 } from 'lucide-react-native';
import type { VaultTheme } from './theme';

const HOLD_MS = 1100;

interface HoldToDeleteButtonProps {
  onConfirm: () => void;
  theme: VaultTheme;
  isLight: boolean;
}

export function HoldToDeleteButton({ onConfirm, theme, isLight }: HoldToDeleteButtonProps) {
  const progress = useRef(new Animated.Value(0)).current;
  const animRef = useRef<Animated.CompositeAnimation | null>(null);
  const doneRef = useRef(false);

  useEffect(() => {
    return () => {
      animRef.current?.stop();
    };
  }, []);

  const startHold = () => {
    doneRef.current = false;
    progress.setValue(0);
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: HOLD_MS,
      useNativeDriver: false,
    });
    animRef.current = anim;
    anim.start(({ finished }) => {
      if (finished && !doneRef.current) {
        doneRef.current = true;
        onConfirm();
      }
    });
  };

  const cancelHold = () => {
    if (doneRef.current) return;
    animRef.current?.stop();
    progress.setValue(0);
  };

  const width = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <Pressable
      onPressIn={startHold}
      onPressOut={cancelHold}
      style={[
        styles.btn,
        { backgroundColor: isLight ? theme.roseSoft : 'rgba(244,63,94,0.15)', borderColor: 'rgba(244,63,94,0.35)' },
      ]}
      accessibilityRole="button"
      accessibilityLabel="Hold to delete document"
      accessibilityHint="Press and hold for one second to delete"
    >
      <Animated.View style={[styles.fill, { width, backgroundColor: 'rgba(225,29,72,0.82)' }]} />
      <View style={styles.content}>
        <Trash2 size={14} color={theme.rose} />
        <Text style={[styles.text, { color: theme.rose }]}>Hold to Delete</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    overflow: 'hidden',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minWidth: 132,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  content: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  text: { fontSize: 12, fontWeight: '700' },
});
