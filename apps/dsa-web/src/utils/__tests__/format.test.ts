import { describe, expect, it } from 'vitest';
import { formatReportType } from '../format';

describe('formatReportType', () => {
  it.each([
    ['simple', 'Simple'],
    ['detailed', 'Standard'],
    ['full', 'Full'],
    ['brief', 'Brief'],
    ['market_review', 'Market'],
  ])('labels %s in English', (value, expected) => {
    expect(formatReportType(value, 'en')).toBe(expected);
    expect(formatReportType(value, 'en')).not.toMatch(/[㐀-鿿]/);
  });

  it('keeps the Simplified Chinese labels by default', () => {
    expect(formatReportType('detailed')).toBe('标准');
    expect(formatReportType('brief', 'zh')).toBe('简版');
  });

  it('uses Traditional Chinese labels in zh-TW', () => {
    expect(formatReportType('detailed', 'zh-TW')).toBe('標準');
  });

  it('falls back to the raw value or a dash', () => {
    expect(formatReportType('custom', 'en')).toBe('custom');
    expect(formatReportType(undefined, 'en')).toBe('—');
  });
});
