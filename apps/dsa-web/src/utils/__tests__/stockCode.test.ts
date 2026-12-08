import { describe, expect, it } from 'vitest';
import {
  areAssetAwareCodesEquivalent,
  areStockCodesEquivalent,
  findMatchingStockCode,
  includesStockCode,
  normalizeStockCode,
  toAssetAwareCodeKey,
} from '../stockCode';

describe('normalizeStockCode', () => {
  it('keeps bare six-digit codes as-is (rejected upstream by validation)', () => {
    expect(normalizeStockCode('600519')).toBe('600519');
    expect(normalizeStockCode('000001')).toBe('000001');
    expect(normalizeStockCode('920748')).toBe('920748');
  });

  it('no longer strips mainland SH/SZ/BJ prefixes', () => {
    expect(normalizeStockCode('SH600519')).toBe('SH600519');
    expect(normalizeStockCode('SZ000001')).toBe('SZ000001');
    expect(normalizeStockCode('BJ920748')).toBe('BJ920748');
  });

  it('no longer strips dotted SH/SZ/BJ prefixes', () => {
    expect(normalizeStockCode('SH.600519')).toBe('SH.600519');
    expect(normalizeStockCode('SZ.000001')).toBe('SZ.000001');
    expect(normalizeStockCode('BJ.920748')).toBe('BJ.920748');
  });

  it('no longer strips .SH/.SZ/.SS/.BJ suffixes', () => {
    expect(normalizeStockCode('600519.SH')).toBe('600519.SH');
    expect(normalizeStockCode('600519.SS')).toBe('600519.SS');
    expect(normalizeStockCode('000001.SZ')).toBe('000001.SZ');
    expect(normalizeStockCode('920748.BJ')).toBe('920748.BJ');
  });

  it('normalizes HK prefix to 5-digit form', () => {
    expect(normalizeStockCode('HK00700')).toBe('HK00700');
    expect(normalizeStockCode('HK1810')).toBe('HK01810');
    expect(normalizeStockCode('HK700')).toBe('HK00700');
    expect(normalizeStockCode('hk00700')).toBe('HK00700');
    expect(normalizeStockCode('hk1810')).toBe('HK01810');
  });

  it('normalizes pure 5-digit HK codes to canonical prefix form', () => {
    expect(normalizeStockCode('00700')).toBe('HK00700');
    expect(normalizeStockCode('01810')).toBe('HK01810');
  });

  it('normalizes HK suffix to canonical prefix form', () => {
    expect(normalizeStockCode('00700.HK')).toBe('HK00700');
    expect(normalizeStockCode('1810.HK')).toBe('HK01810');
    expect(normalizeStockCode('700.HK')).toBe('HK00700');
  });

  it('keeps US tickers as-is', () => {
    expect(normalizeStockCode('AAPL')).toBe('AAPL');
    expect(normalizeStockCode('TSLA')).toBe('TSLA');
    expect(normalizeStockCode('GOOGL')).toBe('GOOGL');
    expect(normalizeStockCode('BRK.B')).toBe('BRK.B');
  });

  it('keeps JP/KR Yahoo suffix codes in canonical uppercase suffix form', () => {
    expect(normalizeStockCode('7203.T')).toBe('7203.T');
    expect(normalizeStockCode('6758.t')).toBe('6758.T');
    expect(normalizeStockCode('005930.KS')).toBe('005930.KS');
    expect(normalizeStockCode('247540.kq')).toBe('247540.KQ');
    expect(normalizeStockCode('005930')).toBe('005930');
  });

  it('keeps TW Yahoo suffix codes (.TW / .TWO) in canonical uppercase suffix form', () => {
    expect(normalizeStockCode('2330.tw')).toBe('2330.TW');
    expect(normalizeStockCode('0050.TW')).toBe('0050.TW');
    expect(normalizeStockCode('006208.tw')).toBe('006208.TW');
    expect(normalizeStockCode('6505.two')).toBe('6505.TWO');
    expect(normalizeStockCode('2330')).toBe('2330');
  });

  it('keeps lowercase mainland prefixes untouched', () => {
    expect(normalizeStockCode('sh600519')).toBe('sh600519');
    expect(normalizeStockCode('sz000001')).toBe('sz000001');
  });

  it('no longer folds mainland A-share variants into one code', () => {
    const codes = ['600519', 'SH600519', '600519.SH', 'SH.600519'];
    const normalized = codes.map(normalizeStockCode);
    expect(new Set(normalized).size).toBe(4);
    expect(areStockCodesEquivalent('600519', '600519.SH')).toBe(false);
  });

  it('handles HK variants as equivalent', () => {
    const codes = ['00700', 'HK00700', '00700.HK', 'hk00700'];
    const normalized = codes.map(normalizeStockCode);
    expect(new Set(normalized).size).toBe(1);
    expect(normalized[0]).toBe('HK00700');
  });

  it('compares stock-code variants with both sides normalized', () => {
    expect(areStockCodesEquivalent('00700', 'HK00700')).toBe(true);
    expect(areStockCodesEquivalent('01810', '1810.HK')).toBe(true);
    expect(areStockCodesEquivalent('aapl', 'AAPL')).toBe(true);
    expect(areStockCodesEquivalent('7203.t', '7203.T')).toBe(true);
    expect(areStockCodesEquivalent('005930.ks', '005930.KS')).toBe(true);
    expect(areStockCodesEquivalent('005930', '005930.KS')).toBe(false);
    expect(areStockCodesEquivalent('00700', 'HK01810')).toBe(false);
    expect(areStockCodesEquivalent('', 'HK00700')).toBe(false);
  });

  it('finds raw watchlist entries that match normalized current codes', () => {
    const codes = ['600519', '00700', 'aapl'];

    expect(includesStockCode(codes, '600519.SH')).toBe(false);
    expect(includesStockCode(codes, '600519')).toBe(true);
    expect(includesStockCode(codes, 'HK00700')).toBe(true);
    expect(includesStockCode(codes, '00700.HK')).toBe(true);
    expect(includesStockCode(codes, 'AAPL')).toBe(true);
    expect(includesStockCode(codes, 'HK01810')).toBe(false);
    expect(findMatchingStockCode(codes, 'HK00700')).toBe('00700');
    expect(findMatchingStockCode(codes, 'AAPL')).toBe('aapl');
  });
});

