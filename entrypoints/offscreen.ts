// ============================================================
//  AutoFormFiller — Offscreen Document Entry Point (WXT)
//
//  Runs Tesseract.js OCR in this DOM-capable offscreen context.
//  Service workers (MV3) have no DOM/canvas — this is the fix.
// ============================================================

import { defineUnlistedScript } from 'wxt/utils/define-unlisted-script';
import { runOcr, terminateOcr } from '../src/ocr/ocr-engine';
import type { ExtensionMessage, MessageResponse } from '../src/shared/types';

interface OcrRequestPayload {
  imageData: string;
  maskAadhaar?: boolean;
}

export default defineUnlistedScript(() => {
  chrome.runtime.onMessage.addListener(
    (
      message: ExtensionMessage & { target?: string },
      _sender,
      sendResponse: (r: MessageResponse) => void,
    ) => {
      if (message.target !== 'offscreen') return false;

      if (message.type === 'OCR_REQUEST') {
        const { imageData, maskAadhaar = true } = message.payload as OcrRequestPayload;

        runOcr(imageData, maskAadhaar)
          .then((result) => sendResponse({ success: true, data: result }))
          .catch((err) => sendResponse({ success: false, error: err instanceof Error ? err.message : String(err) }));

        return true; // async response
      }

      return false;
    },
  );

  window.addEventListener('beforeunload', () => {
    void terminateOcr();
  });
});
