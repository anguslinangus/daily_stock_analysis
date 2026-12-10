import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockGet } = vi.hoisted(() => ({ mockGet: vi.fn() }));
vi.mock('../index', () => ({ default: { get: mockGet, post: vi.fn() } }));

import { stocksApi } from '../stocks';

describe('stocksApi.getHistory', () => {
  beforeEach(() => mockGet.mockReset());

  it('maps rows to KLineBar, drops unusable rows and clamps high/low around the body', async () => {
    mockGet.mockResolvedValue({
      data: {
        data: [
          { date: '2026-11-12', open: 170.2, high: 173.05, low: 168.25, close: 171.58, volume: 1246, change_percent: 0.5 },
          { date: '2026-11-13', open: 171.74, high: 170, low: 172, close: 167.99, volume: null, change_percent: null },
          { date: '2026-11-14', open: null, high: 1, low: 1, close: 1 },
        ],
      },
    });
    const bars = await stocksApi.getHistory('PLTR', 72);
    expect(mockGet).toHaveBeenCalledWith('/api/v1/stocks/PLTR/history', { params: { period: 'daily', days: 72 } });
    expect(bars).toHaveLength(2);
    expect(bars[0]).toEqual({ date: '2026-11-12', open: 170.2, high: 173.05, low: 168.25, close: 171.58, volume: 1246, changePercent: 0.5 });
    expect(bars[1].high).toBe(172);
    expect(bars[1].low).toBe(167.99);
    expect(bars[1].volume).toBeNull();
  });
});

describe('stocksApi.searchLive', () => {
  beforeEach(() => mockGet.mockReset());

  it('calls the live search endpoint with the abort signal and maps valid rows to camelCase', async () => {
    mockGet.mockResolvedValue({
      data: {
        query: 'spacex',
        source: 'yfinance',
        items: [
          { canonical_code: 'SPCX', display_code: 'SPCX', name: 'Space Exploration Technologies Corp.', market: 'US', asset_type: 'stock', exchange: 'NMS' },
          { canonical_code: '2330.TW', display_code: '2330.TW', name: '', market: 'TW', asset_type: 'etf' },
          { canonical_code: '600519.SS', display_code: '600519', name: 'Moutai', market: 'CN', asset_type: 'stock' },
          { display_code: 'X', market: 'US' },
        ],
      },
    });
    const controller = new AbortController();

    const items = await stocksApi.searchLive('spacex', { signal: controller.signal });

    expect(mockGet).toHaveBeenCalledWith('/api/v1/stocks/search', { params: { q: 'spacex', limit: 8 }, signal: controller.signal });
    expect(items).toEqual([
      { canonicalCode: 'SPCX', displayCode: 'SPCX', name: 'Space Exploration Technologies Corp.', market: 'US', assetType: 'stock', exchange: 'NMS' },
      { canonicalCode: '2330.TW', displayCode: '2330.TW', name: '2330.TW', market: 'TW', assetType: 'etf', exchange: '' },
    ]);
  });

  it('returns an empty list when the payload has no items', async () => {
    mockGet.mockResolvedValue({ data: {} });
    await expect(stocksApi.searchLive('zz')).resolves.toEqual([]);
  });
});
