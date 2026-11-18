import type React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { backtestApi } from '../api/backtest';
import type { ParsedApiError } from '../api/error';
import { getParsedApiError } from '../api/error';
import { ApiErrorAlert, EmptyState, FigureStrip, Pagination, StatusDot, Tooltip } from '../components/common';
import type { FigureStripColumns, FigureStripItem } from '../components/common';
import { DeskPanel, TemplateFigures } from '../components/report/DeskPanel';
import { useUiLanguage } from '../contexts/UiLanguageContext';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { formatUiText, type UiLanguage } from '../i18n/uiText';
import {
  BACKTEST_DIRECTION_EXPECTED_LABELS,
  BACKTEST_MOVEMENT_LABELS,
  BACKTEST_OUTCOME_LABELS,
  BACKTEST_PHASE_FILTER_OPTIONS,
  BACKTEST_PHASE_LABELS,
  BACKTEST_STATUS_LABELS,
  BACKTEST_TEXT,
} from '../locales/featureText';
import type {
  BacktestResultItem,
  BacktestRunResponse,
  PerformanceMetrics,
  BacktestPhaseFilter,
} from '../types/backtest';
import { buildDecisionActionLabelMap, getDecisionActionLabel } from '../utils/decisionAction';
import { getMarketPhaseSummaryValue } from '../utils/marketPhase';
import { cn } from '../utils/cn';
import { formatSignedNumber, signedToneClass } from '../utils/signedNumber';
import { MissingValue } from '../components/common/TableText';

const BACKTEST_INPUT_CLASS =
  'input-surface input-focus h-11 w-full rounded-[var(--radius)] border bg-transparent px-4 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60';
const BACKTEST_COMPACT_INPUT_CLASS =
  'input-surface input-focus h-10 rounded-[var(--radius)] border bg-transparent px-3 py-2 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-60';
const HEAD_CELL = 'px-3 py-2 text-xs font-normal text-muted-text first:pl-4 last:pr-4';
const NUM_HEAD = cn(HEAD_CELL, 'text-right');
const CELL = 'px-3 py-2.5 align-middle first:pl-4 last:pr-4';
const NUM_CELL = cn(CELL, 'text-right whitespace-nowrap');
type BacktestText = (typeof BACKTEST_TEXT)[UiLanguage];

// ============ Helpers ============

const MISSING = '—';
const DECIMALS = 1;

/** A grey em dash for a missing or non-finite value. */

function isFiniteNumber(value?: number | null): value is number {
  return value != null && Number.isFinite(value);
}

/** An unsigned percentage figure (rates); missing values become a grey —. */
function pctFigure(value?: number | null): React.ReactNode {
  if (!isFiniteNumber(value)) return <MissingValue />;
  return `${value.toFixed(DECIMALS)}%`;
}

/** A signed, market-colored return figure; missing values become a grey —. */
const SignedPct: React.FC<{ value?: number | null; className?: string }> = ({ value, className }) => {
  if (!isFiniteNumber(value)) return <MissingValue />;
  return (
    <span className={cn('font-mono', signedToneClass(value, DECIMALS), className)} data-figure="">
      {formatSignedNumber(value, DECIMALS)}%
    </span>
  );
};

function phaseLabel(row: BacktestResultItem, language: UiLanguage): string | null {
  const label = getMarketPhaseSummaryValue(row.marketPhaseSummary, language);
  if (label) {
    return label;
  }
  return (row.marketPhase ? BACKTEST_PHASE_LABELS[language][row.marketPhase] : undefined) || row.marketPhase || null;
}

function normalizeBacktestCode(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.toUpperCase();
}

function parseEvalWindowDays(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }

  const parsed = parseInt(trimmed, 10);
  if (Number.isNaN(parsed) || parsed < 1) {
    return undefined;
  }

  return parsed;
}

function labelFromMap(value: string | null | undefined, labels: Record<string, string>): string {
  if (!value) return '';
  return labels[value] ?? value;
}

