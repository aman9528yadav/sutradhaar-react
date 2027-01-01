import React from 'react';
import { ScrollView, Text, TouchableOpacity } from 'react-native';
import type { ThemeTokens } from '../constants';
import { styles } from '../styles';

export function SelectChipRow({
  options,
  value,
  onChange,
  ui,
}: {
  options: string[];
  value: string;
  onChange: (val: string) => void;
  ui: ThemeTokens;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
      {options.map((opt) => {
        const active = opt === value;
        return (
          <TouchableOpacity
            key={opt}
            onPress={() => onChange(opt)}
            style={[
              styles.chip,
              {
                backgroundColor: active ? ui.activeChipBg : ui.softSurface,
                borderColor: active ? ui.activeChipBorder : ui.softBorder,
              },
            ]}
          >
            <Text style={[styles.chipText, { color: active ? ui.activeChipText : ui.textSecondary }]}>
              {opt}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