describe('asset-aware identity keys (PR #2312)', () => {
  it('buckets stored index-tagged codes by lowercase code without stock folding', () => {
    expect(toAssetAwareCodeKey('sh000016', 'index')).toBe('sh000016');
    expect(toAssetAwareCodeKey('000016', 'stock')).toBe('000016');
    expect(toAssetAwareCodeKey('sh000016', 'index')).not.toBe(toAssetAwareCodeKey('000016', 'stock'));
  });

  it('case-folds stored index-tagged codes only and never regex-derives another form', () => {
    // Stored legacy reports tagged assetType=index keep their stored code. The
    // frontend only case-folds; it must not fabricate another form from
    // prefixes/suffixes.
    expect(toAssetAwareCodeKey('SH000016', 'index')).toBe('sh000016');
    expect(toAssetAwareCodeKey('CSI930955', 'index')).toBe('csi930955');
    expect(toAssetAwareCodeKey('000016.SH', 'index')).toBe('000016.sh');
    expect(toAssetAwareCodeKey('000016.SH', 'index')).not.toBe('sh000016');
    expect(toAssetAwareCodeKey('930955.CSI', 'index')).toBe('930955.csi');
    expect(toAssetAwareCodeKey('930955.CSI', 'index')).not.toBe('csi930955');
    expect(toAssetAwareCodeKey('sz399300', 'index')).toBe('sz399300');
    expect(toAssetAwareCodeKey('sz399300', 'index')).not.toBe('sh000300');
    expect(toAssetAwareCodeKey('000300.CSI', 'index')).toBe('000300.csi');
    expect(toAssetAwareCodeKey('000300.CSI', 'index')).not.toBe('csi000300');
    expect(toAssetAwareCodeKey('000300.CSI', 'index')).not.toBe('sh000300');
  });

  it('keeps legacy stock normalization for stock/unknown codes', () => {
    expect(toAssetAwareCodeKey('SH600519', 'stock')).toBe('SH600519');
    expect(toAssetAwareCodeKey('600519.SH', undefined)).toBe('600519.SH');
    expect(toAssetAwareCodeKey('00700.HK', undefined)).toBe('HK00700');
    expect(toAssetAwareCodeKey('sh600519', undefined)).toBe('SH600519');
  });

  it('never folds an index with the same-code stock in equivalence', () => {
    expect(areAssetAwareCodesEquivalent('sh000016', 'index', 'sh000016', 'index')).toBe(true);
    expect(areAssetAwareCodesEquivalent('SH000016', 'index', 'sh000016', 'index')).toBe(true);
    // Alias-form index codes are not canonicalized by the frontend, so an alias
    // form never self-equates to another form and never folds with the bare
    // stock either.
    expect(areAssetAwareCodesEquivalent('000016.SH', 'index', 'sh000016', 'index')).toBe(false);
    expect(areAssetAwareCodesEquivalent('000016.SH', 'index', '000016', 'stock')).toBe(false);
    expect(areAssetAwareCodesEquivalent('sh000016', 'index', '000016', 'stock')).toBe(false);
    // Mainland prefixes are no longer stripped, so SH600519 no longer folds with 600519.
    expect(areAssetAwareCodesEquivalent('SH600519', 'stock', '600519', 'stock')).toBe(false);
    expect(areAssetAwareCodesEquivalent('', 'index', 'sh000016', 'index')).toBe(false);
  });

  it('folds case independently of the host locale (Turkish dotless-i safe)', () => {
    // Simulate the Turkish locale where `toLocaleLowerCase()` maps `I` to
    // dotless `ı` — `CSI930955` would become `csı930955` and never match its
    // stored bucket. The asset-aware helpers must use locale-independent
    // `toLowerCase()` (plain ASCII namespace), so they keep working even when
    // `toLocaleLowerCase` is poisoned.
    const original = String.prototype.toLocaleLowerCase;
    String.prototype.toLocaleLowerCase = function (this: string) {
      return this.replace(/I/g, 'ı').replace(/İ/g, 'i');
    };
    try {
      expect(toAssetAwareCodeKey('CSI930955', 'index')).toBe('csi930955');
      expect(toAssetAwareCodeKey('SH000016', 'index')).toBe('sh000016');
    } finally {
      String.prototype.toLocaleLowerCase = original;
    }
  });
});
