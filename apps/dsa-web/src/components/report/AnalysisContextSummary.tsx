import type React from 'react';
import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type {
  AnalysisContextPackBlockStatus,
  AnalysisContextPackOverview,
  ReportLanguage,
} from '../../types/analysis';
import { resolveReportTextLanguage, type ReportTextLanguage } from '../../utils/reportLanguage';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import {
  ANALYSIS_CONTEXT_BLOCK_LABELS_ZH,
  ANALYSIS_CONTEXT_MISSING_REASON_LABELS_ZH,
  ANALYSIS_CONTEXT_STATUS_FALLBACK_GUIDANCE_ZH,
  ANALYSIS_CONTEXT_TEXT_ZH,
  ANALYSIS_CONTEXT_UNKNOWN_REASON_DETAILS_ZH,
} from '../../locales/reportComponents';
import { REPORT_COMPONENT_TEXT_ZH_TW } from '../../locales/reportComponents.zhTW.generated';
import { formatUiText, UI_TEXT, type UiTextKey } from '../../i18n/uiText';
import { cn } from '../../utils/cn';
import { StatusDot } from '../common';

interface AnalysisContextSummaryProps {
  overview?: AnalysisContextPackOverview | null;
  language?: ReportLanguage;
  /** 報告 id；改變時摘要列回到收合。 */
  recordId?: number;
}

type StatusTone = NonNullable<React.ComponentProps<typeof StatusDot>['tone']>;

export type DataStatusTier = 'ok' | 'limited' | 'unavailable' | 'notApplicable';

export interface DataStatusSummary {
  ok: number;
  limited: number;
  unavailable: number;
  notApplicable: number;
  total: number;
  tone: StatusTone;
}

const TIER_BY_STATUS: Record<string, DataStatusTier> = {
  available: 'ok',
  fallback: 'limited',
  stale: 'limited',
  estimated: 'limited',
  partial: 'limited',
  missing: 'unavailable',
  fetch_failed: 'unavailable',
  not_supported: 'notApplicable',
};

/** 把後端八種區塊狀態歸成四級；未知值一律視為未取得。 */
// eslint-disable-next-line react-refresh/only-export-components -- design.md 契約要求與元件同檔匯出，供分級測試使用
export const getDataStatusTier = (status: string): DataStatusTier =>
  Object.prototype.hasOwnProperty.call(TIER_BY_STATUS, status) ? TIER_BY_STATUS[status] : 'unavailable';

const QUALITY_TONE: Record<string, StatusTone> = {
  good: 'success',
  usable: 'neutral',
  limited: 'warning',
  poor: 'danger',
};

/** 摘要列計數由 blocks 計算（不讀 counts）；色調取自後端 dataQuality.level。 */
// eslint-disable-next-line react-refresh/only-export-components -- design.md 契約要求與元件同檔匯出，供分級測試使用
export const summarizeDataStatus = (overview: AnalysisContextPackOverview): DataStatusSummary => {
  const summary: DataStatusSummary = {
    ok: 0,
    limited: 0,
    unavailable: 0,
    notApplicable: 0,
    total: overview.blocks.length,
    tone: 'neutral',
  };
  for (const block of overview.blocks) {
    summary[getDataStatusTier(block.status)] += 1;
  }
  const level = overview.dataQuality?.level;
  if (level && QUALITY_TONE[level]) {
    summary.tone = QUALITY_TONE[level];
  } else {
    summary.tone = summary.unavailable > 0 ? 'warning' : 'neutral';
  }
  return summary;
};

const TIER_RANK: Record<DataStatusTier, number> = {
  unavailable: 0,
  limited: 1,
  notApplicable: 2,
  ok: 3,
};

const getRowTone = (status: string): StatusTone => {
  if (status === 'fetch_failed') {
    return 'danger';
  }
  const tier = getDataStatusTier(status);
  if (tier === 'ok') {
    return 'success';
  }
  if (tier === 'notApplicable') {
    return 'neutral';
  }
  return 'warning';
};

const BLOCK_LABELS: Record<ReportTextLanguage, Record<string, string>> = {
  zh: ANALYSIS_CONTEXT_BLOCK_LABELS_ZH,
  'zh-TW': REPORT_COMPONENT_TEXT_ZH_TW.analysisContext.blockLabels,
  en: {
    quote: 'quote',
    daily_bars: 'daily bars',
    technical: 'technical',
    news: 'news',
    fundamentals: 'fundamentals',
    chip: 'chip',
  },
  ko: {
    quote: '시세',
    daily_bars: '일봉',
    technical: '기술',
    news: '뉴스',
    fundamentals: '펀더멘털',
    chip: '매물대',
  },
};

