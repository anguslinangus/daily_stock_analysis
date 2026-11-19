import { useCallback, useEffect, useRef, useState } from 'react';
import { getParsedApiError, type ParsedApiError } from '../api/error';
import { systemConfigApi } from '../api/systemConfig';
import { pushToast } from '../stores/toastStore';
import { useUiLanguage } from '../contexts/UiLanguageContext';
import { findMatchingStockCode, includesStockCode } from '../utils/stockCode';

export interface UseWatchlistReturn {
  watchlistCodes: string[];
  isLoading: boolean;
  isActioning: boolean;
  actionMessage: string | null;
  /** Failure of the last add/remove, shown in place with 重試 (cleared by the next attempt). */
  actionError: ParsedApiError | null;
  /** Stock code the failed add/remove was for; callers show `actionError` only for this stock. */
  actionErrorCode: string | null;
  /** Drop the failure (for example when the user switches to another report). */
  clearActionError: () => void;
  /** Re-runs the failed add/remove for `actionErrorCode`. */
  retryLastAction: () => Promise<void>;
  isInWatchlist: (stockCode: string) => boolean;
  addToWatchlist: (stockCode: string) => Promise<void>;
  removeFromWatchlist: (stockCode: string) => Promise<void>;
  toggleWatchlist: (stockCode: string) => Promise<void>;
  refresh: () => Promise<void>;
}

export function useWatchlist(): UseWatchlistReturn {
  const { t } = useUiLanguage();
  const [codes, setCodes] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isActioning, setIsActioning] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<{ code: string; error: ParsedApiError } | null>(null);
  const lastActionRef = useRef<(() => Promise<void>) | null>(null);
  const messageTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (messageTimerRef.current !== null) {
        window.clearTimeout(messageTimerRef.current);
      }
    };
  }, []);

  const refresh = useCallback(async () => {
    try {
      const result = await systemConfigApi.getWatchlist();
      if (mountedRef.current) {
        setCodes(result);
      }
    } catch {
      // keep existing codes
    }
  }, []);

  useEffect(() => {
    setIsLoading(true);
    void refresh().finally(() => {
      if (mountedRef.current) {
        setIsLoading(false);
      }
    });
  }, [refresh]);

  const showMessage = useCallback((msg: string) => {
    if (messageTimerRef.current !== null) {
      window.clearTimeout(messageTimerRef.current);
    }
    setActionMessage(msg);
    messageTimerRef.current = window.setTimeout(() => {
      if (mountedRef.current) {
        setActionMessage(null);
      }
    }, 3000);
  }, []);

  const isInWatchlist = useCallback(
    (stockCode: string) => includesStockCode(codes, stockCode),
    [codes],
  );

  const addToWatchlist = useCallback(async (stockCode: string) => {
    if (!stockCode || isActioning) return;
    setIsActioning(true);
    setActionError(null);
    try {
      const result = await systemConfigApi.addToWatchlist(stockCode);
      if (mountedRef.current) {
        setCodes(result);
        showMessage(t('chat.watchlist.added', { code: stockCode }));
      }
      pushToast({ message: t('toast.watchlistAdded', { code: stockCode }) });
    } catch (error) {
      lastActionRef.current = () => addToWatchlistRef.current(stockCode);
      if (mountedRef.current) {
        setActionError({ code: stockCode, error: getParsedApiError(error) });
        showMessage(t('watchlist.toastFailed'));
      }
    } finally {
      if (mountedRef.current) setIsActioning(false);
    }
  }, [isActioning, showMessage, t]);

  const removeFromWatchlist = useCallback(async (stockCode: string) => {
    if (!stockCode || isActioning) return;
    setIsActioning(true);
    setActionError(null);
    try {
      const result = await systemConfigApi.removeFromWatchlist(stockCode);
      if (mountedRef.current) {
        setCodes(result);
        showMessage(t('watchlist.toastRemoved', { code: stockCode }));
      }
      pushToast({ message: t('toast.watchlistRemoved', { code: stockCode }) });
    } catch (error) {
      lastActionRef.current = () => removeFromWatchlistRef.current(stockCode);
      if (mountedRef.current) {
        setActionError({ code: stockCode, error: getParsedApiError(error) });
        showMessage(t('watchlist.toastFailed'));
      }
    } finally {
      if (mountedRef.current) setIsActioning(false);
    }
  }, [isActioning, showMessage, t]);

  // Latest callbacks for the retry closure (the add/remove callbacks change with isActioning).
  const addToWatchlistRef = useRef(addToWatchlist);
  const removeFromWatchlistRef = useRef(removeFromWatchlist);
  useEffect(() => {
    addToWatchlistRef.current = addToWatchlist;
    removeFromWatchlistRef.current = removeFromWatchlist;
  }, [addToWatchlist, removeFromWatchlist]);

  const retryLastAction = useCallback(async () => {
    await lastActionRef.current?.();
  }, []);

  const clearActionError = useCallback(() => {
    lastActionRef.current = null;
    setActionError(null);
  }, []);

  const toggleWatchlist = useCallback(async (stockCode: string) => {
    const existingStockCode = findMatchingStockCode(codes, stockCode);
    if (existingStockCode) {
      await removeFromWatchlist(existingStockCode);
    } else {
      await addToWatchlist(stockCode);
    }
  }, [codes, removeFromWatchlist, addToWatchlist]);

  return {
    watchlistCodes: codes,
    isLoading,
    isActioning,
    actionMessage,
    actionError: actionError?.error ?? null,
    actionErrorCode: actionError?.code ?? null,
    clearActionError,
    retryLastAction,
    isInWatchlist,
    addToWatchlist,
    removeFromWatchlist,
    toggleWatchlist,
    refresh,
  };
}
