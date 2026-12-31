import React from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import PocketTool from '../pocket -tool/pocket-tool';

const TABS = ['discount', 'emi', 'split'] as const;

export default function PocketRoute() {
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const initialTab = TABS.includes(tab as (typeof TABS)[number])
    ? (tab as (typeof TABS)[number])
    : 'discount';
  return (
    <PocketTool
      key={initialTab}
      initialTab={initialTab}
      hideNav
      onBack={() => router.back()}
    />
  );
}
