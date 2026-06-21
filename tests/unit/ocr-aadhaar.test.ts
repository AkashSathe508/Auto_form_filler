import { describe, it, expect, vi, beforeEach } from 'vitest';
import { maskAadhaarNumbers, extractAadhaarLast4 } from '../../src/ocr/ocr-engine';

describe('maskAadhaarNumbers', () => {
  it('masks 12-digit Aadhaar number', () => {
    const text = 'Aadhaar No: 1234 5678 9012';
    const result = maskAadhaarNumbers(text);
    expect(result).toContain('XXXX-XXXX-9012');
    expect(result).not.toContain('1234 5678 9012');
  });

  it('masks without spaces', () => {
    const text = 'Aadhaar: 123456789012';
    const result = maskAadhaarNumbers(text);
    expect(result).toContain('XXXX-XXXX-9012');
  });

  it('does not modify non-Aadhaar text', () => {
    const text = 'Name: John Doe\nDOB: 01/01/2000';
    expect(maskAadhaarNumbers(text)).toBe(text);
  });
});

describe('extractAadhaarLast4', () => {
  it('extracts last 4 digits', () => {
    const text = 'Aadhaar: 1234 5678 9012';
    expect(extractAadhaarLast4(text)).toBe('9012');
  });

  it('returns null when no Aadhaar found', () => {
    expect(extractAadhaarLast4('No aadhaar here')).toBeNull();
  });
});
