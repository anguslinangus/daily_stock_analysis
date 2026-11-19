import type React from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, Clipboard, FileText, ShieldAlert, Workflow } from 'lucide-react';
import { historyApi } from '../../api/history';
import { formatUiText, UI_TEXT, type UiLanguage } from '../../i18n/uiText';
import type {
  AnalysisReport,
  MarketReviewPayload,
  MarketReviewPayloadSection,
  ReportLanguage,
} from '../../types/analysis';
import { markdownToPlainText } from '../../utils/markdown';
import { getReportText, resolveReportTextLanguage, type ReportTextLanguage } from '../../utils/reportLanguage';
import { stripLeadingEmoji } from '../../utils/reportDesk';
import { cn } from '../../utils/cn';
import { formatEquivalent, fxStatusLabel, needsEquivalent } from '../../utils/currencyFormat';
import { formatSignedFigure, MISSING_FIGURE, signedToneClass } from '../../utils/signedNumber';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { MARKET_REVIEW_TEXT_ZH } from '../../locales/reportComponents';
import { MARKET_REVIEW_ROW_LABELS } from '../../locales/featureText';
import { MARKET_REVIEW_HISTORY_CODE } from '../../utils/marketReviewRow';
import { REPORT_COMPONENT_TEXT_ZH_TW } from '../../locales/reportComponents.zhTW.generated';
import { Card } from '../common';
import { Tooltip } from '../common/Tooltip';
import { DeskPanel } from './DeskPanel';
import { ReportMarkdownBody } from './ReportMarkdownBody';
import { ScoreSegments } from './ScoreSegmentBar';
import { ShareImageButton } from './ShareImageButton';

interface MarketReviewReportViewProps {
  report?: AnalysisReport;
  recordId?: number;
  content?: string;
  payload?: MarketReviewPayload | null;
  reportLanguage?: ReportLanguage;
  className?: string;
  onOpenRunFlow?: (recordId: number) => void;
}

type CopyType = 'markdown' | 'text';
type LoadedMarkdown = {
  recordId: number;
  content: string;
};
type LoadError = {
  recordId: number;
  message: string;
};
type MarketReviewSection = {
  id: string;
  title: string;
  content: string;
};
type StructuredMarketData = {
  id: string;
  title?: string;
  breadth?: MarketReviewPayload['breadth'];
  indices: NonNullable<MarketReviewPayload['indices']>;
  sectors?: MarketReviewPayload['sectors'];
  concepts?: MarketReviewPayload['concepts'];
};

const isMarketReviewPayload = (value: unknown): value is MarketReviewPayload =>
  Boolean(value && typeof value === 'object');

