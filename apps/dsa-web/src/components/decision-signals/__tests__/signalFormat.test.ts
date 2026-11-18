import { describe, expect, it } from 'vitest';
import { formatConfidence, formatDateTime, formatEntryRange, formatNumber } from '../signalFormat';

describe('signalFormat', () => {
  it.each(['zh', 'zh-TW', 'en'] as const)('formats times on a 24-hour clock in %s', (language) => {
    const date = new Date(2026, 10, 16, 17, 15);
    const shown = formatDateTime(date.toISOString(), language);
    expect(shown).toContain('17:15');
    expect(shown).not.toMatch(/上午|下午|AM|PM/);
  });

  it('guards non-finite numbers', () => {
    expect(formatNumber(Number.POSITIVE_INFINITY)).toBe('-');
    expect(formatNumber(Number.NaN)).toBe('-');
    expect(formatConfidence(Number.NEGATIVE_INFINITY)).toBe('-');
    expect(formatConfidence(0.645)).toBe('64.5%');
    expect(formatEntryRange({ entryLow: 165.2, entryHigh: 168 } as never, '–')).toBe('165.2–168');
  });
});
