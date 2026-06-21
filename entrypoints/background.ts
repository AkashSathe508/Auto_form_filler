// ============================================================
//  AutoFormFiller — Background Service Worker (WXT + MV3)
// ============================================================

import { defineBackground } from 'wxt/utils/define-background';
import type { ExtensionMessage, MessageResponse, MessageType } from '../src/shared/types';

const OFFSCREEN_HTML = 'offscreen.html';

async function ensureOffscreenDocument(): Promise<void> {
  const hasOffscreen = await (chrome.offscreen as { hasDocument?: () => Promise<boolean> }).hasDocument?.().catch(() => false);
  if (hasOffscreen) return;

  await chrome.offscreen.createDocument({
    url:    chrome.runtime.getURL(OFFSCREEN_HTML),
    reasons: [chrome.offscreen.Reason.DOM_PARSER],
    justification: 'Tesseract.js OCR requires DOM/canvas — not available in service workers',
  });
}

async function handleMessage(
  message: ExtensionMessage,
  sendResponse: (r: MessageResponse) => void,
): Promise<void> {
  try {
    switch (message.type as MessageType) {
      case 'OCR_REQUEST': {
        await ensureOffscreenDocument();
        const result = await chrome.runtime.sendMessage({ ...message, target: 'offscreen' });
        sendResponse({ success: true, data: result });
        break;
      }
      case 'PROFILE_REQUEST': {
        const result = await chrome.storage.local.get('aff_profile');
        sendResponse({ success: true, data: result.aff_profile });
        break;
      }
      case 'PING': {
        sendResponse({ success: true, data: 'pong' });
        break;
      }
      case 'FILL_RESULT':
      case 'FEED_EVENT': {
        chrome.runtime.sendMessage(message).catch(() => {});
        sendResponse({ success: true });
        break;
      }
      default: {
        sendResponse({ success: false, error: `Unknown message type: ${message.type}` });
      }
    }
  } catch (err) {
    sendResponse({ success: false, error: err instanceof Error ? err.message : String(err) });
  }
}

export default defineBackground(() => {
  // Context menu setup
  chrome.runtime.onInstalled.addListener(({ reason }) => {
    try {
      chrome.contextMenus.create({
        id:       'aff-fill-page',
        title:    'Fill form with AutoFormFiller',
        contexts: ['page'],
      });
    } catch {
      // Ignore environments without contextMenus
    }

    if (reason === 'install') {
      chrome.tabs.create({ url: chrome.runtime.getURL('options.html') });
    }
  });

  try {
    chrome.contextMenus.onClicked.addListener((info, tab) => {
      if (info.menuItemId === 'aff-fill-page' && tab?.id) {
        chrome.tabs.sendMessage(tab.id, { type: 'SCAN_FORM' } satisfies ExtensionMessage);
      }
    });
  } catch {
    // Ignore
  }

  // Message router
  chrome.runtime.onMessage.addListener(
    (message: ExtensionMessage, _sender, sendResponse: (r: MessageResponse) => void) => {
      void handleMessage(message, sendResponse);
      return true;
    },
  );
});
