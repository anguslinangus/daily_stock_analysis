import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import type { AnalysisReport, HistoryItem, StockHistoryFilters, StockHistoryRange } from '../../types/analysis';
import { getSentimentColor } from '../../types/analysis';
import {
  buildDecisionActionLabelMap,
  getDecisionActionLabel,
  getDecisionActionTone,
  type DecisionActionLabelMap,
} from '../../utils/decisionAction';
import { formatDateTime } from '../../utils/format';
import { Badge, Button } from '../common';
import { TemplateFigures } from '../report/DeskPanel';
import { cn } from '../../utils/cn';
import { formatSignedNumber, signedToneClass } from '../../utils/signedNumber';
import { DashboardStateBlock } from '../dashboard';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { UiTextKey } from '../../i18n/uiText';

interface StockHistoryTrendDrawerProps {
  report: AnalysisReport;
  items: HistoryItem[];
  total: number;
  hasMore: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  error?: unknown;
  filters: StockHistoryFilters;
  onClose: () => void;
  onRangeChange: (range: StockHistoryRange) => void;
  onLoadMore: () => void;
  onSelectRecord: (recordId: number) => void;
  onRetry: () => void;
}

const RANGE_OPTIONS: Array<{ value: StockHistoryRange; labelKey: UiTextKey }> = [
  { value: 'all', labelKey: 'stockTrend.allHistory' },
  { value: '30d', labelKey: 'stockTrend.window30' },
  { value: '90d', labelKey: 'stockTrend.window90' },
];

const isPresent = <T,>(value: T | null | undefined): value is T =>
  value !== undefined && value !== null && value !== '';

const formatNumber = (value?: number, digits = 2): string =>
  typeof value === 'number' && Number.isFinite(value) ? value.toFixed(digits) : '--';

const formatChangePct = (value?: number): string => (
  typeof value === 'number' && Number.isFinite(value) ? `${formatSignedNumber(value, 2, { grouping: false })}%` : '--'
);

const formatHistoryTime = (value?: string | null): string => {
  const formatted = formatDateTime(value);
  return formatted.length > 11 ? formatted.slice(5) : formatted;
};

/** Change percents: green up, red down, --muted-text when the shown value is zero or missing. */
const getChangeToneClass = (value?: number): string => signedToneClass(value, 2);

const formatModelName = (value: string | undefined, t: (key: UiTextKey, params?: Record<string, string | number>) => string): string => {
  const model = value?.trim();
  if (!model) {
    return t('stockTrend.neverRecorded');
  }
  const parts = model.split('/').filter(Boolean);
  return parts[parts.length - 1] || model;
};

type AdviceSource = Pick<HistoryItem, 'operationAdvice' | 'trendPrediction' | 'action' | 'actionLabel'>;

const formatAdviceParts = (item: AdviceSource, actionLabels: DecisionActionLabelMap): string[] => {
  const actionLabel = getDecisionActionLabel(item.action, item.actionLabel, null, null, actionLabels);
  const adviceText = actionLabel || item.operationAdvice?.trim();
  const parts = [actionLabel?.trim(), item.trendPrediction?.trim()]
    .filter((part): part is string => Boolean(part));
  if (!actionLabel && adviceText) {
    return [adviceText, ...(item.trendPrediction?.trim() ? [item.trendPrediction.trim()] : [])];
  }
  return parts.length ? parts : ['--'];
};

const formatAdvice = (item: AdviceSource, actionLabels: DecisionActionLabelMap): string =>
  formatAdviceParts(item, actionLabels)[0];