const TOP_HEADING_PATTERN = /^\s*#\s+(.+?)\s*(?:\n+|$)/;
const SECTION_HEADING_PATTERN = /^(#{2,3})\s+(.+?)\s*$/gm;

const normalizeHeading = (value: string): string =>
  value.trim().replace(/\s+/g, ' ').toLowerCase();

const stripTopHeading = (markdown: string, title?: string): string => {
  const match = markdown.match(TOP_HEADING_PATTERN);
  if (!match) {
    return markdown.trim();
  }

  const heading = normalizeHeading(match[1]);
  const reportTitle = normalizeHeading(title || '');
  // zh-match: generic market review headings written by the backend
  const genericTitles = new Set([
    'market review',
    '大盘复盘',
    '大盘复盘详情',
    'a股市场复盘',
    'a 股市场复盘',
  ]);

  if (heading === reportTitle || genericTitles.has(heading)) {
    return markdown.slice(match[0].length).trim();
  }

  return markdown.trim();
};

const splitMarketReviewSections = (
  markdown: string,
  labels: { fullReviewSection: string; overviewSection: string },
): MarketReviewSection[] => {
  const matches = Array.from(markdown.matchAll(SECTION_HEADING_PATTERN));
  if (matches.length === 0) {
    return [{
      id: 'full-review',
      title: labels.fullReviewSection,
      content: markdown,
    }];
  }

  const intro = markdown.slice(0, matches[0].index).trim();
  const sections: MarketReviewSection[] = intro
    ? [{
        id: 'overview',
        title: labels.overviewSection,
        content: intro,
      }]
    : [];

  matches.forEach((match, index) => {
    const start = (match.index ?? 0) + match[0].length;
    const end = index + 1 < matches.length ? matches[index + 1].index ?? markdown.length : markdown.length;
    const title = match[2].trim();
    const content = markdown.slice(start, end).trim();
    if (!content) {
      return;
    }
    sections.push({
      id: `${index}-${normalizeHeading(title).replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').replace(/^-|-$/g, '') || 'section'}`,
      title,
      content,
    });
  });

  return sections;
};

const getPayloadSections = (payload?: MarketReviewPayload | null): MarketReviewSection[] => {
  if (!payload) {
    return [];
  }

  if (payload.markets) {
    return Object.entries(payload.markets).flatMap(([region, marketPayload]) => {
      const marketTitle = marketPayload.title || region.toUpperCase();
      return getPayloadSections(marketPayload).map((section) => ({
        ...section,
        id: `${region}-${section.id}`,
        title: `${marketTitle} / ${section.title}`,
      }));
    });
  }

  const payloadTitle = normalizeHeading(payload.title || '');
  return (payload.sections || [])
    .filter((section: MarketReviewPayloadSection) => section.markdown?.trim())
    .filter((section: MarketReviewPayloadSection) => normalizeHeading(section.title || '') !== payloadTitle)
    .map((section, index) => ({
      id: `${section.key || index}-${normalizeHeading(section.title).replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-') || 'section'}`,
      title: section.title || '',
      content: section.markdown,
    }));
};

const hasRankingRows = (rankings?: MarketReviewPayload['sectors']): boolean =>
  Boolean(rankings?.top?.length || rankings?.bottom?.length);

const hasStructuredMarketData = (payload?: MarketReviewPayload | null): boolean =>
  Boolean(payload?.breadth || payload?.indices?.length || hasRankingRows(payload?.sectors) || hasRankingRows(payload?.concepts));

const getStructuredMarketData = (payload?: MarketReviewPayload | null): StructuredMarketData[] => {
  if (!payload) {
    return [];
  }

  if (payload.markets) {
    return Object.entries(payload.markets)
      .filter(([, marketPayload]) => hasStructuredMarketData(marketPayload))
      .map(([region, marketPayload]) => ({
        id: region,
        title: marketPayload.title || region.toUpperCase(),
        breadth: marketPayload.breadth,
        indices: marketPayload.indices || [],
        sectors: marketPayload.sectors,
        concepts: marketPayload.concepts,
      }));
  }

  if (!hasStructuredMarketData(payload)) {
    return [];
  }

  return [{
    id: payload.region || 'market',
    title: payload.title,
    breadth: payload.breadth,
    indices: payload.indices || [],
    sectors: payload.sectors,
    concepts: payload.concepts,
  }];
};

const coerceFiniteNumber = (value: unknown): number | null => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === 'string' && value.trim()) {
    const normalizedValue = value.trim().replace(/,/g, '');
    const numericText = normalizedValue.endsWith('%')
      ? normalizedValue.slice(0, -1).trim()
      : normalizedValue;
    const parsed = Number(numericText);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
};

/** A level (index point, amount): no `+`, U+2212 for a negative, `—` when missing. */
const formatUnsignedLevel = (numericValue: number, decimals: number): string => {
  const text = numericValue.toFixed(decimals);
  if (!text.startsWith('-')) return text;
  return Number(text) === 0 ? text.slice(1) : `\u2212${text.slice(1)}`;
};

const formatMarketNumber = (value: unknown, options?: { zeroAsMissing?: boolean }): string => {
  const numericValue = coerceFiniteNumber(value);
  if (numericValue === null || (options?.zeroAsMissing && numericValue === 0)) {
    return MISSING_FIGURE;
  }
  return formatUnsignedLevel(numericValue, 2);
};

const formatMarketCount = (value: unknown): string => {
  const numericValue = coerceFiniteNumber(value);
  return numericValue === null ? MISSING_FIGURE : formatUnsignedLevel(numericValue, 0);
};

