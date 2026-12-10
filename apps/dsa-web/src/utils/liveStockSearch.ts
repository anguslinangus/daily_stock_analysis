/**
 * Live search fallback helpers for the stock autocomplete.
 *
 * The static index is frozen, so newly listed tickers only come back from
 * `GET /api/v1/stocks/search`. These helpers turn those rows into suggestions
 * and merge them after the local matches.
 */

import type { LiveStockSearchItem } from '../api/stocks';
import type { StockSuggestion } from '../types/stockIndex';
import { normalizeQuery } from './normalizeQuery';

/** Ask the live search only when the local index returns fewer matches than this. */
export const LIVE_SEARCH_LOCAL_THRESHOLD = 3;
/** Minimum normalised query length before the live search runs. */
export const LIVE_SEARCH_MIN_LENGTH = 2;
/** Delay from the last keystroke before the live search is sent. */
export const LIVE_SEARCH_DEBOUNCE_MS = 300;

export type LiveStockSearchFn = (query: string, signal: AbortSignal) => Promise<StockSuggestion[]>;

/** Whether the live fallback should run for this query and local result count. */
export function shouldSearchLive(query: string, localCount: number): boolean {
  return normalizeQuery(query).length >= LIVE_SEARCH_MIN_LENGTH && localCount < LIVE_SEARCH_LOCAL_THRESHOLD;
}

export function liveItemToSuggestion(item: LiveStockSearchItem): StockSuggestion {
  return {
    canonicalCode: item.canonicalCode,
    displayCode: item.displayCode,
    nameZh: item.name,
    market: item.market,
    matchType: 'fuzzy',
    matchField: 'name',
    score: 0,
    source: 'live',
  };
}

const dedupeKey = (suggestion: StockSuggestion) => suggestion.canonicalCode.trim().toUpperCase();

/** Local results first, then live results whose canonical code is new, capped at `limit`. */
export function mergeLiveSuggestions(
  local: StockSuggestion[],
  live: StockSuggestion[],
  limit: number,
): StockSuggestion[] {
  const seen = new Set(local.map(dedupeKey));
  const merged = [...local];
  for (const suggestion of live) {
    const key = dedupeKey(suggestion);
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(suggestion);
  }
  return merged.slice(0, limit);
}
