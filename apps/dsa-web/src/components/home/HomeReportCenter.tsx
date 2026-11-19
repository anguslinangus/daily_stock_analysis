import type React from 'react';
import { useMemo, useState } from 'react';
import { FileText, LineChart, MessageSquareQuote, RefreshCw } from 'lucide-react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { ParsedApiError } from '../../api/error';
import type { UiTextKey } from '../../i18n/uiText';
import { useStockKline, type KLineRange } from '../../hooks/useStockKline';
import type { AnalysisReport, AnalysisResult } from '../../types/analysis';
import { cn } from '../../utils/cn';
import { areStockCodesEquivalent } from '../../utils/stockCode';
import { getPartialBarLabel } from '../../utils/marketPhase';
import { parseLevel, selectDashboard, selectMarketSnapshot } from '../../utils/reportDesk';
import { getReportText, normalizeReportLanguage, resolveReportTextLanguage } from '../../utils/reportLanguage';

// zh-match: backend confidence_level values (src/report_language.py _CONFIDENCE_LEVEL_CANONICAL_MAP)
const CONFIDENCE_LEVEL_KEYS: Record<string, UiTextKey> = { 高: 'report.confidenceLevel.high', 中: 'report.confidenceLevel.medium', 低: 'report.confidenceLevel.low', high: 'report.confidenceLevel.high', medium: 'report.confidenceLevel.medium', med: 'report.confidenceLevel.medium', low: 'report.confidenceLevel.low' };

/** Known confidence levels are shown in the interface language; any other value is shown as written. */
const getConfidenceLevelLabel = (value: string, t: (key: UiTextKey) => string): string => {
  const key = CONFIDENCE_LEVEL_KEYS[value.trim().toLowerCase()];
  return key ? t(key) : value;
};
import { ApiErrorAlert, Button } from '../common';
import { AnalysisContextSummary } from '../report/AnalysisContextSummary';
import { KLineChart } from '../report/KLineChart';
import { MarketStructureCard } from '../report/MarketStructureCard';
import { ReportDetails } from '../report/ReportDetails';
import { ReportDiagnostics } from '../report/ReportDiagnostics';
import { ReportNews } from '../report/ReportNews';
import { ReportOverview } from '../report/ReportOverview';
import { ReportPlanPanel } from '../report/ReportPlanPanel';
import { ReportQuoteHeader, type QuoteOhlc } from '../report/ReportQuoteHeader';
import { ReportTabs, type ReportTabKey } from '../report/ReportTabs';
import { ShareImageButton } from '../report/ShareImageButton';
import { StatusMark } from '../common/StatusMark';
import { stripLeadingEmoji } from '../../utils/reportMarks';

type WatchlistControls = {
  isInWatchlist: (code: string) => boolean;
  onToggle: (code: string) => void;
  isActioning: boolean;
  /** Failure of the last add/remove, shown under the header with 重試. */
  actionError?: ParsedApiError | null;
  /** Stock the failure belongs to; the alert shows only while this report is for that stock. */
  actionErrorCode?: string | null;
  onRetry?: () => void;
};

export type HomeReportCenterProps = {
  data: AnalysisResult | AnalysisReport;
  tab: ReportTabKey;
  onTabChange: (tab: ReportTabKey) => void;
  /** Initial K-line range (defaults to the range last chosen in this session). */
  initialKlineRange?: KLineRange;
  isAnalyzing: boolean;
  isHistoryTrendOpen: boolean;
  isHistoryTrendUnavailable: boolean;
  /** Rendered in place of the quote panel body while 歷史趨勢 is open. */
  historyTrend: React.ReactNode;
  onReanalyze: () => void;
  onAskFollowUp: () => void;
  onToggleHistoryTrend: () => void;
  onOpenFullReport: () => void;
  onOpenRunFlow?: (recordId: number) => void;
  watchlist?: WatchlistControls;
  /** Another report is loading: actions on this (outgoing) report are disabled until it arrives. */
  isSwitching?: boolean;
};

let sessionKlineRange: KLineRange = '2M';

const ACTION_BUTTON = 'h-11 rounded-full px-3 text-[13px] md:h-[34px]';
const ACTION_ICON = 'h-4 w-4 shrink-0';

/** The bar of the report's effective trading day (or the latest one before it) and its previous close. */
const pickQuoteBar = (bars: ReturnType<typeof useStockKline>['allBars'], effectiveDate: string | null): QuoteOhlc | null => {
  if (bars.length === 0) {
    return null;
  }
  let index = bars.length - 1;
  if (effectiveDate) {
    while (index > 0 && bars[index].date.slice(0, 10) > effectiveDate) {
      index -= 1;
    }
    if (bars[index].date.slice(0, 10) > effectiveDate) {
      return null;
    }
  }
  const bar = bars[index];
  return {
    open: bar.open,
    high: bar.high,
    low: bar.low,
    prevClose: index > 0 ? bars[index - 1].close : null,
    volume: bar.volume,
  };
};

