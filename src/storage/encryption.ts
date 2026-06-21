// ============================================================
//  AutoFormFiller — AES-256-GCM Encryption Layer
//
//  Key derivation: PBKDF2 (SHA-256, configurable iterations)
//  Encryption:     AES-256-GCM
//  Rule:           Key is NEVER written to storage.
//                  The derived key lives only in memory.
// ============================================================

import type { EncryptedPayload } from '../shared/types';

const PBKDF2_HASH = 'SHA-256';
const AES_ALGORITHM = 'AES-GCM';
const KEY_LENGTH_BITS = 256;
const DEFAULT_ITERS = 310_000; // OWASP 2023 recommendation for PBKDF2-SHA256

// ── Helpers ───────────────────────────────────────────────────

function toBase64(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = '';
  const len = bytes.byteLength;
  const chunkSize = 8192;
  for (let i = 0; i < len; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, chunk as unknown as number[]);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

// ── Key Derivation ────────────────────────────────────────────

/**
 * Derives a CryptoKey from a passphrase using PBKDF2.
 * The returned key is non-extractable — it cannot be serialised.
 */
export async function deriveKey(
  passphrase: string,
  salt: Uint8Array,
  iterations = DEFAULT_ITERS,
): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const rawKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      hash: PBKDF2_HASH,
      salt: salt as unknown as BufferSource,
      iterations,
    },
    rawKey,
    { name: AES_ALGORITHM, length: KEY_LENGTH_BITS },
    false,        // non-extractable
    ['encrypt', 'decrypt'],
  );
}

// ── Encrypt ───────────────────────────────────────────────────

/**
 * Encrypts any JSON-serialisable value.
 * Returns an EncryptedPayload suitable for storage.
 * The passphrase is never stored.
 */
export async function encryptData<T>(
  data: T,
  passphrase: string,
  iterations = DEFAULT_ITERS,
): Promise<EncryptedPayload> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt, iterations);

  const plaintext = new TextEncoder().encode(JSON.stringify(data));
  const ciphertext = await crypto.subtle.encrypt(
    { name: AES_ALGORITHM, iv: iv as unknown as BufferSource },
    key,
    plaintext,
  );

  return {
    ciphertext: toBase64(ciphertext),
    iv: toBase64(iv),
    salt: toBase64(salt),
    iterations,
  };
}

// ── Decrypt ───────────────────────────────────────────────────

/**
 * Decrypts an EncryptedPayload.
 * Throws if the passphrase is wrong (AES-GCM auth tag fails).
 */
export async function decryptData<T>(
  payload: EncryptedPayload,
  passphrase: string,
): Promise<T> {
  const salt = fromBase64(payload.salt);
  const iv = fromBase64(payload.iv);
  const ciphertext = fromBase64(payload.ciphertext);
  const key = await deriveKey(passphrase, salt, payload.iterations);

  const plaintext = await crypto.subtle.decrypt(
    { name: AES_ALGORITHM, iv: iv as unknown as BufferSource },
    key,
    ciphertext as unknown as BufferSource,
  );

  return JSON.parse(new TextDecoder().decode(plaintext)) as T;
}

// ── Document Blob Encryption ──────────────────────────────────

/**
 * Encrypts a raw file ArrayBuffer (e.g., uploaded PDF/image).
 * Stored as an EncryptedPayload; the raw buffer is discarded.
 */
export async function encryptBlob(
  buffer: ArrayBuffer,
  passphrase: string,
): Promise<EncryptedPayload> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);

  const ciphertext = await crypto.subtle.encrypt(
    { name: AES_ALGORITHM, iv: iv as unknown as BufferSource },
    key,
    buffer,
  );

  return {
    ciphertext: toBase64(ciphertext),
    iv: toBase64(iv),
    salt: toBase64(salt),
    iterations: DEFAULT_ITERS,
  };
}

/**
 * Decrypts a blob payload back to an ArrayBuffer.
 */
export async function decryptBlob(
  payload: EncryptedPayload,
  passphrase: string,
): Promise<ArrayBuffer> {
  const salt = fromBase64(payload.salt);
  const iv = fromBase64(payload.iv);
  const ciphertext = fromBase64(payload.ciphertext);
  const key = await deriveKey(passphrase, salt, payload.iterations);

  return crypto.subtle.decrypt(
    { name: AES_ALGORITHM, iv: iv as unknown as BufferSource },
    key,
    ciphertext as unknown as BufferSource,
  );
}

// ── Integrity ─────────────────────────────────────────────────

/**
 * Returns a SHA-256 hex digest of a buffer.
 * Used to verify document integrity (DocumentRef.hash).
 */
export async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', buffer as unknown as BufferSource);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
