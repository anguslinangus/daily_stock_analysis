import { describe, expect, it } from 'vitest';
import { parseStockListValue, serializeStockListValue } from '../stockList';

describe('stockList utils', () => {
  it('parses common copy/paste separators', () => {
    expect(parseStockListValue('NVDA，TSLA  hk00700;AAPL、7203.T\n005930.KS')).toEqual([
      'NVDA',
      'TSLA',
      'hk00700',
      'AAPL',
      '7203.T',
      '005930.KS',
    ]);
  });

  it('serializes to canonical commas', () => {
    expect(serializeStockListValue('NVDA，TSLA\nAAPL')).toBe('NVDA,TSLA,AAPL');
  });
});