const TEXT = {
  zh: ANALYSIS_CONTEXT_TEXT_ZH,
  'zh-TW': REPORT_COMPONENT_TEXT_ZH_TW.analysisContext.text,
  en: {
    eyebrow: 'DATA CONTEXT',
    title: 'Input Blocks',
    counts: 'Status Counts',
    source: 'Source',
    sourceUnavailable: 'Input source not recorded',
    warnings: 'Warnings',
    missingReasons: 'Details',
    diagnosticCode: 'Diagnostic code',
    inputScope: 'Analysis Input',
    evidenceScope: 'Shows inputs included in this LLM run, not provider run success',
    qualityScore: 'Quality',
    limitations: 'Data Limitations',
    newsResultCount: 'News Results',
    triggerSource: 'Trigger',
    qualityLevel: {
      good: 'Good',
      usable: 'Usable',
      limited: 'Limited',
      poor: 'Poor',
    },
    status: {
      available: 'Available',
      missing: 'Missing',
      not_supported: 'Not supported',
      fallback: 'Fallback',
      stale: 'Stale',
      estimated: 'Estimated',
      partial: 'Partial',
      fetch_failed: 'Fetch failed',
    },
    summaryRegionLabel: 'Data status for this analysis',
    summaryPrefix: 'Data:',
    summaryOk: '{count} OK',
    summaryLimited: '{count} limited',
    summaryUnavailable: '{count} unavailable',
    summaryNotApplicable: '{count} not applicable',
    summaryAllOk: 'All {count} OK',
    summarySeparator: ' · ',
    qualityShort: 'Quality {score}/100',
    scopeNote: 'Lists only the data included in this AI analysis, not provider run status',
    advancedTitle: 'Advanced: sources and diagnostic codes',
    warningCodes: 'Warning codes',
    reasonCodes: 'Reason codes',
    blockScore: 'Score',
    statusLabel: {
      available: 'OK',
      fallback: 'Backup source',
      stale: 'May be outdated',
      estimated: 'Estimated',
      partial: 'Partial',
      missing: 'Unavailable',
      fetch_failed: 'Fetch failed',
      not_supported: 'Not applicable',
      unknown: 'Unknown status',
    },
  },
  ko: {
    eyebrow: '데이터 컨텍스트',
    title: '입력 데이터 블록',
    counts: '상태 카운트',
    source: '출처',
    sourceUnavailable: '입력 출처 기록 없음',
    warnings: '경고',
    missingReasons: '설명',
    diagnosticCode: '진단 코드',
    inputScope: '이번 분석 입력',
    evidenceScope: '이번 LLM 입력에 포함된 항목만 표시하며, 데이터 소스 실행 성공과는 다릅니다',
    qualityScore: '품질 점수',
    limitations: '데이터 한계',
    newsResultCount: '뉴스 결과 수',
    triggerSource: '트리거',
    qualityLevel: {
      good: '양호',
      usable: '사용 가능',
      limited: '제한적',
      poor: '미흡',
    },
    status: {
      available: '사용 가능',
      missing: '누락',
      not_supported: '미지원',
      fallback: '강등',
      stale: '만료',
      estimated: '추정',
      partial: '부분 사용',
      fetch_failed: '수집 실패',
    },
    summaryRegionLabel: '이번 분석 데이터 상태',
    summaryPrefix: '분석 데이터:',
    summaryOk: '{count}개 정상',
    summaryLimited: '{count}개 제한',
    summaryUnavailable: '{count}개 미수집',
    summaryNotApplicable: '{count}개 해당 없음',
    summaryAllOk: '{count}개 모두 정상',
    summarySeparator: ' · ',
    qualityShort: '품질 {score}/100',
    scopeNote: '이번 AI 분석에 포함된 데이터만 표시하며 데이터 소스 실행 상태와는 다릅니다',
    advancedTitle: '고급: 출처 및 진단 코드',
    warningCodes: '경고 코드',
    reasonCodes: '원인 코드',
    blockScore: '점수',
    statusLabel: {
      available: '정상',
      fallback: '대체 소스',
      stale: '오래된 데이터일 수 있음',
      estimated: '추정치',
      partial: '일부만 수집',
      missing: '미수집',
      fetch_failed: '수집 실패',
      not_supported: '해당 없음',
      unknown: '알 수 없는 상태',
    },
  },
} as const;

