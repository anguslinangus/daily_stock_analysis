import type {
  PortfolioCashDirection,
  PortfolioCorporateActionType,
  PortfolioFxRefreshResponse,
  PortfolioImportCommitResponse,
  PortfolioImportParseResponse,
  PortfolioPositionItem,
  PortfolioSide,
} from '../types/portfolio';
import { formatUiText, type UiLanguage } from '../i18n/uiText';
import {
  PORTFOLIO_BROKER_NAMES,
  PORTFOLIO_CASH_DIRECTION_LABELS,
  PORTFOLIO_CORPORATE_ACTION_LABELS,
  PORTFOLIO_ENTRY_TEXT,
  PORTFOLIO_SIDE_LABELS,
} from '../locales/featureText';
import { toDateInputValue } from './format';
import { formatSignedFigure, MISSING_FIGURE } from './signedNumber';

export type FxRefreshFeedback = {
  tone: 'neutral' | 'success' | 'warning';
  text: string;
};

export type PortfolioAlertVariant = 'info' | 'success' | 'warning' | 'danger';

export function getTodayIso(): string {
  return toDateInputValue(new Date());
}

/**
 * Money with an explicit currency code. The currency is required: an unknown currency
 * (null/undefined) renders the missing-figure mark instead of assuming one; '' prints the bare number.
 */
export function formatMoney(value: number | undefined | null, currency: string | null | undefined): string {
  if (value == null || Number.isNaN(value) || currency == null) return MISSING_FIGURE;
  const number = Number(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return currency ? `${currency} ${number}` : number;
}

export function formatPct(value: number | undefined | null): string {
  if (value == null || Number.isNaN(value)) return MISSING_FIGURE;
  return `${value.toFixed(2)}%`;
}

export function formatSignedPct(value: number | undefined | null): string {
  return formatSignedFigure(value, 2, { suffix: '%', grouping: false });
}

/**
 * The API reports drawdown as a non-negative loss ((peak − equity) / peak × 100); the UI shows it
 * in the loss direction, so 18.5 becomes −18.5. Missing values stay missing.
 */
export function drawdownAsLoss(value: number | undefined | null): number | undefined | null {
  if (value == null || !Number.isFinite(value)) return value;
  return value === 0 ? 0 : -value;
}

export function hasPositionPrice(row: PortfolioPositionItem): boolean {
  return row.priceAvailable !== false && row.priceSource !== 'missing';
}

export function formatPositionPrice(row: PortfolioPositionItem): string {
  if (!hasPositionPrice(row)) return MISSING_FIGURE;
  return row.lastPrice.toFixed(4);
}

export function formatPositionMoney(value: number, row: PortfolioPositionItem): string {
  if (!hasPositionPrice(row)) return MISSING_FIGURE;
  return formatMoney(value, row.valuationCurrency);
}

export function getPositionPriceLabel(row: PortfolioPositionItem, language: UiLanguage = 'zh'): string {
  const text = PORTFOLIO_ENTRY_TEXT[language];
  if (!hasPositionPrice(row)) return text.priceMissing;
  if (row.priceSource === 'realtime_quote') {
    return row.priceProvider ? formatUiText(text.realtimePriceWithProvider, { provider: row.priceProvider }) : text.realtimePrice;
  }
  if (row.priceSource === 'history_close') {
    return row.priceStale && row.priceDate ? formatUiText(text.closePriceWithDate, { date: row.priceDate }) : text.closePrice;
  }
  return row.priceSource || text.unknownPriceSource;
}

export function formatSideLabel(value: PortfolioSide, language: UiLanguage = 'zh'): string {
  return PORTFOLIO_SIDE_LABELS[language][value === 'buy' ? 'buy' : 'sell'];
}

export function formatCashDirectionLabel(value: PortfolioCashDirection, language: UiLanguage = 'zh'): string {
  return PORTFOLIO_CASH_DIRECTION_LABELS[language][value === 'in' ? 'in' : 'out'];
}

export function formatCorporateActionLabel(value: PortfolioCorporateActionType, language: UiLanguage = 'zh'): string {
  return PORTFOLIO_CORPORATE_ACTION_LABELS[language][value === 'cash_dividend' ? 'cash_dividend' : 'split_adjustment'];
}

export function formatBrokerLabel(value: string, displayName?: string, language: UiLanguage = 'zh'): string {
  const template = PORTFOLIO_ENTRY_TEXT[language].brokerLabel;
  // Built-in brokers are labelled by id in the UI language; the backend display name is the fallback.
  const builtInName = PORTFOLIO_BROKER_NAMES[language][value];
  if (builtInName) return formatUiText(template, { broker: value, name: builtInName });
  if (displayName && displayName.trim()) return formatUiText(template, { broker: value, name: displayName.trim() });
  return value;
}

export function buildFxRefreshFeedback(data: PortfolioFxRefreshResponse, language: UiLanguage = 'zh'): FxRefreshFeedback {
  const text = PORTFOLIO_ENTRY_TEXT[language];
  if (data.refreshEnabled === false) {
    return {
      tone: 'neutral',
      text: text.fxRefreshDisabled,
    };
  }

  if (data.pairCount === 0) {
    return {
      tone: 'neutral',
      text: text.fxNoPairs,
    };
  }

  if (data.updatedCount > 0 && data.staleCount === 0 && data.errorCount === 0) {
    return {
      tone: 'success',
      text: formatUiText(text.fxRefreshed, { count: data.updatedCount }),
    };
  }

  const summary = formatUiText(text.fxSummary, {
    updated: data.updatedCount,
    stale: data.staleCount,
    failed: data.errorCount,
  });
  if (data.staleCount > 0) {
    return {
      tone: 'warning',
      text: formatUiText(text.fxPartiallyStale, { summary }),
    };
  }

  return {
    tone: 'warning',
    text: formatUiText(text.fxIncomplete, { summary }),
  };
}

export function getFxRefreshFeedbackVariant(tone: FxRefreshFeedback['tone']): PortfolioAlertVariant {
  if (tone === 'success') return 'success';
  if (tone === 'warning') return 'warning';
  return 'info';
}

export function getCsvParseVariant(result: PortfolioImportParseResponse): PortfolioAlertVariant {
  return result.errorCount > 0 || result.skippedCount > 0 ? 'warning' : 'info';
}

export function getCsvCommitVariant(result: PortfolioImportCommitResponse, isDryRun: boolean): PortfolioAlertVariant {
  if (isDryRun) return 'info';
  return result.failedCount > 0 || result.duplicateCount > 0 ? 'warning' : 'success';
}
