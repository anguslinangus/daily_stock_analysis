import { describe, expect, test } from 'vitest';
import {
  isMainlandAShareCode,
  isObviouslyInvalidStockQuery,
  looksLikeStockCode,
  validateStockCode,
} from '../validation';

describe('stock code validation', () => {
  test.each([
    ['7203.T', '7203.T'],
    ['6758.t', '6758.T'],
    ['005930.KS', '005930.KS'],
    ['247540.kq', '247540.KQ'],
  ])('accepts JP/KR Yahoo suffix code %s', (input, normalized) => {
    expect(looksLikeStockCode(input)).toBe(true);
    expect(validateStockCode(input)).toEqual({
      valid: true,
      normalized,
    });
    expect(isObviouslyInvalidStockQuery(input)).toBe(false);
  });

  test.each(['7203', '005930.K', '035720.KRX'])(
    'does not treat ambiguous JP/KR-like query %s as a valid suffix code',
    (input) => {
      const result = validateStockCode(input);
      expect(result.valid).toBe(false);
    }
  );

  test.each([
    ['2330.TW', '2330.TW'],
    ['6488.two', '6488.TWO'],
  ])('accepts Taiwan Yahoo suffix code %s', (input, normalized) => {
    expect(looksLikeStockCode(input)).toBe(true);
    expect(validateStockCode(input)).toEqual({
      valid: true,
      normalized,
    });
  });

  // Mainland A-share forms (bare 6 digits, SH/SZ/BJ prefixes, .SH/.SZ/.SS/.BJ
  // suffixes, CSI and SH/SZ index codes) are rejected with the explicit
  // "no longer supported" message, mirroring the backend gate.
  test.each([
    '600519',
    'SH600519',
    'sh.600519',
    '600519.SH',
    '600519.SS',
    '000001.SZ',
    '830799.BJ',
    '920001',
    'sh000016',
    'sh000300',
    'sz399001',
    'csi930955',
    '930955.CSI',
    'CSI930955',
    '930956.CSI',
  ])('rejects mainland A-share form %s with the unsupported-market message', (input) => {
    expect(isMainlandAShareCode(input)).toBe(true);
    expect(looksLikeStockCode(input)).toBe(false);
    const zh = validateStockCode(input);
    expect(zh.valid).toBe(false);
    expect(zh.message).toContain('已不再支持陆股');
    expect(zh.message).toContain(input);
    expect(zh.message).toContain('.TW');
    const en = validateStockCode(input, 'en');
    expect(en.valid).toBe(false);
    expect(en.message).toContain('no longer supported');
  });

  test.each(['AAPL', 'HK00700', '00700.HK', '7203.T', '005930.KS', '2330.TW'])(
    'does not flag non-mainland code %s as A-share',
    (input) => {
      expect(isMainlandAShareCode(input)).toBe(false);
    },
  );
});
