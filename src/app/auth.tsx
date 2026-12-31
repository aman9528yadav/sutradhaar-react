import React from 'react';
import { router } from 'expo-router';
import AuthScreen from '../auth/auth';

export default function AuthRoute() {
  return <AuthScreen onAuthenticated={() => router.back()} onBack={() => router.back()} />;
}
