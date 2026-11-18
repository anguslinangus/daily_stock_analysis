import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, Settings2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { dataCapabilityApi } from '../api/dataCapability';
import { AppPage, Button, EmptyState, FigureStrip, InlineAlert, Loading, StatusDot } from '../components/common';
import { useShellSlot } from '../components/layout/ShellSlotContext';
import { DeskPanel } from '../components/report/DeskPanel';
import { useUiLanguage } from '../contexts/UiLanguageContext';
import type { UiLanguage } from '../i18n/uiText';
import { dataCenterStatusLabel, dataCenterWarningLabel } from '../locales/featureText';
import { useMediaQuery } from '../hooks/useMediaQuery';
import type { DataCapabilityOverview, DatasetQualityStatus, ProviderCapabilityStatus } from '../types/dataCapability';
import { cn } from '../utils/cn';
import { formatDateTime } from '../utils/format';
import { MissingValue, Subline as SharedSubline } from '../components/common/TableText';
import { SHELL_SLOT_BUTTON_CLASS } from '../components/layout/shellSlotStyles';

type Status = DatasetQualityStatus | ProviderCapabilityStatus;
type Dataset = DataCapabilityOverview['datasets'][number];

function statusTone(status: Status): 'success' | 'warning' | 'danger' | 'neutral' {
  if (status === 'ok') return 'success';
  if (status === 'partial' || status === 'degraded' || status === 'stale' || status === 'unknown') return 'warning';
  if (status === 'unavailable') return 'danger';
  return 'neutral';
}

/** One `dataset [markets]` entry per dataset; rendered as separate Subline parts so ・ never starts a line. */
function formatDatasetMarkets(datasetMarkets: Record<string, string[]>): string[] {
  return Object.entries(datasetMarkets)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([dataset, markets]) => `${dataset} [${markets.join(', ') || '—'}]`);
}

function formatDatasetSources(dataset: Dataset): string | null {
  const markets = dataset.coverage?.markets;
  if (markets && typeof markets === 'object' && !Array.isArray(markets)) {
    const sources = Object.entries(markets)
      .sort(([left], [right]) => left.localeCompare(right))
      .flatMap(([market, value]) => {
        if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
        const source = (value as Record<string, unknown>).source;
        return typeof source === 'string' && source.trim() ? [`${market}: ${source.trim()}`] : [];
      });
    if (sources.length) return sources.join(' / ');
  }
  return dataset.source || null;
}

function formatDatasetNotes(dataset: Dataset, language: UiLanguage): string | null {
  return [dataset.lastError, ...dataset.warnings.map((warning) => dataCenterWarningLabel(language, warning))].filter(Boolean).join(' · ') || null;
}


const StatusLabel: React.FC<{ status: Status }> = ({ status }) => {
  const { language } = useUiLanguage();
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] text-foreground">
      <StatusDot tone={statusTone(status)} className="h-1.5 w-1.5" />
      {dataCenterStatusLabel(language, status)}
    </span>
  );
};

const LastSuccess: React.FC<{ value?: string | null }> = ({ value }) => (
  value ? <span className="whitespace-nowrap font-mono" data-figure="">{formatDateTime(value)}</span> : <MissingValue />
);

const Subline: React.FC<{ parts: React.ReactNode[]; className?: string }> = ({ parts, className }) => (
  <SharedSubline parts={parts} className={cn('mt-0.5', className)} />
);

const settingsLinkClass =
  'inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius)] border border-border px-3 text-sm text-secondary-text transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground md:h-9';

const headCellClass = 'px-4 py-2 text-xs font-medium text-muted-text';