/** Outcome as a status-colored word (no pill): the word carries the meaning, the color only reinforces it. */
function outcomeLabel(outcome: string | undefined, language: UiLanguage) {
  const labels = BACKTEST_OUTCOME_LABELS[language];
  if (!outcome) return <MissingValue />;
  const known: Record<string, { label: string; textClass: string }> = {
    win: { label: labels.win, textClass: 'text-success' },
    loss: { label: labels.loss, textClass: 'text-danger' },
    neutral: { label: labels.neutral, textClass: 'text-warning' },
  };
  const entry = known[outcome];
  return (
    <span data-outcome={outcome} className={cn('whitespace-nowrap font-medium', entry ? entry.textClass : 'text-secondary-text')}>
      {entry ? entry.label : outcome}
    </span>
  );
}

type StatusTone = 'success' | 'warning' | 'danger' | 'neutral';

function statusTone(status: string): StatusTone {
  switch (status) {
    case 'completed':
      return 'success';
    case 'insufficient':
    case 'insufficient_data':
      return 'warning';
    case 'error':
      return 'danger';
    default:
      return 'neutral';
  }
}

function statusText(status: string, language: UiLanguage): string {
  const labels = BACKTEST_STATUS_LABELS[language];
  return labels[status] ?? status;
}

/** Evaluation status as a 6px status dot and its text label (never color alone). */
const StatusLabel: React.FC<{ status: string; language: UiLanguage }> = ({ status, language }) => (
  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
    <StatusDot tone={statusTone(status)} className="h-1.5 w-1.5" />
    <span>{statusText(status, language)}</span>
  </span>
);

/** Actual movement as a plain word; the signed return next to it carries the up/down color. */
function actualMovementLabel(movement: string | null | undefined, language: UiLanguage) {
  const labels = BACKTEST_MOVEMENT_LABELS[language];
  const label = movement === 'up' || movement === 'down' || movement === 'flat' ? labels[movement] : null;
  return label ? <span className="text-secondary-text">{label}</span> : null;
}

/** Whether the direction was right: a 6px status dot and a text label (是／否／未知). */
const DirectionLabel: React.FC<{ row: BacktestResultItem; text: BacktestText; language: UiLanguage }> = ({ row, text, language }) => {
  const tone: StatusTone = row.directionCorrect === true ? 'success' : row.directionCorrect === false ? 'danger' : 'neutral';
  const label = row.directionCorrect === true ? text.yes : row.directionCorrect === false ? text.no : text.unknown;
  const expected = labelFromMap(row.directionExpected, BACKTEST_DIRECTION_EXPECTED_LABELS[language]);
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <StatusDot tone={tone} className="h-1.5 w-1.5" />
      <span>{label}</span>
      {expected ? <span className="text-muted-text">{expected}</span> : null}
    </span>
  );
};

/** Joins inline fields with ・ separators. */
const Joined: React.FC<{ parts: React.ReactNode[] }> = ({ parts }) => (
  <>
    {parts.map((part, index) => (
      <span key={index} className="inline-flex items-center gap-1">
        {index > 0 ? <span aria-hidden="true">・</span> : null}
        {part}
      </span>
    ))}
  </>
);

function phaseBreakdownText(metrics: PerformanceMetrics, language: UiLanguage): string | null {
  const breakdown = metrics.diagnostics?.phaseBreakdown;
  if (!breakdown || typeof breakdown !== 'object') return null;
  const item = breakdown as Record<string, unknown>;
  const phaseLabels = BACKTEST_PHASE_LABELS[language];
  const parts = [
    [phaseLabels.premarket, item.premarket],
    [phaseLabels.intraday, item.intraday],
    [phaseLabels.postmarket, item.postmarket],
    [phaseLabels.unknown, item.unknown],
  ]
    .map(([label, value]) => `${label} ${Number(value || 0)}`)
    .join(' / ');
  return parts;
}

// ============ Performance Strip ============

