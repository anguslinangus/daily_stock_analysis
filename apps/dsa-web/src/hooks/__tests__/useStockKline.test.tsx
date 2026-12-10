import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { KLineBar } from '../../api/stocks';
import {
  clearStockKlineCache,
  getKlineRequestDays,
  KLINE_RANGE_BARS,
  KLINE_RANGES,
  useStockKline,
  type KLineRange,
} from '../useStockKline';

const { mockGetHistory } = vi.hoisted(() => ({ mockGetHistory: vi.fn() }));

vi.mock('../../api/stocks', () => ({
  stocksApi: { getHistory: mockGetHistory },
}));

const makeBars = (count: number): KLineBar[] => Array.from({ length: count }, (_, index) => ({
  date: `2026-01-${String((index % 28) + 1).padStart(2, '0')}`,
  open: 100 + index,
  high: 102 + index,
  low: 99 + index,
  close: 101 + index,
  volume: 1000,
  changePercent: 0.5,
}));

describe('useStockKline', () => {
  beforeEach(() => {
    clearStockKlineCache();
    mockGetHistory.mockReset();
  });

  it.each([
    ['1M', 52],
    ['2M', 72],
    ['6M', 156],
    ['1Y', 282],
    ['3Y', 786],
    ['5Y', 1290],
  ] as const)('requests %s with days=%s', async (range, days) => {
    expect(getKlineRequestDays(range)).toBe(days);
    mockGetHistory.mockResolvedValue(makeBars(10));
    const { result } = renderHook(() => useStockKline('PLTR', range));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(mockGetHistory).toHaveBeenCalledWith('PLTR', days);
  });

  it('shows the latest bars of the range with aligned moving averages', async () => {
    mockGetHistory.mockResolvedValue(makeBars(100));
    const { result } = renderHook(() => useStockKline('PLTR', '2M'));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.bars).toHaveLength(42);
    expect(result.current.bars[41].close).toBe(200);
    expect(result.current.ma5).toHaveLength(42);
    // MA20 is defined from the first displayed bar because 58 earlier closes exist.
    expect(result.current.ma20.every((value) => value !== null)).toBe(true);
    expect(result.current.ma5[41]).toBe((196 + 197 + 198 + 199 + 200) / 5);
  });

  it('leaves moving-average points null when not enough closes exist', async () => {
    mockGetHistory.mockResolvedValue(makeBars(6));
    const { result } = renderHook(() => useStockKline('PLTR', '1M'));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.ma5).toEqual([null, null, null, null, 103, 104]);
    expect(result.current.ma20.every((value) => value === null)).toBe(true);
  });

  it('does not request again for a cached code and range', async () => {
    mockGetHistory.mockResolvedValue(makeBars(10));
    const first = renderHook(() => useStockKline('PLTR', '2M'));
    await waitFor(() => expect(first.result.current.status).toBe('ready'));
    first.unmount();
    const second = renderHook(() => useStockKline('PLTR', '2M'));
    expect(second.result.current.status).toBe('ready');
    expect(mockGetHistory).toHaveBeenCalledTimes(1);
  });

  it('reports empty without caching it, so a retry asks again', async () => {
    mockGetHistory.mockResolvedValueOnce([]);
    const { result } = renderHook(() => useStockKline('PLTR', '2M'));
    await waitFor(() => expect(result.current.status).toBe('empty'));
    mockGetHistory.mockResolvedValueOnce(makeBars(10));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(mockGetHistory).toHaveBeenCalledTimes(2);
  });

  it('ends the window at the report day and reports the newer bar', async () => {
    const bars = Array.from({ length: 60 }, (_, index) => ({
      date: new Date(Date.UTC(2026, 8, 1 + index)).toISOString().slice(0, 10),
      open: 100 + index,
      high: 102 + index,
      low: 99 + index,
      close: 101 + index,
      volume: 1000,
      changePercent: 0.5,
    }));
    mockGetHistory.mockResolvedValue(bars);
    const endDate = bars[49].date;
    const { result } = renderHook(() => useStockKline('PLTR', '1M', endDate));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.bars).toHaveLength(22);
    expect(result.current.bars[21].date).toBe(endDate);
    expect(result.current.allBars).toHaveLength(60);
    expect(result.current.newerBar?.date).toBe(bars[59].date);
    // MA5 of the last displayed bar uses the closes up to the report day only.
    expect(result.current.ma5[21]).toBe((146 + 147 + 148 + 149 + 150) / 5);
  });

  it('asks for the days elapsed since the report day on top of the range', () => {
    expect(getKlineRequestDays('2M', '2026-11-08', new Date('2026-11-18T12:00:00Z'))).toBe(72 + 11);
    expect(getKlineRequestDays('1Y', '2026-01-01', new Date('2026-11-18T12:00:00Z'))).toBe(282 + 322);
  });

  it('caps the request at the API limit of 2000 bars', () => {
    expect(getKlineRequestDays('5Y', '2025-01-01', new Date('2026-11-18T12:00:00Z'))).toBe(1290 + 687);
    expect(getKlineRequestDays('5Y', '2024-01-01', new Date('2026-11-18T12:00:00Z'))).toBe(2000);
  });

  it('offers the ranges in ascending order with 3Y and 5Y last', () => {
    expect(KLINE_RANGES).toEqual(['1M', '2M', '6M', '1Y', '3Y', '5Y']);
    expect(KLINE_RANGE_BARS['3Y']).toBe(756);
    expect(KLINE_RANGE_BARS['5Y']).toBe(1260);
  });

  it('shows every bar of a short listing at 5Y', async () => {
    mockGetHistory.mockResolvedValue(makeBars(125));
    const { result } = renderHook(() => useStockKline('SPCX', '5Y'));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(mockGetHistory).toHaveBeenCalledWith('SPCX', 1290);
    expect(result.current.bars).toHaveLength(125);
    expect(result.current.ma20).toHaveLength(125);
    expect(result.current.ma20[18]).toBeNull();
    expect(result.current.ma20[19]).not.toBeNull();
  });

  it('reports errors without caching them and retries on demand', async () => {
    mockGetHistory.mockRejectedValueOnce(new Error('500'));
    const { result } = renderHook(() => useStockKline('PLTR', '2M'));
    await waitFor(() => expect(result.current.status).toBe('error'));
    mockGetHistory.mockResolvedValueOnce(makeBars(10));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(mockGetHistory).toHaveBeenCalledTimes(2);
  });

  it('retry refetches even when the range is cached', async () => {
    mockGetHistory.mockResolvedValue(makeBars(10));
    const { result } = renderHook(() => useStockKline('PLTR', '2M'));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    act(() => result.current.retry());
    await waitFor(() => expect(mockGetHistory).toHaveBeenCalledTimes(2));
  });

  it('stays idle without a code', () => {
    const { result } = renderHook(({ range }: { range: KLineRange }) => useStockKline(null, range), {
      initialProps: { range: '2M' },
    });
    expect(result.current.status).toBe('idle');
    expect(mockGetHistory).not.toHaveBeenCalled();
  });
});
