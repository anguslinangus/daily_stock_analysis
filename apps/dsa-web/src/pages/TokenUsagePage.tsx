import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { usageApi, type UsageDashboard, type UsageModelBreakdown, type UsagePeriod } from '../api/usage';
import type { ParsedApiError } from '../api/error';
import { AllocationBarList, ApiErrorAlert, AppPage, EmptyState, FigureStrip, UnderlineTabs } from '../components/common';
import { useShellSlot } from '../components/layout/ShellSlotContext';
import { DeskPanel } from '../components/report/DeskPanel';
import { useUiLanguage } from '../contexts/UiLanguageContext';
import { useMediaQuery } from '../hooks/useMediaQuery';
import type { UiLanguage, UiTextKey, UiTextParams } from '../i18n/uiText';
import { getUiIntlLocale } from '../utils/uiLanguage';
import { cn } from '../utils/cn';
import { MissingValue, Subline as SharedSubline } from '../components/common/TableText';
import { SHELL_SLOT_BUTTON_CLASS } from '../components/layout/shellSlotStyles';
import { MISSING_FIGURE } from '../utils/signedNumber';

type Translate = (key: UiTextKey, params?: UiTextParams) => string;

const PERIOD_OPTIONS: UsagePeriod[] = ['today', 'month', 'all'];

const PERIOD_LABEL_KEYS: Record<UsagePeriod, UiTextKey> = {
  today: 'usage.period.today',
  month: 'usage.period.month',
  all: 'usage.period.all',
};

const CALL_TYPE_LABEL_KEYS: Record<string, UiTextKey> = {
  analysis: 'usage.callType.analysis',
  agent: 'usage.callType.agent',
  market_review: 'usage.callType.marketReview',
};

function getLocale(language: UiLanguage): string {
  return getUiIntlLocale(language);
}

function formatNumber(value: number | null | undefined, language: UiLanguage): string {
  return new Intl.NumberFormat(getLocale(language)).format(value ?? 0);
}