const MISSING_REASON_LABELS: Record<ReportTextLanguage, Record<string, string>> = {
  zh: ANALYSIS_CONTEXT_MISSING_REASON_LABELS_ZH,
  'zh-TW': REPORT_COMPONENT_TEXT_ZH_TW.analysisContext.missingReasons,
  en: {
    daily_bars_missing: 'Daily bars were not included, so technical indicators may be incomplete; check the daily data source, network, or rate limits and rerun',
    news_context_missing: 'News was not included in this LLM run, so the conclusion did not use news context; related news on the report page is loaded separately and does not indicate that it was used in this analysis. Check search configuration, network, or rate limits and rerun',
    realtime_quote_missing: 'Real-time quotes were not included, so price-related conclusions may be limited; check the quote source, network, or rate limits and rerun',
    trend_result_missing: 'Technical analysis was not included, so the technical view may be incomplete; check daily-bar completeness and rerun',
    fundamental_context_missing: 'Fundamentals were not included, so the conclusion did not use fundamental data; check the data source, network, or rate limits and rerun',
    fundamental_pipeline_failed: 'Fundamental retrieval failed and this analysis did not use fundamental data; check the data-source configuration, network, or rate limits and rerun',
    fundamentals_not_supported: 'Fundamental data is not supported for this market or symbol and was not used; cross-check other indicators',
    fundamental_coverage_missing: 'Fundamental coverage was not included, so some financial context may be missing; check source coverage and rerun',
    fundamental_source_chain_missing: 'Fundamental source-chain metadata was not recorded; use the current status to determine whether fundamentals were included, and review the source and warnings for provenance',
    chip_distribution_missing: 'Chip distribution was not included and was not used in the conclusion; confirm support for this market or symbol',
    chip_not_supported: 'Chip data is not supported for this market or symbol and was not used; cross-check other indicators',
    today_missing: 'Today\'s data was not included, so intraday conclusions may be limited; cross-check real-time quotes and rerun',
    yesterday_missing: 'Yesterday\'s data was not included, so daily comparisons may be incomplete; wait for the source to update and rerun',
  },
  ko: {
    daily_bars_missing: '일봉이 포함되지 않아 기술 지표가 불완전할 수 있습니다. 일봉 소스, 네트워크 또는 제한을 확인한 후 다시 분석하세요',
    news_context_missing: '뉴스가 이번 LLM 분석에 포함되지 않아 결론에 뉴스 맥락이 반영되지 않았습니다. 보고서 페이지의 관련 뉴스는 별도 API에서 불러오며, 표시 여부가 이번 분석에 사용되었음을 의미하지는 않습니다. 검색 설정, 네트워크 또는 제한을 확인한 후 다시 분석하세요',
    realtime_quote_missing: '실시간 시세가 포함되지 않아 가격 관련 결론이 제한될 수 있습니다. 시세 소스, 네트워크 또는 제한을 확인한 후 다시 분석하세요',
    trend_result_missing: '기술 분석 결과가 포함되지 않아 기술적 판단이 불완전할 수 있습니다. 일봉 완전성을 확인한 후 다시 분석하세요',
    fundamental_context_missing: '펀더멘털이 포함되지 않아 결론에 펀더멘털 데이터가 반영되지 않았습니다. 데이터 소스, 네트워크 또는 제한을 확인한 후 다시 분석하세요',
    fundamental_pipeline_failed: '펀더멘털 수집에 실패해 이번 분석에서 사용되지 않았습니다. 데이터 소스 설정, 네트워크 또는 제한을 확인한 후 다시 분석하세요',
    fundamentals_not_supported: '현재 시장 또는 종목은 펀더멘털 데이터를 지원하지 않아 분석에 사용되지 않았습니다. 다른 지표와 함께 판단하세요',
    fundamental_coverage_missing: '펀더멘털 커버리지가 포함되지 않아 일부 재무 맥락이 빠질 수 있습니다. 소스 범위를 확인한 후 다시 분석하세요',
    fundamental_source_chain_missing: '펀더멘털 소스 체인 메타데이터가 기록되지 않았습니다. 펀더멘털 포함 여부는 현재 상태를 기준으로 판단하고 출처와 경고를 함께 확인하세요',
    chip_distribution_missing: '매물대 데이터가 포함되지 않아 결론에 반영되지 않았습니다. 현재 시장 또는 종목의 지원 여부를 확인하세요',
    chip_not_supported: '현재 시장 또는 종목은 매물대 데이터를 지원하지 않아 분석에 사용되지 않았습니다. 다른 지표와 함께 판단하세요',
    today_missing: '당일 데이터가 포함되지 않아 장중 판단이 제한될 수 있습니다. 실시간 시세와 대조한 후 다시 분석하세요',
    yesterday_missing: '전일 데이터가 포함되지 않아 일봉 비교가 불완전할 수 있습니다. 소스 갱신 후 다시 분석하세요',
  },
};

