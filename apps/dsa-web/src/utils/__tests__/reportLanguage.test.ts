import { describe, expect, it } from 'vitest';

import {
  getReportText,
  normalizeReportLanguage,
  normalizeReportTextLanguage,
  resolveReportTextLanguage,
} from '../reportLanguage';
import { getSentimentLabel } from '../../types/analysis';

describe('reportLanguage ko support', () => {
  it('normalizes ko and falls back to zh for unknown', () => {
    expect(normalizeReportLanguage('ko')).toBe('ko');
    expect(normalizeReportLanguage('en')).toBe('en');
    expect(normalizeReportLanguage('fr')).toBe('zh');
    expect(normalizeReportLanguage(undefined)).toBe('zh');
  });

  it('returns Korean report copy for ko', () => {
    const ko = getReportText('ko');
    expect(ko.keyInsights).toBe('핵심 인사이트');
    expect(ko.actionAdvice).toBe('대응 전략');
    expect(ko.fullReport).toBe('전체 분석 리포트');
  });

  it('keeps zh/en report copy unchanged', () => {
    expect(getReportText('zh').keyInsights).toBe('核心洞察');
    expect(getReportText('en').keyInsights).toBe('KEY INSIGHTS');
  });

  it('returns Korean sentiment labels by band', () => {
    expect(getSentimentLabel(90, 'ko')).toBe('매우 낙관');
    expect(getSentimentLabel(50, 'ko')).toBe('중립');
    expect(getSentimentLabel(10, 'ko')).toBe('매우 비관');
    expect(getSentimentLabel(90, 'en')).toBe('Very Bullish');
  });
});

describe('reportLanguage zh-TW labels', () => {
  it('keeps backend report language normalization unchanged for zh-TW', () => {
    expect(normalizeReportLanguage('zh-TW')).toBe('zh');
    expect(normalizeReportTextLanguage('zh-TW')).toBe('zh-TW');
    expect(normalizeReportTextLanguage('zh')).toBe('zh');
  });

  it('returns Traditional Chinese report labels for zh-TW', () => {
    const zhTw = getReportText('zh-TW');
    expect(zhTw.stopLoss).toBe('停損價位');
    expect(zhTw.takeProfit).toBe('停利目標');
    expect(zhTw.fullReport).toBe('完整分析報告');
    expect(getReportText('zh').stopLoss).toBe('止损价位');
  });
});

describe('resolveReportTextLanguage', () => {
  // spec Example 表：介面 × 報告語言 → 報告區標籤語言
  it.each([
    { ui: 'zh-TW', report: 'zh', expected: 'zh-TW', stopLoss: '停損價位' },
    { ui: 'zh', report: 'zh', expected: 'zh', stopLoss: '止损价位' },
    { ui: 'en', report: 'zh', expected: 'en', stopLoss: 'Stop Loss' },
    { ui: 'zh-TW', report: 'en', expected: 'en', stopLoss: 'Stop Loss' },
    { ui: 'zh-TW', report: 'ko', expected: 'ko', stopLoss: '손절가' },
  ] as const)('ui=$ui report=$report → $expected', ({ ui, report, expected, stopLoss }) => {
    const resolved = resolveReportTextLanguage(ui, report);
    expect(resolved).toBe(expected);
    expect(getReportText(resolved).stopLoss).toBe(stopLoss);
  });

  it('normalizes missing or unknown report languages to zh before resolving', () => {
    expect(resolveReportTextLanguage('zh-TW', undefined)).toBe('zh-TW');
    expect(resolveReportTextLanguage('zh-TW', 'fr')).toBe('zh-TW');
    expect(resolveReportTextLanguage('en', null)).toBe('en');
    expect(resolveReportTextLanguage('zh', undefined)).toBe('zh');
  });
});
