import React from 'react';
import { router } from 'expo-router';
import { BudgetScreen } from '../budget/BudgetScreen';

export default function BudgetRoute() {
  return <BudgetScreen onBack={() => router.back()} />;
}
