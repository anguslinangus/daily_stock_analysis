/**
 * useAutocomplete hook tests.
 */

import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAutocomplete } from '../useAutocomplete';
import type { StockIndexItem } from '../../types/stockIndex';

const searchStocksMock = vi.fn();

vi.mock('../../utils/searchStocks', () => ({
  searchStocks: (...args: unknown[]) => searchStocksMock(...args),
}));

const mockIndex: StockIndexItem[] = [
  {
    canonicalCode: 'AAPL.US',
    displayCode: 'AAPL',
    nameZh: '苹果',
    pinyinFull: 'pingguo',
    pinyinAbbr: 'pg',
    aliases: ['Apple'],
    market: 'US',
    assetType: 'stock',
    active: true,
    popularity: 100,
  },
];

describe('useAutocomplete', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('activates runtime fallback when search throws', () => {
    searchStocksMock.mockImplementation(() => {
      throw new Error('Search exploded');
    });

    const { result } = renderHook(() => useAutocomplete(mockIndex, { debounceMs: 10 }));

    act(() => {
      result.current.setQuery('AAPL');
    });

    act(() => {
      vi.advanceTimersByTime(10);
    });

    expect(result.current.runtimeFallback).toBe(true);
    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.isOpen).toBe(false);
    expect(result.current.suggestions).toEqual([]);
  });

  it('keeps suggestions open without auto-highlighting the first result', () => {
    searchStocksMock.mockReturnValue([
      {
        canonicalCode: 'AAPL.US',
        displayCode: 'AAPL',
        nameZh: '苹果',
        market: 'US',
        matchType: 'exact',
        matchField: 'code',
        score: 100,
      },
    ]);

    const { result } = renderHook(() => useAutocomplete(mockIndex, { debounceMs: 10 }));

    act(() => {
      result.current.setQuery('AAPL');
    });

    act(() => {
      vi.advanceTimersByTime(10);
    });

    expect(result.current.isOpen).toBe(true);
    expect(result.current.suggestions).toHaveLength(1);
    expect(result.current.highlightedIndex).toBe(-1);
  });
});

