import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';

export const SECURITY_STORAGE_KEY = 'sutradhaar_security_v1';

export interface SecurityConfig {
  pinHash: string | null;
  biometricEnabled: boolean;
  lockedToolIds: string[];
  autoLockOnBackground: boolean;
  masterLockEnabled: boolean;
  autoLockTimeoutSec: number; // 0 = immediately, 60 = 1m, 300 = 5m, 900 = 15m, -1 = never
  shieldEnabled: boolean;
}

export const DEFAULT_SECURITY_CONFIG: SecurityConfig = {
  pinHash: null,
  biometricEnabled: false,
  lockedToolIds: [],
  autoLockOnBackground: true,
  masterLockEnabled: false,
  autoLockTimeoutSec: 0,
  shieldEnabled: false,
};

export async function loadSecurityConfig(): Promise<SecurityConfig> {
  try {
    const raw = await AsyncStorage.getItem(SECURITY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SECURITY_CONFIG };
    const parsed = JSON.parse(raw);
    return {
      pinHash: typeof parsed?.pinHash === 'string' ? parsed.pinHash : null,
      biometricEnabled: Boolean(parsed?.biometricEnabled),
      lockedToolIds: Array.isArray(parsed?.lockedToolIds)
        ? parsed.lockedToolIds.filter((id: unknown) => typeof id === 'string')
        : [],
      autoLockOnBackground:
        typeof parsed?.autoLockOnBackground === 'boolean'
          ? parsed.autoLockOnBackground
          : true,
      masterLockEnabled: Boolean(parsed?.masterLockEnabled),
      autoLockTimeoutSec:
        typeof parsed?.autoLockTimeoutSec === 'number'
          ? parsed.autoLockTimeoutSec
          : 0,
      shieldEnabled: Boolean(parsed?.shieldEnabled),
    };
  } catch {
    return { ...DEFAULT_SECURITY_CONFIG };
  }
}

export async function saveSecurityConfig(config: SecurityConfig): Promise<void> {
  await AsyncStorage.setItem(SECURITY_STORAGE_KEY, JSON.stringify(config));
}

export async function hashPin(pin: string): Promise<string> {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `sutradhaar_pin_salt_v1:${pin}`
  );
}

export async function verifyPin(pin: string, pinHash: string): Promise<boolean> {
  const computed = await hashPin(pin);
  return computed === pinHash;
}

export async function checkBiometricSupport(): Promise<boolean> {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    if (!hasHardware) return false;
    return await LocalAuthentication.isEnrolledAsync();
  } catch {
    return false;
  }
}

export async function promptBiometricUnlock(reason = 'Unlock protected tool'): Promise<boolean> {
  try {
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: reason,
      cancelLabel: 'Use PIN',
      fallbackLabel: 'Use PIN',
      disableDeviceFallback: true,
    });
    return res.success;
  } catch {
    return false;
  }
}
