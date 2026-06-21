# Chrome Web Store Listing Checklist

## Extension Name
**AutoFormFiller** — Fill Once. Apply Everywhere.

## Short Description (≤132 characters)
Privacy-first form filler for JEE, NEET, CET, CUET, scholarship and government forms. All on-device. No cloud.

## Detailed Description
AutoFormFiller helps Indian students and applicants fill competitive exam, scholarship, and government forms automatically — without uploading data to any server.

**How it works:**
1. Create a profile (encrypted with AES-256-GCM, stored locally)
2. Open any supported form (JEE, NEET, MHT-CET, CUET, scholarship, college admission)
3. Click AutoFormFiller — fields are matched and filled automatically
4. Review every filled field
5. Submit manually — the extension cannot submit on your behalf

**Privacy guarantees:**
- Zero network calls — works 100% offline
- No LLM, no cloud AI, no data leaves your device
- AES-256-GCM encryption with PBKDF2 key derivation
- Aadhaar data handling compliant with UIDAI guidelines (last 4 digits only)

**Single purpose:** Filling forms automatically from a local encrypted profile.

---

## Permissions Justification (for review team)

| Permission | Justification |
|---|---|
| `storage` | Stores the user's encrypted profile and document blobs in `chrome.storage.local`. Never uses `chrome.storage.sync`. |
| `activeTab` | Reads form field metadata (labels, aria attributes) and fills fields on the tab the user is currently viewing. Does not access any other tab. |
| `scripting` | Injects the form-scanning and form-filling content script when the user clicks the extension action button. Not injected proactively. |
| `offscreen` | Creates an offscreen document to run Tesseract.js OCR. Required because service workers (Manifest V3) do not have DOM or canvas access needed by Tesseract.js WASM. |
| `contextMenus` | Adds a "Fill form with AutoFormFiller" right-click context menu option for user convenience. |

**No `host_permissions` are requested.** The `activeTab` permission is sufficient to read and fill the tab the user is currently viewing.

---

## Single-Purpose Attestation
AutoFormFiller has a single purpose: filling web forms automatically from a locally stored, encrypted user profile. It does not perform any other function.

---

## Privacy Policy URL
Available in-extension at: `chrome-extension://[EXTENSION_ID]/options.html#/privacy`

---

## Remote Code Execution
The extension does **not** execute remote code. The Content Security Policy is:
```
script-src 'self' 'wasm-unsafe-eval'; object-src 'self'
```
`wasm-unsafe-eval` is required for Tesseract.js WASM execution (OCR), which runs in an isolated offscreen document.

---

## Category
**Productivity**

## Language
English (primary), Hindi (Tesseract OCR support)

## Screenshots Required
1. Popup with status feed showing fields filled
2. Profile vault form
3. Documents page
4. Dashboard with form history
5. Privacy policy page

---

## Pre-submission Checklist
- [ ] Privacy policy page accessible without login
- [ ] All permissions justified in manifest.json comments
- [ ] No remote code execution
- [ ] Single purpose clearly stated
- [ ] No deceptive behaviour
- [ ] Extension tested on Chrome stable
- [ ] Store listing screenshots prepared (1280×800 or 640×400)
- [ ] Icon assets: 16, 32, 48, 128px PNG
- [ ] `wxt zip` produces a clean zip without node_modules
