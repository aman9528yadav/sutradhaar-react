import React from 'react';
import { router } from 'expo-router';
import { BudgetScreen } from '../budget/BudgetScreen';
import { useTheme } from '../dashboard/theme/ThemeContext';

export default function BudgetRoute() {
  const { isDark } = useTheme();
  return <BudgetScreen onBack={() => router.back()} isDarkTheme={isDark} />;
}
