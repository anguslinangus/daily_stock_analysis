import { describe, expect, it } from 'vitest';
import {
  SUPPORTED_CURRENCIES,
  formatCompactMoney,
  formatCurrencyPrice,
  formatEquivalent,
  formatWithEquivalent,
  fxStatusLabel,
  needsEquivalent,
} from '../currencyFormat';

describe('currencyFormat', () => {
  it('lists the six supported currencies', () => {
    expect([...SUPPORTED_CURRENCIES]).toEqual(['USD', 'CNY', 'HKD', 'TWD', 'JPY', 'KRW']);
  });

  it.each([
    [12300000000, 'USD', 'zh-TW', '$12.3B'],
    [950000, 'USD', 'en', '$950.0K'],
    [1500000000000, 'USD', 'zh', '$1.5T'],
    [123456789, 'CNY', 'zh-TW', '¥1.23 億'],
    [123456789, 'CNY', 'zh', '¥1.23 亿'],
    [123456789, 'CNY', 'en', '¥123.5M'],
    [512.3, 'USD', 'en', '$512.30'],
    [1235000000, 'CNY', 'zh-TW', '¥12.35 億'],
    [10000000, 'CNY', 'zh-TW', '¥1,000 萬'],
  ] as const)('formats %s %s in %s as %s', (amount, currency, language, text) => {
    expect(formatCompactMoney(amount, currency, language)).toBe(text);
  });

  it.each([
    [999950, 'USD', 'en', '$1.0M'],
    [999999999, 'USD', 'zh-TW', '$1.0B'],
    [999.996, 'USD', 'en', '$1.0K'],
    [999.94, 'USD', 'en', '$999.94'],
    [-1000, 'USD', 'en', '\u2212$1.0K'],
    [9999.996, 'CNY', 'zh-TW', '¥1 萬'],
    [99999999.6, 'CNY', 'zh-TW', '¥1 億'],
    [99999999.6, 'CNY', 'zh', '¥1 亿'],
    [-123456789, 'CNY', 'zh-TW', '\u2212¥1.23 億'],
  ] as const)('rolls %s %s (%s) over to %s', (amount, currency, language, text) => {
    expect(formatCompactMoney(amount, currency, language)).toBe(text);
  });

  it('renders the missing mark without a value or currency', () => {
    expect(formatCompactMoney(null, 'USD', 'en')).toBe('—');
    expect(formatCompactMoney(1, null, 'en')).toBe('—');
    expect(formatCurrencyPrice(2.5604, 'USD')).toBe('$2.56');
  });

  it('formats fresh, stale and missing equivalents', () => {
    const base = { nativeAmount: 320.4, rate: 0.1282, baseCurrency: 'USD', language: 'zh-TW' as const };
    expect(formatEquivalent({ ...base, fxStatus: 'fresh' })).toBe('≈ $41.08');
    expect(formatEquivalent({ ...base, fxStatus: 'stale' })).toBe('≈ $41.08 · 匯率過期');
    expect(formatEquivalent({ ...base, fxStatus: 'missing', rate: null })).toBe('無匯率');
    expect(formatEquivalent({ ...base, fxStatus: 'fresh', language: 'en' })).toBe('≈ $41.08');
    expect(formatEquivalent({ ...base, fxStatus: 'missing', rate: null, language: 'en' })).toBe('FX unavailable');
    expect(
      formatEquivalent({ nativeAmount: 1235000000, rate: 0.1389, fxStatus: 'fresh', baseCurrency: 'USD', language: 'zh-TW', compact: true }),
    ).toBe('≈ $171.5M');
  });

  it('wraps the equivalent in the report form', () => {
    expect(
      formatWithEquivalent('HK$320.40', { nativeAmount: 320.4, rate: 0.1282, fxStatus: 'fresh', baseCurrency: 'USD', language: 'zh' }),
    ).toBe('HK$320.40（≈ $41.08）');
    expect(
      formatWithEquivalent('HK$320.40', { nativeAmount: 320.4, rate: 0.1282, fxStatus: 'fresh', baseCurrency: 'USD', language: 'en' }),
    ).toBe('HK$320.40 (≈ $41.08)');
  });

  it('labels FX status and detects when an equivalent is needed', () => {
    expect(fxStatusLabel('fresh', 'zh')).toBe('');
    expect(fxStatusLabel('stale', 'zh')).toBe('汇率过期');
    expect(fxStatusLabel('missing', 'en')).toBe('FX unavailable');
    expect(needsEquivalent('CNY', 'USD')).toBe(true);
    expect(needsEquivalent('usd', 'USD')).toBe(false);
    expect(needsEquivalent(undefined, 'USD')).toBe(false);
  });
});
