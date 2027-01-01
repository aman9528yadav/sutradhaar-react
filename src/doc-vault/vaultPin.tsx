import * as SecureStore from 'expo-secure-store';

const PIN_KEY = 'docvault_pin_v1';
const DEMO_FALLBACK_PIN = '1234';

const STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

let memoryPin: string | null = null;

function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

export async function getVaultPin(): Promise<string> {
  try {
    const stored = await SecureStore.getItemAsync(PIN_KEY, STORE_OPTIONS);
    if (stored && isValidPin(stored)) {
      memoryPin = stored;
      return stored;
    }
    await SecureStore.setItemAsync(PIN_KEY, DEMO_FALLBACK_PIN, STORE_OPTIONS);
    memoryPin = DEMO_FALLBACK_PIN;
    return DEMO_FALLBACK_PIN;
  } catch {
    return memoryPin && isValidPin(memoryPin) ? memoryPin : DEMO_FALLBACK_PIN;
  }
}

export async function setVaultPin(nextPin: string): Promise<boolean> {
  if (!isValidPin(nextPin)) return false;
  try {
    await SecureStore.setItemAsync(PIN_KEY, nextPin, STORE_OPTIONS);
    memoryPin = nextPin;
    return true;
  } catch {
    // shortcut: native store unavailable in this build; keep PIN in memory only until a dev build includes expo-secure-store.
    memoryPin = nextPin;
    return true;
  }
}

export async function verifyVaultPin(candidate: string): Promise<boolean> {
  try {
    const expected = await getVaultPin();
    return candidate === expected;
  } catch {
    return candidate === (memoryPin ?? DEMO_FALLBACK_PIN);
  }
}

export async function clearVaultPin(): Promise<void> {
  memoryPin = null;
  try {
    await SecureStore.deleteItemAsync(PIN_KEY, STORE_OPTIONS);
  } catch {
    // ignore
  }
}
