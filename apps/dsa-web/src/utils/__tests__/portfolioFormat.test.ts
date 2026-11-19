import { describe, expect, it } from 'vitest';
import {
  buildFxRefreshFeedback,
  formatBrokerLabel,
  formatCashDirectionLabel,
  formatCorporateActionLabel,
  formatSideLabel,
  formatMoney,
  formatPositionMoney,
  formatPositionPrice,
  drawdownAsLoss,
  formatSignedPct,
  getCsvCommitVariant,
  getCsvParseVariant,
  getPositionPriceLabel,
} from '../portfolioFormat';
import { signedToneClass } from '../signedNumber';
import type { PortfolioPositionItem } from '../../types/portfolio';

const pricedPosition: PortfolioPositionItem = {
  symbol: 'HK00700',
  market: 'hk',
  currency: 'HKD',
  quantity: 100,
  avgCost: 300,
  totalCost: 30000,
  lastPrice: 321.12345,
  marketValueBase: 32112.345,
  unrealizedPnlBase: 2112.345,
  unrealizedPnlPct: 7.04,
  valuationCurrency: 'CNY',
  priceSource: 'realtime_quote',
  priceProvider: 'longbridge',
  priceAvailable: true,
};

describe('portfolioFormat', () => {
  it('formats money and signed percentages consistently', () => {
    expect(formatMoney(1234.5, 'USD')).toBe('USD 1,234.50');
    expect(formatMoney(null, 'USD')).toBe('—');
    expect(formatMoney(12, undefined)).toBe('—');
    expect(formatSignedPct(3.456)).toBe('+3.46%');
    expect(formatSignedPct(-1.2)).toBe('\u22121.20%');
  });

  it.each([
    { value: -0.4, text: '\u22120.40%', tone: 'text-market-down' },
    { value: 1.234, text: '+1.23%', tone: 'text-market-up' },
    { value: -0.004, text: '0.00%', tone: 'text-muted-text' },
    { value: null, text: '—', tone: 'text-muted-text' },
    { value: undefined, text: '—', tone: 'text-muted-text' },
    { value: Number.NaN, text: '—', tone: 'text-muted-text' },
    { value: Number.POSITIVE_INFINITY, text: '—', tone: 'text-muted-text' },
  ])('follows the signed formatting table for $value', ({ value, text, tone }) => {
    expect(formatSignedPct(value)).toBe(text);
    expect(signedToneClass(value, 2)).toBe(tone);
  });

  it('shows non-negative API drawdown in the loss direction', () => {
    expect(formatSignedPct(drawdownAsLoss(18.5))).toBe('\u221218.50%');
    expect(signedToneClass(drawdownAsLoss(18.5), 2)).toBe('text-market-down');
    expect(Object.is(drawdownAsLoss(0), 0)).toBe(true);
    expect(formatSignedPct(drawdownAsLoss(0))).toBe('0.00%');
    expect(signedToneClass(drawdownAsLoss(0), 2)).toBe('text-muted-text');
    expect(drawdownAsLoss(null)).toBeNull();
    expect(drawdownAsLoss(undefined)).toBeUndefined();
    expect(formatSignedPct(drawdownAsLoss(undefined))).toBe('—');
  });

  it('formats position price fields based on price availability', () => {
    expect(formatPositionPrice(pricedPosition)).toBe('321.1234');
    expect(formatPositionMoney(123, pricedPosition)).toBe('CNY 123.00');
    expect(getPositionPriceLabel(pricedPosition)).toBe('实时价 · longbridge');

    const missingPosition = { ...pricedPosition, priceAvailable: false, priceSource: 'missing' };
    expect(formatPositionPrice(missingPosition)).toBe('—');
    expect(formatPositionMoney(123, missingPosition)).toBe('—');
    expect(getPositionPriceLabel(missingPosition)).toBe('缺价');
  });

  it('formats broker labels and CSV result variants', () => {
    expect(formatBrokerLabel('huatai')).toBe('huatai（华泰）');
    expect(formatBrokerLabel('custom', ' 自定义 ')).toBe('custom（自定义）');
    expect(getCsvParseVariant({ broker: 'huatai', recordCount: 1, skippedCount: 1, errorCount: 0, records: [], errors: [] })).toBe('warning');
    expect(getCsvCommitVariant({ accountId: 1, recordCount: 1, insertedCount: 1, duplicateCount: 0, failedCount: 0, dryRun: false, errors: [] }, false)).toBe('success');
  });

  it('builds FX refresh feedback from refresh outcomes', () => {
    expect(buildFxRefreshFeedback({
      asOf: '2026-03-19',
      accountCount: 1,
      refreshEnabled: false,
      disabledReason: 'disabled',
      pairCount: 1,
      updatedCount: 0,
      staleCount: 0,
      errorCount: 0,
    })).toMatchObject({ tone: 'neutral' });

    expect(buildFxRefreshFeedback({
      asOf: '2026-03-19',
      accountCount: 1,
      refreshEnabled: true,
      disabledReason: null,
      pairCount: 1,
      updatedCount: 1,
      staleCount: 0,
      errorCount: 0,
    })).toMatchObject({ tone: 'success' });
  });

  it('labels prices, brokers, and FX feedback in the UI language', () => {
    const closePosition = { ...pricedPosition, priceSource: 'history_close', priceStale: false, priceDate: '2026-03-18' };
    expect(getPositionPriceLabel(closePosition)).toBe('收盘价');
    expect(getPositionPriceLabel(closePosition, 'zh-TW')).toBe('收盤價');
    expect(getPositionPriceLabel({ ...closePosition, priceStale: true }, 'zh-TW')).toBe('收盤價 · 2026-03-18');
    expect(getPositionPriceLabel(pricedPosition, 'zh-TW')).toBe('即時價 · longbridge');
    expect(getPositionPriceLabel(closePosition, 'en')).toBe('Close');
    expect(getPositionPriceLabel({ ...pricedPosition, priceAvailable: false, priceSource: 'missing' }, 'en')).toBe('No price');
    expect(formatSideLabel('sell', 'zh-TW')).toBe('賣出');
    expect(formatCashDirectionLabel('in', 'en')).toBe('Inflow');
    expect(formatCorporateActionLabel('split_adjustment', 'en')).toBe('Stock split');
    expect(formatBrokerLabel('huatai', undefined, 'zh-TW')).toBe('huatai（華泰）');
    expect(formatBrokerLabel('cmb', undefined, 'en')).toBe('cmb (CMB)');
    expect(formatBrokerLabel('unknown', undefined, 'en')).toBe('unknown');

    const staleResult = buildFxRefreshFeedback({
      asOf: '2026-03-19',
      accountCount: 1,
      refreshEnabled: true,
      disabledReason: null,
      pairCount: 2,
      updatedCount: 1,
      staleCount: 1,
      errorCount: 0,
    }, 'en');
    expect(staleResult.tone).toBe('warning');
    expect(staleResult.text).toBe('Refresh attempted, but some currency pairs still use stale/fallback rates. 1 updated, 1 still stale, 0 failed.');
    expect(staleResult.text).not.toMatch(/[\u3400-\u9fff]/);
  });
});
