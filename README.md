# AutoFormFiller

> **Fill Once. Apply Everywhere.**  
> Privacy-first Chrome Extension for filling JEE, NEET, MHT-CET, CUET, Scholarship, and Government forms.

[![CI](https://github.com/your-org/autoformfiller/workflows/CI/badge.svg)](https://github.com/your-org/autoformfiller/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## What It Does

AutoFormFiller scans a form page, matches fields to your encrypted local profile using a **Rule Engine + Fuzzy Matching** pipeline, fills them using framework-aware DOM injection, and reports every action in a real-time status feed. **You always review and submit manually** — the extension is incapable of clicking Submit.

No LLM. No cloud. No data leaves your browser.

---

## Architecture

```
Scan Form → Rule Engine (confidence=1.0) → Fuzzy Match (Fuse.js)
  → Autofill Engine (native setter + events) → Status Feed
  → Navigation Engine (Next only, never Submit)
  → Review Panel → Manual Submit by User
```

**OCR** (Tesseract.js) runs in a dedicated **Offscreen Document** — not the service worker (which has no DOM/canvas) and not the content script (performance). This is the MV3-compliant architecture.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Extension framework | WXT (Manifest V3) |
| UI | React 18, TypeScript (strict), Tailwind CSS |
| Rule matching | Custom synonym dictionary (versioned JSON) |
| Fuzzy matching | Fuse.js |
| OCR | Tesseract.js (offscreen document) |
| Encryption | AES-256-GCM via Web Crypto API |
| Key derivation | PBKDF2, SHA-256, 310k iterations |
| Storage | `chrome.storage.local` (never sync) |
| Testing | Vitest (unit), Playwright (E2E) |
| CI | GitHub Actions |

---

## Security Model

- **AES-256-GCM** encryption for all profile data and document blobs
- **PBKDF2** key derivation from user passphrase — key never stored, non-extractable
- **No `host_permissions`** — `activeTab` only
- **Submit blocklist** hardcoded — `isSubmitElement()` check before every DOM interaction
- **No remote code** — CSP: `script-src 'self' 'wasm-unsafe-eval'`
- **Aadhaar compliance** — last 4 digits only, one-time consent, UIDAI guidelines

See [`docs/THREAT_MODEL.md`](docs/THREAT_MODEL.md) for full threat analysis.

---

## Project Structure

```
autoformfiller/
├── entrypoints/           WXT entrypoints (background, content, popup, offscreen)
├── src/
│   ├── shared/            Central type contracts
│   ├── storage/           Encryption layer + chrome.storage wrappers
│   ├── rule-engine/       Synonym dictionary + exact matching
│   ├── fuzzy-matching/    Fuse.js fuzzy matching
│   ├── form-scanner/      DOM field extraction
│   ├── autofill-engine/   Framework-aware fill + submit blocklist
│   ├── navigation-engine/ Safe next-page detection
│   ├── ocr/               Tesseract.js + Aadhaar masking
│   ├── popup/             Extension popup (React)
│   └── options/           Dashboard SPA (React Router)
├── tests/
│   ├── unit/              Vitest unit tests
│   ├── e2e/               Playwright E2E tests
│   └── fixtures/          JEE, CET form HTML fixtures
├── docs/
│   ├── THREAT_MODEL.md
│   └── CHROME_STORE_CHECKLIST.md
└── .github/workflows/     CI pipeline
```

---

## Build & Dev

```bash
# Install
npm install

# Dev (hot reload)
npm run dev

# Build extension
npm run build

# Zip for Chrome Store
npm run zip

# Typecheck
npm run typecheck

# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Lint
npm run lint
```

**Load in Chrome:** `chrome://extensions` → Developer mode → Load unpacked → select `.output/chrome-mv3`

---

## Build Order (spec §8)

Implemented in this order per the production spec:

1. ✅ Architecture
2. ✅ Folder Structure
3. ✅ Storage / Encryption Layer
4. ✅ Rule Engine
5. ✅ Fuzzy Matching
6. ✅ Form Scanner
7. ✅ Autofill Engine
8. ✅ Navigation Engine
9. ✅ OCR (offscreen doc)
10. ✅ UI (Popup + Dashboard)
11. ✅ Tests (Unit + E2E fixture)
12. ✅ Docs (Threat Model, Store Checklist)

---

## Contributing

Run `npm run lint && npm run typecheck && npm run test` before submitting a PR. All three must pass.
