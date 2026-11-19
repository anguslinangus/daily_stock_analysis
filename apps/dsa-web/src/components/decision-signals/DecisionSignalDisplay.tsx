import type React from 'react';
import { Badge, Card, JsonViewer, StatusMark } from '../common';
import { ChecklistRows } from '../report/EntryChecklistPanel';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { UiTextKey } from '../../i18n/uiText';
import type {
  DecisionSignalFeedbackItem,
  DecisionSignalFeedbackValue,
  DecisionSignalItem,
  DecisionSignalOutcomeItem,
  DecisionSignalOutcomeValue,
} from '../../types/decisionSignals';
import { cn } from '../../utils/cn';
import { checklistMarkState, parseChecklistItem, stripEmoji, type ChecklistItem } from '../../utils/reportMarks';
import { MISSING_FIGURE } from '../../utils/signedNumber';
import { getDecisionSignalProfileLabel } from '../../utils/decisionSignalProfile';
import {
  getDecisionSignalHorizonLabel,
  getDecisionSignalMarketLabel,
  getDecisionSignalMarketPhaseLabel,
  getDecisionSignalPlanQualityLabel,
} from '../../utils/decisionSignalLabels';
import {
  STATUS_LABEL_KEYS,
  STATUS_VARIANTS,
  formatConfidence,
  formatDateTime,
  formatEntryRange,
  formatNumber,
  formatPercent,
  getActionLabel,
  getActionVariant,
  type SignalBadgeVariant,
} from './signalFormat';

type BadgeVariant = SignalBadgeVariant;

const SMALL_BUTTON = 'inline-flex h-8 items-center justify-center gap-1.5 rounded-[var(--radius)] border border-input bg-transparent px-3 text-xs font-medium text-foreground transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50';

const OUTCOME_VARIANTS: Record<DecisionSignalOutcomeValue, BadgeVariant> = {
  hit: 'success',
  miss: 'danger',
  neutral: 'warning',
};

function formatJsonish(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return value.trim() || null;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

/**
 * Watch conditions arrive as a JSON array string (the backend serialises the list) or as plain text.
 * Each condition goes through the checklist parser, so emoji and native marks never print raw.
 * Plain text with no recognised mark stays as plain text.
 */
function parseWatchConditions(value: string | null | undefined): ChecklistItem[] | null {
  const text = value?.trim();
  if (!text) return null;
  let lines: string[] | null = null;
  if (text.startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(text);
      if (Array.isArray(parsed)) {
        lines = parsed.map((entry) => String(entry ?? '').trim()).filter(Boolean);
      }
    } catch {
      lines = null;
    }
  }
  const fromList = lines !== null;
  const items = (lines ?? text.split('\n').map((line) => line.trim()).filter(Boolean)).map(parseChecklistItem);
  if (items.length === 0) return null;
  return fromList || items.some((item) => item.state !== 'unknown') ? items : null;
}

/**
 * Signal text fields (reason, catalysts, risks, invalidation) may arrive as a JSON array string of
 * LLM sentences that start with decorative emoji. Show one sentence per line, without emoji.
 */
function plainSignalText(value: string | null | undefined): string | null {
  const text = value?.trim();
  if (!text) return null;
  let lines: string[] = text.split('\n');
  if (text.startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(text);
      if (Array.isArray(parsed)) lines = parsed.map((entry) => String(entry ?? ''));
    } catch {
      // Not JSON: keep the text as written.
    }
  }
  const cleaned = lines.map((line) => stripEmoji(line)).filter(Boolean).join('\n');
  return cleaned || null;
}

function asJsonViewerData(value: unknown): Record<string, unknown> | unknown[] | null {
  if (Array.isArray(value)) return value;
  if (value && typeof value === 'object') return value as Record<string, unknown>;
  return null;
}

function getOutcomeLabel(value: DecisionSignalOutcomeValue | null | undefined, t: (key: UiTextKey) => string): string {
  if (!value) return MISSING_FIGURE;
  const key = `decisionSignals.outcome.${value}` as UiTextKey;
  return t(key);
}