const UNKNOWN_REASON_DETAILS: Record<ReportTextLanguage, string> = {
  zh: ANALYSIS_CONTEXT_UNKNOWN_REASON_DETAILS_ZH,
  'zh-TW': REPORT_COMPONENT_TEXT_ZH_TW.analysisContext.unknownReasonDetails,
  en: 'No specific reason was recorded; review the status, source, and warnings',
  ko: '명확한 원인이 기록되지 않았습니다. 상태, 출처 및 경고를 함께 확인하세요',
};

const STATUS_FALLBACK_GUIDANCE: Record<
  ReportTextLanguage,
  Partial<Record<AnalysisContextPackBlockStatus, string>>
> = {
  zh: ANALYSIS_CONTEXT_STATUS_FALLBACK_GUIDANCE_ZH,
  'zh-TW': REPORT_COMPONENT_TEXT_ZH_TW.analysisContext.statusFallbackGuidance,
  en: {
    missing: 'Data was not included, so related conclusions may be incomplete; check the data source, configuration, or network and rerun',
    fetch_failed: 'Data retrieval failed and this analysis did not use the data; check the source, network, or rate limits and rerun',
    not_supported: 'This data is not supported for the current market or symbol and was not used; cross-check other indicators',
    fallback: 'This analysis used a fallback data path; review the result against its source and warnings',
    stale: 'This analysis used data that may not be current; check the timestamp and rerun if needed',
    estimated: 'This analysis used estimated data; cross-check the result against source data',
    partial: 'Only part of the data was included, so related conclusions may be incomplete; check warnings and the data source and rerun',
  },
  ko: {
    missing: '데이터가 포함되지 않아 관련 결론이 불완전할 수 있습니다. 데이터 소스, 설정 또는 네트워크를 확인한 후 다시 분석하세요',
    fetch_failed: '데이터 수집에 실패해 이번 분석에서 사용되지 않았습니다. 데이터 소스, 네트워크 또는 제한을 확인한 후 다시 분석하세요',
    not_supported: '현재 시장 또는 종목은 이 데이터를 지원하지 않아 분석에 사용되지 않았습니다. 다른 지표와 함께 판단하세요',
    fallback: '이번 분석은 대체 데이터 경로를 사용했습니다. 출처와 경고를 기준으로 결과를 검토하세요',
    stale: '이번 분석은 최신이 아닐 수 있는 데이터를 사용했습니다. 갱신 시각을 확인하고 필요하면 다시 분석하세요',
    estimated: '이번 분석은 추정 데이터를 사용했습니다. 원본 데이터와 결과를 교차 확인하세요',
    partial: '데이터의 일부만 포함되어 관련 결론이 불완전할 수 있습니다. 경고와 데이터 소스를 확인한 후 다시 분석하세요',
  },
};

type SummaryText = (typeof TEXT)[ReportTextLanguage];

const isFullWidthLanguage = (language: ReportTextLanguage): boolean =>
  language === 'zh' || language === 'zh-TW';

/** Punctuation copy for the report language: full-width languages use the zh separators, others the en ones. */
const punctuation = (language: ReportTextLanguage, key: UiTextKey, params?: Record<string, string>): string =>
  formatUiText(UI_TEXT[isFullWidthLanguage(language) ? 'zh' : 'en'][key], params);

const getStatusLabel = (text: SummaryText, status: string): string => {
  const labels = text.statusLabel as Record<string, string>;
  return Object.prototype.hasOwnProperty.call(labels, status) && status !== 'unknown'
    ? labels[status]
    : labels.unknown;
};