const summarizeView = (
  items: HistoryItem[],
  report: AnalysisReport,
  t: (key: UiTextKey, params?: Record<string, string | number>) => string,
  actionLabels: DecisionActionLabelMap,
  currentId?: number,
) => {
  const scores = items
    .map((item) => item.sentimentScore)
    .filter((score): score is number => typeof score === 'number' && Number.isFinite(score));
  const current = items.find((item) => item.id === currentId) || items[0];
  const models = new Map<string, number>();
  items.forEach((item) => {
    const model = formatModelName(item.modelUsed, t);
    models.set(model, (models.get(model) || 0) + 1);
  });

  const averageScore = scores.length
    ? scores.reduce((sum, score) => sum + score, 0) / scores.length
    : undefined;
  const modelEntries = Array.from(models.entries()).sort((a, b) => b[1] - a[1]);
  const currentModel = formatModelName(current?.modelUsed || report.meta.modelUsed, t);

  return {
    currentScore: current?.sentimentScore ?? report.summary.sentimentScore,
    currentAdvice: current
      ? formatAdvice(current, actionLabels)
      : formatAdvice({
          operationAdvice: report.summary.operationAdvice,
          action: report.summary.action,
          actionLabel: report.summary.actionLabel,
          trendPrediction: report.summary.trendPrediction,
        }, actionLabels),
    averageScore,
    latestTime: formatDateTime(items[0]?.createdAt || report.meta.createdAt),
    modelSummary: modelEntries
      .map(([model, count]) => `${model} ${t('stockTrend.modelCountSuffix', { count })}`)
      .join(' / ') || t('stockTrend.neverRecorded'),
    currentModel,
    modelCount: modelEntries.length,
  };
};

/** One cell of the summary strip (cells are split by 1px --border dividers). */
const MetricCell: React.FC<{ label: string; value: React.ReactNode; hint?: React.ReactNode; title?: string }> = ({
  label,
  value,
  hint,
  title,
}) => (
  <div className="min-w-0 bg-card px-4 py-3">
    <p className="text-xs text-muted-text">{label}</p>
    <p className="mt-1 truncate text-lg font-semibold text-foreground" title={title}>
      {value}
    </p>
    {hint ? <p className="mt-1 truncate text-xs text-muted-text">{hint}</p> : null}
  </div>
);

/** A tabular mono figure; missing values become a grey em dash. */
const Figure: React.FC<{ value: string; className?: string; style?: React.CSSProperties }> = ({ value, className, style }) => (
  value === '--'
    ? <span className="text-muted-text">—</span>
    : <span className={cn('font-mono', className)} style={style} data-figure="">{value}</span>
);

const RangeControls: React.FC<{
  filters: StockHistoryFilters;
  onRangeChange: (range: StockHistoryRange) => void;
}> = ({ filters, onRangeChange }) => {
  const { t } = useUiLanguage();

  return (
    <div className="flex flex-wrap items-center border-b border-border" role="group" aria-label={t('stockTrend.title')}>
      {RANGE_OPTIONS.map((option) => {
        const selected = filters.range === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onRangeChange(option.value)}
            className={cn(
              "relative min-h-9 px-3 text-xs font-medium transition-colors after:pointer-events-none after:absolute after:inset-x-2 after:-bottom-px after:h-px after:content-['']",
              selected ? 'text-foreground after:bg-primary' : 'text-secondary-text hover:text-foreground',
            )}
          >
            {t(option.labelKey)}
          </button>
        );
      })}
    </div>
  );
};

