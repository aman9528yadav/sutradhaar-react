import React from 'react';
import { router } from 'expo-router';
import SettingsApp from '../settings/SettingsScreen';

export default function PrivacyRoute() {
  return <SettingsApp initialCategory="privacy" onBack={() => router.back()} />;
}
