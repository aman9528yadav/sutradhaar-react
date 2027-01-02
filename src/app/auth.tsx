import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import AuthScreen from '../auth/auth';
import ProfileScreen, { AuthSession, deriveSessionIdFromEmail } from '../auth/ProfileScreen';
import { AuthTransitionKind, AuthTransitionOverlay } from '../auth/AuthTransitionOverlay';

const SESSION_STORAGE_KEY = '@sutradhaar_last_session';

export default function AuthRoute() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [ready, setReady] = useState(false);
  const [transition, setTransition] = useState<{
    kind: AuthTransitionKind;
    name?: string;
    nextSession: AuthSession | null;
  } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(SESSION_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.email) {
            setSession({
              ...parsed,
              sessionId: parsed.sessionId || deriveSessionIdFromEmail(parsed.email),
            });
          }
        }
      } catch {
        // ignore
      } finally {
        setReady(true);
      }
    })();
  }, []);

  if (!ready) return null;

  return (
    <View style={{ flex: 1 }}>
      {session ? (
        <ProfileScreen
          session={session}
          onSignOut={() =>
            setTransition({
              kind: 'logout',
              name: session.name,
              nextSession: null,
            })
          }
          onBack={() => router.back()}
        />
      ) : (
        <AuthScreen
          onAuthenticated={(nextSession: AuthSession) => {
            if (nextSession?.email) {
              const nowIso = new Date().toISOString();
              const isSignup = Boolean(nextSession.workspace && nextSession.workspace !== 'Personal Workspace');
              const enriched: AuthSession = {
                ...nextSession,
                createdAt: nextSession.createdAt || nowIso,
                signedInAt: nowIso,
                sessionId: nextSession.sessionId || deriveSessionIdFromEmail(nextSession.email),
              };
              AsyncStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(enriched)).catch(() => {});
              setTransition({
                kind: isSignup ? 'signup' : 'login',
                name: enriched.name || enriched.email.split('@')[0],
                nextSession: enriched,
              });
            } else {
              router.back();
            }
          }}
          onBack={() => router.back()}
        />
      )}

      {transition && (
        <AuthTransitionOverlay
          kind={transition.kind}
          name={transition.name}
          onDone={() => {
            setSession(transition.nextSession);
            setTransition(null);
          }}
        />
      )}
    </View>
  );
}
