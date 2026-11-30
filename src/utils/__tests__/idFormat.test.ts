import { describe, expect, it } from 'vitest';
import { formatIdNumber, isCompleteIdNumber } from '../idFormat';

describe('idFormat', () => {
  it('auto-formats digits into 014-056-112 format', () => {
    expect(formatIdNumber('014')).toBe('014');
    expect(formatIdNumber('014056')).toBe('014-056');
    expect(formatIdNumber('014056112')).toBe('014-056-112');
    expect(formatIdNumber('014-056-112')).toBe('014-056-112');
    expect(formatIdNumber('01a4b056-112999')).toBe('014-056-112');
  });

  it('validates complete 9-digit hyphenated IDs', () => {
    expect(isCompleteIdNumber('014-056-112')).toBe(true);
    expect(isCompleteIdNumber('014-056-11')).toBe(false);
    expect(isCompleteIdNumber('')).toBe(false);
  });
});
