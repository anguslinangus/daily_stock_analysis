import { describe, expect, it } from 'vitest';
import type { LiveStockSearchItem } from '../../api/stocks';
import type { StockSuggestion } from '../../types/stockIndex';
import {
  LIVE_SEARCH_LOCAL_THRESHOLD,
  liveItemToSuggestion,
  mergeLiveSuggestions,
  shouldSearchLive,
} from '../liveStockSearch';

const local = (code: string): StockSuggestion => ({
  canonicalCode: code,
  displayCode: code.replace(/\.HK$/, ''),
  nameZh: code,
  market: code.endsWith('.HK') ? 'HK' : 'US',
  matchType: 'prefix',
  matchField: 'code',
  score: 80,
});

const live = (code: string, market: LiveStockSearchItem['market'] = 'US'): StockSuggestion =>
  liveItemToSuggestion({ canonicalCode: code, displayCode: code, name: `${code} Corp`, market, assetType: 'stock', exchange: 'NMS' });

describe('liveItemToSuggestion', () => {
  it('maps a live row to a suggestion tagged as live', () => {
    expect(liveItemToSuggestion({
      canonicalCode: '2330.TW', displayCode: '2330.TW', name: 'TSMC', market: 'TW', assetType: 'stock', exchange: 'TAI',
    })).toEqual({
      canonicalCode: '2330.TW',
      displayCode: '2330.TW',
      nameZh: 'TSMC',
      market: 'TW',
      matchType: 'fuzzy',
      matchField: 'name',
      score: 0,
      source: 'live',
    });
  });
});

describe('mergeLiveSuggestions', () => {
  it('keeps local results first and appends only new live codes', () => {
    const merged = mergeLiveSuggestions(
      [local('SPCX'), local('00700.HK')],
      [live('spcx'), live('00700.HK', 'HK'), live('LOFF'), live('LOFF')],
      10,
    );
    expect(merged.map((s) => s.canonicalCode)).toEqual(['SPCX', '00700.HK', 'LOFF']);
    expect(merged[0].source).toBeUndefined();
    expect(merged[2].source).toBe('live');
  });

  it('caps the merged list at the limit', () => {
    const merged = mergeLiveSuggestions([local('A')], [live('B'), live('C'), live('D')], 3);
    expect(merged.map((s) => s.canonicalCode)).toEqual(['A', 'B', 'C']);
  });
});

describe('shouldSearchLive', () => {
  it('runs only for queries of two or more characters with few local matches', () => {
    expect(shouldSearchLive('s', 0)).toBe(false);
    expect(shouldSearchLive('  s ', 0)).toBe(false);
    expect(shouldSearchLive('sp', 0)).toBe(true);
    expect(shouldSearchLive('spacex', LIVE_SEARCH_LOCAL_THRESHOLD - 1)).toBe(true);
    expect(shouldSearchLive('spacex', LIVE_SEARCH_LOCAL_THRESHOLD)).toBe(false);
  });
});
