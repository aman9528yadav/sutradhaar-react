import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import type { VaultDoc } from './types';

const DOCS_KEY = 'docvault_docs_v1';
const MASK_KEY = 'docvault_mask_thumbs_v1';
const VAULT_DIR = 'docvault';

let memoryDocs: VaultDoc[] | null = null;

function isVaultDoc(value: unknown): value is VaultDoc {
  if (!value || typeof value !== 'object') return false;
  const d = value as Partial<VaultDoc>;
  return (
    typeof d.id === 'string' &&
    typeof d.title === 'string' &&
    typeof d.docType === 'string' &&
    typeof d.shelfId === 'string' &&
    typeof d.reference === 'string' &&
    typeof d.mimeType === 'string' &&
    typeof d.fileName === 'string'
  );
}

export async function loadDocs(): Promise<VaultDoc[]> {
  try {
    const raw = await AsyncStorage.getItem(DOCS_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const docs = parsed.filter(isVaultDoc).filter((d) => !d.isDemo);
        memoryDocs = docs;
        if (docs.length !== parsed.length) await AsyncStorage.setItem(DOCS_KEY, JSON.stringify(docs)).catch(() => {});
        return docs;
      }
    }
    memoryDocs = [];
    return [];
  } catch {
    return memoryDocs ?? [];
  }
}

export async function saveDocs(docs: VaultDoc[]): Promise<void> {
  memoryDocs = docs;
  try {
    await AsyncStorage.setItem(DOCS_KEY, JSON.stringify(docs));
  } catch {
    // Keep the in-memory list; the UI still works for this session.
  }
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || 'file';
}

function vaultDirectory(): Directory {
  const dir = new Directory(Paths.document, VAULT_DIR);
  try {
    dir.create({ idempotent: true, intermediates: true });
  } catch {
    // Directory may already exist; File.copy below reports real failures.
  }
  return dir;
}

export async function copyIntoVault(uri: string, fileName: string, prefix = 'doc'): Promise<string> {
  try {
    const dir = vaultDirectory();
    const dest = new File(dir, `${prefix}-${Date.now()}-${sanitizeFileName(fileName)}`);
    const source = new File(uri);
    await source.copy(dest);
    return dest.uri;
  } catch {
    // Keep the picker URI when copying fails (in-memory/session fallback).
    return uri;
  }
}

export async function deleteVaultBinary(uri?: string): Promise<void> {
  if (!uri || !uri.includes(`/${VAULT_DIR}/`)) return;
  try {
    new File(uri).delete();
  } catch {
    // Already gone or not a vault-managed file.
  }
}

export async function loadMaskPreference(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(MASK_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export async function saveMaskPreference(masked: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(MASK_KEY, String(masked));
  } catch {
    // Preference stays in memory for this session.
  }
}
