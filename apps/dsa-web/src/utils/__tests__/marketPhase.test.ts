import { describe, expect, it } from 'vitest';
import {
  getMarketPhaseSummaryLabel,
  getMarketPhaseSummaryValue,
  getPartialBarLabel,
  getRequestedPhaseLabel,
} from '../marketPhase';
import type { MarketPhaseSummary } from '../../types/analysis';

const makeSummary = (overrides: Partial<MarketPhaseSummary>): MarketPhaseSummary => ({
  phase: 'intraday',
  warnings: [],
  ...overrides,
});

const summary = makeSummary({ market: 'cn' });

describe('marketPhase labels', () => {
  it('keeps zh / en / ko output unchanged', () => {
    expect(getMarketPhaseSummaryLabel(summary, 'zh')).toBe('市场阶段: CN · 盘中');
    expect(getMarketPhaseSummaryLabel(summary, 'en')).toBe('Market phase: CN · Intraday');
    expect(getMarketPhaseSummaryLabel(summary, 'ko')).toBe('시장 단계: CN · 장중');
    expect(getRequestedPhaseLabel('auto', 'zh')).toBe('请求阶段: 自动阶段');
    expect(getRequestedPhaseLabel('auto', 'en')).toBe('Requested phase: Auto');
    expect(getPartialBarLabel('zh')).toBe('日线未完成');
    expect(getPartialBarLabel(undefined)).toBe('日线未完成');
  });

  it('returns Traditional Chinese labels for zh-TW', () => {
    expect(getMarketPhaseSummaryLabel(summary, 'zh-TW')).toBe('市場階段: CN · 盤中');
    expect(getMarketPhaseSummaryValue(makeSummary({ market: 'hk', phase: 'closing_auction' }), 'zh-TW')).toBe('HK · 臨近收盤');
    expect(getRequestedPhaseLabel('postmarket', 'zh-TW')).toBe('請求階段: 盤後');
    expect(getPartialBarLabel('zh-TW')).toBe('日線未完成');
  });

  it('returns the phase value without the prefix', () => {
    expect(getMarketPhaseSummaryValue(summary, 'zh')).toBe('CN · 盘中');
    expect(getMarketPhaseSummaryValue(makeSummary({ phase: 'non_trading' }), 'en')).toBe('Non-trading');
    expect(getMarketPhaseSummaryValue(null, 'zh-TW')).toBeNull();
  });
});