const DatasetTable: React.FC<{ datasets: Dataset[] }> = ({ datasets }) => {
  const { language, t } = useUiLanguage();
  const isWide = useMediaQuery('(min-width: 1180px)');
  const isPhone = useMediaQuery('(max-width: 767px)');

  if (isPhone) {
    return (
      <ul role="list" data-dataset-list="" className="px-4 pb-2">
        {datasets.map((dataset) => {
          const source = formatDatasetSources(dataset);
          const notes = formatDatasetNotes(dataset, language);
          return (
            <li key={dataset.dataset} className="border-t border-border py-2.5 first:border-t-0">
              <div className="flex min-w-0 items-center justify-between gap-3">
                <span className="min-w-0 truncate font-mono text-sm text-foreground">{dataset.dataset}</span>
                <StatusLabel status={dataset.status} />
              </div>
              <Subline
                className="text-[13px] text-muted-text"
                parts={[
                  source ? <span key="source">{source}</span> : <MissingValue key="source" />,
                  <LastSuccess key="lastSuccess" value={dataset.lastSuccess} />,
                  ...(notes ? [<span key="notes">{notes}</span>] : []),
                ]}
              />
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <table className="w-full table-fixed text-left text-sm">
      <thead className="border-b border-border">
        <tr>
          <th className={cn(headCellClass, isWide ? 'w-[22%]' : 'w-[50%]')}>{t('dataCenter.dataset')}</th>
          <th className={cn(headCellClass, 'w-32')}>{t('dataCenter.status')}</th>
          {isWide ? <th className={headCellClass}>{t('dataCenter.source')}</th> : null}
          <th className={cn(headCellClass, 'w-40 text-right')}>{t('dataCenter.lastSuccess')}</th>
          {isWide ? <th className={headCellClass}>{t('dataCenter.notes')}</th> : null}
        </tr>
      </thead>
      <tbody>
        {datasets.map((dataset) => {
          const source = formatDatasetSources(dataset);
          const notes = formatDatasetNotes(dataset, language);
          return (
            <tr key={dataset.dataset} className="border-b border-border last:border-b-0">
              <td className="px-4 py-2.5 align-top">
                <div className="truncate font-mono text-foreground">{dataset.dataset}</div>
                {!isWide ? (
                  <Subline
                    className="font-mono text-xs text-muted-text"
                    parts={[
                      source ? <span key="source">{source}</span> : <MissingValue key="source" />,
                      ...(notes ? [<span key="notes">{notes}</span>] : []),
                    ]}
                  />
                ) : null}
              </td>
              <td className="px-4 py-2.5 align-top"><StatusLabel status={dataset.status} /></td>
              {isWide ? (
                <td className="break-words px-4 py-2.5 align-top text-secondary-text">{source ?? <MissingValue />}</td>
              ) : null}
              <td className="px-4 py-2.5 text-right align-top text-secondary-text"><LastSuccess value={dataset.lastSuccess} /></td>
              {isWide ? (
                <td className="break-words px-4 py-2.5 align-top text-secondary-text">{notes ?? <MissingValue />}</td>
              ) : null}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
};

const DataCenterPage: React.FC = () => {
  const { language, t } = useUiLanguage();
  const { setSlot } = useShellSlot();
  const [overview, setOverview] = useState<DataCapabilityOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestGeneration = useRef(0);

  useEffect(() => {
    document.title = `${t('layout.route.dataCenter.title')} - DSA`;
  }, [t]);

  const load = useCallback(async () => {
    const generation = ++requestGeneration.current;
    setLoading(true);
    setError('');
    try {
      const nextOverview = await dataCapabilityApi.getOverview();
      if (generation !== requestGeneration.current) return;
      setOverview(nextOverview);
    } catch {
      if (generation !== requestGeneration.current) return;
      setOverview(null);
      setError(t('dataCenter.loadError'));
    } finally {
      if (generation === requestGeneration.current) setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
    return () => {
      requestGeneration.current += 1;
    };
  }, [load]);

  useEffect(() => {
    setSlot(
      <button
        type="button"
        className={SHELL_SLOT_BUTTON_CLASS}
        onClick={() => void load()}
        disabled={loading}
        aria-busy={loading || undefined}
      >
        <RefreshCw className={cn('h-4 w-4', loading ? 'animate-spin' : '')} strokeWidth={1.5} aria-hidden="true" />
        {t('dataCenter.refresh')}
      </button>,
    );
  }, [load, loading, setSlot, t]);
  useEffect(() => () => setSlot(null), [setSlot]);

  const summary = useMemo(() => {
    const providers = overview?.providers ?? [];
    const datasets = overview?.datasets ?? [];
    return {
      configured: providers.filter((item) => item.configured).length,
      healthy: datasets.filter((item) => item.status === 'ok').length,
      attention: datasets.filter((item) => item.status !== 'ok').length,
    };
  }, [overview]);

  const settingsLink = (
    <Link to="/settings" className={settingsLinkClass}>
      <Settings2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
      {t('dataCenter.openSettings')}
    </Link>
  );

  return (
    <AppPage className="space-y-4">
      <h1 className="sr-only">{t('layout.route.dataCenter.title')}</h1>

      {error ? (
        <InlineAlert
          variant="danger"
          title={t('dataCenter.loadErrorTitle')}
          message={error}
          action={<Button size="sm" variant="secondary" onClick={() => void load()}>{t('common.retry')}</Button>}
        />
      ) : null}

      {loading && !overview ? <Loading label={t('dataCenter.loading')} /> : null}

      {!loading && !error && overview && overview.providers.length === 0 && overview.datasets.length === 0 ? (
        <EmptyState
          title={t('dataCenter.emptyTitle')}
          description={t('dataCenter.emptyDescription')}
          action={settingsLink}
        />
      ) : null}

      {overview ? (
        <>
          {overview.warnings.length > 0 ? (
            <InlineAlert variant="warning" title={t('dataCenter.partialTitle')} message={overview.warnings.map((warning) => dataCenterWarningLabel(language, warning)).join(' · ')} />
          ) : null}

          <FigureStrip
            ariaLabel={t('dataCenter.summaryLabel')}
            items={[
              {
                key: 'configured',
                label: t('dataCenter.configuredProviders'),
                value: summary.configured,
                hint: `${overview.providers.length} ${t('dataCenter.totalProviders')}`,
              },
              {
                key: 'healthy',
                label: t('dataCenter.healthyDatasets'),
                value: summary.healthy,
                hint: `${overview.datasets.length} ${t('dataCenter.totalDatasets')}`,
              },
              {
                key: 'attention',
                label: t('dataCenter.attentionDatasets'),
                value: summary.attention,
                hint: t('dataCenter.attentionNote', {
                  unknown: dataCenterStatusLabel(language, 'unknown'),
                  partial: dataCenterStatusLabel(language, 'partial'),
                  stale: dataCenterStatusLabel(language, 'stale'),
                  unavailable: dataCenterStatusLabel(language, 'unavailable'),
                }),
              },
            ]}
          />

          {overview.providers.length > 0 ? (
            <DeskPanel
              title={(
                <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span>{t('dataCenter.providers')}</span>
                  <span className="font-mono" data-figure="">{formatDateTime(overview.asOf)}</span>
                </span>
              )}
            >
              <ul role="list" data-provider-list="" className="px-4 pb-2">
                {overview.providers.map((provider) => (
                  <li key={provider.name} className="border-t border-border py-2.5 first:border-t-0">
                    <div className="flex min-w-0 items-center justify-between gap-3">
                      <div className="flex min-w-0 items-baseline gap-2">
                        <span className="truncate text-sm font-medium text-foreground">{provider.label || provider.name}</span>
                        <span className="shrink-0 font-mono text-xs text-muted-text">{provider.name}</span>
                      </div>
                      <StatusLabel status={provider.status} />
                    </div>
                    <Subline
                      className="text-[13px] text-muted-text"
                      parts={[
                        <span key="markets">{t('dataCenter.markets')}: {provider.markets.join(', ') || '—'}</span>,
                        ...(() => {
                          const entries = formatDatasetMarkets(provider.datasetMarkets);
                          return entries.length === 0
                            ? [<span key="datasets">{t('dataCenter.datasets')}: —</span>]
                            : entries.map((entry, index) => (
                              <span key={`datasets-${entry}`}>{index === 0 ? `${t('dataCenter.datasets')}: ` : ''}{entry}</span>
                            ));
                        })(),
                      ]}
                    />
                    {provider.warnings.length > 0 ? (
                      <div className="mt-0.5 text-xs text-warning">{provider.warnings.map((warning) => dataCenterWarningLabel(language, warning)).join('・')}</div>
                    ) : null}
                  </li>
                ))}
              </ul>
            </DeskPanel>
          ) : null}

          <DeskPanel title={t('dataCenter.datasetQuality')}>
            {overview.datasets.length === 0 ? (
              <div className="px-4 pb-4">
                <EmptyState
                  title={t('dataCenter.noDatasetQuality')}
                  description={t('dataCenter.noDatasetQualityDescription')}
                />
              </div>
            ) : (
              <DatasetTable datasets={overview.datasets} />
            )}
          </DeskPanel>

          <DeskPanel title={t('dataCenter.priorities')}>
            {overview.priorities.length === 0 ? (
              <div className="px-4 pb-4">
                <EmptyState
                  title={t('dataCenter.noPriorities')}
                  description={t('dataCenter.noPrioritiesDescription')}
                  action={settingsLink}
                />
              </div>
            ) : (
              <ul role="list" data-priority-list="" className="px-4 pb-2">
                {overview.priorities.map((priority) => (
                  <li key={priority.scenario} className="border-t border-border py-2.5 first:border-t-0">
                    <div className="flex min-w-0 items-baseline justify-between gap-3">
                      <span className="min-w-0 truncate font-mono text-sm font-medium text-foreground">{priority.scenario}</span>
                      <span className="min-w-0 max-w-[60%] break-all text-right text-xs text-muted-text">{priority.source}</span>
                    </div>
                    <div className="mt-0.5 break-words text-[13px] text-secondary-text">
                      {priority.providers.join(' → ') || '—'}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </DeskPanel>
        </>
      ) : null}
    </AppPage>
  );
};

export default DataCenterPage;