function formatDateTime(value: string, language: UiLanguage): string | null {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat(getLocale(language), {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function getCallTypeLabel(callType: string, t: Translate): string {
  const key = CALL_TYPE_LABEL_KEYS[callType];
  return key ? t(key) : t('usage.callType.unknown', { type: callType || MISSING_FIGURE });
}

function buildParsedError(error: unknown, t: Translate): ParsedApiError {
  if (error && typeof error === 'object' && 'parsedError' in error) {
    const parsedError = (error as { parsedError?: ParsedApiError }).parsedError;
    if (parsedError) {
      return parsedError;
    }
  }

  const message = error instanceof Error ? error.message : t('usage.error.message');
  return {
    title: t('usage.error.title'),
    message,
    rawMessage: message,
    category: 'http_error',
  };
}

type RecentCall = UsageDashboard['recentCalls'][number];


const Figure: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <span className={cn('whitespace-nowrap font-mono', className)} data-figure="">{children}</span>
);

const Subline: React.FC<{ parts: React.ReactNode[]; className?: string }> = ({ parts, className }) => (
  <SharedSubline parts={parts} className={cn('mt-0.5', className)} />
);

const CalledAt: React.FC<{ value: string; language: UiLanguage }> = ({ value, language }) => {
  const text = formatDateTime(value, language);
  return text ? <Figure>{text}</Figure> : <MissingValue />;
};

const ModelUsageRow: React.FC<{ model: UsageModelBreakdown; language: UiLanguage; t: Translate }> = ({ model, language, t }) => (
  <li data-model-row="" className="border-t border-border py-2.5 first:border-t-0">
    <div className="flex min-w-0 items-baseline justify-between gap-3">
      <span className="min-w-0 truncate text-sm font-medium text-foreground">{model.model}</span>
      <Figure className="shrink-0 text-sm text-foreground">{formatNumber(model.totalTokens, language)}</Figure>
    </div>
    <Subline
      className="text-xs text-muted-text"
      parts={[
        <span key="calls">{t('usage.calls', { count: formatNumber(model.calls, language) })}</span>,
        <span key="prompt">{t('usage.promptTokens')} <Figure>{formatNumber(model.promptTokens, language)}</Figure></span>,
        <span key="completion">{t('usage.completionTokens')} <Figure>{formatNumber(model.completionTokens, language)}</Figure></span>,
        <span key="max">{t('usage.maxSingleCall')} <Figure>{formatNumber(model.maxTotalTokens, language)}</Figure></span>,
      ]}
    />
  </li>
);

const headCellClass = 'px-4 py-2 text-xs font-medium text-muted-text';
const numericHeadCellClass = cn(headCellClass, 'text-right');
const cellClass = 'px-4 py-2.5 align-top';
const numericCellClass = cn(cellClass, 'whitespace-nowrap text-right');

const RecentCallsTable: React.FC<{ calls: RecentCall[]; language: UiLanguage; t: Translate }> = ({ calls, language, t }) => {
  const isWide = useMediaQuery('(min-width: 1180px)');
  const isPhone = useMediaQuery('(max-width: 767px)');

  if (isPhone) {
    return (
      <ul role="list" data-recent-calls="" className="px-4 pb-2">
        {calls.map((item) => (
          <li key={item.id} className="border-t border-border py-2.5 first:border-t-0">
            <div className="flex min-w-0 items-baseline justify-between gap-3 text-sm">
              <span className="text-secondary-text"><CalledAt value={item.calledAt} language={language} /></span>
              <Figure className="font-medium text-foreground">{formatNumber(item.totalTokens, language)}</Figure>
            </div>
            <Subline
              className="text-[13px] text-muted-text"
              parts={[
                <span key="model" className="break-all">{item.model}</span>,
                <span key="type">{getCallTypeLabel(item.callType, t)}</span>,
                ...(item.stockCode ? [<span key="stock">{item.stockCode}</span>] : []),
                <span key="prompt">{t('usage.promptTokens')} <Figure>{formatNumber(item.promptTokens, language)}</Figure></span>,
                <span key="completion">{t('usage.completionTokens')} <Figure>{formatNumber(item.completionTokens, language)}</Figure></span>,
              ]}
            />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <table className="w-full table-fixed text-left text-sm">
      <thead className="border-b border-border">
        <tr>
          <th className={cn(headCellClass, isWide ? 'w-32' : 'w-[34%]')}>{t('usage.table.time')}</th>
          {isWide ? <th className={cn(headCellClass, 'w-32')}>{t('usage.table.type')}</th> : null}
          <th className={headCellClass}>{t('usage.table.model')}</th>
          {!isWide ? <th className={cn(headCellClass, 'w-28')}>{t('usage.table.type')}</th> : null}
          {isWide ? <th className={cn(numericHeadCellClass, 'w-36')}>{t('usage.promptTokens')}</th> : null}
          {isWide ? <th className={cn(numericHeadCellClass, 'w-40')}>{t('usage.completionTokens')}</th> : null}
          <th className={cn(numericHeadCellClass, 'w-32')}>{t('usage.totalTokens')}</th>
        </tr>
      </thead>
      <tbody>
        {calls.map((item) => (
          <tr key={item.id} className="border-b border-border transition-colors last:border-b-0 hover:bg-hover">
            <td className={cn(cellClass, 'text-secondary-text')}>
              <CalledAt value={item.calledAt} language={language} />
              {!isWide ? (
                <Subline
                  className="font-mono text-xs text-muted-text"
                  parts={[
                    <span key="prompt">{t('usage.promptTokens')} <Figure>{formatNumber(item.promptTokens, language)}</Figure></span>,
                    <span key="completion">{t('usage.completionTokens')} <Figure>{formatNumber(item.completionTokens, language)}</Figure></span>,
                  ]}
                />
              ) : null}
            </td>
            {isWide ? <td className={cn(cellClass, 'text-foreground')}>{getCallTypeLabel(item.callType, t)}</td> : null}
            <td className={cellClass}>
              <div className="truncate font-medium text-foreground">{item.model}</div>
              {item.stockCode ? <div className="font-mono text-xs text-muted-text">{item.stockCode}</div> : null}
            </td>
            {!isWide ? <td className={cn(cellClass, 'text-foreground')}>{getCallTypeLabel(item.callType, t)}</td> : null}
            {isWide ? (
              <td className={cn(numericCellClass, 'text-secondary-text')}><Figure>{formatNumber(item.promptTokens, language)}</Figure></td>
            ) : null}
            {isWide ? (
              <td className={cn(numericCellClass, 'text-secondary-text')}><Figure>{formatNumber(item.completionTokens, language)}</Figure></td>
            ) : null}
            <td className={cn(numericCellClass, 'font-medium text-foreground')}><Figure>{formatNumber(item.totalTokens, language)}</Figure></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};

/** Flat --hover bar standing in for a figure of the period being loaded (same height, no shimmer). */
const LoadingBar: React.FC<{ className?: string }> = ({ className }) => (
  <span data-loading-bar="" aria-hidden="true" className={cn('inline-block h-[0.9em] rounded-[2px] bg-hover align-middle', className)} />
);

const TokenUsagePage: React.FC = () => {
  const { language, t } = useUiLanguage();
  const { setSlot } = useShellSlot();
  const [period, setPeriod] = useState<UsagePeriod>('month');
  // The dashboard is kept with the period it belongs to, so a switch never shows the previous period's figures.
  const [loaded, setLoaded] = useState<{ period: UsagePeriod; data: UsageDashboard } | null>(null);
  const [error, setError] = useState<ParsedApiError | null>(null);
  const [loading, setLoading] = useState(true);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    document.title = `${t('layout.route.usage.title')} - DSA`;
  }, [t]);

  const loadDashboard = useCallback(async () => {
    const requestSeq = requestSeqRef.current + 1;
    requestSeqRef.current = requestSeq;
    setLoading(true);
    setError(null);
    try {
      const data = await usageApi.getDashboard({ period, limit: 50 });
      if (requestSeq !== requestSeqRef.current) {
        return;
      }
      setLoaded({ period, data });
    } catch (err) {
      if (requestSeq !== requestSeqRef.current) {
        return;
      }
      setError(buildParsedError(err, t));
    } finally {
      if (requestSeq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [period, t]);

  useEffect(() => {
    void loadDashboard();
    return () => {
      requestSeqRef.current += 1;
    };
  }, [loadDashboard]);

  useEffect(() => {
    setSlot(
      <button
        type="button"
        className={SHELL_SLOT_BUTTON_CLASS}
        onClick={() => void loadDashboard()}
        disabled={loading}
        aria-busy={loading || undefined}
      >
        <RefreshCw className={cn('h-4 w-4', loading ? 'animate-spin' : '')} strokeWidth={1.5} aria-hidden="true" />
        {t('usage.refresh')}
      </button>,
    );
  }, [loadDashboard, loading, setSlot, t]);
  useEffect(() => () => setSlot(null), [setSlot]);

  const dashboard = loaded && loaded.period === period ? loaded.data : null;
  const switching = loading && !dashboard;

  // True share of all call type tokens, ranked; no minimum width (a zero share draws no bar).
  const callTypeShares = useMemo(() => {
    const items = dashboard?.byCallType ?? [];
    const total = items.reduce((sum, item) => sum + (Number.isFinite(item.totalTokens) ? item.totalTokens : 0), 0);
    const ranked = [...items].sort((left, right) => right.totalTokens - left.totalTokens);
    return {
      total,
      items: ranked,
      rows: ranked.map((item) => ({
        name: getCallTypeLabel(item.callType, t),
        weightPct: total > 0 ? (item.totalTokens * 100) / total : 0,
        isOther: false,
      })),
    };
  }, [dashboard, t]);

  return (
    <AppPage>
      <h1 className="sr-only">{t('layout.route.usage.title')}</h1>
      <div className="space-y-4">
        <UnderlineTabs
          mode="filter"
          ariaLabel={t('usage.periodLabel')}
          className="gap-4 border-b border-border"
          tabClassName="px-3"
          value={period}
          onChange={(id) => setPeriod(id as UsagePeriod)}
          items={PERIOD_OPTIONS.map((option) => ({ id: option, label: t(PERIOD_LABEL_KEYS[option]) }))}
        />

        <section
          aria-label={t('usage.summaryLabel')}
          aria-busy={switching || undefined}
          data-testid="usage-figures"
          className="space-y-4"
        >
        {error ? <ApiErrorAlert error={error} actionLabel={t('common.retry')} onAction={() => void loadDashboard()} /> : null}

        {switching ? (
          <FigureStrip
            ariaLabel={t('usage.summaryLabel')}
            items={[
              { key: 'total', label: t('usage.totalTokens'), value: <LoadingBar className="w-28" />, hint: <LoadingBar className="w-36" />, lead: true },
              { key: 'calls', label: t('usage.totalCalls'), value: <LoadingBar className="w-14" />, hint: t('usage.totalCallsHint') },
              { key: 'prompt', label: t('usage.promptTokens'), value: <LoadingBar className="w-20" />, hint: t('usage.promptTokensHint') },
              { key: 'completion', label: t('usage.completionTokens'), value: <LoadingBar className="w-20" />, hint: t('usage.completionTokensHint') },
            ]}
          />
        ) : null}

        {dashboard ? (
          <>
            <FigureStrip
              ariaLabel={t('usage.summaryLabel')}
              items={[
                {
                  key: 'total',
                  label: t('usage.totalTokens'),
                  value: formatNumber(dashboard.totalTokens, language),
                  hint: t('usage.dateRange', { from: dashboard.fromDate, to: dashboard.toDate }),
                  lead: true,
                },
                { key: 'calls', label: t('usage.totalCalls'), value: formatNumber(dashboard.totalCalls, language), hint: t('usage.totalCallsHint') },
                { key: 'prompt', label: t('usage.promptTokens'), value: formatNumber(dashboard.totalPromptTokens, language), hint: t('usage.promptTokensHint') },
                {
                  key: 'completion',
                  label: t('usage.completionTokens'),
                  value: formatNumber(dashboard.totalCompletionTokens, language),
                  hint: t('usage.completionTokensHint'),
                },
              ]}
            />

            {dashboard.totalCalls === 0 ? (
              <EmptyState title={t('usage.emptyTitle')} description={t('usage.emptyDescription')} />
            ) : (
              <div className="grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
                <DeskPanel title={t('usage.modelUsage')}>
                  <p className="-mt-1 px-4 pb-1 text-[13px] text-secondary-text">{t('usage.modelUsageDescription')}</p>
                  <ul role="list" className="px-4 pb-2">
                    {dashboard.byModel.map((model) => (
                      <ModelUsageRow key={model.model} model={model} language={language} t={t} />
                    ))}
                  </ul>
                </DeskPanel>

                <DeskPanel title={t('usage.callTypeTitle')} data-testid="usage-call-types">
                  {callTypeShares.total > 0 ? (
                    <AllocationBarList
                      className="px-4 pb-4"
                      ariaLabel={t('usage.callTypeTitle')}
                      emphasis="none"
                      barHeight={4}
                      rows={callTypeShares.rows}
                      renderValue={(_, index) => (
                        <Figure className="text-[13px] text-foreground">{formatNumber(callTypeShares.items[index].totalTokens, language)}</Figure>
                      )}
                      renderDetail={(_, index) => {
                        const item = callTypeShares.items[index];
                        return (
                          <p className="mt-1 text-xs text-muted-text">
                            {t('usage.callTypeDetail', {
                              calls: formatNumber(item.calls, language),
                              prompt: formatNumber(item.promptTokens, language),
                              completion: formatNumber(item.completionTokens, language),
                            })}
                          </p>
                        );
                      }}
                    />
                  ) : (
                    <div className="px-4 pb-4">
                      <EmptyState
                        title={t('usage.callTypeEmptyTitle')}
                        description={t('usage.callTypeEmptyDescription')}
                      />
                    </div>
                  )}
                </DeskPanel>
              </div>
            )}

            <DeskPanel title={t('usage.recentCalls')}>
              <p className="-mt-1 px-4 pb-1 text-[13px] text-secondary-text">{t('usage.recentCallsDescription')}</p>
              {dashboard.recentCalls.length ? (
                <RecentCallsTable calls={dashboard.recentCalls} language={language} t={t} />
              ) : (
                <div className="px-4 pb-4">
                  <EmptyState title={t('usage.noRecentCalls')} />
                </div>
              )}
            </DeskPanel>
          </>
        ) : null}
        </section>
      </div>
    </AppPage>
  );
};

export default TokenUsagePage;
