// ============================================================
//  AutoFormFiller — chrome.storage.local Wrappers
//
//  Rules:
//  - NEVER use chrome.storage.sync (avoids Google-account sync
//    of sensitive personal data)
//  - All profile data is stored as EncryptedPayload
//  - Document blobs are stored separately (keyed by DocumentRef.id)
//  - Plain config (e.g., theme, onboarding flags) is stored unencrypted
// ============================================================

import type { EncryptedPayload, UserProfile, DocumentRef } from '../shared/types';
import { encryptData, decryptData, encryptBlob, decryptBlob, sha256Hex } from './encryption';

// ── Storage Keys ─────────────────────────────────────────────

const KEYS = {
  PROFILE:         'aff_profile',
  DOCUMENT_PREFIX: 'aff_doc_',
  CONFIG:          'aff_config',
  FORM_HISTORY:    'aff_history',
  AADHAAR_CONSENT: 'aff_aadhaar_consent',
} as const;

// ── Config (Unencrypted) ──────────────────────────────────────

export interface AppConfig {
  theme: 'dark' | 'light' | 'system';
  fuzzyThreshold: number;   // default 0.3
  onboardingComplete: boolean;
  hasPassphrase: boolean;   // sentinel — never store the passphrase itself
}

const DEFAULT_CONFIG: AppConfig = {
  theme: 'dark',
  fuzzyThreshold: 0.3,
  onboardingComplete: false,
  hasPassphrase: false,
};

export async function getConfig(): Promise<AppConfig> {
  const result = await chrome.storage.local.get(KEYS.CONFIG);
  console.log(`[Theme Trace] getConfig loaded on startup/render. Theme value:`, result[KEYS.CONFIG]?.theme);
  return { ...DEFAULT_CONFIG, ...(result[KEYS.CONFIG] as Partial<AppConfig>) };
}

export async function setConfig(updates: Partial<AppConfig>): Promise<void> {
  const current = await getConfig();
  console.log(`[Theme Trace] Theme value is persisted to storage:`, updates.theme);
  await chrome.storage.local.set({ [KEYS.CONFIG]: { ...current, ...updates } });
}

// ── Profile (Encrypted) ───────────────────────────────────────

/**
 * Saves the user profile, encrypted with their passphrase.
 * Call this whenever the profile is updated.
 */
export async function saveProfile(profile: UserProfile, passphrase: string): Promise<void> {
  const payload = await encryptData(profile, passphrase);
  await chrome.storage.local.set({ [KEYS.PROFILE]: payload });
  await setConfig({ hasPassphrase: true });
}

/**
 * Loads and decrypts the profile.
 * Returns null if no profile exists.
 * Throws DOMException if passphrase is wrong (AES-GCM auth failure).
 */
export async function loadProfile(passphrase: string): Promise<UserProfile | null> {
  const result = await chrome.storage.local.get(KEYS.PROFILE);
  const payload = result[KEYS.PROFILE] as EncryptedPayload | undefined;
  if (!payload) return null;
  return decryptData<UserProfile>(payload, passphrase);
}

export async function profileExists(): Promise<boolean> {
  const result = await chrome.storage.local.get(KEYS.PROFILE);
  return !!result[KEYS.PROFILE];
}

export async function deleteProfile(): Promise<void> {
  await chrome.storage.local.remove(KEYS.PROFILE);
  await setConfig({ hasPassphrase: false });
}