/** 勝／敗／平 counts: each keeps its status color with a 6px dot and its text label. */
const OutcomeCounts: React.FC<{ metrics: PerformanceMetrics; language: UiLanguage }> = ({ metrics, language }) => {
  const labels = BACKTEST_OUTCOME_LABELS[language];
  const counts: Array<{ key: string; tone: StatusTone; label: string; value: number; textClass: string }> = [
    { key: 'win', tone: 'success', label: labels.win, value: metrics.winCount, textClass: 'text-success' },
    { key: 'loss', tone: 'danger', label: labels.loss, value: metrics.lossCount, textClass: 'text-danger' },
    { key: 'neutral', tone: 'warning', label: labels.neutral, value: metrics.neutralCount, textClass: 'text-warning' },
  ];
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {counts.map((count) => (
        <span key={count.key} className="inline-flex items-center gap-1">
          <StatusDot tone={count.tone} className="h-1.5 w-1.5" />
          <span>{count.label}</span>
          {isFiniteNumber(count.value)
            ? <span className={cn('font-mono', count.textClass)} data-figure="">{count.value}</span>
            : <MissingValue />}
        </span>
      ))}
    </span>
  );
};

/** One performance scope (overall or one stock) as a figure strip led by the win rate. */
const PerformanceStrip: React.FC<{ metrics: PerformanceMetrics; title: string; language: UiLanguage; stripColumns?: FigureStripColumns }> = ({
  metrics,
  title,
  language,
  stripColumns,
}) => {
  const text = BACKTEST_TEXT[language];
  const phaseText = phaseBreakdownText(metrics, language);
  const items: FigureStripItem[] = [
    { key: 'winRate', label: text.winRate, value: pctFigure(metrics.winRatePct), hint: <OutcomeCounts metrics={metrics} language={language} />, lead: true },
    { key: 'directionAccuracy', label: text.directionAccuracy, value: pctFigure(metrics.directionAccuracyPct) },
    { key: 'avgSimulatedReturn', label: text.avgSimulatedReturn, value: <SignedPct value={metrics.avgSimulatedReturnPct} /> },
    { key: 'avgStockReturn', label: text.avgStockReturn, value: <SignedPct value={metrics.avgStockReturnPct} /> },
    { key: 'stopLossTriggerRate', label: text.stopLossTriggerRate, value: pctFigure(metrics.stopLossTriggerRate) },
    { key: 'takeProfitTriggerRate', label: text.takeProfitTriggerRate, value: pctFigure(metrics.takeProfitTriggerRate) },
    {
      key: 'avgDaysToFirstHit',
      label: text.avgDaysToFirstHit,
      value: isFiniteNumber(metrics.avgDaysToFirstHit) ? metrics.avgDaysToFirstHit.toFixed(1) : <MissingValue />,
    },
    {
      key: 'evaluationCount',
      label: text.evaluationCount,
      value: `${Number(metrics.completedCount)} / ${Number(metrics.totalEvaluations)}`,
    },
  ];
  return (
    <section aria-label={title} className="min-w-0">
      <h2 className="mb-2 text-xs font-medium text-muted-text">{title}</h2>
      <FigureStrip items={items} ariaLabel={title} columns={stripColumns} />
      {phaseText ? (
        <p className="mt-2 text-[13px] text-muted-text">
          {formatUiText(text.phaseDistribution, { text: phaseText })}
        </p>
      ) : null}
    </section>
  );
};

// ============ Run Summary ============

const RunSummary: React.FC<{ data: BacktestRunResponse; language: UiLanguage }> = ({ data, language }) => {
  const text = BACKTEST_TEXT[language];
  const figure = 'font-mono text-foreground';
  return (
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[13px] text-secondary-text">
      <span>{text.processed} <span className={figure} data-figure="">{data.processed}</span></span>
      <span>{text.saved} <span className={figure} data-figure="">{data.saved}</span></span>
      <span>{text.completed} <span className={cn(figure, 'text-success')} data-figure="">{data.completed}</span></span>
      <span>{text.insufficient} <span className={cn(figure, 'text-warning')} data-figure="">{data.insufficient}</span></span>
      {data.errors > 0 && (
        <span>{text.errors} <span className={cn(figure, 'text-danger')} data-figure="">{data.errors}</span></span>
      )}
      {data.message && (
        <span className="basis-full leading-5">{data.message}</span>
      )}
    </div>
  );
};

