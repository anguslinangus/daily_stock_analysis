import { describe, expect, it } from 'vitest';
import { formatSignedNumber, signedTone, signedToneClass } from '../signedNumber';

describe('formatSignedNumber', () => {
  it.each([
    [1234.5, 2, '+1,234.50', 'up'],
    [-88, 2, '−88.00', 'down'],
    [0, 2, '0.00', 'flat'],
    [-0, 2, '0.00', 'flat'],
    [0.004, 2, '0.00', 'flat'],
    [-0.004, 2, '0.00', 'flat'],
    [0.005, 2, '+0.01', 'up'],
    [-2.094, 2, '−2.09', 'down'],
  ] as const)('formats %s with %s decimals as %s (%s)', (value, decimals, shown, tone) => {
    expect(formatSignedNumber(value, decimals)).toBe(shown);
    expect(signedTone(value, decimals)).toBe(tone);
  });

  it('treats missing values as flat and maps tones to market tokens', () => {
    expect(signedTone(null, 2)).toBe('flat');
    expect(signedTone(Number.NaN, 2)).toBe('flat');
    expect(signedToneClass(1.2, 2)).toBe('text-market-up');
    expect(signedToneClass(-1.2, 2)).toBe('text-market-down');
    expect(signedToneClass(-0.001, 2)).toBe('text-muted-text');
  });

  it('can skip grouping', () => {
    expect(formatSignedNumber(12345.678, 2, { grouping: false })).toBe('+12345.68');
  });
});