const formatMarketAmount = (value: unknown, unit?: string): string => {
  const formattedValue = formatMarketNumber(value);
  if (formattedValue === MISSING_FIGURE) {
    return MISSING_FIGURE;
  }
  return unit ? `${formattedValue} ${unit}` : formattedValue;
};

/** Base currency equivalent of the aggregate turnover (`≈ $171.5B`), '' when native equals base. */
const turnoverEquivalent = (breadth: MarketReviewPayload['breadth'], language: UiLanguage): string => {
  if (!breadth || !breadth.fxStatus || !needsEquivalent(breadth.nativeCurrency, breadth.baseCurrency)) return '';
  if (coerceFiniteNumber(breadth.totalAmount) === null) return '';
  return formatEquivalent({
    nativeAmount: breadth.totalAmountBase ?? null,
    rate: breadth.fxStatus === 'missing' || breadth.totalAmountBase == null ? null : 1,
    fxStatus: breadth.fxStatus,
    baseCurrency: breadth.baseCurrency,
    language,
    compact: true,
  }) || fxStatusLabel('missing', language);
};

/** A change percent: `+0.44%` / `−0.40%` / `0.00%`, `—` when missing. */
const formatMarketPercent = (value: unknown): string => (
  formatSignedFigure(coerceFiniteNumber(value), 2, { grouping: false, suffix: '%' })
);

const formatMarketHighLow = (high: unknown, low: unknown): string => {
  const highText = formatMarketNumber(high, { zeroAsMissing: true });
  const lowText = formatMarketNumber(low, { zeroAsMissing: true });
  return highText === MISSING_FIGURE && lowText === MISSING_FIGURE ? MISSING_FIGURE : `${highText} / ${lowText}`;
};

/** Text color of a figure cell: muted for the em dash, otherwise `fallback`. */
const figureToneClass = (text: string, fallback: string): string => (text === MISSING_FIGURE ? 'text-muted-text' : fallback);

const MARKET_REVIEW_TEXT: Record<ReportTextLanguage, {
  reviewSummary: string;
  reviewConclusion: string;
  noReviewSummary: string;
  noSentimentScore: string;
  structuredMarketData: string;
  noBreadthData: string;
  advancers: string;
  decliners: string;
  limitUpDown: string;
  turnover: string;
  index: string;
  last: string;
  change: string;
  highLow: string;
  industryBoards: string;
  conceptBoards: string;
  leading: string;
  lagging: string;
  reportKicker: string;
  overview: string;
  sectionFallback: string;
  titleFallback: string;
  fullReviewSection: string;
  overviewSection: string;
}> = {
  zh: MARKET_REVIEW_TEXT_ZH,
  'zh-TW': REPORT_COMPONENT_TEXT_ZH_TW.marketReview.text,
  en: {
    reviewSummary: 'Review Summary',
    reviewConclusion: 'Review conclusion',
    noReviewSummary: 'No review summary yet',
    noSentimentScore: 'No score yet',
    structuredMarketData: 'Structured Market Data',
    noBreadthData: 'No data',
    advancers: 'Advancers',
    decliners: 'Decliners',
    limitUpDown: 'Limit Up/Down',
    turnover: 'Turnover',
    index: 'Index',
    last: 'Last',
    change: 'Change',
    highLow: 'High/Low',
    industryBoards: 'Industry Sectors',
    conceptBoards: 'Concept Themes',
    leading: 'Leading',
    lagging: 'Lagging',
    reportKicker: 'Market review report',
    overview: 'Overview',
    sectionFallback: 'Review',
    titleFallback: 'Market Review',
    fullReviewSection: 'Full Review',
    overviewSection: 'Review Overview',
  },
  ko: {
    reviewSummary: '리뷰 요약',
    reviewConclusion: '리뷰 결론',
    noReviewSummary: '요약 없음',
    noSentimentScore: '점수 없음',
    structuredMarketData: '구조화 시장 데이터',
    noBreadthData: '데이터 없음',
    advancers: '상승 종목 수',
    decliners: '하락 종목 수',
    limitUpDown: '상한가/하한가',
    turnover: '거래대금',
    index: '지수',
    last: '현재',
    change: '등락률',
    highLow: '고가/저가',
    industryBoards: '업종 섹터',
    conceptBoards: '테마 섹터',
    leading: '강세',
    lagging: '약세',
    reportKicker: '시장 리뷰 보고서',
    overview: '개요',
    sectionFallback: '리뷰',
    titleFallback: '시장 리뷰',
    fullReviewSection: '리뷰 본문',
    overviewSection: '리뷰 개요',
  },
};