const formatLimitation = (
  value: string,
  language: ReportTextLanguage,
  text: SummaryText,
): string => {
  const [rawKey, ...statusParts] = value.split(':');
  if (!rawKey || statusParts.length === 0) {
    return value;
  }

  const key = rawKey.trim();
  const status = statusParts.join(':').trim();
  if (!key || !status) {
    return value;
  }

  const label = BLOCK_LABELS[language][key] || key;
  const statusLabel = getStatusLabel(text, status);
  return `${punctuation(language, 'common.labelPrefix', { label })}${statusLabel}`;
};

/** 白話說明，不附診斷碼（代碼只在「進階」出現）。 */
const describeBlock = (
  status: string,
  missingReasons: string[] | undefined,
  language: ReportTextLanguage,
): string => {
  const guidance = (STATUS_FALLBACK_GUIDANCE[language] as Record<string, string | undefined>)[status];
  const details = (missingReasons || []).map((reason) => MISSING_REASON_LABELS[language][reason]
    || guidance
    || UNKNOWN_REASON_DETAILS[language]);
  const unique = Array.from(new Set(details));
  if (unique.length === 0) {
    return guidance || UNKNOWN_REASON_DETAILS[language];
  }
  return unique.join(punctuation(language, 'common.clauseSeparator'));
};