describe('useAutocomplete live search fallback', () => {
  const localHit = {
    canonicalCode: 'AAPL.US',
    displayCode: 'AAPL',
    nameZh: '苹果',
    market: 'US' as const,
    matchType: 'exact' as const,
    matchField: 'code' as const,
    score: 100,
  };
  const liveHit = (code: string) => ({
    canonicalCode: code,
    displayCode: code,
    nameZh: `${code} Corp`,
    market: 'US' as const,
    matchType: 'fuzzy' as const,
    matchField: 'name' as const,
    score: 0,
    source: 'live' as const,
  });

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const type = (result: { current: ReturnType<typeof useAutocomplete> }, text: string) => {
    act(() => {
      result.current.setQuery(text);
    });
  };

  it('waits for the live debounce, then appends deduped live results after local ones', async () => {
    searchStocksMock.mockReturnValue([localHit]);
    const liveSearch = vi.fn().mockResolvedValue([liveHit('AAPL.US'), liveHit('SPCX')]);
    const { result } = renderHook(() => useAutocomplete(mockIndex, { debounceMs: 10, liveDebounceMs: 300, liveSearch }));

    type(result, 'spacex');
    act(() => {
      vi.advanceTimersByTime(10);
    });
    expect(result.current.suggestions).toEqual([localHit]);
    act(() => {
      vi.advanceTimersByTime(289);
    });
    expect(liveSearch).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(1);
    });

    expect(liveSearch).toHaveBeenCalledTimes(1);
    expect(liveSearch.mock.calls[0][0]).toBe('spacex');
    expect(result.current.suggestions.map((s) => s.canonicalCode)).toEqual(['AAPL.US', 'SPCX']);
    expect(result.current.isOpen).toBe(true);
  });

  it('opens the list with live results when the index has no match', async () => {
    searchStocksMock.mockReturnValue([]);
    const liveSearch = vi.fn().mockResolvedValue([liveHit('ANT')]);
    const { result } = renderHook(() => useAutocomplete(mockIndex, { debounceMs: 10, liveDebounceMs: 300, liveSearch }));

    type(result, 'anthropic');
    await act(async () => {
      vi.advanceTimersByTime(300);
    });

    expect(result.current.suggestions.map((s) => s.canonicalCode)).toEqual(['ANT']);
    expect(result.current.isOpen).toBe(true);
  });

  it('skips the live search when the index already returns enough matches or the query is short', () => {
    const liveSearch = vi.fn().mockResolvedValue([]);
    searchStocksMock.mockReturnValue([localHit, { ...localHit, canonicalCode: 'B' }, { ...localHit, canonicalCode: 'C' }]);
    const { result } = renderHook(() => useAutocomplete(mockIndex, { debounceMs: 10, liveDebounceMs: 300, liveSearch, minLength: 1 }));

    type(result, 'AA');
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(liveSearch).not.toHaveBeenCalled();

    searchStocksMock.mockReturnValue([]);
    type(result, 'A');
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(liveSearch).not.toHaveBeenCalled();
  });

  it('debounces typing so only the last query reaches the live search', () => {
    searchStocksMock.mockReturnValue([]);
    const liveSearch = vi.fn().mockResolvedValue([]);
    const { result } = renderHook(() => useAutocomplete(mockIndex, { debounceMs: 10, liveDebounceMs: 300, liveSearch }));

    type(result, 'sp');
    act(() => {
      vi.advanceTimersByTime(200);
    });
    type(result, 'spa');
    act(() => {
      vi.advanceTimersByTime(200);
    });
    type(result, 'spacex');
    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(liveSearch).toHaveBeenCalledTimes(1);
    expect(liveSearch.mock.calls[0][0]).toBe('spacex');
  });

  it('aborts a stale in-flight request and ignores its late response', async () => {
    searchStocksMock.mockReturnValue([]);
    const resolvers: Array<(value: unknown) => void> = [];
    const signals: AbortSignal[] = [];
    const liveSearch = vi.fn((_query: string, signal: AbortSignal) => {
      signals.push(signal);
      return new Promise((resolve) => {
        resolvers.push(resolve);
      });
    });
    const { result } = renderHook(() => useAutocomplete(mockIndex, {
      debounceMs: 10,
      liveDebounceMs: 300,
      liveSearch: liveSearch as never,
    }));

    type(result, 'spacex');
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(liveSearch).toHaveBeenCalledTimes(1);

    type(result, 'anthropic');
    expect(signals[0].aborted).toBe(true);

    await act(async () => {
      resolvers[0]([liveHit('SPCX')]);
    });
    expect(result.current.suggestions).toEqual([]);

    await act(async () => {
      vi.advanceTimersByTime(300);
    });
    expect(liveSearch).toHaveBeenCalledTimes(2);
    await act(async () => {
      resolvers[1]([liveHit('ANT')]);
    });
    expect(result.current.suggestions.map((s) => s.canonicalCode)).toEqual(['ANT']);
  });

  it('closing the list cancels a pending live search', async () => {
    searchStocksMock.mockReturnValue([]);
    const liveSearch = vi.fn().mockResolvedValue([liveHit('SPCX')]);
    const { result } = renderHook(() => useAutocomplete(mockIndex, { debounceMs: 10, liveDebounceMs: 300, liveSearch }));

    type(result, 'spacex');
    act(() => {
      vi.advanceTimersByTime(10);
    });
    act(() => {
      result.current.close();
    });
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });

    expect(liveSearch).not.toHaveBeenCalled();
    expect(result.current.isOpen).toBe(false);
  });

  it('fails open when the live search rejects', async () => {
    searchStocksMock.mockReturnValue([localHit]);
    const liveSearch = vi.fn().mockRejectedValue(new Error('offline'));
    const { result } = renderHook(() => useAutocomplete(mockIndex, { debounceMs: 10, liveDebounceMs: 300, liveSearch }));

    type(result, 'spacex');
    await act(async () => {
      vi.advanceTimersByTime(300);
    });

    expect(result.current.suggestions).toEqual([localHit]);
    expect(result.current.runtimeFallback).toBe(false);
    expect(result.current.error).toBeNull();
  });
});
