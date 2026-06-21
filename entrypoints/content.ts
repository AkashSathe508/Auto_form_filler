// ============================================================
//  AutoFormFiller — Content Script (WXT format)
//  Orchestrates: Scanner → Rule Engine → Fuzzy → Autofill → Nav
// ============================================================

import { defineContentScript } from 'wxt/utils/define-content-script';
import type { ExtensionMessage, FeedEvent } from '../src/shared/types';
import { scanForm } from '../src/form-scanner/form-scanner';
import { ruleEngine } from '../src/rule-engine/rule-engine';
import { fuzzyEngine } from '../src/fuzzy-matching/fuzzy-engine';
import { fillFields, clearHighlights } from '../src/autofill-engine/autofill-engine';
import { getPageState } from '../src/navigation-engine/navigation-engine';
import { loadProfile, loadDocumentBlob } from '../src/storage/vault';

let sessionPassphrase: string | null = null;

function emit(type: FeedEvent['type'], message: string, payload?: Record<string, unknown>): void {
  const event: FeedEvent = { id: crypto.randomUUID(), type, timestamp: Date.now(), message, payload };
  chrome.runtime.sendMessage({ type: 'FEED_EVENT', payload: event } satisfies ExtensionMessage).catch(() => {});
}

function resolveProfileKey(profile: Record<string, unknown>, key: string): string | undefined {
  const parts = key.split('.');
  let current: unknown = profile;
  for (const part of parts) {
    if (Array.isArray(current)) {
      if (parts[0] === 'documents') {
        const doc = (current as Array<{ id: string; type: string }>).find((d) => d.type === part);
        return doc ? doc.id : undefined;
      }
      current = (current as Array<{ level: string }>).find((e) => e.level === part);
      continue;
    }
    if (current && typeof current === 'object') {
      current = (current as Record<string, unknown>)[part];
    } else return undefined;
  }
  return typeof current === 'string' ? current : undefined;
}

async function runFillSession(): Promise<void> {
  if (!sessionPassphrase) {
    emit('error', 'No passphrase set. Please unlock your vault first.');
    return;
  }
  try {
    const profile = await loadProfile(sessionPassphrase);
    if (!profile) { emit('error', 'No profile found. Please create a profile first.'); return; }

    emit('scan_start', 'Scanning form fields…');
    clearHighlights();
    const fields = scanForm();
    emit('scan_complete', `Found ${fields.length} fields.`, { count: fields.length });
    if (!fields.length) return;

    const ruleMatches = ruleEngine.matchAll(fields);
    const unmatchedFields = fields.filter((f) => !ruleMatches.has(f.id));

    for (const [fieldId, match] of ruleMatches) {
      emit('rule_match', `Matched "${fieldId}" → ${match.profileKey} (exact)`, { fieldId, profileKey: match.profileKey });
    }

    const fuzzyMatches = fuzzyEngine.matchAll(unmatchedFields);
    for (const [fieldId, match] of fuzzyMatches) {
      emit('fuzzy_match', `Matched "${fieldId}" → ${match.profileKey} (${(match.confidence * 100).toFixed(0)}%)`, { fieldId, profileKey: match.profileKey, confidence: match.confidence });
    }

    const allMatchedIds = new Set([...ruleMatches.keys(), ...fuzzyMatches.keys()]);
    for (const field of fields.filter((f) => !allMatchedIds.has(f.id))) {
      emit('no_match', `Could not map "${field.label || field.id}" — flagged for manual review`, { fieldId: field.id });
    }

    const profileRecord = profile as unknown as Record<string, unknown>;
    const valueMap = new Map<string, string | File>();
    for (const [fieldId, match] of [...ruleMatches, ...fuzzyMatches]) {
      if (match.profileKey.startsWith('documents.')) {
        const docId = resolveProfileKey(profileRecord, match.profileKey);
        if (docId) {
          const docRef = profile.documents.find((d) => d.id === docId);
          if (docRef) {
            try {
              emit('ocr_start', `Decrypting document "${docRef.fileName}"…`);
              const buffer = await loadDocumentBlob(docId, sessionPassphrase);
              const fileObj = new File([buffer], docRef.fileName, { type: docRef.mimeType });
              valueMap.set(fieldId, fileObj);
              emit('ocr_complete', `Decrypted "${docRef.fileName}" ready for fill.`);
            } catch (err) {
              emit('error', `Failed to decrypt document "${docRef.fileName}": ${err instanceof Error ? err.message : String(err)}`);
            }
          }
        }
      } else {
        const value = resolveProfileKey(profileRecord, match.profileKey);
        if (value) valueMap.set(fieldId, value);
      }
    }

    const results = fillFields(fields, valueMap);
    for (const result of results) {
      if (result.status === 'filled') emit('fill_success', `Filled "${result.fieldId}"`, { fieldId: result.fieldId });
      else if (result.status === 'review') emit('fill_review', `Needs review: "${result.fieldId}"`, { fieldId: result.fieldId, reason: result.reason });
      else if (result.status === 'blocked') emit('fill_blocked', `Blocked: "${result.fieldId}"`, { fieldId: result.fieldId });
    }

    const pageState = getPageState();
    if (pageState.isLast) emit('scan_complete', '✅ Final page — please review and submit manually.');
    else if (pageState.hasNext) emit('nav_next', `Next page: "${pageState.nextButtonText}". Auto-navigating…`);
  } catch (err) {
    emit('error', err instanceof Error ? err.message : String(err));
  }
}

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_idle',

  main() {
    chrome.runtime.onMessage.addListener((message: ExtensionMessage, _sender, sendResponse) => {
      switch (message.type) {
        case 'SCAN_FORM':
          void runFillSession();
          sendResponse({ success: true });
          break;
        case 'FILL_FORM': {
          const p = message.payload as { passphrase?: string };
          if (p?.passphrase) sessionPassphrase = p.passphrase;
          void runFillSession();
          sendResponse({ success: true });
          break;
        }
        default:
          sendResponse({ success: false, error: 'Unknown message type' });
      }
      return true;
    });
  },
});
