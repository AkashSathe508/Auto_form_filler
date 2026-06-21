// ============================================================
//  AutoFormFiller — Autofill Engine (Content Script)
//
//  HARD SAFETY RULE:
//  This engine is INCAPABLE of programmatically clicking
//  any submit/finish/confirm/pay button.
//  This is enforced at the code level — no policy-only guardrail.
//
//  Framework-aware fill: uses native input value setter +
//  dispatches InputEvent/Event with bubbles:true to bypass
//  React/Angular/Vue synthetic event systems.
//
//  Graceful degradation: if a fill is blocked (e.g., shadow DOM,
//  strict Vue proxy), the field is highlighted for manual fill.
// ============================================================

import type { FormField, FillResult } from '../shared/types';

// ── Submit Blocklist ──────────────────────────────────────────
//
//  HARD RULE: Never call .click() or .submit() on elements
//  matching any of these heuristics.

const SUBMIT_HEURISTICS: RegExp[] = [
  /submit/i,
  /finish/i,
  /confirm.*application/i,
  /pay\b/i,
  /register\b/i,
  /apply\b/i,
  /final.*submit/i,
  /proceed.*pay/i,
];

/**
 * Returns true if the element matches any submit-button heuristic.
 * This function is also exported for use in the navigation engine.
 */
export function isSubmitElement(el: Element): boolean {
  // Attribute-based checks
  if (el.getAttribute('type') === 'submit') return true;
  if (el.tagName.toLowerCase() === 'button' && el.getAttribute('type') === 'submit') return true;

  // Text-based checks
  const text = (el as HTMLElement).innerText?.trim() ?? '';
  const ariaLabel = el.getAttribute('aria-label') ?? '';
  const value = el.getAttribute('value') ?? '';

  for (const pattern of SUBMIT_HEURISTICS) {
    if (pattern.test(text) || pattern.test(ariaLabel) || pattern.test(value)) return true;
  }

  return false;
}

// ── Native Setters ────────────────────────────────────────────
//
//  React intercepts direct `element.value = x` assignments.
//  Using the native prototype setter bypasses React's override.

const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
  window.HTMLInputElement.prototype,
  'value',
)!.set!;

const nativeTextareaSetter = Object.getOwnPropertyDescriptor(
  window.HTMLTextAreaElement.prototype,
  'value',
)!.set!;

// ── Event Dispatch ────────────────────────────────────────────

function dispatchFillEvents(el: HTMLElement): void {
  el.dispatchEvent(new Event('input',  { bubbles: true, cancelable: true }));
  el.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
  el.dispatchEvent(new Event('blur',   { bubbles: true, cancelable: true }));
}

// ── Highlight for Manual Fill ─────────────────────────────────

function highlightForReview(el: HTMLElement): void {
  el.style.outline = '2px solid #f59e0b';
  el.style.outlineOffset = '2px';
  el.setAttribute('data-aff-review', 'true');
}

function markFilled(el: HTMLElement): void {
  el.style.outline = '2px solid #10b981';
  el.style.outlineOffset = '2px';
  el.setAttribute('data-aff-filled', 'true');
}

// ── Fill Strategies ───────────────────────────────────────────

function fillText(el: HTMLInputElement | HTMLTextAreaElement, value: string): boolean {
  try {
    const setter = el.tagName.toLowerCase() === 'textarea'
      ? nativeTextareaSetter
      : nativeInputValueSetter;
    setter.call(el, value);
    dispatchFillEvents(el);
    return true;
  } catch {
    return false;
  }
}

function fillSelect(el: HTMLSelectElement, value: string): boolean {
  // Try exact match first, then case-insensitive
  const options = Array.from(el.options);
  const match   =
    options.find((o) => o.value === value || o.text === value) ??
    options.find((o) => o.text.toLowerCase().includes(value.toLowerCase()));

  if (!match) return false;

  try {
    el.value = match.value;
    dispatchFillEvents(el);
    return true;
  } catch {
    return false;
  }
}

function fillCheckbox(el: HTMLInputElement, value: string): boolean {
  const checked = ['true', '1', 'yes', 'on', 'checked'].includes(value.toLowerCase());
  try {
    el.checked = checked;
    dispatchFillEvents(el);
    return true;
  } catch {
    return false;
  }
}

