import type { UiLanguage } from '../i18n/uiText';
import { MARKET_REVIEW_ROW_LABELS } from '../locales/featureText';

/** History code the backend stores market review rows under (src/core/market_review.py). */
export const MARKET_REVIEW_HISTORY_CODE = 'MARKET';

interface MarketReviewRowFields {
  stockCode: string;
  stockName?: string;
  operationAdvice?: string;
  trendPrediction?: string;
  action?: unknown;
  actionLabel?: string | null;
}

/**
 * Market review rows (code MARKET) carry name / advice / trend in the backend report language;
 * show them in the interface language instead. Other rows are returned unchanged.
 */
export function localizeMarketReviewRow<T extends MarketReviewRowFields>(item: T, language: UiLanguage): T {
  if (item.stockCode !== MARKET_REVIEW_HISTORY_CODE) {
    return item;
  }
  const labels = MARKET_REVIEW_ROW_LABELS[language];
  return {
    ...item,
    stockName: labels.stockName,
    operationAdvice: labels.operationAdvice,
    trendPrediction: item.trendPrediction === undefined ? undefined : labels.trendPrediction,
    // The advice is the row's action label, so it is shown instead of the generic sentiment fallback.
    action: null,
    actionLabel: labels.operationAdvice,
  } as T;
}