export async function changeVaultPassphrase(oldPassphrase: string, newPassphrase: string): Promise<void> {
  // 1. Verify and load profile
  const result = await chrome.storage.local.get(KEYS.PROFILE);
  const profilePayload = result[KEYS.PROFILE] as EncryptedPayload | undefined;
  
  if (!profilePayload) {
    // No profile exists, nothing to migrate.
    return;
  }

  let profile: UserProfile;
  try {
    profile = await decryptData<UserProfile>(profilePayload, oldPassphrase);
  } catch (e) {
    throw new Error('Invalid current passphrase');
  }

  // 2. Prepare new storage data for atomic set
  const newStorageData: Record<string, any> = {};

  // 3. Re-encrypt profile
  newStorageData[KEYS.PROFILE] = await encryptData(profile, newPassphrase);

  // 4. Re-encrypt all documents
  for (const doc of profile.documents) {
    const storageKey = KEYS.DOCUMENT_PREFIX + doc.id;
    const docResult = await chrome.storage.local.get(storageKey);
    const stored = docResult[storageKey] as StoredDocument | undefined;
    if (!stored) {
      throw new Error(`Migration aborted: Document ${doc.id} not found in storage.`);
    }
    
    let buffer: ArrayBuffer;
    try {
      buffer = await decryptBlob(stored.payload, oldPassphrase);
    } catch (e) {
      throw new Error(`Migration aborted: Failed to decrypt document ${doc.id}`);
    }

    const newPayload = await encryptBlob(buffer, newPassphrase);
    newStorageData[storageKey] = { ref: stored.ref, payload: newPayload };
  }

  // 5. Atomic save
  await chrome.storage.local.set(newStorageData);
}

// ── Document Blobs (Encrypted) ────────────────────────────────

export interface StoredDocument {
  ref: DocumentRef;
  payload: EncryptedPayload;
}

/**
 * Encrypts and stores a document blob.
 * Returns a DocumentRef to be saved in the profile.
 */
export async function saveDocument(
  file: File,
  type: DocumentRef['type'],
  passphrase: string,
  customName?: string
): Promise<DocumentRef> {
  const buffer  = await file.arrayBuffer();
  const hash    = await sha256Hex(buffer);
  const payload = await encryptBlob(buffer, passphrase);

  const ref: DocumentRef = {
    id:           crypto.randomUUID(),
    type,
    fileName:     file.name,
    customName,
    fileSize:     file.size,
    mimeType:     file.type,
    hash,
    uploadedAt:   Date.now(),
  };

  const storageKey = KEYS.DOCUMENT_PREFIX + ref.id;
  const stored: StoredDocument = { ref, payload };
  await chrome.storage.local.set({ [storageKey]: stored });

  return ref;
}

export async function loadDocumentBlob(
  docId: string,
  passphrase: string,
): Promise<ArrayBuffer> {
  const storageKey = KEYS.DOCUMENT_PREFIX + docId;
  const result     = await chrome.storage.local.get(storageKey);
  const stored     = result[storageKey] as StoredDocument | undefined;
  if (!stored) throw new Error(`Document ${docId} not found`);
  return decryptBlob(stored.payload, passphrase);
}

export async function deleteDocument(docId: string): Promise<void> {
  await chrome.storage.local.remove(KEYS.DOCUMENT_PREFIX + docId);
}

// ── Form History (Unencrypted, Non-sensitive) ─────────────────

export interface FormHistoryEntry {
  id: string;
  url: string;
  title: string;
  filledAt: number;
  fieldCount: number;
  reviewCount: number;
}

export async function appendFormHistory(entry: FormHistoryEntry): Promise<void> {
  const result  = await chrome.storage.local.get(KEYS.FORM_HISTORY);
  const history: FormHistoryEntry[] = result[KEYS.FORM_HISTORY] ?? [];
  history.unshift(entry);
  // Keep only last 50 entries
  await chrome.storage.local.set({ [KEYS.FORM_HISTORY]: history.slice(0, 50) });
}

export async function getFormHistory(): Promise<FormHistoryEntry[]> {
  const result = await chrome.storage.local.get(KEYS.FORM_HISTORY);
  return (result[KEYS.FORM_HISTORY] as FormHistoryEntry[]) ?? [];
}

// ── Aadhaar Consent ───────────────────────────────────────────

export interface AadhaarConsent {
  granted: boolean;
  timestamp: number;
}

export async function getAadhaarConsent(): Promise<AadhaarConsent | null> {
  const result = await chrome.storage.local.get(KEYS.AADHAAR_CONSENT);
  return (result[KEYS.AADHAAR_CONSENT] as AadhaarConsent) ?? null;
}

export async function setAadhaarConsent(granted: boolean): Promise<void> {
  const consent: AadhaarConsent = { granted, timestamp: Date.now() };
  await chrome.storage.local.set({ [KEYS.AADHAAR_CONSENT]: consent });
}

// ── Wipe Everything ───────────────────────────────────────────

export async function wipeAllData(): Promise<void> {
  await chrome.storage.local.clear();
}
