import React from 'react';
import { router } from 'expo-router';
import UnitConvertorTool from '../unit-convertor/UnitConvertorTool';
import { useTheme } from '../dashboard/theme/ThemeContext';

export default function ConverterRoute() {
  const { isDark } = useTheme();
  return <UnitConvertorTool onBack={() => router.back()} isDark={isDark} />;
}
