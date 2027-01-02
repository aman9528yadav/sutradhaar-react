import AsyncStorage from '@react-native-async-storage/async-storage';

const PIN_KEY = 'docvault_pin_v1';
const LEGACY_DEFAULT_PIN = '1234';

let memoryPin: string | null = null;

function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

// Local-only prototype PIN storage (not encryption). See the Privacy tab notice.
export async function getVaultPin(): Promise<string | null> {
  try {
    const stored = await AsyncStorage.getItem(PIN_KEY);
    if (stored && isValidPin(stored)) {
      // Remove the old hardcoded default so users must set their own PIN.
      if (stored === LEGACY_DEFAULT_PIN) {
        await AsyncStorage.removeItem(PIN_KEY).catch(() => {});
        memoryPin = null;
        return null;
      }
      memoryPin = stored;
      return stored;
    }
    return null;
  } catch {
    if (memoryPin === LEGACY_DEFAULT_PIN) memoryPin = null;
    return memoryPin && isValidPin(memoryPin) ? memoryPin : null;
  }
}

export async function hasVaultPin(): Promise<boolean> {
  return (await getVaultPin()) !== null;
}

export async function setVaultPin(nextPin: string): Promise<boolean> {
  if (!isValidPin(nextPin)) return false;
  memoryPin = nextPin;
  try {
    await AsyncStorage.setItem(PIN_KEY, nextPin);
  } catch {
    // Keep the in-memory PIN when storage is unavailable.
  }
  return true;
}

export async function verifyVaultPin(candidate: string): Promise<boolean> {
  const expected = await getVaultPin();
  return expected !== null && candidate === expected;
}
