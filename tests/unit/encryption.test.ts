import { describe, it, expect } from 'vitest';
import { encryptData, decryptData, encryptBlob, decryptBlob, sha256Hex } from '../../src/storage/encryption';

describe('encryptData / decryptData', () => {
  it('round-trips a simple object', async () => {
    const data = { name: 'Alice', age: 22 };
    const passphrase = 'test-passphrase-123';

    const payload = await encryptData(data, passphrase);

    expect(payload.ciphertext).toBeTruthy();
    expect(payload.iv).toBeTruthy();
    expect(payload.salt).toBeTruthy();
    expect(payload.iterations).toBeGreaterThan(0);

    const decrypted = await decryptData<typeof data>(payload, passphrase);
    expect(decrypted).toEqual(data);
  });

  it('throws with wrong passphrase', async () => {
    const payload = await encryptData({ x: 1 }, 'correct');
    await expect(decryptData({ x: 1 }, 'wrong')).rejects.toThrow();
  });
});

describe('encryptBlob / decryptBlob', () => {
  it('round-trips an ArrayBuffer', async () => {
    const buffer = new TextEncoder().encode('confidential document content').buffer as ArrayBuffer;
    const passphrase = 'blob-passphrase-456';

    const payload = await encryptBlob(buffer, passphrase);

    expect(payload.ciphertext).toBeTruthy();
    expect(payload.iv).toBeTruthy();
    expect(payload.salt).toBeTruthy();

    const decrypted = await decryptBlob(payload, passphrase);
    const text = new TextDecoder().decode(decrypted);
    expect(text).toBe('confidential document content');
  });

  it('throws decrypting blob with wrong passphrase', async () => {
    const buffer = new TextEncoder().encode('data').buffer as ArrayBuffer;
    const payload = await encryptBlob(buffer, 'correct');
    await expect(decryptBlob(payload, 'wrong')).rejects.toThrow();
  });
});

describe('sha256Hex', () => {
  it('produces a 64-char hex string', async () => {
    const buffer = new TextEncoder().encode('hello world').buffer as ArrayBuffer;
    const hex = await sha256Hex(buffer);
    expect(hex).toHaveLength(64);
    expect(hex).toMatch(/^[0-9a-f]+$/);
  });
});
