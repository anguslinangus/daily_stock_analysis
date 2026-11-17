import type {
  AnalysisPhase,
  MarketPhaseSummary,
  MarketPhaseValue,
  ReportLanguage,
} from '../types/analysis';
import { normalizeReportLanguage, type ReportTextLanguage } from './reportLanguage';
import { MARKET_PHASE_TEXT_ZH_TW } from './marketPhase.zhTW.generated';

export type MarketPhaseText = {
  requestPhaseLabels: Record<AnalysisPhase, string>;
  marketPhaseLabels: Record<MarketPhaseValue, string>;
  requestPrefix: string;
  finalPrefix: string;
  partialBar: string;
};

/**
 * 簡體（zh）來源：scripts/generate-zh-tw.mjs 讀取此結構並產生 marketPhase.zhTW.generated.ts（台灣繁體）。
 * 此模組不得在求值時讀取生成檔的巢狀欄位（產生腳本以空物件替代生成檔）。
 */
export const MARKET_PHASE_TEXT_ZH_SOURCE: MarketPhaseText = {
  requestPhaseLabels: {
    auto: '自动阶段',
    premarket: '盘前',
    intraday: '盘中',
    postmarket: '盘后',
  },
  marketPhaseLabels: {
    premarket: '盘前',
    intraday: '盘中',
    lunch_break: '午间休市',
    closing_auction: '临近收盘',
    postmarket: '盘后',
    non_trading: '非交易日',
    unknown: '阶段未知',
  },
  requestPrefix: '请求阶段',
  finalPrefix: '市场阶段',
  partialBar: '日线未完成',
};

const MARKET_PHASE_TEXT: Record<ReportLanguage, MarketPhaseText> = {
  zh: MARKET_PHASE_TEXT_ZH_SOURCE,
  en: {
    requestPhaseLabels: {
      auto: 'Auto',
      premarket: 'Pre-market',
      intraday: 'Intraday',
      postmarket: 'Post-market',
    },
    marketPhaseLabels: {
      premarket: 'Pre-market',
      intraday: 'Intraday',
      lunch_break: 'Lunch break',
      closing_auction: 'Near close',
      postmarket: 'Post-market',
      non_trading: 'Non-trading',
      unknown: 'Unknown phase',
    },
    requestPrefix: 'Requested phase',
    finalPrefix: 'Market phase',
    partialBar: 'Partial bar',
  },
  ko: {
    requestPhaseLabels: {
      auto: '자동 단계',
      premarket: '장 시작 전',
      intraday: '장중',
      postmarket: '장 마감 후',
    },
    marketPhaseLabels: {
      premarket: '장 시작 전',
      intraday: '장중',
      lunch_break: '점심 휴장',
      closing_auction: '마감 임박',
      postmarket: '장 마감 후',
      non_trading: '비거래일',
      unknown: '단계 불명',
    },
    requestPrefix: '요청 단계',
    finalPrefix: '시장 단계',
    partialBar: '일봉 미완성',
  },
};

/**
 * 'zh-TW' 取台灣繁體；其餘沿用 normalizeReportLanguage（zh / en / ko，未知值回退 zh）。
 */
const getMarketPhaseText = (language?: ReportTextLanguage | string | null): MarketPhaseText =>
  language === 'zh-TW' ? MARKET_PHASE_TEXT_ZH_TW : MARKET_PHASE_TEXT[normalizeReportLanguage(language)];

export const getRequestedPhaseLabel = (
  phase?: AnalysisPhase | null,
  language?: ReportTextLanguage | string | null,
): string | null => {
  if (!phase) {
    return null;
  }

  const text = getMarketPhaseText(language);
  const label = text.requestPhaseLabels[phase];
  if (!label) {
    return null;
  }

  return `${text.requestPrefix}: ${label}`;
};

/**
 * 市場階段值（不含「市場階段:」前綴），例如 `CN · 盤中`。
 */
export const getMarketPhaseSummaryValue = (
  summary?: MarketPhaseSummary | null,
  language?: ReportTextLanguage | string | null,
): string | null => {
  if (!summary) {
    return null;
  }

  const phaseLabel = getMarketPhaseText(language).marketPhaseLabels[summary.phase];
  if (!phaseLabel) {
    return null;
  }

  const market = (summary.market || '').trim().toUpperCase();
  return market ? `${market} · ${phaseLabel}` : phaseLabel;
};

export const getMarketPhaseSummaryLabel = (
  summary?: MarketPhaseSummary | null,
  language?: ReportTextLanguage | string | null,
): string | null => {
  const value = getMarketPhaseSummaryValue(summary, language);
  if (value === null) {
    return null;
  }

  return `${getMarketPhaseText(language).finalPrefix}: ${value}`;
};

export const getPartialBarLabel = (language?: ReportTextLanguage | string | null): string =>
  getMarketPhaseText(language).partialBar;
