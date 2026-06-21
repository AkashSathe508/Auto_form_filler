# AutoFormFiller — Threat Model

**Version:** 1.0.0  
**Date:** June 2025  
**Scope:** Chrome Extension, local device, single user

---

## 1. Assets & Their Value

| Asset | Sensitivity | Storage |
|---|---|---|
| User Profile (name, DOB, address, parents) | High | AES-256-GCM encrypted, `chrome.storage.local` |
| Document Images (Aadhaar, Marksheets) | Very High | AES-256-GCM encrypted blobs, `chrome.storage.local` |
| Aadhaar Number | Critical | Never stored — only last 4 digits stored (masked) |
| Passphrase | Critical | Never stored anywhere — in-memory only while vault is open |
| Derived AES Key | Critical | Non-extractable `CryptoKey` object — lives in JS heap only |
| Form History | Low | Plaintext — contains only URLs and field counts, no sensitive values |
| Extension Config | Very Low | Plaintext — theme, fuzzy threshold, onboarding flags |

---

## 2. Threat Actors

| Actor | Capability | Motivation |
|---|---|---|
| **Malicious Browser Extension** | Can read `chrome.storage` if granted; cannot decrypt without passphrase | Data theft |
| **Local Attacker (physical access)** | Can read raw filesystem / browser profile directory | Identity theft |
| **Malicious Webpage** | Content scripts are sandboxed; pages cannot access extension storage | Data theft |
| **Supply Chain Attack** (npm) | Could inject code into the build | Backdoor |
| **Chrome Store Compromise** | Could distribute a trojaned update | Mass data exfiltration |

---

## 3. Threat Scenarios & Mitigations

### T1 — Device Compromise (local attacker with filesystem access)

**What's exposed:** `chrome.storage.local` is stored in the browser profile directory (IndexedDB / LevelDB). A local attacker with filesystem access could extract the raw bytes.

**What they get:** An `EncryptedPayload` (ciphertext + IV + salt + iteration count). The AES-256-GCM ciphertext cannot be decrypted without the passphrase.

**What they cannot get:** The passphrase — it is never written to disk. The AES key — it is non-extractable and exists only in the JS heap while the vault is unlocked.

**Residual risk:** If the user's passphrase is weak (dictionary word), brute force is possible offline. Mitigation: the 310,000 PBKDF2 iterations make brute-force costly (~3s per guess on a modern CPU).

**Recommendation:** Users should choose a strong passphrase (12+ chars, mixed). Consider adding a passphrase strength indicator in the UI.

---

### T2 — Malicious Browser Extension (co-installed)

**What's exposed:** Another extension with `storage` permission cannot read *our* extension's storage by default — each extension has its own storage namespace.

**What they get:** Nothing — `chrome.storage.local` is namespaced per extension ID.

**Residual risk:** Zero — this threat is mitigated by the Chrome extension sandbox model.

---

### T3 — Malicious Webpage

**What's exposed:** Content scripts run in an isolated world — pages cannot access the content script's scope or call `chrome.storage` APIs.

**What they get:** Only DOM data that is already visible on the page. The passphrase and profile are never injected into the DOM.

**Residual risk:** A page could inject a fake form that the content script fills with profile data. The user then sees it filled in the DOM (this is by design). However, the extension never *submits* the form — the user must manually click submit after reviewing. If the form is fake, the user would notice during review.

---

### T4 — Supply Chain Attack (npm dependency)

**Mitigation:** `package-lock.json` is committed and all installs use `npm ci`. The CI pipeline runs on every PR. Tesseract.js and Fuse.js are well-audited, widely-used packages.

**Residual risk:** Transitive dependency compromise. Mitigation: Dependabot alerts + regular `npm audit`.

---

### T5 — Extension Update Compromise (Chrome Store)

**Mitigation:** The extension requests minimal permissions (`activeTab` only — not `<all_urls>`). Even a compromised update cannot exfiltrate storage without the passphrase (which is only in memory when vault is open).

**Residual risk:** A compromised update could add a keylogger to capture the passphrase at unlock time. This is a fundamental limitation of any browser extension. Users should verify the extension's Chrome Store listing and code hash.

---

## 4. What Is NOT Encrypted

| Data | Reason |
|---|---|
| Form History (URL + field count) | Non-sensitive; useful for history without needing passphrase |
| App Config (theme, fuzzy threshold) | Non-sensitive preference data |
| Extension assets (JS, CSS, HTML) | Publicly readable from extension package — normal for any extension |

---

## 5. What Happens When the Vault Is Locked

- The AES key is garbage-collected from the JS heap
- The `sessionPassphrase` variable in the content script is cleared on page reload
- All encrypted data remains on disk — unreadable without the passphrase

---

## 6. Aadhaar-Specific Threat Analysis

| Threat | Mitigation |
|---|---|
| Full Aadhaar number stored on disk | **Prevented** — only last 4 digits stored |
| Aadhaar data sent to server | **Prevented** — extension has no network permissions; CSP blocks remote calls |
| Aadhaar OCR result in plaintext | **Prevented** — immediately masked before any write operation |
| User unaware of Aadhaar processing | **Prevented** — one-time consent dialog required before first Aadhaar OCR |

---

## 7. Recommendations for Users

1. Use a strong, unique passphrase (12+ characters)
2. Lock your vault (close the popup) when not actively filling forms
3. Do not install this extension from sources other than the official Chrome Web Store listing
4. Review all auto-filled fields before manually submitting a form
5. Use the "Wipe All Data" option in Settings if sharing/selling your device
