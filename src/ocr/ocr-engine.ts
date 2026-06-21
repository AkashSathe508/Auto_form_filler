// ============================================================
//  AutoFormFiller — OCR Module (runs in Offscreen Document)
//
//  Tesseract.js runs here — NOT in the content script or SW.
//  Service workers have no canvas access; content scripts have
//  memory/performance constraints. Offscreen doc is the right
//  execution context per Manifest V3 spec.
//
//  Aadhaar Compliance:
//  - Full Aadhaar number is NEVER stored
//  - After extraction, the number is masked (last 4 digits only)
//  - User sees a one-time consent dialog before Aadhaar OCR
//  - opt-out is always available
// ============================================================

import Tesseract, { type Worker } from 'tesseract.js';

// ── Aadhaar Masking ───────────────────────────────────────────

const AADHAAR_PATTERN = /\b\d{4}\s?\d{4}\s?\d{4}\b/g;

/**
 * Masks Aadhaar numbers in extracted text.
 * Replaces with XXXX-XXXX-1234 format (last 4 visible).
 */
export function maskAadhaarNumbers(text: string): string {
  return text.replace(AADHAAR_PATTERN, (match) => {
    const digits = match.replace(/\s/g, '');
    return `XXXX-XXXX-${digits.slice(-4)}`;
  });
}

/**
 * Extracts the last 4 digits of the first Aadhaar number found.
 * Returns null if none found.
 */
export function extractAadhaarLast4(text: string): string | null {
  const match = text.match(AADHAAR_PATTERN);
  if (!match) return null;
  const digits = match[0].replace(/\s/g, '');
  return digits.slice(-4);
}

// ── OCR Engine ────────────────────────────────────────────────

export interface OcrResult {
  text: string;
  confidence: number;
  /** true if Aadhaar was detected and masked */
  aadhaarDetected: boolean;
  /** Last 4 digits of Aadhaar — only populated if aadhaarDetected */
  aadhaarLast4?: string;
}

let workerInstance: Worker | null = null;

async function getWorker(): Promise<Worker> {
  if (!workerInstance) {
    workerInstance = await Tesseract.createWorker('eng+hin', 1, {
      // Load from bundled assets, not CDN — no remote code execution
      workerPath:   chrome.runtime.getURL('assets/tesseract/worker.min.js'),
      langPath:     chrome.runtime.getURL('assets/tesseract/'),
      corePath:     chrome.runtime.getURL('assets/tesseract/tesseract-core.wasm.js'),
    });
  }
  return workerInstance;
}

/**
 * Runs OCR on an image blob or data URL.
 * Masks any detected Aadhaar numbers before returning.
 *
 * @param imageData - base64 data URL or ArrayBuffer
 * @param maskAadhaar - if false, raw text is returned (only for explicit user opt-in)
 */
export async function runOcr(
  imageData: string | ArrayBuffer,
  maskAadhaar = true,
): Promise<OcrResult> {
  const worker = await getWorker();

  const { data } = await worker.recognize(imageData instanceof ArrayBuffer
    ? new Blob([imageData])
    : imageData,
  );

  const rawText     = data.text;
  const confidence  = data.confidence;
  const aadhaarLast4 = extractAadhaarLast4(rawText);
  const aadhaarDetected = aadhaarLast4 !== null;

  const text = maskAadhaar && aadhaarDetected
    ? maskAadhaarNumbers(rawText)
    : rawText;

  return { text, confidence, aadhaarDetected, aadhaarLast4: aadhaarLast4 ?? undefined };
}

/**
 * Terminates the Tesseract worker when no longer needed.
 * Should be called when the offscreen document is destroyed.
 */
export async function terminateOcr(): Promise<void> {
  if (workerInstance) {
    await workerInstance.terminate();
    workerInstance = null;
  }
}

// ── Document Field Extraction ─────────────────────────────────

export interface ExtractedDocFields {
  name?: string;
  dob?: string;
  aadhaarLast4?: string;
  address?: string;
  fatherName?: string;
  rawText: string;
}

const DATE_PATTERN = /\b(\d{2}[/-]\d{2}[/-]\d{4}|\d{4}[/-]\d{2}[/-]\d{2})\b/;
const NAME_PATTERN = /(?:name|नाम)\s*:?\s*([A-Z][A-Z\s]{2,40})/i;
const FATHER_PATTERN = /(?:father|father'?s?\s+name|पिता)\s*:?\s*([A-Z][A-Z\s]{2,40})/i;

/**
 * Parses common identity document fields from OCR text.
 * Used for profile auto-population from Aadhaar / marksheets.
 */
export function extractDocumentFields(ocrResult: OcrResult): ExtractedDocFields {
  const text = ocrResult.text;

  return {
    name:         NAME_PATTERN.exec(text)?.[1]?.trim(),
    dob:          DATE_PATTERN.exec(text)?.[0],
    aadhaarLast4: ocrResult.aadhaarLast4,
    fatherName:   FATHER_PATTERN.exec(text)?.[1]?.trim(),
    rawText:      text,
  };
}
