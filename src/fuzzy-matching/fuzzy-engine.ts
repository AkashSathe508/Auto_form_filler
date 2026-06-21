// ============================================================
//  AutoFormFiller — Fuzzy Matching Engine (Fuse.js)
//
//  Only runs on fields NOT resolved by the Rule Engine.
//  Anything below the confidence threshold is NEVER auto-filled
//  — it goes to the user review queue instead.
// ============================================================

import Fuse from 'fuse.js';
import type { FormField, FuzzyMatch } from '../shared/types';
import { normaliseText, ruleEngine } from '../rule-engine/rule-engine';

// ── Index Entry ───────────────────────────────────────────────

interface IndexEntry {
  profileKey: string;
  /** All known synonyms joined for indexed search */
  text: string;
}

// ── Fuzzy Engine ──────────────────────────────────────────────

export class FuzzyMatchingEngine {
  private fuse: Fuse<IndexEntry>;
  private threshold: number;

  constructor(threshold = 0.3) {
    this.threshold = threshold;

    // Build the Fuse index from the rule engine's synonym dictionary
    const entries: IndexEntry[] = ruleEngine.getProfileKeys().map((key) => ({
      profileKey: key,
      text: ruleEngine.getSynonymsForKey(key).map(normaliseText).join(' | '),
    }));

    this.fuse = new Fuse(entries, {
      keys: ['text'],
      threshold,
      includeScore: true,
      ignoreLocation: true,
      minMatchCharLength: 3,
      shouldSort: true,
    });
  }

  /**
   * Attempts fuzzy matching for a single field.
   * Returns FuzzyMatch or null if no result meets the threshold.
   * Confidence is the inverse of Fuse's score (score 0 = perfect).
   */
  match(field: FormField): FuzzyMatch | null {
    const candidates = [
      field.label,
      field.ariaLabel,
      field.placeholder,
      field.nearbyText,
    ]
      .map(normaliseText)
      .filter(Boolean);

    let bestMatch: FuzzyMatch | null = null;

    for (const candidate of candidates) {
      const results = this.fuse.search(candidate);
      if (!results.length) continue;

      const top = results[0];
      if (top.score === undefined) continue;

      // Fuse score: 0 = perfect, 1 = no match. Invert for our confidence scale.
      const confidence = 1 - top.score;
      if (confidence < 1 - this.threshold) continue;

      if (!bestMatch || confidence > bestMatch.confidence) {
        bestMatch = {
          fieldId:    field.id,
          profileKey: top.item.profileKey,
          confidence,
          method: 'fuzzy',
        };
      }
    }

    return bestMatch;
  }

  /**
   * Batch fuzzy match for fields not resolved by rule engine.
   */
  matchAll(fields: FormField[]): Map<string, FuzzyMatch> {
    const results = new Map<string, FuzzyMatch>();
    for (const field of fields) {
      const match = this.match(field);
      if (match) results.set(field.id, match);
    }
    return results;
  }

  /** Update the threshold at runtime (e.g., from settings). */
  setThreshold(threshold: number): void {
    this.threshold = threshold;
    this.fuse = new Fuse(this.fuse.getIndex().docs as IndexEntry[], {
      ...this.fuse.options,
      threshold,
    });
  }
}

export const fuzzyEngine = new FuzzyMatchingEngine();
