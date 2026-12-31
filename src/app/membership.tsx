import React from 'react';
import { router } from 'expo-router';
import MembershipApp from '../membership/membership';

export default function MembershipRoute() {
  return <MembershipApp onBack={() => router.back()} />;
}
