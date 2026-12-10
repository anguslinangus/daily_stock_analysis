import { useCallback, useEffect, useMemo, useState } from 'react';
import { stocksApi, type KLineBar } from '../api/stocks';
import { computeSma } from '../utils/kline';

export type KLineRange = '1M' | '2M' | '6M' | '1Y' | '3Y' | '5Y';
export type StockKlineStatus = 'idle' | 'loading' | 'ready' | 'empty' | 'error';

/** Bars displayed per range (about 21 trading days a month). */
export const KLINE_RANGE_BARS: Record<KLineRange, number> = {
  '1M': 22,
  '2M': 42,
  '6M': 126,
  '1Y': 252,
  '3Y': 756,
  '5Y': 1260,
};

export const KLINE_RANGES: KLineRange[] = ['1M', '2M', '6M', '1Y', '3Y', '5Y'];

/** Extra bars requested so MA20 is defined from the first displayed bar. */
const MA_WARMUP_BARS = 30;
/** The API's `days` limit (bars): 5Y + warm-up with room for an older report's window. */
const MAX_HISTORY_DAYS = 2000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Calendar days from `endDate` (YYYY-MM-DD) to today, 0 when absent or in the future. */
const daysSince = (endDate: string | null | undefined, today: Date): number => {
  if (!endDate || !/^\d{4}-\d{2}-\d{2}/.test(endDate)) {
    return 0;
  }
  const end = Date.parse(`${endDate.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(end)) {
    return 0;
  }
  return Math.max(0, Math.ceil((today.getTime() - end) / DAY_MS));
};

/**
 * The `days` query for a range: displayed bars plus MA warm-up, plus the days elapsed since the
 * chart's end date so an older report still gets its own window. The API returns at most the
 * latest `days` daily bars; calendar days elapsed over-cover the trading bars since the end date.
 * Capped by the API (2000).
 */
export const getKlineRequestDays = (range: KLineRange, endDate?: string | null, today: Date = new Date()): number => (
  Math.min(MAX_HISTORY_DAYS, KLINE_RANGE_BARS[range] + MA_WARMUP_BARS + daysSince(endDate, today))
);

// Session cache keyed by `code|days`. Failed and empty responses are never stored: the backend
// answers 200 with no bars when its data sources fail, so an empty result is worth a retry.
const klineCache = new Map<string, KLineBar[]>();
const inflight = new Map<string, Promise<KLineBar[]>>();

/** Test helper: forget every cached range. */
export const clearStockKlineCache = (): void => {
  klineCache.clear();
  inflight.clear();
};

const fetchBars = (code: string, days: number): Promise<KLineBar[]> => {
  const key = `${code}|${days}`;
  const cached = klineCache.get(key);
  if (cached) {
    return Promise.resolve(cached);
  }
  const pending = inflight.get(key);
  if (pending) {
    return pending;
  }
  const request: Promise<KLineBar[]> = stocksApi.getHistory(code, days)
    .then((bars) => {
      if (bars.length > 0) {
        klineCache.set(key, bars);
      }
      return bars;
    })
    .finally(() => {
      // A retry may already have replaced this request; only remove our own entry.
      if (inflight.get(key) === request) {
        inflight.delete(key);
      }
    });
  inflight.set(key, request);
  return request;
};

type FetchState = {
  key: string;
  status: 'loading' | 'ready' | 'error';
  bars: KLineBar[];
};

export type StockKlineResult = {
  /** Displayed bars: the last bars of the range, ending at the end date when one is given. */
  bars: KLineBar[];
  /** Every returned bar, oldest first and unclipped (quote figures, previous close). */
  allBars: KLineBar[];
  /** The newest returned bar when it is later than the displayed window, else null. */
  newerBar: KLineBar | null;
  ma5: Array<number | null>;
  ma10: Array<number | null>;
  ma20: Array<number | null>;
  status: StockKlineStatus;
  retry: () => void;
};

const EMPTY: Omit<StockKlineResult, 'status' | 'retry'> = {
  bars: [],
  allBars: [],
  newerBar: null,
  ma5: [],
  ma10: [],
  ma20: [],
};

/**
 * Daily bars for the K-line chart. With `endDate` (the report's effective daily bar date) the
 * window ends at that day so the chart matches the report; without it, at the latest bar. Moving
 * averages use every close up to the window's last bar. The backend returns at most `days` bars
 * (fewer for a short listing), so the number of returned bars is never assumed.
 */
export function useStockKline(code: string | null, range: KLineRange, endDate?: string | null): StockKlineResult {
  const days = getKlineRequestDays(range, endDate);
  const key = code ? `${code}|${days}` : '';
  const [attempt, setAttempt] = useState(0);
  // Results are stored per request (key plus retry attempt); anything else reads as loading.
  const requestKey = `${key}#${attempt}`;
  const [state, setState] = useState<FetchState | null>(null);
  const cached = key ? klineCache.get(key) : undefined;

  useEffect(() => {
    if (!code || klineCache.has(key)) {
      return undefined;
    }
    let active = true;
    fetchBars(code, days)
      .then((bars) => {
        if (active) {
          setState({ key: requestKey, status: 'ready', bars });
        }
      })
      .catch(() => {
        if (active) {
          setState({ key: requestKey, status: 'error', bars: [] });
        }
      });
    return () => {
      active = false;
    };
  }, [code, days, key, requestKey]);

  const retry = useCallback(() => {
    if (key) {
      klineCache.delete(key);
      inflight.delete(key);
    }
    setAttempt((value) => value + 1);
  }, [key]);

  const endKey = endDate ? endDate.slice(0, 10) : '';

  return useMemo(() => {
    const current: FetchState | null = cached
      ? { key: requestKey, status: 'ready', bars: cached }
      : state && state.key === requestKey ? state : null;
    if (!code) {
      return { ...EMPTY, status: 'idle', retry };
    }
    if (!current || current.status === 'loading') {
      return { ...EMPTY, status: 'loading', retry };
    }
    if (current.status === 'error') {
      return { ...EMPTY, status: 'error', retry };
    }
    const all = current.bars;
    if (all.length === 0) {
      return { ...EMPTY, status: 'empty', retry };
    }
    // End the window at the report's daily bar when the response reaches back that far.
    let endIndex = all.length - 1;
    if (endKey) {
      let candidate = all.length - 1;
      while (candidate >= 0 && all[candidate].date.slice(0, 10) > endKey) {
        candidate -= 1;
      }
      if (candidate >= 0) {
        endIndex = candidate;
      }
    }
    const upTo = all.slice(0, endIndex + 1);
    const closes = upTo.map((bar) => bar.close);
    const start = Math.max(0, upTo.length - KLINE_RANGE_BARS[range]);
    return {
      bars: upTo.slice(start),
      allBars: all,
      newerBar: endIndex < all.length - 1 ? all[all.length - 1] : null,
      ma5: computeSma(closes, 5).slice(start),
      ma10: computeSma(closes, 10).slice(start),
      ma20: computeSma(closes, 20).slice(start),
      status: 'ready',
      retry,
    };
  }, [cached, code, endKey, range, requestKey, retry, state]);
}
