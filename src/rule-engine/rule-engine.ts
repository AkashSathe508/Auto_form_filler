// ============================================================
//  AutoFormFiller — Rule Engine
//
//  Provides confidence=1.0 exact matches from the synonym
//  dictionary. Returns null for unmapped fields so fuzzy
//  matching gets a chance.
//
//  The synonym dictionary is versioned JSON — add new form
//  types WITHOUT a code release.
// ============================================================

import type { FormField, RuleMatch } from '../shared/types';
import SYNONYM_DICT from './synonyms.json';

// ── Types ─────────────────────────────────────────────────────

interface SynonymRule {
  profileKey: string;
  synonyms: string[];
}

interface SynonymFile {
  _version: string;
  rules: SynonymRule[];
}

// ── Text Normalisation ────────────────────────────────────────

const ABBREV_EXPANSIONS: Record<string, string> = {
  dob:    'date of birth',
  'd.o.b': 'date of birth',
  mob:    'mobile',
  'ph.':  'phone',
  addr:   'address',
  dist:   'district',
  st:     'state',
  gen:    'general',
  sc:     'scheduled caste',
  st_category: 'scheduled tribe',
  pwd:    'person with disability',
  ews:    'economically weaker section',
  obc:    'other backward class',
  '%':    'percentage',
};

/**
 * Normalises label text for comparison:
 * lowercase → strip punctuation → expand abbreviations.
 */
export function normaliseText(text: string): string {
  let t = text.toLowerCase().trim();
  // Strip punctuation except spaces and hyphens
  t = t.replace(/[^a-z0-9\s-]/g, ' ');
  // Collapse multiple spaces
  t = t.replace(/\s+/g, ' ').trim();
  // Expand abbreviations
  for (const [abbrev, full] of Object.entries(ABBREV_EXPANSIONS)) {
    const re = new RegExp(`\\b${abbrev}\\b`, 'g');
    t = t.replace(re, full);
  }
  return t;
}

// ── Candidate Text ────────────────────────────────────────────

/**
 * Builds a ranked list of text candidates from a FormField.
 * Earlier candidates are preferred (label > ariaLabel > placeholder > nearbyText).
 */
function getCandidates(field: FormField): string[] {
  return [
    field.label,
    field.ariaLabel,
    field.placeholder,
    field.nearbyText,
  ]
    .map(normaliseText)
    .filter(Boolean);
}

// ── Rule Engine ───────────────────────────────────────────────

export class RuleEngine {
  private readonly rules: SynonymRule[];
  /** normalised synonym → profileKey lookup map */
  private readonly lookup: Map<string, string>;

  constructor(customDict?: SynonymRule[]) {
    const dict = SYNONYM_DICT as unknown as SynonymFile[];
    this.rules = customDict ?? dict[0]?.rules ?? [];
    this.lookup = new Map();

    for (const rule of this.rules) {
      for (const synonym of rule.synonyms) {
        this.lookup.set(normaliseText(synonym), rule.profileKey);
      }
    }
  }

  /**
   * Attempts an exact rule match for a field.
   * Returns a RuleMatch (confidence=1.0) or null.
   */
  match(field: FormField): RuleMatch | null {
    const candidates = getCandidates(field);

    for (const candidate of candidates) {
      // Direct lookup
      const direct = this.lookup.get(candidate);
      if (direct) {
        return { fieldId: field.id, profileKey: direct, confidence: 1.0, method: 'rule' };
      }

      // Word boundary match: check if synonym exists as a full word in candidate
      for (const [synonym, profileKey] of this.lookup) {
        const escaped = synonym.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
        const regex = new RegExp(`\\b${escaped}\\b`, 'i');
        if (regex.test(candidate)) {
          return { fieldId: field.id, profileKey, confidence: 1.0, method: 'rule' };
        }
      }
    }

    return null;
  }

  /**
   * Batch match all fields.
   * Returns only matched ones; unmatched go to fuzzy engine.
   */
  matchAll(fields: FormField[]): Map<string, RuleMatch> {
    const results = new Map<string, RuleMatch>();
    for (const field of fields) {
      const match = this.match(field);
      if (match) results.set(field.id, match);
    }
    return results;
  }

  /**
   * Returns a flat list of all known profile keys.
   * Useful for the fuzzy engine to build its index.
   */
  getProfileKeys(): string[] {
    return [...new Set(this.rules.map((r) => r.profileKey))];
  }

  /**
   * Returns all synonyms for a given profileKey.
   */
  getSynonymsForKey(profileKey: string): string[] {
    return this.rules
      .filter((r) => r.profileKey === profileKey)
      .flatMap((r) => r.synonyms);
  }
}

export const ruleEngine = new RuleEngine();