function getFeedbackLabel(value: DecisionSignalFeedbackValue | null | undefined, t: (key: UiTextKey) => string): string {
  if (!value) return t('decisionSignals.feedbackNone');
  const key = `decisionSignals.feedback.${value}` as UiTextKey;
  return t(key);
}

type SignalTextTone = 'default' | 'warning' | 'danger' | 'info';

const textToneClass: Record<SignalTextTone, string> = {
  default: 'border-border/55 bg-elevated/35 text-secondary-text',
  warning: 'border-warning/25 bg-warning/10 text-warning',
  danger: 'border-danger/25 bg-danger/10 text-danger',
  info: 'border-border bg-hover text-foreground',
};

type SignalTextBlockProps = {
  label: string;
  value?: string | null;
  tone?: SignalTextTone;
  clamp?: boolean;
};

const SignalTextBlock: React.FC<SignalTextBlockProps> = ({ label, value, tone = 'default', clamp = true }) => {
  const normalized = plainSignalText(value);
  if (!normalized) return null;
  return (
    <div className={cn('rounded-[var(--radius)] border px-3 py-2.5', textToneClass[tone])}>
      <p className="text-[11px] font-medium text-secondary-text">{label}</p>
      <p className={cn('mt-1 text-sm leading-5 text-foreground', clamp ? 'line-clamp-2' : 'whitespace-pre-wrap')}>
        {normalized}
      </p>
    </div>
  );
};

const WatchConditionsBlock: React.FC<{ label: string; value?: string | null }> = ({ label, value }) => {
  const items = parseWatchConditions(value);
  if (!items) return <SignalTextBlock label={label} value={value} clamp={false} />;
  return (
    <div className={cn('rounded-[var(--radius)] border px-3 py-2.5', textToneClass.default)} data-testid="signal-watch-conditions">
      <p className="text-[11px] font-medium text-secondary-text">{label}</p>
      <div className="mt-1 text-sm">
        <ChecklistRows items={items} framed={false} />
      </div>
    </div>
  );
};

type DetailRowProps = {
  label: string;
  value?: React.ReactNode;
  /** Render the value as a tabular mono figure. */
  figure?: boolean;
};

const DetailRow: React.FC<DetailRowProps> = ({ label, value, figure = false }) => {
  const missing = value === undefined || value === null || value === '' || value === MISSING_FIGURE;
  return (
    <div className="rounded-[var(--radius)] border border-border/60 bg-elevated/40 px-3 py-2">
      <p className="text-xs text-secondary-text">{label}</p>
      <div className="mt-1 text-sm text-foreground">
        {missing
          ? <span className="text-muted-text">{MISSING_FIGURE}</span>
          : figure ? <span className="font-mono" data-figure="">{value}</span> : value}
      </div>
    </div>
  );
};

type DecisionSignalDetailsProps = {
  item: DecisionSignalItem;
  actions?: React.ReactNode;
  outcomes?: DecisionSignalOutcomeItem[];
  outcomesLoading?: boolean;
  outcomesError?: string | null;
  feedback?: DecisionSignalFeedbackItem | null;
  feedbackLoading?: boolean;
  feedbackSaving?: boolean;
  feedbackError?: string | null;
  onFeedbackSubmit?: (value: DecisionSignalFeedbackValue) => void;
};

