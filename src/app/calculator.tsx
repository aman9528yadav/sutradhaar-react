import React from 'react';
import { router } from 'expo-router';
import { CalculatorScreen } from '../calculator/CalculatorScreen';
import { useTheme } from '../dashboard/theme/ThemeContext';

export default function CalculatorRoute() {
  const { isDark } = useTheme();
  return <CalculatorScreen onBack={() => router.back()} isDarkTheme={isDark} />;
}