// ============ Main Page ============

const BacktestPage: React.FC = () => {
  const { language, t } = useUiLanguage();
  const text = BACKTEST_TEXT[language];
  const pageTitle = t('layout.route.backtest.title');
  const phaseFilterOptions = BACKTEST_PHASE_FILTER_OPTIONS[language];
  const actionLabels = buildDecisionActionLabelMap(t);
  const isPhone = useMediaQuery('(max-width: 767px)');
  const isWide = useMediaQuery('(min-width: 1180px)');

  // Set page title
  useEffect(() => {
    document.title = `${pageTitle} - DSA`;
  }, [pageTitle]);

  // Input state
  const [codeFilter, setCodeFilter] = useState('');
  const [analysisDateFrom, setAnalysisDateFrom] = useState('');
  const [analysisDateTo, setAnalysisDateTo] = useState('');
  const [phaseFilter, setPhaseFilter] = useState<BacktestPhaseFilter>('all');
  const [evalDays, setEvalDays] = useState('');
  const [forceRerun, setForceRerun] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [runResult, setRunResult] = useState<BacktestRunResponse | null>(null);
  const [runError, setRunError] = useState<ParsedApiError | null>(null);
  const [pageError, setPageError] = useState<ParsedApiError | null>(null);

  // Results state
  const [results, setResults] = useState<BacktestResultItem[]>([]);
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoadingResults, setIsLoadingResults] = useState(false);
  const pageSize = 20;

  // Performance state
  const [overallPerf, setOverallPerf] = useState<PerformanceMetrics | null>(null);
  const [stockPerf, setStockPerf] = useState<PerformanceMetrics | null>(null);
  const [isLoadingPerf, setIsLoadingPerf] = useState(false);
  const effectiveWindowDays = parseEvalWindowDays(evalDays) ?? overallPerf?.evalWindowDays;
  const isNextDayValidation = effectiveWindowDays === 1;
  const showNextDayActualColumns = isNextDayValidation;

  // Fetch results
  const fetchResults = useCallback(async (
    page = 1,
    code?: string,
    windowDays?: number,
    startDate?: string,
    endDate?: string,
    phase?: BacktestPhaseFilter,
  ) => {
    setIsLoadingResults(true);
    try {
      const response = await backtestApi.getResults({
        code: code || undefined,
        evalWindowDays: windowDays,
        analysisDateFrom: startDate || undefined,
        analysisDateTo: endDate || undefined,
        analysisPhase: phase && phase !== 'all' ? phase : undefined,
        page,
        limit: pageSize,
      });
      setResults(response.items);
      setTotalResults(response.total);
      setCurrentPage(response.page);
      setPageError(null);
    } catch (err) {
      console.error('Failed to fetch backtest results:', err);
      setPageError(getParsedApiError(err));
    } finally {
      setIsLoadingResults(false);
    }
  }, []);

  // Fetch performance
  const fetchPerformance = useCallback(async (
    code?: string,
    windowDays?: number,
    startDate?: string,
    endDate?: string,
    phase?: BacktestPhaseFilter,
  ) => {
    setIsLoadingPerf(true);
    try {
      const overall = await backtestApi.getOverallPerformance({
        evalWindowDays: windowDays,
        analysisDateFrom: startDate || undefined,
        analysisDateTo: endDate || undefined,
        analysisPhase: phase && phase !== 'all' ? phase : undefined,
      });
      setOverallPerf(overall);

      if (code) {
        const stock = await backtestApi.getStockPerformance(code, {
          evalWindowDays: windowDays,
          analysisDateFrom: startDate || undefined,
          analysisDateTo: endDate || undefined,
          analysisPhase: phase && phase !== 'all' ? phase : undefined,
        });
        setStockPerf(stock);
      } else {
        setStockPerf(null);
      }
      setPageError(null);
    } catch (err) {
      console.error('Failed to fetch performance:', err);
      setPageError(getParsedApiError(err));
    } finally {
      setIsLoadingPerf(false);
    }
  }, []);

  // Initial load — fetch performance first, then filter results by its window
  useEffect(() => {
    const init = async () => {
      // Get latest performance (unfiltered returns most recent summary)
      const overall = await backtestApi.getOverallPerformance();
      setOverallPerf(overall);
      // Use the summary's eval_window_days to filter results consistently
      const windowDays = overall?.evalWindowDays;
      if (windowDays && !evalDays) {
        setEvalDays(String(windowDays));
      }
      fetchResults(1, undefined, windowDays, undefined, undefined, 'all');
    };
    init();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Run backtest
  const handleRun = async () => {
    setIsRunning(true);
    setRunResult(null);
    setRunError(null);
    try {
      const code = normalizeBacktestCode(codeFilter);
      const requestedEvalWindowDays = parseEvalWindowDays(evalDays);
      const dateFrom = analysisDateFrom || undefined;
      const dateTo = analysisDateTo || undefined;
      const response = await backtestApi.run({
        code,
        force: forceRerun || undefined,
        minAgeDays: forceRerun ? 0 : undefined,
        evalWindowDays: requestedEvalWindowDays,
        analysisDateFrom: dateFrom,
        analysisDateTo: dateTo,
      });
      setRunResult(response);
      const effectiveEvalWindowDays =
        response.appliedEvalWindowDays
        ?? requestedEvalWindowDays
        ?? parseEvalWindowDays(evalDays)
        ?? overallPerf?.evalWindowDays;
      if (effectiveEvalWindowDays != null) {
        setEvalDays(String(effectiveEvalWindowDays));
      }
      // Refresh data with same eval_window_days
      fetchResults(1, code, effectiveEvalWindowDays, dateFrom, dateTo, phaseFilter);
      fetchPerformance(code, effectiveEvalWindowDays, dateFrom, dateTo, phaseFilter);
    } catch (err) {
      setRunError(getParsedApiError(err));
    } finally {
      setIsRunning(false);
    }
  };

  // Filter by code
  const handleFilter = () => {
    const code = normalizeBacktestCode(codeFilter);
    const windowDays = parseEvalWindowDays(evalDays);
    setCurrentPage(1);
    fetchResults(1, code, windowDays, analysisDateFrom, analysisDateTo, phaseFilter);
    fetchPerformance(code, windowDays, analysisDateFrom, analysisDateTo, phaseFilter);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleFilter();
    }
  };

  const handleShowNextDay = () => {
    const code = normalizeBacktestCode(codeFilter);
    setEvalDays('1');
    setCurrentPage(1);
    fetchResults(1, code, 1, analysisDateFrom, analysisDateTo, phaseFilter);
    fetchPerformance(code, 1, analysisDateFrom, analysisDateTo, phaseFilter);
  };

  // Pagination
  const totalPages = Math.ceil(totalResults / pageSize);
  const handlePageChange = (page: number) => {
    const windowDays = parseEvalWindowDays(evalDays);
    fetchResults(page, normalizeBacktestCode(codeFilter), windowDays, analysisDateFrom, analysisDateTo, phaseFilter);
  };

  const filterSummary = [
    codeFilter.trim() ? formatUiText(text.filteredStock, { code: codeFilter.trim() }) : text.allStocks,
    evalDays ? formatUiText(text.dayWindow, { days: evalDays }) : null,
    phaseFilter !== 'all' ? phaseFilterOptions.find((item) => item.value === phaseFilter)?.label ?? phaseFilter : null,
    analysisDateFrom ? formatUiText(text.fromDate, { date: analysisDateFrom }) : null,
    analysisDateTo ? formatUiText(text.toDate, { date: analysisDateTo }) : null,
  ].filter((part): part is string => Boolean(part)).join(' · ');
  const returnHeader = showNextDayActualColumns ? text.actualPerformance : text.windowReturn;
  const directionHeader = showNextDayActualColumns ? text.accuracy : text.directionMatch;
  // 768–1179px: eight cells cannot fit one row (a 30px lead "100.0%" alone needs ~108px of an ~80px cell
  // at 768), so the strip wraps into two rows of four; ≥1180px it is one equal-width row.
  const stripColumns = !isPhone && !isWide ? 4 : undefined;

  const renderPrediction = (row: BacktestResultItem) => {
    const actionLabel = getDecisionActionLabel(row.action, row.actionLabel, null, null, actionLabels);
    const predictionParts = [actionLabel, row.trendPrediction, row.operationAdvice]
      .filter((part): part is string => Boolean(part));
    return { actionLabel, predictionParts };
  };

  const renderReturn = (row: BacktestResultItem) => (
    <span className="inline-flex items-center justify-end gap-2 whitespace-nowrap">
      {actualMovementLabel(row.actualMovement, language)}
      <SignedPct value={row.actualReturnPct} />
    </span>
  );

  const renderResults = () => {
    if (isPhone) {
      return (
        <ul data-layout="list" className="border-t border-border">
          {results.map((row) => {
            const { predictionParts } = renderPrediction(row);
            const phase = phaseLabel(row, language);
            return (
              <li key={row.analysisHistoryId} className="border-b border-border px-4 py-2.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-baseline gap-2">
                    <span className="shrink-0 font-mono text-sm font-medium text-foreground" data-figure="">{row.code}</span>
                    <span className="min-w-0 truncate text-sm text-secondary-text">{row.stockName || MISSING}</span>
                  </span>
                  <span className="shrink-0">{outcomeLabel(row.outcome, language)}</span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[13px] text-muted-text">
                  <Joined
                    parts={[
                      row.analysisDate ? <span className="font-mono" data-figure="">{row.analysisDate}</span> : <MissingValue />,
                      phase ?? <MissingValue />,
                      predictionParts.length ? <span className="break-words">{predictionParts.join(' / ')}</span> : <MissingValue />,
                      <span className="inline-flex items-center gap-1">{returnHeader} {renderReturn(row)}</span>,
                      <span className="inline-flex items-center gap-1">{directionHeader} <DirectionLabel row={row} text={text} language={language} /></span>,
                      <StatusLabel status={row.evalStatus} language={language} />,
                    ]}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      );
    }

    return (
      <table data-layout={isWide ? 'wide' : 'tablet'} className="w-full table-fixed border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-left">
            <th scope="col" className={cn(HEAD_CELL, isWide ? 'w-[14%]' : 'w-[34%]')}>{text.stock}</th>
            <th scope="col" className={cn(NUM_HEAD, isWide ? 'w-[11%]' : 'w-[16%]')}>{text.analysisDate}</th>
            {isWide ? <th scope="col" className={cn(HEAD_CELL, 'w-[9%]')}>{text.phase}</th> : null}
            <th scope="col" className={HEAD_CELL}>{text.aiPrediction}</th>
            <th scope="col" className={cn(NUM_HEAD, isWide ? 'w-[14%]' : 'w-[18%]')}>{returnHeader}</th>
            {isWide ? <th scope="col" className={cn(HEAD_CELL, 'w-[12%]')}>{directionHeader}</th> : null}
            <th scope="col" className={cn(HEAD_CELL, isWide ? 'w-[9%]' : 'w-[12%]')}>{text.result}</th>
            {isWide ? <th scope="col" className={cn(HEAD_CELL, 'w-[10%]')}>{text.status}</th> : null}
          </tr>
        </thead>
        <tbody>
          {results.map((row) => {
            const { actionLabel, predictionParts } = renderPrediction(row);
            const phase = phaseLabel(row, language);
            return (
              <tr key={row.analysisHistoryId} className="border-b border-border transition-colors hover:bg-hover">
                <td className={cn(CELL, 'min-w-0')}>
                  <span className="block truncate font-mono font-medium text-foreground" data-figure="">{row.code}</span>
                  <span className="block truncate text-xs text-muted-text">{row.stockName || MISSING}</span>
                  {!isWide ? (
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-1 font-mono text-xs text-muted-text">
                      <Joined
                        parts={[
                          phase ?? <MissingValue />,
                          <span className="inline-flex items-center gap-1"><span>{directionHeader}</span> <DirectionLabel row={row} text={text} language={language} /></span>,
                          <StatusLabel status={row.evalStatus} language={language} />,
                        ]}
                      />
                    </span>
                  ) : null}
                </td>
                <td className={cn(NUM_CELL, 'text-secondary-text')}>
                  {row.analysisDate ? <span className="font-mono" data-figure="">{row.analysisDate}</span> : <MissingValue />}
                </td>
                {isWide ? <td className={cn(CELL, 'text-secondary-text')}>{phase ?? <MissingValue />}</td> : null}
                <td className={cn(CELL, 'min-w-0 text-foreground')}>
                  {predictionParts.length ? (
                    <Tooltip content={predictionParts.join(' / ')} focusable>
                      <div className="flex min-w-0 flex-col gap-1">
                        <span className="block truncate">{actionLabel || row.trendPrediction}</span>
                        {actionLabel && row.trendPrediction && (
                          <span className="block truncate text-xs text-secondary-text">{row.trendPrediction}</span>
                        )}
                        {row.operationAdvice && (
                          <span className="block truncate text-xs text-secondary-text">{row.operationAdvice}</span>
                        )}
                      </div>
                    </Tooltip>
                  ) : (
                    <MissingValue />
                  )}
                </td>
                <td className={NUM_CELL}>{renderReturn(row)}</td>
                {isWide ? <td className={cn(CELL, 'text-secondary-text')}><DirectionLabel row={row} text={text} language={language} /></td> : null}
                <td className={CELL}>{outcomeLabel(row.outcome, language)}</td>
                {isWide ? <td className={cn(CELL, 'text-secondary-text')}><StatusLabel status={row.evalStatus} language={language} /></td> : null}
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  };

  return (
    <div className="flex min-h-full min-w-0 flex-col gap-3 p-3 md:p-4">
      <h1 className="sr-only">{t('layout.route.backtest.title')}</h1>

      <DeskPanel title={text.parameters}>
        <div className="flex flex-wrap items-center gap-2 px-4">
          <div className="relative min-w-0 flex-[1_1_220px]">
            <input
              type="text"
              value={codeFilter}
              onChange={(e) => setCodeFilter(e.target.value.toUpperCase())}
              onKeyDown={handleKeyDown}
              placeholder={text.codePlaceholder}
              disabled={isRunning}
              className={BACKTEST_INPUT_CLASS}
            />
          </div>
          <button
            type="button"
            onClick={handleFilter}
            disabled={isLoadingResults}
            className="btn-secondary flex items-center gap-1.5 whitespace-nowrap"
          >
            {text.filter}
          </button>
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="text-xs text-muted-text">{text.evalWindow}</span>
            <input
              type="number"
              min={1}
              max={120}
              value={evalDays}
              onChange={(e) => setEvalDays(e.target.value)}
              placeholder="10"
              disabled={isRunning}
              className={`${BACKTEST_COMPACT_INPUT_CLASS} w-24 text-center font-mono tabular-nums`}
            />
          </div>
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="text-xs text-muted-text">{text.phase}</span>
            <select
              value={phaseFilter}
              onChange={(e) => setPhaseFilter(e.target.value as BacktestPhaseFilter)}
              disabled={isRunning}
              className={`${BACKTEST_COMPACT_INPUT_CLASS} w-28`}
            >
              {phaseFilterOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="text-xs text-muted-text">{text.startDate}</span>
            <input
              type="date"
              aria-label={text.startDateAria}
              value={analysisDateFrom}
              onChange={(e) => setAnalysisDateFrom(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isRunning}
              className={`${BACKTEST_COMPACT_INPUT_CLASS} w-40 text-center font-mono tabular-nums`}
            />
          </div>
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="text-xs text-muted-text">{text.endDate}</span>
            <input
              type="date"
              aria-label={text.endDateAria}
              value={analysisDateTo}
              onChange={(e) => setAnalysisDateTo(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isRunning}
              className={`${BACKTEST_COMPACT_INPUT_CLASS} w-40 text-center font-mono tabular-nums`}
            />
          </div>
          <button
            type="button"
            onClick={handleShowNextDay}
            disabled={isLoadingResults || isLoadingPerf}
            aria-pressed={isNextDayValidation}
            className={`backtest-force-btn ${isNextDayValidation ? 'active' : ''}`}
          >
            <span className="dot" aria-hidden="true" />
            {text.oneDayValidation}
          </button>
          <button
            type="button"
            onClick={() => setForceRerun(!forceRerun)}
            disabled={isRunning}
            aria-pressed={forceRerun}
            className={`backtest-force-btn ${forceRerun ? 'active' : ''}`}
          >
            <span className="dot" aria-hidden="true" />
            {text.forceRerun}
          </button>
          <button
            type="button"
            onClick={handleRun}
            disabled={isRunning}
            className="btn-primary flex items-center gap-1.5 whitespace-nowrap"
          >
            {isRunning ? (
              <>
                <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                {text.running}
              </>
            ) : (
              text.runBacktest
            )}
          </button>
        </div>
        <div className="space-y-2 px-4 pt-3 pb-4">
          {runResult && <RunSummary data={runResult} language={language} />}
          {runError && <ApiErrorAlert error={runError} />}
          <p className="text-[13px] text-secondary-text">
            {isNextDayValidation
              ? text.oneDayModeDescription
              : text.windowModeDescription}
          </p>
        </div>
      </DeskPanel>

      {/* Performance */}
      {isLoadingPerf ? (
        <div className="flex items-center justify-center py-8">
          <div className="backtest-spinner sm" />
        </div>
      ) : overallPerf ? (
        <PerformanceStrip metrics={overallPerf} title={text.overallPerformance} language={language} stripColumns={stripColumns} />
      ) : (
        <EmptyState
          variant="desk"
          title={text.noMetricsTitle}
          description={text.noMetricsDescription}
        />
      )}
      {!isLoadingPerf && stockPerf ? (
        <PerformanceStrip metrics={stockPerf} title={`${stockPerf.code || codeFilter}`} language={language} stripColumns={stripColumns} />
      ) : null}

      {/* Results */}
      {pageError ? <ApiErrorAlert error={pageError} /> : null}
      {isLoadingResults ? (
        <div className="flex h-64 flex-col items-center justify-center">
          <div className="backtest-spinner md" />
          <p className="mt-3 text-sm text-secondary-text">{text.loadingResults}</p>
        </div>
      ) : results.length === 0 ? (
        <EmptyState
          variant="desk"
          title={text.noResultsTitle}
          description={text.noResultsNextStep}
        >
          <p className="mt-1 text-[13px] leading-5 text-muted-text">{text.noResultsDescription}</p>
        </EmptyState>
      ) : (
        <DeskPanel title={isNextDayValidation ? text.nextDayValidation : text.resultSet} className="animate-fade-in">
          <p className="px-4 pb-2 text-[13px] text-secondary-text">{filterSummary}</p>
          {renderResults()}
          <div className="px-4 py-3">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
            />
            <p className="mt-2 text-center text-xs text-muted-text">
              <TemplateFigures
                template={text.totalPage}
                params={{ total: totalResults, page: currentPage, pages: Math.max(totalPages, 1) }}
              />
            </p>
          </div>
        </DeskPanel>
      )}
    </div>
  );
};

export default BacktestPage;