export const StockHistoryTrendDrawer: React.FC<StockHistoryTrendDrawerProps> = ({
  report,
  items,
  total,
  hasMore,
  isLoading,
  isLoadingMore,
  error,
  filters,
  onClose,
  onRangeChange,
  onLoadMore,
  onSelectRecord,
  onRetry,
}) => {
  const { t } = useUiLanguage();
  const currentRecordId = report.meta.id;
  const [selectedRecordId, setSelectedRecordId] = useState(currentRecordId);
  const actionLabels = useMemo(() => buildDecisionActionLabelMap(t), [t]);
  const summary = useMemo(
    () => summarizeView(items, report, t, actionLabels, currentRecordId),
    [actionLabels, currentRecordId, items, report, t],
  );

  useEffect(() => {
    setSelectedRecordId(currentRecordId);
  }, [currentRecordId]);

  return (
    <div className="space-y-3 animate-fade-in" data-testid="stock-history-trend">
      <section data-surface="card" className="rounded-[var(--radius)] border border-border bg-card px-4 py-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-foreground">{t('stockTrend.title')}</h2>
            <p className="mt-0.5 text-sm text-secondary-text">
              {report.meta.stockName || report.meta.stockCode} · <span className="font-mono">{report.meta.stockCode}</span>
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={onClose} className="rounded-[var(--radius)]">
            {t('stockTrend.backToCurrentReport')}
          </Button>
        </div>
      </section>

      {isLoading ? (
        <DashboardStateBlock loading title={t('stockTrend.loading')} />
      ) : error ? (
        <DashboardStateBlock
          title={t('stockTrend.loadFailed')}
          description={t('common.retry')}
          action={(
            <Button variant="secondary" size="sm" onClick={onRetry} className="rounded-[var(--radius)]">
              {t('stockTrend.reload')}
            </Button>
          )}
        />
      ) : items.length === 0 ? (
        <section data-surface="card" className="rounded-[var(--radius)] border border-border bg-card px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-foreground">{t('stockTrend.moreEmptyTitle')}</h3>
              <p className="mt-1 text-[13px] text-secondary-text">
                {t('stockTrend.moreEmptyDescription')}
              </p>
            </div>
            <RangeControls filters={filters} onRangeChange={onRangeChange} />
          </div>
        </section>
      ) : (
        <>
          <div
            data-testid="stock-history-summary"
            className="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius)] border border-border bg-border min-[1180px]:grid-cols-4"
          >
            <MetricCell
              label={t('stockTrend.records')}
              value={<TemplateFigures template={t('stockTrend.modelCountSuffix')} params={{ count: total || items.length }} />}
              hint={t('stockTrend.latestTime', { time: summary.latestTime })}
            />
            <MetricCell label={t('stockTrend.currentAdvice')} value={summary.currentAdvice} />
            <MetricCell
              label={t('stockTrend.currentScore')}
              value={<Figure value={formatNumber(summary.currentScore, 0)} />}
              hint={<TemplateFigures template={t('stockTrend.averageScore')} params={{ score: formatNumber(summary.averageScore, 1) }} />}
            />
            <MetricCell
              label={t('stockTrend.model')}
              value={summary.currentModel}
              hint={t('stockTrend.historyModelCount', { count: summary.modelCount })}
              title={summary.modelSummary}
            />
          </div>

          <section data-surface="card" className="rounded-[var(--radius)] border border-border bg-card">
            <div className="flex flex-wrap items-end justify-between gap-3 px-4 pt-3">
              <div>
                <h3 className="text-xs font-medium text-muted-text">{t('stockTrend.records')}</h3>
                <p className="mt-1 text-[13px] text-secondary-text">
                  <TemplateFigures
                    template={t('stockTrend.loadedSummary')}
                    params={{ loaded: items.length, total: total || items.length }}
                  />
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <RangeControls filters={filters} onRangeChange={onRangeChange} />
                {hasMore ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={onLoadMore}
                    isLoading={isLoadingMore}
                    loadingText={t('stockTrend.loadingMore')}
                    className="rounded-[var(--radius)]"
                  >
                    {t('stockTrend.loadMore')}
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="mt-3">
              <table className="w-full table-fixed text-left text-sm">
                <thead className="border-b border-border text-xs text-muted-text">
                  <tr>
                    <th className="w-[22%] whitespace-nowrap px-3 py-2 pl-4 font-normal md:w-[15%]">{t('stockTrend.time')}</th>
                    <th className="w-[22%] whitespace-nowrap px-3 py-2 font-normal md:w-[13%]">{t('stockTrend.result')}</th>
                    <th className="w-[52px] whitespace-nowrap px-2 py-2 text-right font-normal">{t('stockTrend.score')}</th>
                    <th className="w-[84px] whitespace-nowrap px-2 py-2 text-right font-normal">{t('stockTrend.stockPrice')}</th>
                    <th className="w-[84px] whitespace-nowrap px-2 py-2 text-right font-normal">{t('stockTrend.changePct')}</th>
                    <th className="hidden w-[60px] whitespace-nowrap px-2 py-2 text-right font-normal md:table-cell">{t('stockTrend.volumeRatio')}</th>
                    <th className="hidden w-[72px] whitespace-nowrap px-2 py-2 text-right font-normal md:table-cell">{t('stockTrend.turnoverRate')}</th>
                    <th className="hidden w-[14%] whitespace-nowrap px-3 py-2 font-normal min-[1180px]:table-cell">{t('stockTrend.model')}</th>
                    <th className="w-[92px] whitespace-nowrap py-2 pl-2 pr-4 text-right font-normal">{t('stockTrend.table.action')}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const isSelected = item.id === selectedRecordId;
                    const sentimentColor = isPresent(item.sentimentScore)
                      ? getSentimentColor(item.sentimentScore)
                      : undefined;
                    return (
                      <tr
                        key={item.id}
                        aria-selected={isSelected}
                        className={cn(
                          'cursor-pointer border-b border-border transition-colors last:border-b-0',
                          isSelected ? 'bg-hover' : 'hover:bg-hover',
                        )}
                        onClick={() => setSelectedRecordId(item.id)}
                      >
                        <td
                          className={cn(
                            'whitespace-nowrap px-3 py-2.5 pl-4 text-secondary-text',
                            isSelected && 'shadow-[inset_1px_0_0_hsl(var(--primary))]',
                          )}
                        >
                          <Figure value={formatHistoryTime(item.createdAt)} />
                        </td>
                        <td className="truncate whitespace-nowrap px-3 py-2.5">
                          <Badge
                            variant={getDecisionActionTone(item.action, item.actionLabel, item.operationAdvice)}
                            size="sm"
                            className="shadow-none"
                          >
                            {formatAdvice(item, actionLabels)}
                          </Badge>
                        </td>
                        <td className="px-2 py-2.5 text-right font-semibold">
                          <Figure value={formatNumber(item.sentimentScore, 0)} style={sentimentColor ? { color: sentimentColor } : undefined} />
                        </td>
                        <td className="whitespace-nowrap px-2 py-2.5 text-right text-secondary-text">
                          <Figure value={formatNumber(item.currentPrice, 2)} />
                        </td>
                        <td className="whitespace-nowrap px-2 py-2.5 text-right">
                          <Figure value={formatChangePct(item.changePct)} className={getChangeToneClass(item.changePct)} />
                        </td>
                        <td className="hidden whitespace-nowrap px-2 py-2.5 text-right text-secondary-text md:table-cell">
                          <Figure value={formatNumber(item.volumeRatio, 2)} />
                        </td>
                        <td className="hidden whitespace-nowrap px-2 py-2.5 text-right text-secondary-text md:table-cell">
                          <Figure value={isPresent(item.turnoverRate) ? `${formatNumber(item.turnoverRate, 2)}%` : '--'} />
                        </td>
                        <td className="hidden truncate px-3 py-2.5 text-secondary-text min-[1180px]:table-cell" title={item.modelUsed || t('stockTrend.noModelTitle')}>
                          {formatModelName(item.modelUsed, t)}
                        </td>
                        <td className="py-2.5 pl-2 pr-4 text-right">
                          <Button
                            variant="secondary"
                            size="xsm"
                            className="whitespace-nowrap rounded-[var(--radius)] text-xs"
                            onClick={(event) => {
                              event.stopPropagation();
                              onSelectRecord(item.id);
                              onClose();
                            }}
                          >
                            {t('stockTrend.report')}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