function fillRadio(field: FormField, value: string): boolean {
  // Find the radio option matching the value
  const radios = document.querySelectorAll<HTMLInputElement>(
    `input[type="radio"][name="${CSS.escape(field.id.replace(/.*\[name="(.+?)"\].*/, '$1'))}"]`,
  );

  for (const radio of radios) {
    const label = document.querySelector(`label[for="${CSS.escape(radio.id)}"]`);
    const labelText = label?.textContent?.trim() ?? radio.value;

    if (
      radio.value.toLowerCase() === value.toLowerCase() ||
      labelText.toLowerCase().includes(value.toLowerCase())
    ) {
      try {
        radio.checked = true;
        dispatchFillEvents(radio);
        return true;
      } catch {
        return false;
      }
    }
  }
  return false;
}

function fillFileInput(el: HTMLInputElement, file: File): boolean {
  try {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(file);
    el.files = dataTransfer.files;
    dispatchFillEvents(el);
    return true;
  } catch (err) {
    console.error('[AutoFormFiller] Failed to fill file input:', err);
    return false;
  }
}

// ── Main Fill Function ────────────────────────────────────────

/**
 * Fills a single form field with a value.
 * NEVER touches submit elements.
 * Returns a FillResult indicating success/review/blocked.
 */
export function fillField(field: FormField, value: string | File): FillResult {
  const el = document.querySelector<HTMLElement>(field.id);

  if (!el) {
    return { fieldId: field.id, status: 'skipped', reason: 'Element not found' };
  }

  // ──── HARD SAFETY CHECK ────────────────────────────────────
  if (isSubmitElement(el)) {
    console.warn('[AutoFormFiller] Blocked attempt to interact with submit element:', field.id);
    return { fieldId: field.id, status: 'blocked', reason: 'Submit element — blocked by safety guard' };
  }

  // Skip disabled / read-only
  if ((el as HTMLInputElement).disabled || (el as HTMLInputElement).readOnly) {
    return { fieldId: field.id, status: 'skipped', reason: 'Field is disabled/read-only' };
  }

  let success = false;

  try {
    switch (field.type) {
      case 'text':
      case 'email':
      case 'tel':
      case 'number':
      case 'date':
        success = fillText(el as HTMLInputElement, typeof value === 'string' ? value : value.name);
        break;

      case 'textarea':
        success = fillText(el as HTMLTextAreaElement, typeof value === 'string' ? value : value.name);
        break;

      case 'select':
        success = fillSelect(el as HTMLSelectElement, typeof value === 'string' ? value : value.name);
        break;

      case 'checkbox':
        success = fillCheckbox(el as HTMLInputElement, typeof value === 'string' ? value : value.name);
        break;

      case 'radio':
        success = fillRadio(field, typeof value === 'string' ? value : value.name);
        break;

      case 'file':
        if (value instanceof File) {
          success = fillFileInput(el as HTMLInputElement, value);
        } else {
          highlightForReview(el);
          return { fieldId: field.id, status: 'review', reason: 'File upload — manual selection required', value: String(value) };
        }
        break;

      default:
        success = false;
    }
  } catch (err) {
    // Framework blocked the fill (e.g., shadow DOM, strict Vue proxy)
    highlightForReview(el);
    return {
      fieldId: field.id,
      status: 'review',
      reason: `Fill blocked by framework: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  if (success) {
    markFilled(el);
    return { fieldId: field.id, status: 'filled', value: typeof value === 'string' ? value : value.name };
  } else {
    highlightForReview(el);
    return { fieldId: field.id, status: 'review', reason: 'Could not fill — highlight for manual fill' };
  }
}

/**
 * Batch fill a map of fieldId → value.
 * Returns FillResult[] for status feed reporting.
 */
export function fillFields(
  fields: FormField[],
  values: Map<string, string | File>,
): FillResult[] {
  return fields
    .filter((f) => values.has(f.id))
    .map((f) => fillField(f, values.get(f.id)!));
}

/**
 * Removes all AutoFormFiller visual indicators from the page.
 */
export function clearHighlights(): void {
  document.querySelectorAll<HTMLElement>('[data-aff-filled],[data-aff-review]').forEach((el) => {
    el.style.outline = '';
    el.style.outlineOffset = '';
    el.removeAttribute('data-aff-filled');
    el.removeAttribute('data-aff-review');
  });
}
