import React, { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import AuthScreen from '../auth/auth';
import ProfileScreen, { AuthSession, deriveSessionIdFromEmail } from '../auth/ProfileScreen';
import { AuthTransitionKind, AuthTransitionOverlay } from '../auth/AuthTransitionOverlay';

const SESSION_STORAGE_KEY = '@sutradhaar_last_session';
const LOGIN_HISTORY_KEY = '@sutradhaar_login_history';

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
              AsyncStorage.getItem(LOGIN_HISTORY_KEY)
                .then((rawHist) => {
                  const prev = rawHist ? JSON.parse(rawHist) : [];
                  const deviceName =
                    Constants.deviceName ||
                    (Platform.OS === 'android'
                      ? 'Android Device'
                      : Platform.OS === 'ios'
                        ? 'iPhone / iPad'
                        : 'Web Browser');
                  const entry = {
                    id: `login-${Date.now()}`,
                    email: enriched.email,
                    device: deviceName,
                    timestamp: nowIso,
                  };
                  const next = [entry, ...(Array.isArray(prev) ? prev : [])].slice(0, 4);
                  return AsyncStorage.setItem(LOGIN_HISTORY_KEY, JSON.stringify(next));
                })
                .catch(() => {});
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
