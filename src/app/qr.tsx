import React from 'react';
import { router } from 'expo-router';
import QrHubTool from '../qr/qr-hub';

export default function QrRoute() {
  return <QrHubTool onBack={() => router.back()} />;
}
