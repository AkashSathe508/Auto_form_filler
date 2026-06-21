// ============================================================
//  AutoFormFiller — Form Scanner (Content Script Module)
//
//  Scans the live DOM to extract FormField descriptors.
//  Framework detection uses heuristics (attributes, DOM structure).
//  Never reads sensitive field values — only labels/metadata.
// ============================================================

import type { FormField, FieldType, FrameworkHint } from '../shared/types';

// ── Constants ─────────────────────────────────────────────────

const INPUT_SELECTOR = [
  'input:not([type="hidden"]):not([type="submit"]):not([type="reset"]):not([type="button"]):not([type="image"])',
  'select',
  'textarea',
].join(', ');

const NEARBY_TEXT_RADIUS_PX = 120;

// ── Framework Detection ───────────────────────────────────────

function detectFramework(el: Element): FrameworkHint {
  // React: _reactFiber* or data-reactroot
  if ('_reactFiber' in el || el.closest('[data-reactroot]')) return 'react';
  // Angular: ng-version attribute on <html> or __ngContext on element
  if (document.documentElement.hasAttribute('ng-version') || '__ngContext' in el) return 'angular';
  // Vue: __vue_app__ or __vue__ on element
  if ('__vue_app__' in el || '__vue__' in el) return 'vue';
  return 'vanilla';
}

// ── Label Resolution ──────────────────────────────────────────

function getLabelText(el: HTMLElement): string {
  // 1. <label for="id">
  if (el.id) {
    const label = document.querySelector<HTMLLabelElement>(`label[for="${CSS.escape(el.id)}"]`);
    if (label) return label.innerText.trim();
  }
  // 2. Wrapping <label>
  const parentLabel = el.closest('label');
  if (parentLabel) return parentLabel.innerText.replace(el.tagName === 'INPUT' ? (el as HTMLInputElement).value : '', '').trim();

  // 3. aria-labelledby
  const labelledBy = el.getAttribute('aria-labelledby');
  if (labelledBy) {
    const ids = labelledBy.split(/\s+/);
    const text = ids
      .map((id) => document.getElementById(id)?.innerText ?? '')
      .join(' ')
      .trim();
    if (text) return text;
  }

  // 4. Adjacent element heuristic: look for text before the input
  const parent = el.parentElement;
  if (parent) {
    const siblings = Array.from(parent.children);
    const idx = siblings.indexOf(el);
    for (let i = idx - 1; i >= 0; i--) {
      const text = (siblings[i] as HTMLElement).innerText?.trim();
      if (text) return text;
    }
  }

  return '';
}

// ── Nearby Text ───────────────────────────────────────────────

function getNearbyText(el: HTMLElement): string {
  const rect = el.getBoundingClientRect();
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    null,
  );

  const texts: string[] = [];
  let node: Node | null;

  while ((node = walker.nextNode())) {
    const text = node.textContent?.trim();
    if (!text) continue;
    const range = document.createRange();
    range.selectNode(node);
    const r = range.getBoundingClientRect();
    const dx = Math.abs((r.left + r.right) / 2 - (rect.left + rect.right) / 2);
    const dy = Math.abs((r.top + r.bottom) / 2 - (rect.top + rect.bottom) / 2);
    if (dx < NEARBY_TEXT_RADIUS_PX && dy < NEARBY_TEXT_RADIUS_PX) {
      texts.push(text);
    }
  }

  return [...new Set(texts)].join(' ').slice(0, 200);
}

// ── Stable Selector ───────────────────────────────────────────

/**
 * Generates a stable CSS selector path for an element.
 * Prefers id > name > data-* attributes > structural path.
 */
function getStableSelector(el: HTMLElement): string {
  if (el.id) return `#${CSS.escape(el.id)}`;

  const name = el.getAttribute('name');
  if (name) return `[name="${CSS.escape(name)}"]`;

  // Build structural path
  const parts: string[] = [];
  let current: HTMLElement | null = el;
  while (current && current !== document.body) {
    const tag = current.tagName.toLowerCase();
    const parent = current.parentElement;
    if (!parent) break;
    const index = Array.from(parent.children)
      .filter((c) => c.tagName === current!.tagName)
      .indexOf(current);
    parts.unshift(index > 0 ? `${tag}:nth-of-type(${index + 1})` : tag);
    current = parent as HTMLElement;
  }
  return parts.join(' > ');
}

// ── Field Type ────────────────────────────────────────────────

function getFieldType(el: HTMLElement): FieldType {
  const tag = el.tagName.toLowerCase();
  if (tag === 'select') return 'select';
  if (tag === 'textarea') return 'textarea';
  const type = (el as HTMLInputElement).type?.toLowerCase();
  const validTypes: FieldType[] = ['text', 'email', 'tel', 'number', 'date', 'checkbox', 'radio', 'file'];
  return (validTypes.includes(type as FieldType) ? type : 'text') as FieldType;
}

// ── Select Options ────────────────────────────────────────────

function getSelectOptions(el: HTMLElement): string[] {
  if (el.tagName.toLowerCase() !== 'select') return [];
  return Array.from((el as HTMLSelectElement).options)
    .map((o) => o.text.trim())
    .filter(Boolean);
}

// ── Main Scanner ──────────────────────────────────────────────

/**
 * Scans the current page and returns all interactive form fields.
 * Excludes hidden, disabled, and read-only fields.
 * Excludes submit/reset/button elements.
 */
export function scanForm(): FormField[] {
  const elements = Array.from(
    document.querySelectorAll<HTMLElement>(INPUT_SELECTOR),
  );

  const fields: FormField[] = [];

  for (const el of elements) {
    // Skip hidden / disabled / read-only
    if (
      (el as HTMLInputElement).disabled ||
      (el as HTMLInputElement).readOnly ||
      el.getAttribute('aria-hidden') === 'true' ||
      getComputedStyle(el).display === 'none' ||
      getComputedStyle(el).visibility === 'hidden'
    ) continue;

    const field: FormField = {
      id:          getStableSelector(el),
      label:       getLabelText(el),
      placeholder: el.getAttribute('placeholder') ?? '',
      ariaLabel:   el.getAttribute('aria-label') ?? '',
      nearbyText:  getNearbyText(el),
      type:        getFieldType(el),
      required:    (el as HTMLInputElement).required ?? el.getAttribute('aria-required') === 'true',
      frameworkHint: detectFramework(el),
      options:     getSelectOptions(el),
    };

    fields.push(field);
  }

  return fields;
}

/**
 * Returns a FormField for a specific element identified by selector.
 * Used for retry/manual-review flows.
 */
export function scanSingleField(selector: string): FormField | null {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return null;

  return {
    id:          selector,
    label:       getLabelText(el),
    placeholder: el.getAttribute('placeholder') ?? '',
    ariaLabel:   el.getAttribute('aria-label') ?? '',
    nearbyText:  getNearbyText(el),
    type:        getFieldType(el),
    required:    (el as HTMLInputElement).required,
    frameworkHint: detectFramework(el),
    options:     getSelectOptions(el),
  };
}