export const DecisionSignalDetails: React.FC<DecisionSignalDetailsProps> = ({
  item,
  actions,
  outcomes = [],
  outcomesLoading = false,
  outcomesError = null,
  feedback = null,
  feedbackLoading = false,
  feedbackSaving = false,
  feedbackError = null,
  onFeedbackSubmit,
}) => {
  const { language, t } = useUiLanguage();
  const actionLabel = getActionLabel(item, t);
  const profileLabel = getDecisionSignalProfileLabel(item, t);
  const entryRange = formatEntryRange(item);
  const evidenceData = asJsonViewerData(item.evidence);
  const qualityData = asJsonViewerData(item.dataQualitySummary);
  const metadataData = asJsonViewerData(item.metadata);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={getActionVariant(item)} size="md">{actionLabel}</Badge>
            <Badge variant={STATUS_VARIANTS[item.status]} size="md">{t(STATUS_LABEL_KEYS[item.status])}</Badge>
            <Badge variant="info" size="md">{t('decisionSignals.profile')}: {profileLabel}</Badge>
          </div>
          <h3 className="mt-3 text-xl font-semibold text-foreground">{item.stockName || item.stockCode}</h3>
          <p className="mt-1 font-mono text-sm text-secondary-text">{item.stockCode} · {getDecisionSignalMarketLabel(item.market, t)}</p>
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <DetailRow label={t('decisionSignals.score')} value={formatNumber(item.score)} figure />
        <DetailRow label={t('decisionSignals.confidence')} value={formatConfidence(item.confidence)} figure />
        <DetailRow label={t('decisionSignals.horizon')} value={getDecisionSignalHorizonLabel(item.horizon, t)} />
        <DetailRow label={t('decisionSignals.profile')} value={profileLabel} />
        <DetailRow label={t('decisionSignals.planQuality')} value={getDecisionSignalPlanQualityLabel(item.planQuality, t)} />
        <DetailRow label={t('decisionSignals.marketPhase')} value={getDecisionSignalMarketPhaseLabel(item.marketPhase, t)} />
        <DetailRow label={t('decisionSignals.sourceReport')} value={item.sourceReportId ? `#${item.sourceReportId}` : null} />
        <DetailRow label={t('decisionSignals.createdAt')} value={formatDateTime(item.createdAt, language)} figure />
        <DetailRow label={t('decisionSignals.expiresAt')} value={formatDateTime(item.expiresAt, language)} figure />
      </div>

      <Card title={t('decisionSignals.pricePlan')} padding="sm" className="rounded-[var(--radius)]">
        <div className="grid gap-3 sm:grid-cols-3">
          <DetailRow label={t('decisionSignals.entryRange')} value={entryRange} figure />
          <DetailRow label={t('decisionSignals.stopLoss')} value={formatNumber(item.stopLoss)} figure />
          <DetailRow label={t('decisionSignals.targetPrice')} value={formatNumber(item.targetPrice)} figure />
        </div>
      </Card>

      <Card padding="sm" className="rounded-[var(--radius)]">
        <div className="grid gap-3">
          <SignalTextBlock label={t('decisionSignals.reason')} value={formatJsonish(item.reason)} clamp={false} />
          <SignalTextBlock label={t('decisionSignals.catalystSummary')} value={formatJsonish(item.catalystSummary)} tone="info" clamp={false} />
          <WatchConditionsBlock label={t('decisionSignals.watchConditions')} value={formatJsonish(item.watchConditions)} />
          <SignalTextBlock label={t('decisionSignals.riskSummary')} value={formatJsonish(item.riskSummary)} tone="warning" clamp={false} />
          <SignalTextBlock label={t('decisionSignals.invalidation')} value={formatJsonish(item.invalidation)} tone="danger" clamp={false} />
        </div>
      </Card>

      <Card title={t('decisionSignals.outcomes')} padding="sm" className="rounded-[var(--radius)]">
        {outcomesLoading ? (
          <p className="text-sm text-secondary-text">{t('common.loading')}...</p>
        ) : outcomesError ? (
          <p className="text-sm text-danger">{outcomesError}</p>
        ) : outcomes.length === 0 ? (
          <p className="text-sm text-secondary-text">{t('decisionSignals.noOutcomes')}</p>
        ) : (
          <div className="grid gap-3">
            {outcomes.map((outcome) => (
              <div key={outcome.id} className="rounded-[var(--radius)] border border-border/60 bg-elevated/40 px-3 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-foreground">{getDecisionSignalHorizonLabel(outcome.horizon, t)}</span>
                    {outcome.outcome ? (
                      <Badge variant={OUTCOME_VARIANTS[outcome.outcome]}>
                        {getOutcomeLabel(outcome.outcome, t)}
                      </Badge>
                    ) : (
                      <Badge variant="warning">{t('decisionSignals.outcome.unable')}</Badge>
                    )}
                  </div>
                  <span className="text-xs text-secondary-text">{outcome.engineVersion}</span>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  <DetailRow label={t('decisionSignals.returnPct')} value={formatPercent(outcome.stockReturnPct)} figure />
                  <DetailRow label={t('decisionSignals.directionExpected')} value={outcome.directionExpected || null} />
                  <DetailRow label={t('decisionSignals.unableReason')} value={outcome.unableReason || null} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title={t('decisionSignals.feedbackTitle')} padding="sm" className="rounded-[var(--radius)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-foreground">
              {feedbackLoading ? `${t('common.loading')}...` : getFeedbackLabel(feedback?.feedbackValue, t)}
            </p>
            {feedback?.reasonCode ? (
              <p className="mt-1 text-xs text-secondary-text">{feedback.reasonCode}</p>
            ) : null}
            {feedbackError ? <p className="mt-2 text-sm text-danger">{feedbackError}</p> : null}
          </div>
          {onFeedbackSubmit ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={SMALL_BUTTON}
                disabled={feedbackSaving}
                onClick={() => onFeedbackSubmit('useful')}
              >
                {t('decisionSignals.feedback.useful')}
              </button>
              <button
                type="button"
                className={SMALL_BUTTON}
                disabled={feedbackSaving}
                onClick={() => onFeedbackSubmit('not_useful')}
              >
                {t('decisionSignals.feedback.not_useful')}
              </button>
            </div>
          ) : null}
        </div>
      </Card>

      {evidenceData ? (
        <Card title={t('decisionSignals.evidence')} padding="sm" className="rounded-[var(--radius)]">
          <JsonViewer data={evidenceData} maxHeight="240px" />
        </Card>
      ) : null}
      {qualityData ? (
        <Card title={t('decisionSignals.dataQuality')} padding="sm" className="rounded-[var(--radius)]">
          <JsonViewer data={qualityData} maxHeight="240px" />
        </Card>
      ) : null}
      {metadataData ? (
        <Card title={t('decisionSignals.metadata')} padding="sm" className="rounded-[var(--radius)]">
          <JsonViewer data={metadataData} maxHeight="240px" />
        </Card>
      ) : null}
    </div>
  );
};

type PortfolioSignalSummaryProps = {
  item?: DecisionSignalItem;
  loading?: boolean;
  /** `end` (table column, default) or `start` (a subline under the holding code). */
  align?: 'start' | 'end';
};

export const PortfolioSignalSummary: React.FC<PortfolioSignalSummaryProps> = ({ item, loading = false, align = 'end' }) => {
  const { t } = useUiLanguage();
  if (loading && !item) {
    return <span className="text-xs text-secondary-text">{t('decisionSignals.portfolioLoading')}</span>;
  }
  if (!item) {
    return <span className="text-xs text-muted-text">{t('decisionSignals.portfolioEmpty')}</span>;
  }
  const actionLabel = getActionLabel(item, t);
  const watchItems = parseWatchConditions(item.watchConditions);
  return (
    <div className={cn('max-w-[18rem] text-left', align === 'end' && 'min-w-[11rem]')}>
      <div className={cn('flex flex-wrap items-center gap-1.5', align === 'end' ? 'justify-end' : 'justify-start')}>
        <Badge variant={getActionVariant(item)}>{actionLabel}</Badge>
        {item.horizon ? <span className="text-[11px] text-secondary-text">{getDecisionSignalHorizonLabel(item.horizon, t)}</span> : null}
      </div>
      {item.riskSummary ? <p className="mt-1 line-clamp-2 text-[11px] text-warning">{plainSignalText(item.riskSummary)}</p> : null}
      {watchItems ? (
        <p className="mt-1 line-clamp-2 text-[11px] text-secondary-text">
          {watchItems.map((watch, index) => (
            <span key={`${index}-${watch.text}`} className="mr-2">
              {watch.state !== 'unknown' ? <StatusMark state={checklistMarkState(watch.state)} className="mr-1 align-middle" /> : null}
              {watch.text}
            </span>
          ))}
        </p>
      ) : item.watchConditions ? <p className="mt-1 line-clamp-2 text-[11px] text-secondary-text">{plainSignalText(item.watchConditions)}</p> : null}
    </div>
  );
};
