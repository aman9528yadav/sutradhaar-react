import React from 'react';
import { Text, TouchableOpacity } from 'react-native';
import type { ThemeTokens } from '../constants';
import { styles } from '../styles';

export function BottomTabButton({
  ui,
  active,
  onPress,
  icon,
  label,
}: {
  ui: ThemeTokens;
  active: boolean;
  onPress: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.navBtn, active && { backgroundColor: ui.navActiveBg }]}
    >
      {icon}
      <Text
        style={[
          styles.navLabel,
          { color: active ? ui.navActiveText : ui.navInactiveText, fontWeight: active ? '700' : '500' },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}