/**
 * Center column of the night desk for a stock report: the quote panel (title, figures, report
 * tabs) followed by the core conclusion panel with its data status line and the report actions.
 */
export const HomeReportCenter: React.FC<HomeReportCenterProps> = ({
  data,
  tab,
  onTabChange,
  initialKlineRange,
  isAnalyzing,
  isHistoryTrendOpen,
  isHistoryTrendUnavailable,
  historyTrend,
  onReanalyze,
  onAskFollowUp,
  onToggleHistoryTrend,
  onOpenFullReport,
  onOpenRunFlow,
  watchlist,
  isSwitching = false,
}) => {
  const { t, language } = useUiLanguage();
  // The range lives here (not in HomePage) so a switch re-renders only the center column; the
  // session value keeps it when the column remounts while the next report loads.
  const [klineRange, setKlineRange] = useState<KLineRange>(() => initialKlineRange ?? sessionKlineRange);
  const onKlineRangeChange = (range: KLineRange) => {
    sessionKlineRange = range;
    setKlineRange(range);
  };
  const report: AnalysisReport = 'report' in data ? data.report : data;
  const diagnosticSummary = 'diagnosticSummary' in data ? data.diagnosticSummary : undefined;
  const { meta, summary, strategy, details } = report;
  const recordId = meta.id;
  const reportLanguage = normalizeReportLanguage(meta.reportLanguage);
  const text = getReportText(resolveReportTextLanguage(language, reportLanguage));
  const dashboard = useMemo(() => selectDashboard(report), [report]);
  // Indexes have no stock daily bars endpoint; they show the empty sentence without a request.
  const klineCode = meta.assetType === 'index' || !meta.stockCode ? null : meta.stockCode;
  const effectiveDate = meta.marketPhaseSummary?.effectiveDailyBarDate ?? (meta.createdAt ? meta.createdAt.slice(0, 10) : null);
  // Same request as the chart (shared cache): the report-day bar comes from the unclipped series.
  const { allBars } = useStockKline(klineCode, klineRange, effectiveDate);
  const snapshot = useMemo(() => selectMarketSnapshot(report), [report]);
  // Prefer the daily bar of the report day; fall back to what the report itself captured.
  const ohlc = useMemo<QuoteOhlc | null>(() => pickQuoteBar(allBars, effectiveDate) ?? (snapshot
    ? { open: snapshot.open, high: snapshot.high, low: snapshot.low, prevClose: snapshot.prevClose, volume: null, volumeText: snapshot.volumeText }
    : null), [allBars, effectiveDate, snapshot]);
  const takeProfit = parseLevel(strategy?.takeProfit).value;
  const stopLoss = parseLevel(strategy?.stopLoss).value;
  const modelUsed = (meta.modelUsed || '').trim();
  const showModel = Boolean(modelUsed && !['unknown', 'error', 'none', 'null', 'n/a'].includes(modelUsed.toLowerCase()));
  const conclusionLabel = [
    t('report.conclusion.title'),
    dashboard.timeSensitivity,
    dashboard.confidenceLevel
      ? t('report.conclusion.confidence', { level: getConfidenceLevelLabel(dashboard.confidenceLevel, t) })
      : null,
  ].filter(Boolean).join('・');

  const canToggleWatchlist = watchlist && meta.assetType !== 'index';
  const headerActions = (
    <>
      {canToggleWatchlist ? (
        <Button
          variant="secondary"
          size="sm"
          isLoading={watchlist.isActioning}
          disabled={isSwitching}
          loadingText={watchlist.isInWatchlist(meta.stockCode) ? t('report.watchlistRemoving') : t('report.watchlistAdding')}
          onClick={() => watchlist.onToggle(meta.stockCode)}
          className="h-11 rounded-full px-3 text-xs md:h-8"
        >
          {watchlist.isInWatchlist(meta.stockCode) ? t('report.removeFromWatchlist') : t('report.addToWatchlist')}
        </Button>
      ) : null}
      <ShareImageButton
        recordId={recordId}
        reportTitle={`${meta.stockName || meta.stockCode}-${meta.stockCode}`}
        reportLanguage={reportLanguage}
        disabled={isSwitching}
      />
    </>
  );

  const panels: Record<ReportTabKey, React.ReactNode> = {
    kline: klineCode ? (
      <div className="px-2.5 pb-3 pt-1">
        <KLineChart
          code={klineCode}
          stockName={meta.stockName}
          takeProfit={takeProfit}
          stopLoss={stopLoss}
          range={klineRange}
          onRangeChange={onKlineRangeChange}
          endDate={effectiveDate}
        />
      </div>
    ) : (
      <p className="flex h-[240px] items-center justify-center text-sm text-secondary-text md:h-[330px]">{t('report.kline.empty')}</p>
    ),
    report: (
      <div className="space-y-4 p-[18px]">
        <ReportOverview meta={meta} summary={summary} details={details} />
        <MarketStructureCard context={details?.marketStructure} language={reportLanguage} />
      </div>
    ),
    news: (
      <div className="p-[18px]">
        <ReportNews recordId={recordId} limit={8} language={reportLanguage} />
      </div>
    ),
    plan: <ReportPlanPanel dashboard={dashboard} />,
    raw: (
      <div className="space-y-4 p-[18px]">
        <ReportDiagnostics
          recordId={recordId}
          summary={diagnosticSummary}
          language={reportLanguage}
          onOpenRunFlow={onOpenRunFlow}
        />
        <ReportDetails details={details} recordId={recordId} language={reportLanguage} />
      </div>
    ),
  };

  return (
    <>
      <section
        data-testid="report-quote-panel"
        data-surface="card"
        aria-label={meta.stockName || meta.stockCode}
        className="min-w-0 rounded-[var(--radius)] border border-border bg-card"
      >
        {isHistoryTrendOpen ? (
          <div className="p-3">{historyTrend}</div>
        ) : (
          <>
            <ReportQuoteHeader
              code={meta.stockCode}
              name={meta.stockName}
              price={meta.currentPrice}
              changePct={meta.changePct}
              ohlc={ohlc}
              actions={headerActions}
              caveat={meta.marketPhaseSummary?.isPartialBar === true ? getPartialBarLabel(resolveReportTextLanguage(language, reportLanguage)) : null}
            />
            {watchlist?.actionError && watchlist.actionErrorCode && areStockCodesEquivalent(watchlist.actionErrorCode, meta.stockCode) ? (
              <ApiErrorAlert
                error={watchlist.actionError}
                className="mx-[18px] mt-2"
                {...(watchlist.onRetry ? { actionLabel: t('common.retry'), onAction: watchlist.onRetry } : {})}
              />
            ) : null}
            <ReportTabs value={tab} onChange={onTabChange} panels={panels} className="mt-3.5" />
          </>
        )}
      </section>

      <section
        data-testid="report-conclusion-panel"
        data-surface="card"
        aria-labelledby="report-conclusion-label"
        className="min-w-0 rounded-[var(--radius)] border border-border bg-card px-[18px] py-4"
      >
        <p id="report-conclusion-label" className="text-xs text-muted-text">{conclusionLabel}</p>
        <p className="mt-1 whitespace-pre-wrap text-base font-semibold leading-[1.6] text-foreground">
          {summary.analysisSummary || text.noAnalysisSummary}
        </p>
        {details?.emptyNewsDisclosure ? (
          <p role="note" className="mt-2 flex items-baseline gap-2 text-sm leading-6 text-secondary-text">
            <StatusMark state="check" className="relative -top-px" />
            <span className="min-w-0">{stripLeadingEmoji(details.emptyNewsDisclosure)}</span>
          </p>
        ) : null}
        {details?.analysisContextPackOverview?.blocks?.length ? (
          <div className="mt-3 border-t border-border pt-3">
            <AnalysisContextSummary
              overview={details.analysisContextPackOverview}
              language={reportLanguage}
              recordId={recordId}
            />
          </div>
        ) : null}
        <div
          role="group"
          aria-label={t('report.actions.label')}
          className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3 md:flex md:flex-wrap md:gap-1"
        >
          <Button variant="ghost" className={ACTION_BUTTON} disabled={isAnalyzing || recordId === undefined} onClick={onReanalyze}>
            <RefreshCw className={ACTION_ICON} strokeWidth={1.5} aria-hidden="true" />
            {t('home.reanalyze')}
          </Button>
          <Button variant="ghost" className={ACTION_BUTTON} disabled={recordId === undefined} onClick={onAskFollowUp}>
            <MessageSquareQuote className={ACTION_ICON} strokeWidth={1.5} aria-hidden="true" />
            {t('home.askAi')}
          </Button>
          <Button
            variant="ghost"
            aria-pressed={isHistoryTrendOpen}
            className={cn(
              ACTION_BUTTON,
              "relative after:pointer-events-none after:absolute after:inset-x-3 after:bottom-0 after:h-px after:content-['']",
              isHistoryTrendOpen && 'text-foreground after:bg-primary',
            )}
            disabled={recordId === undefined || isHistoryTrendUnavailable}
            onClick={onToggleHistoryTrend}
          >
            <LineChart className={ACTION_ICON} strokeWidth={1.5} aria-hidden="true" />
            {t('home.historyTrend')}
          </Button>
          <Button variant="ghost" className={ACTION_BUTTON} disabled={recordId === undefined} onClick={onOpenFullReport}>
            <FileText className={ACTION_ICON} strokeWidth={1.5} aria-hidden="true" />
            {t('home.fullReport')}
          </Button>
        </div>
      </section>

      <p className="px-1 text-[11.5px] text-muted-text">
        {showModel ? `${text.analysisModel} ${modelUsed}・` : ''}
        {t('report.footer.disclaimer')}
      </p>
    </>
  );
};
