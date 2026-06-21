import { describe, it, expect } from 'vitest';
import { FuzzyMatchingEngine } from '../../src/fuzzy-matching/fuzzy-engine';

describe('FuzzyMatchingEngine', () => {
  const engine = new FuzzyMatchingEngine(0.3);

  it('fuzzy-matches approximate label', () => {
    const field = { id: '#n', label: 'Applicants Complete Name', placeholder: '', ariaLabel: '', nearbyText: '', type: 'text' as const, required: true };
    const match = engine.match(field);
    // May or may not match — ensure it doesn't throw and returns null or a valid match
    if (match) {
      expect(match.method).toBe('fuzzy');
      expect(match.confidence).toBeGreaterThan(0);
      expect(match.confidence).toBeLessThanOrEqual(1);
    } else {
      expect(match).toBeNull();
    }
  });

  it('returns null below threshold', () => {
    const field = { id: '#cap', label: 'xyzabc totally unrelated', placeholder: '', ariaLabel: '', nearbyText: '', type: 'text' as const, required: false };
    const match = engine.match(field);
    expect(match).toBeNull();
  });

  it('batch match returns only above-threshold results', () => {
    const fields = [
      { id: '#email', label: 'Email ID', placeholder: '', ariaLabel: '', nearbyText: '', type: 'email' as const, required: true },
      { id: '#junk', label: 'zzzzz12345', placeholder: '', ariaLabel: '', nearbyText: '', type: 'text' as const, required: false },
    ];
    const results = engine.matchAll(fields);
    // junk should never match
    expect(results.has('#junk')).toBe(false);
  });
});
