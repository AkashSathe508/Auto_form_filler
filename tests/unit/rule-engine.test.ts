import { describe, it, expect, beforeEach } from 'vitest';
import { RuleEngine, normaliseText } from '../../src/rule-engine/rule-engine';

describe('normaliseText', () => {
  it('lowercases and trims', () => {
    expect(normaliseText('  FULL NAME  ')).toBe('full name');
  });

  it('strips punctuation', () => {
    expect(normaliseText('Date of Birth:')).toBe('date of birth');
  });

  it('expands DOB abbreviation', () => {
    expect(normaliseText('DOB')).toBe('date of birth');
  });

  it('expands mob abbreviation', () => {
    expect(normaliseText('Mob No')).toBe('mobile no');
  });
});

describe('RuleEngine', () => {
  let engine: RuleEngine;

  beforeEach(() => {
    engine = new RuleEngine();
  });

  it('matches exact synonym', () => {
    const field = { id: '#name', label: 'Full Name', placeholder: '', ariaLabel: '', nearbyText: '', type: 'text' as const, required: true };
    const match = engine.match(field);
    expect(match).not.toBeNull();
    expect(match?.profileKey).toBe('personal.fullName');
    expect(match?.confidence).toBe(1.0);
    expect(match?.method).toBe('rule');
  });

  it('matches via ariaLabel', () => {
    const field = { id: '#f', label: '', placeholder: '', ariaLabel: 'Applicant Name', nearbyText: '', type: 'text' as const, required: false };
    const match = engine.match(field);
    expect(match).not.toBeNull();
    expect(match?.profileKey).toBe('personal.fullName');
  });

  it('matches DOB field', () => {
    const field = { id: '#dob', label: 'Date of Birth', placeholder: 'DD/MM/YYYY', ariaLabel: '', nearbyText: '', type: 'date' as const, required: true };
    const match = engine.match(field);
    expect(match).not.toBeNull();
    expect(match?.profileKey).toBe('personal.dob');
  });

  it('matches mobile number synonym', () => {
    const field = { id: '#mob', label: 'Mobile Number', placeholder: '', ariaLabel: '', nearbyText: '', type: 'tel' as const, required: true };
    const match = engine.match(field);
    expect(match).not.toBeNull();
    expect(match?.profileKey).toBe('contact.phone');
  });

  it('matches email field', () => {
    const field = { id: '#email', label: 'Email Address', placeholder: '', ariaLabel: '', nearbyText: '', type: 'email' as const, required: true };
    const match = engine.match(field);
    expect(match).not.toBeNull();
    expect(match?.profileKey).toBe('contact.email');
  });

  it('returns null for unknown field', () => {
    const field = { id: '#xyz', label: 'CAPTCHA Code', placeholder: '', ariaLabel: '', nearbyText: '', type: 'text' as const, required: false };
    const match = engine.match(field);
    expect(match).toBeNull();
  });

  it('matchAll returns map for multiple fields', () => {
    const fields = [
      { id: '#n', label: 'Full Name', placeholder: '', ariaLabel: '', nearbyText: '', type: 'text' as const, required: true },
      { id: '#e', label: 'Email Address', placeholder: '', ariaLabel: '', nearbyText: '', type: 'email' as const, required: true },
      { id: '#x', label: 'Random Field', placeholder: '', ariaLabel: '', nearbyText: '', type: 'text' as const, required: false },
    ];
    const results = engine.matchAll(fields);
    expect(results.size).toBe(2);
    expect(results.has('#n')).toBe(true);
    expect(results.has('#e')).toBe(true);
    expect(results.has('#x')).toBe(false);
  });

  it('matches 10th percentage', () => {
    const field = { id: '#p10', label: '10th Percentage', placeholder: '', ariaLabel: '', nearbyText: '', type: 'text' as const, required: true };
    const match = engine.match(field);
    expect(match?.profileKey).toBe('education.10th.percentage');
  });
});
