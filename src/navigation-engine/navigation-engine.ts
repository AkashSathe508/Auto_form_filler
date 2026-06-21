// ============================================================
//  AutoFormFiller — Navigation Engine (Content Script)
//
//  Detects and safely clicks "Next/Continue/Proceed" buttons.
//
//  HARD RULE: ANY button whose text matches submit/finish/pay
//  patterns is EXCLUDED from auto-click candidates.
//  This list is a superset of the autofill engine's blocklist.
// ============================================================

import { isSubmitElement } from '../autofill-engine/autofill-engine';

// ── Next-Button Patterns ──────────────────────────────────────

const NEXT_PATTERNS: RegExp[] = [
  /^next$/i,
  /^next\s+page$/i,
  /^continue$/i,
  /^save\s*&?\s*next$/i,
  /^save\s+and\s+next$/i,
  /^proceed$/i,
  /^go\s+to\s+next/i,
  /^आगे\s+बढ़ें/i,   // Hindi: "move forward"
  /^पुढे\s+जा/i,      // Marathi: "go forward"
];

// ── Explicit Exclusion Patterns ───────────────────────────────
//  Any button matching these is NEVER auto-clicked,
//  even if it also matches a NEXT_PATTERN.

const EXCLUDED_PATTERNS: RegExp[] = [
  /submit/i,
  /finish/i,
  /confirm.*application/i,
  /pay\b/i,
  /register\b/i,
  /apply\b/i,
  /final.*submit/i,
  /proceed.*pay/i,
  /complete\s+(application|registration)/i,
];

// ── Helpers ───────────────────────────────────────────────────

function getButtonText(el: Element): string {
  return (
    (el as HTMLElement).innerText?.trim() ||
    el.getAttribute('value')?.trim() ||
    el.getAttribute('aria-label')?.trim() ||
    ''
  );
}

function isExcluded(el: Element): boolean {
  if (isSubmitElement(el)) return true;
  const text = getButtonText(el);
  return EXCLUDED_PATTERNS.some((p) => p.test(text));
}

function isNextCandidate(el: Element): boolean {
  if (isExcluded(el)) return false;
  const text = getButtonText(el);
  return NEXT_PATTERNS.some((p) => p.test(text));
}

// ── Detection ─────────────────────────────────────────────────

/**
 * Returns the "next page" button if found, or null.
 * Never returns a submit/finish/pay button.
 */
export function findNextButton(): HTMLElement | null {
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>(
      'button, input[type="button"], a[role="button"], [role="button"]',
    ),
  );

  return candidates.find((el) => isNextCandidate(el)) ?? null;
}

/**
 * Clicks the next-page button if safe.
 * Returns true if click was performed, false if no safe button found.
 */
export function clickNextButton(): boolean {
  const btn = findNextButton();
  if (!btn) return false;

  // Final safety check before clicking
  if (isExcluded(btn)) {
    console.warn('[AutoFormFiller] Navigation safety: blocked click on excluded button.');
    return false;
  }

  btn.click();
  return true;
}

/**
 * Checks if the current page appears to be the final review page.
 * Heuristic: any visible submit/finish button exists but no safe next button.
 */
export function isLastPage(): boolean {
  const hasSubmit = Array.from(
    document.querySelectorAll<HTMLElement>('button, input[type="submit"]'),
  ).some((el) => isSubmitElement(el));

  const hasNext = !!findNextButton();
  return hasSubmit && !hasNext;
}

/**
 * Returns a description of the current page state for the status feed.
 */
export function getPageState(): { hasNext: boolean; isLast: boolean; nextButtonText?: string } {
  const next = findNextButton();
  return {
    hasNext:        !!next,
    isLast:         isLastPage(),
    nextButtonText: next ? getButtonText(next) : undefined,
  };
}
