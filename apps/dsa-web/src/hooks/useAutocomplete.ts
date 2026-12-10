/**
 * useAutocomplete Hook
 *
 * Manage autocomplete interaction logic
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import type { StockIndexItem, StockSuggestion } from '../types/stockIndex';
import { searchStocks } from '../utils/searchStocks';
import { SEARCH_CONFIG } from '../utils/stockIndexFields';
import {
  LIVE_SEARCH_DEBOUNCE_MS,
  mergeLiveSuggestions,
  shouldSearchLive,
  type LiveStockSearchFn,
} from '../utils/liveStockSearch';

export interface UseAutocompleteOptions {
  /** Minimum query length */
  minLength?: number;
  /** Debounce delay (milliseconds) */
  debounceMs?: number;
  /** Limit on number of results to return */
  limit?: number;
  /**
   * Live search fallback for listings the static index does not carry. Runs only when the
   * local index returns few matches; its results are appended after the local ones.
   */
  liveSearch?: LiveStockSearchFn;
  /** Delay from the last keystroke before the live search is sent (milliseconds) */
  liveDebounceMs?: number;
}

export interface UseAutocompleteResult {
  /** Current query string */
  query: string;
  /** Set query string */
  setQuery: (value: string) => void;
  /** Search suggestions list */
  suggestions: StockSuggestion[];
  /** Whether to show suggestions list */
  isOpen: boolean;
  /** Highlighted item index */
  highlightedIndex: number;
  /** Set highlighted item index */
  setHighlightedIndex: (index: number) => void;
  /** Highlight previous item */
  highlightPrevious: () => void;
  /** Highlight next item */
  highlightNext: () => void;
  /** Select suggestion item */
  handleSelect: (suggestion: StockSuggestion) => void;
  /** Close suggestions list */
  close: () => void;
  /** Reset state */
  reset: () => void;
  /** Whether IME is composing */
  isComposing: boolean;
  /** Set IME composing state */
  setIsComposing: (composing: boolean) => void;
  /** Whether runtime fallback mode is active */
  runtimeFallback: boolean;
  /** Runtime error captured from search flow */
  error: Error | null;
}

/**
 * Autocomplete Hook
 *
 * @param index - Stock index
 * @param options - Configuration options
 * @returns Autocomplete state and methods
 */
export function useAutocomplete(
  index: StockIndexItem[],
  options: UseAutocompleteOptions = {}
): UseAutocompleteResult {
  const {
    minLength = SEARCH_CONFIG.MIN_QUERY_LENGTH,
    debounceMs = SEARCH_CONFIG.DEBOUNCE_MS,
    limit = SEARCH_CONFIG.DEFAULT_LIMIT,
    liveSearch,
    liveDebounceMs = LIVE_SEARCH_DEBOUNCE_MS,
  } = options;

  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<StockSuggestion[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [isComposing, setIsComposing] = useState(false);
  const [runtimeFallback, setRuntimeFallback] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Use ref to store debounce timer
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Pending live-search timer and in-flight request; any newer input cancels both.
  const liveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const liveAbortRef = useRef<AbortController | null>(null);

  const cancelLiveSearch = useCallback(() => {
    if (liveTimerRef.current) {
      clearTimeout(liveTimerRef.current);
      liveTimerRef.current = null;
    }
    if (liveAbortRef.current) {
      liveAbortRef.current.abort();
      liveAbortRef.current = null;
    }
  }, []);

  const scheduleLiveSearch = useCallback((q: string, local: StockSuggestion[]) => {
    if (!liveSearch || !shouldSearchLive(q, local.length)) {
      return;
    }
    liveTimerRef.current = setTimeout(() => {
      liveTimerRef.current = null;
      const controller = new AbortController();
      liveAbortRef.current = controller;
      liveSearch(q.trim(), controller.signal)
        .then((live) => {
          if (controller.signal.aborted || liveAbortRef.current !== controller) return;
          liveAbortRef.current = null;
          const merged = mergeLiveSuggestions(local, live, limit);
          setSuggestions(merged);
          setIsOpen(merged.length > 0);
        })
        .catch(() => {
          // Fail open: the local suggestions (if any) stay as they are.
          if (liveAbortRef.current === controller) {
            liveAbortRef.current = null;
          }
        });
    }, Math.max(0, liveDebounceMs - debounceMs));
  }, [liveSearch, liveDebounceMs, debounceMs, limit]);

  // Search function (debounced)
  const search = useCallback((q: string) => {
    cancelLiveSearch();

    if (runtimeFallback) {
      return;
    }

    if (q.length < minLength) {
      setSuggestions([]);
      setIsOpen(false);
      setHighlightedIndex(-1);
      return;
    }

    try {
      const results = searchStocks(q, index, { limit });
      setSuggestions(results);
      setIsOpen(results.length > 0);
      setHighlightedIndex(-1);
      scheduleLiveSearch(q, results);
    } catch (caught) {
      const runtimeError = caught instanceof Error ? caught : new Error('Autocomplete search failed');
      console.error('Autocomplete search failed. Falling back to plain input.', runtimeError);
      setError(runtimeError);
      setRuntimeFallback(true);
      setSuggestions([]);
      setIsOpen(false);
      setHighlightedIndex(-1);
    }
  }, [index, minLength, limit, runtimeFallback, cancelLiveSearch, scheduleLiveSearch]);

  // Input handling (with debounce)
  const handleInputChange = useCallback((value: string) => {
    setQuery(value);

    // Clear previous timer and drop any live search for the previous text
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    cancelLiveSearch();

    if (runtimeFallback) {
      return;
    }

    // Set new timer
    debounceTimerRef.current = setTimeout(() => {
      search(value);
    }, debounceMs);
  }, [search, debounceMs, runtimeFallback, cancelLiveSearch]);

  // Select suggestion item
  const handleSelect = useCallback((suggestion: StockSuggestion) => {
    cancelLiveSearch();
    setQuery(suggestion.displayCode);
    setIsOpen(false);
    setSuggestions([]);
    setHighlightedIndex(-1);
  }, [cancelLiveSearch]);

  // Highlight previous item
  const highlightPrevious = useCallback(() => {
    setHighlightedIndex(prev => {
      if (prev <= 0) return suggestions.length - 1;
      return prev - 1;
    });
  }, [suggestions.length]);

  // Highlight next item
  const highlightNext = useCallback(() => {
    setHighlightedIndex(prev => {
      if (prev >= suggestions.length - 1) return 0;
      return prev + 1;
    });
  }, [suggestions.length]);

  // Close dropdown
  const close = useCallback(() => {
    cancelLiveSearch();
    setIsOpen(false);
    setHighlightedIndex(-1);
  }, [cancelLiveSearch]);

  // Reset
  const reset = useCallback(() => {
    cancelLiveSearch();
    setQuery('');
    setSuggestions([]);
    setIsOpen(false);
    setHighlightedIndex(-1);
  }, [cancelLiveSearch]);

  // Cleanup timer (on component unmount)
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      cancelLiveSearch();
    };
  }, [cancelLiveSearch]);

  return {
    query,
    setQuery: handleInputChange,
    suggestions,
    isOpen,
    highlightedIndex,
    setHighlightedIndex,
    highlightPrevious,
    highlightNext,
    handleSelect,
    close,
    reset,
    isComposing,
    setIsComposing,
    runtimeFallback,
    error,
  };
}

/**
 * Get default exported Hook
 */
export default useAutocomplete;