export const AnalysisContextSummary: React.FC<AnalysisContextSummaryProps> = ({
  overview,
  language = 'zh',
  recordId,
}) => {
  const { language: uiLanguage } = useUiLanguage();
  const reportLanguage = resolveReportTextLanguage(uiLanguage, language);
  const text = TEXT[reportLanguage];
  const detailsId = useId();
  // 每次換報告（含 A → B → A）都回到收合：recordId 變動時在 render 中重設，不需 effect。
  const [expanded, setExpanded] = useState(false);
  const [shownRecordId, setShownRecordId] = useState(recordId);
  if (shownRecordId !== recordId) {
    setShownRecordId(recordId);
    setExpanded(false);
  }

  if (!overview || !overview.blocks?.length) {
    return null;
  }

  const summary = summarizeDataStatus(overview);
  const fullWidth = isFullWidthLanguage(reportLanguage);
  const colon = punctuation(reportLanguage, 'common.labelPrefix', { label: '' });
  const clauseSeparator = punctuation(reportLanguage, 'common.clauseSeparator');
  const countText = summary.ok === summary.total
    ? formatUiText(text.summaryAllOk, { count: summary.total })
    : [
      formatUiText(text.summaryOk, { count: summary.ok }),
      summary.limited > 0 ? formatUiText(text.summaryLimited, { count: summary.limited }) : null,
      summary.unavailable > 0 ? formatUiText(text.summaryUnavailable, { count: summary.unavailable }) : null,
      summary.notApplicable > 0 ? formatUiText(text.summaryNotApplicable, { count: summary.notApplicable }) : null,
    ].filter((item): item is string => Boolean(item)).join(text.summarySeparator);

  const quality = overview.dataQuality;
  const hasScore = typeof quality?.overallScore === 'number';
  const qualityLevel = quality?.level || undefined;
  const qualityLabel = qualityLevel ? text.qualityLevel[qualityLevel] : undefined;
  const limitations = quality?.limitations?.map((item) => formatLimitation(item, reportLanguage, text)) || [];
  const triggerSource = overview.metadata?.triggerSource?.trim();
  const newsResultCount = overview.metadata?.newsResultCount;

  const sortedBlocks = overview.blocks
    .map((block, index) => ({ block, index, tier: getDataStatusTier(block.status) }))
    .sort((left, right) => TIER_RANK[left.tier] - TIER_RANK[right.tier] || left.index - right.index);

  const getBlockLabel = (key: string, fallback: string) => BLOCK_LABELS[reportLanguage][key] || fallback;

  return (
    <section data-testid="analysis-context-summary" aria-label={text.summaryRegionLabel}>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={detailsId}
        onClick={() => setExpanded((value) => !value)}
        className="flex w-full min-h-11 sm:min-h-10 items-center gap-2 rounded-[var(--radius)] border border-subtle bg-card/60 px-3 py-2 text-left text-sm transition-colors hover:bg-hover active:bg-hover motion-reduce:transition-none"
      >
        <StatusDot tone={summary.tone} className="h-2 w-2" data-testid="analysis-context-summary-dot" />
        <span className="hidden shrink-0 text-secondary-text sm:inline">{text.summaryPrefix}</span>
        {/* 半形語言在文字層補空格（flex 中不影響版面），讓報讀器與純文字讀成 "Data: 3 OK" */}
        {fullWidth ? null : ' '}
        <span className="min-w-0 flex-1 truncate text-foreground">{countText}</span>
        {hasScore ? (
          <span className="hidden shrink-0 font-mono text-xs text-muted-text sm:inline" data-figure="">
            {formatUiText(text.qualityShort, { score: quality?.overallScore ?? '' })}
          </span>
        ) : null}
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-muted-text transition-transform motion-reduce:transition-none',
            expanded ? 'rotate-180' : '',
          )}
          aria-hidden="true"
        />
      </button>

      {expanded ? (
        <div id={detailsId} className="mt-2 rounded-[var(--radius)] border border-subtle bg-card/60 px-3 py-3">
          <p className="text-xs text-muted-text">{text.scopeNote}</p>

          <ul className="mt-2 divide-y divide-subtle">
            {sortedBlocks.map(({ block, tier }) => (
              <li
                key={block.key}
                className="grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-1 py-2 sm:grid-cols-[6rem_8rem_1fr]"
              >
                <span className="text-sm text-foreground">{getBlockLabel(block.key, block.label)}</span>
                <span className="flex items-center gap-1.5 text-sm text-secondary-text">
                  <StatusDot tone={getRowTone(block.status)} className="h-1.5 w-1.5" />
                  {getStatusLabel(text, block.status)}
                </span>
                {tier !== 'ok' ? (
                  <span className="col-span-2 text-xs leading-5 text-muted-text sm:col-span-1">
                    {describeBlock(block.status, block.missingReasons, reportLanguage)}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>

          <details className="mt-3 group/advanced">
            <summary className="cursor-pointer rounded text-xs text-secondary-text">
              {text.advancedTitle}
            </summary>
            <div className="mt-2 space-y-1 text-xs text-muted-text">
              {hasScore ? (
                <p>
                  {text.qualityScore}{colon}{quality?.overallScore}/100{qualityLabel ? ` ${qualityLabel}` : ''}
                </p>
              ) : null}
              {triggerSource ? (
                <p>{text.triggerSource}{colon}<code className="font-mono">{triggerSource}</code></p>
              ) : null}
              {typeof newsResultCount === 'number' ? (
                <p>{text.newsResultCount}{colon}{newsResultCount}</p>
              ) : null}
              {limitations.length ? (
                <p>{text.limitations}{colon}{limitations.join(punctuation(reportLanguage, 'common.enumSeparator'))}</p>
              ) : null}
              {overview.warnings?.length ? (
                <p>{text.warnings}{colon}<code className="font-mono">{overview.warnings.join(', ')}</code></p>
              ) : null}
              {overview.blocks.map((block) => {
                const blockScore = quality?.blockScores?.[block.key];
                const isKnownStatus = Object.prototype.hasOwnProperty.call(TIER_BY_STATUS, block.status);
                return (
                  <p key={block.key} data-testid={`analysis-context-advanced-${block.key}`}>
                    <span className="text-secondary-text">{getBlockLabel(block.key, block.label)}</span>
                    {' — '}
                    {text.source}{colon}
                    {block.source ? <code className="font-mono">{block.source}</code> : text.sourceUnavailable}
                    {!isKnownStatus ? (
                      <>{clauseSeparator}<code className="font-mono">{block.status}</code></>
                    ) : null}
                    {block.warnings?.length ? (
                      <>{clauseSeparator}{text.warningCodes}{colon}<code className="font-mono">{block.warnings.join(', ')}</code></>
                    ) : null}
                    {block.missingReasons?.length ? (
                      <>{clauseSeparator}{text.reasonCodes}{colon}<code className="font-mono">{block.missingReasons.join(', ')}</code></>
                    ) : null}
                    {typeof blockScore === 'number' ? (
                      <>{clauseSeparator}{text.blockScore}{colon}{blockScore}</>
                    ) : null}
                  </p>
                );
              })}
            </div>
          </details>
        </div>
      ) : null}
    </section>
  );
};