/** A ranking row's change: null (shown as `—`) when missing, blank or not finite; `Number('')` would read 0. */
const parseRankingChange = (value: unknown): number | null => coerceFiniteNumber(value);

const formatRankingChange = (value: unknown): string => (
  formatSignedFigure(parseRankingChange(value), 2, { grouping: false, suffix: '%' })
);

export const MarketReviewReportView: React.FC<MarketReviewReportViewProps> = ({
  report,
  recordId,
  content: providedContent,
  payload: providedPayload,
  reportLanguage = 'zh',
  className = '',
  onOpenRunFlow,
}) => {
  const { language: uiLanguage } = useUiLanguage();
  const reportTextLanguage = resolveReportTextLanguage(uiLanguage, reportLanguage);
  const text = getReportText(reportTextLanguage);
  const runFlowText = UI_TEXT[reportTextLanguage === 'ko' ? 'en' : reportTextLanguage];
  const marketReviewText = MARKET_REVIEW_TEXT[reportTextLanguage];
  const [loadedMarkdown, setLoadedMarkdown] = useState<LoadedMarkdown | null>(null);
  const [loadError, setLoadError] = useState<LoadError | null>(null);
  const [copiedType, setCopiedType] = useState<CopyType | null>(null);
  const summary = report?.summary;
  const meta = report?.meta;
  const contextPayload = report?.details?.contextSnapshot?.marketReviewPayload;
  const marketReviewPayload = providedPayload ?? (isMarketReviewPayload(contextPayload) ? contextPayload : null);
  const loadedContent = loadedMarkdown && loadedMarkdown.recordId === recordId ? loadedMarkdown.content : '';
  const content = providedContent ?? marketReviewPayload?.markdownReport ?? loadedContent;
  const error = loadError && loadError.recordId === recordId ? loadError.message : null;
  const hasStructuredContent = Boolean(marketReviewPayload?.sections?.length || marketReviewPayload?.markets);
  const isLoading = Boolean(recordId && !providedContent && !hasStructuredContent && loadedMarkdown?.recordId !== recordId && !error);
  // Night desk: no status emoji in the title. The backend title (report language) is only used to strip the
  // duplicated top heading; the displayed title follows the chrome language (Korean reports keep their own).
  const backendTitle = stripLeadingEmoji(marketReviewPayload?.rootTitle || marketReviewPayload?.title || meta?.stockName || '');
  const displayTitle = reportTextLanguage === 'ko'
    ? backendTitle || marketReviewText.titleFallback
    : MARKET_REVIEW_ROW_LABELS[reportTextLanguage].stockName;
  const localizeSectionTitle = (title: string): string => {
    const trimmed = title.trim();
    if (!trimmed) return marketReviewText.sectionFallback;
    return /^overview$/i.test(trimmed) ? marketReviewText.overview : trimmed;
  };
  const structuredContent = useMemo(
    () => stripTopHeading(content, backendTitle),
    [content, backendTitle],
  );
  const sections = useMemo(
    () => {
      const payloadSections = getPayloadSections(marketReviewPayload);
      return payloadSections.length > 0 ? payloadSections : splitMarketReviewSections(structuredContent, marketReviewText);
    },
    [marketReviewPayload, structuredContent, marketReviewText],
  );
  const structuredMarketData = useMemo(
    () => getStructuredMarketData(marketReviewPayload),
    [marketReviewPayload],
  );
  const showStructuredMarketTitles = Boolean(marketReviewPayload?.markets);
  const canOpenRunFlow = recordId !== undefined && onOpenRunFlow;

  useEffect(() => {
    if (!recordId || providedContent || hasStructuredContent) {
      return undefined;
    }

    let isMounted = true;

    historyApi.getMarkdown(recordId)
      .then((markdownContent) => {
        if (isMounted) {
          setLoadedMarkdown({ recordId, content: markdownContent });
          setLoadError(null);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setLoadError({
            recordId,
            message: err instanceof Error ? err.message : text.loadReportFailed,
          });
        }
      });

    return () => {
      isMounted = false;
    };
  }, [hasStructuredContent, providedContent, recordId, text.loadReportFailed]);

  const handleCopy = useCallback(async (type: CopyType) => {
    if (!content) {
      return;
    }
    try {
      const value = type === 'markdown' ? content : markdownToPlainText(content);
      await navigator.clipboard.writeText(value);
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 2000);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  }, [content]);

  const summaryRows = useMemo(() => {
    // operation_advice / trend_prediction are the history row's advice and trend fields; market review rows
    // (code MARKET) carry fixed backend-language labels there, shown in the chrome language instead.
    const isMarketRow = !meta?.stockCode || meta.stockCode === MARKET_REVIEW_HISTORY_CODE;
    const rowLabels = isMarketRow && reportTextLanguage !== 'ko' ? MARKET_REVIEW_ROW_LABELS[reportTextLanguage] : null;
    const advice = summary?.operationAdvice?.trim() || '';
    const trend = summary?.trendPrediction?.trim() || '';
    return [
      { key: 'conclusion', label: marketReviewText.reviewConclusion, value: summary?.analysisSummary?.trim() || null },
      { key: 'sentiment', label: text.marketSentiment, value: null },
      { key: 'advice', label: text.actionAdvice, value: advice ? rowLabels?.operationAdvice ?? advice : null },
      { key: 'trend', label: text.trendPrediction, value: trend ? rowLabels?.trendPrediction ?? trend : null },
    ];
  }, [marketReviewText, meta?.stockCode, reportTextLanguage, summary, text.actionAdvice, text.marketSentiment, text.trendPrediction]);
  const sentimentScore = typeof summary?.sentimentScore === 'number' && Number.isFinite(summary.sentimentScore)
    ? summary.sentimentScore
    : null;

  return (
    <div className={`animate-fade-in space-y-4 pb-8 ${className}`}>
      <Card padding="md" className="home-report-hero text-left">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold text-secondary-text">
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              <span>{marketReviewText.reportKicker}</span>
            </div>
            <h2 className="text-[26px] font-bold leading-tight text-foreground sm:text-[30px]">
              {displayTitle}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-text">
              {meta?.stockCode ? (
                <span className="rounded-[2px] border border-border bg-hover px-2 py-0.5 font-mono text-secondary-text">{meta.stockCode}</span>
              ) : null}
              {meta?.createdAt ? <span>{new Date(meta.createdAt).toLocaleString()}</span> : null}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ShareImageButton
              recordId={recordId}
              reportTitle={displayTitle}
              reportLanguage={reportLanguage}
            />
            {canOpenRunFlow ? (
              <Tooltip content={runFlowText['runFlow.open']}>
                <span className="inline-flex">
                  <button
                    type="button"
                    onClick={() => onOpenRunFlow(recordId)}
                    className="home-surface-button flex h-10 w-10 items-center justify-center rounded-[var(--radius)] text-secondary-text hover:text-foreground"
                    aria-label={formatUiText(runFlowText['runFlow.openHistoryAria'], { recordId })}
                  >
                    <Workflow className="h-5 w-5" aria-hidden="true" />
                  </button>
                </span>
              </Tooltip>
            ) : null}
            <Tooltip content={text.copyMarkdownSource}>
              <span className="inline-flex">
                <button
                  type="button"
                  onClick={() => void handleCopy('markdown')}
                  disabled={isLoading || !content || copiedType !== null}
                  className="home-surface-button flex h-10 w-10 items-center justify-center rounded-[var(--radius)] text-secondary-text hover:text-foreground disabled:opacity-50"
                  aria-label={text.copyMarkdownSource}
                >
                  {copiedType === 'markdown' ? (
                    <svg className="h-5 w-5 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <Clipboard className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
              </span>
            </Tooltip>
            <Tooltip content={text.copyPlainText}>
              <span className="inline-flex">
                <button
                  type="button"
                  onClick={() => void handleCopy('text')}
                  disabled={isLoading || !content || copiedType !== null}
                  className="home-surface-button flex h-10 w-10 items-center justify-center rounded-[var(--radius)] text-secondary-text hover:text-foreground disabled:opacity-50"
                  aria-label={text.copyPlainText}
                >
                  {copiedType === 'text' ? (
                    <svg className="h-5 w-5 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
              </span>
            </Tooltip>
          </div>
        </div>
      </Card>

      {summary ? (
        <DeskPanel title={marketReviewText.reviewSummary} data-testid="market-review-summary">
          <dl className="px-4 pb-3">
            {summaryRows.map(({ key, label, value }) => (
              <div
                key={key}
                data-summary-row={key}
                className="grid gap-1 border-t border-border py-2.5 first:border-t-0 md:grid-cols-[120px_minmax(0,1fr)] md:gap-4"
              >
                <dt className="text-xs text-muted-text">{label}</dt>
                <dd className="min-w-0 text-sm leading-6 text-foreground">
                  {key === 'sentiment' ? (
                    sentimentScore === null ? (
                      <span className="text-muted-text">—</span>
                    ) : (
                      <span className="flex max-w-xs flex-col gap-1.5">
                        <span>
                          <span className="font-mono" data-figure="">{Math.round(sentimentScore)}</span>
                          <span className="text-muted-text"> /100</span>
                        </span>
                        <ScoreSegments score={sentimentScore} />
                      </span>
                    )
                  ) : value ? (
                    <span className="line-clamp-4">{value}</span>
                  ) : (
                    <span className="text-muted-text">—</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </DeskPanel>
      ) : null}

      {structuredMarketData.length > 0 ? (
        <Card padding="md" className="home-panel-card text-left">
          <h3 className="mb-3 text-sm font-semibold text-foreground">{marketReviewText.structuredMarketData}</h3>
          <div className="space-y-5">
            {structuredMarketData.map((marketData) => (
              <div key={marketData.id} className="space-y-3">
                {showStructuredMarketTitles ? (
                  <h4 className="text-sm font-semibold text-foreground">{marketData.title}</h4>
                ) : null}
                {marketData.breadth ? (
                  <dl
                    data-testid="market-review-breadth"
                    className="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius)] border border-border bg-border text-sm md:grid-cols-4"
                  >
                    {[
                      { label: marketReviewText.advancers, value: formatMarketCount(marketData.breadth.upCount) },
                      { label: marketReviewText.decliners, value: formatMarketCount(marketData.breadth.downCount) },
                      {
                        label: marketReviewText.limitUpDown,
                        value: `${formatMarketCount(marketData.breadth.limitUpCount)} / ${formatMarketCount(marketData.breadth.limitDownCount)}`,
                      },
                      {
                        label: marketReviewText.turnover,
                        value: formatMarketAmount(marketData.breadth.totalAmount, marketData.breadth.turnoverUnit),
                      },
                    ].map((cell) => (
                      <div key={cell.label} className="min-w-0 bg-card px-3 py-2.5">
                        <dt className="truncate text-xs text-muted-text">{cell.label}</dt>
                        <dd className={cn('mt-1 truncate font-mono font-medium', figureToneClass(cell.value, 'text-foreground'))} data-figure="">{cell.value}</dd>
                        {cell.label === marketReviewText.turnover && turnoverEquivalent(marketData.breadth, uiLanguage) ? (
                          <dd className="mt-0.5 truncate font-mono text-xs text-secondary-text" data-equivalent="" data-figure="">
                            {turnoverEquivalent(marketData.breadth, uiLanguage)}
                          </dd>
                        ) : null}
                      </div>
                    ))}
                  </dl>
                ) : marketData.indices.length === 0 ? (
                  <p className="text-sm text-secondary-text">{marketReviewText.noBreadthData}</p>
                ) : null}
                {marketData.indices.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead className="text-left text-xs text-muted-text">
                        <tr>
                          <th className="px-2 py-2">{marketReviewText.index}</th>
                          <th className="px-2 py-2 text-right">{marketReviewText.last}</th>
                          <th className="px-2 py-2 text-right">{marketReviewText.change}</th>
                          <th className="px-2 py-2 text-right">{marketReviewText.highLow}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-subtle">
                        {marketData.indices.map((index) => (
                          <tr key={index.code || index.name}>
                            <td className="px-2 py-2 font-medium text-foreground">{index.name}</td>
                            <td className={cn('px-2 py-2 text-right font-mono', figureToneClass(formatMarketNumber(index.current), 'text-secondary-text'))} data-figure="">{formatMarketNumber(index.current)}</td>
                            <td className={cn('px-2 py-2 text-right font-mono', signedToneClass(coerceFiniteNumber(index.changePct), 2))} data-figure="">{formatMarketPercent(index.changePct)}</td>
                            <td className={cn('px-2 py-2 text-right font-mono', figureToneClass(formatMarketHighLow(index.high, index.low), 'text-secondary-text'))} data-figure="">{formatMarketHighLow(index.high, index.low)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
                {(() => {
                  const boardTypes = [{
                    key: 'sectors' as const,
                    title: marketReviewText.industryBoards,
                    rankings: marketData.sectors,
                  }, {
                    key: 'concepts' as const,
                    title: marketReviewText.conceptBoards,
                    rankings: marketData.concepts,
                  }].filter(({ rankings }) => hasRankingRows(rankings));
                  if (boardTypes.length === 0) {
                    return null;
                  }
                  const renderPanels = (
                    key: string,
                    title: string,
                    rankings: MarketReviewPayload['sectors'],
                  ) => (['top', 'bottom'] as const).map((side) => {
                    const rows = rankings?.[side] || [];
                    if (rows.length === 0) {
                      return null;
                    }
                    return (
                      <div key={`${key}-${side}`} className="rounded-[var(--radius)] border border-subtle p-3">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <p className="text-xs font-medium text-muted-text">{title}</p>
                          <span className="text-xs text-secondary-text">
                            {side === 'top' ? marketReviewText.leading : marketReviewText.lagging}
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          {rows.slice(0, 5).map((item, index) => (
                            <div key={`${item.name}-${index}`} className="flex items-center justify-between gap-3 text-sm">
                              <span className="min-w-0 truncate text-foreground">{item.name}</span>
                              <span className={cn('shrink-0 font-mono', signedToneClass(parseRankingChange(item.changePct), 2))} data-figure="">
                                {formatRankingChange(item.changePct)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  });
                  // 两类板块都存在时按 行业|概念 左右并列，节省纵向空间；只有一类时保留 领涨|领跌 横向布局。
                  if (boardTypes.length >= 2) {
                    return (
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        {boardTypes.map(({ key, title, rankings }) => (
                          <div key={key} className="space-y-3">
                            {renderPanels(key, title, rankings)}
                          </div>
                        ))}
                      </div>
                    );
                  }
                  const { key, title, rankings } = boardTypes[0];
                  return (
                    <div key={key} className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {renderPanels(key, title, rankings)}
                    </div>
                  );
                })()}
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {isLoading ? (
        <Card padding="md" className="home-panel-card text-left">
          <div className="flex h-64 flex-col items-center justify-center">
            <div className="home-spinner h-10 w-10 animate-spin border-[3px]" />
            <p className="mt-4 text-sm text-secondary-text">{text.loadingReport}</p>
          </div>
        </Card>
      ) : error ? (
        <Card padding="md" className="home-panel-card text-left">
          <div className="flex h-64 flex-col items-center justify-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[var(--radius)] bg-danger/10">
              <ShieldAlert className="h-6 w-6 text-danger" aria-hidden="true" />
            </div>
            <p className="text-sm text-danger">{error}</p>
          </div>
        </Card>
      ) : (
        <div data-testid="market-review-report" className="space-y-4">
          {sections.map(({ id, title, content: sectionContent }) => (
            <Card key={id} padding="md" className="home-panel-card text-left">
              <h3 className="mb-3 text-sm font-semibold text-foreground">{localizeSectionTitle(title)}</h3>
              <ReportMarkdownBody
                content={sectionContent}
                className="market-review-markdown"
              />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
