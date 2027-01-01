import React from 'react';
import { TouchableOpacity } from 'react-native';
import { styles } from '../styles';

export function ToolBtn({ active, theme, onPress, children }: any) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.toolBtn, { backgroundColor: active ? theme.accentBg : theme.cardBg }]}
    >
      {children}
    </TouchableOpacity>
  );
}
