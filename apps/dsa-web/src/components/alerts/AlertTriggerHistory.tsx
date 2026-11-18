import type React from 'react';
import { Badge, EmptyState } from '../common';
import { DeskPanel } from '../report/DeskPanel';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { cn } from '../../utils/cn';
import {
  ALERT_CELL,
  ALERT_HEAD,
  ALERT_HEAD_ROW,
  ALERT_NUM_CELL,
  ALERT_NUM_HEAD,
  ALERT_PHONE_ITEM,
  ALERT_PHONE_LIST,
  ALERT_PHONE_SUBLINE,
  ALERT_ROW,
  ALERT_TABLE,
  ALERT_TABLET_SUBLINE,
} from './alertTable';
import { AlertFigure, AlertSubline, AlertTime, MissingValue } from './AlertTableParts';
import type { AlertTriggerItem } from '../../types/alerts';
import { getMarketPhaseSummaryValue } from '../../utils/marketPhase';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { UiLanguage, UiTextKey, UiTextParams } from '../../i18n/uiText';

type Translate = (key: UiTextKey, params?: UiTextParams) => string;

const STATUS_LABEL_KEYS: Record<string, UiTextKey> = {
  triggered: 'alerts.trigger.status.triggered',
  skipped: 'alerts.trigger.status.skipped',
  degraded: 'alerts.trigger.status.degraded',
  failed: 'alerts.trigger.status.failed',
};

function statusLabel(status: string, t: Translate): string {
  const key = STATUS_LABEL_KEYS[status];
  return key ? t(key) : status;
}

function statusVariant(status: string): 'success' | 'warning' | 'danger' | 'default' {
  if (status === 'triggered') return 'success';
  if (status === 'skipped' || status === 'degraded') return 'warning';
  if (status === 'failed') return 'danger';
  return 'default';
}

function phaseQuality(trigger: AlertTriggerItem, language: UiLanguage, t: Translate): { phase: string; quality: string; limitations: string } {
  const phase = getMarketPhaseSummaryValue(trigger.marketPhaseSummary, language);
  const quality = trigger.analysisContextPackOverview?.dataQuality?.level;
  const limitations = trigger.analysisContextPackOverview?.dataQuality?.limitations?.slice(0, 2) ?? [];
  return {
    phase: phase ?? '',
    quality: quality ? t('alerts.trigger.quality', { level: quality }) : '',
    limitations: limitations.join(t('common.clauseSeparator')),
  };
}

function phaseQualityParts(trigger: AlertTriggerItem, language: UiLanguage, t: Translate): string[] {
  const { phase, quality, limitations } = phaseQuality(trigger, language, t);
  return [phase, quality, limitations].filter(Boolean);
}

function renderPhaseQuality(trigger: AlertTriggerItem, language: UiLanguage, t: Translate): React.ReactNode {
  const { phase, quality, limitations } = phaseQuality(trigger, language, t);
  if (!phase && !quality && !limitations) {
    return <MissingValue />;
  }
  return (
    <div className="space-y-1">
      {phase ? <Badge variant="default" className="whitespace-nowrap">{phase}</Badge> : null}
      {quality ? <div className="text-xs text-secondary-text">{quality}</div> : null}
      {limitations ? <div className="max-w-[180px] text-xs text-muted-text">{limitations}</div> : null}
    </div>
  );
}

function triggerReason(trigger: AlertTriggerItem): string {
  return trigger.reason || trigger.diagnostics || '';
}

function triggerTime(trigger: AlertTriggerItem): string | null | undefined {
  return trigger.dataTimestamp ?? trigger.triggeredAt;
}

interface AlertTriggerHistoryProps {
  triggers: AlertTriggerItem[];
  isLoading?: boolean;
}

export const AlertTriggerHistory: React.FC<AlertTriggerHistoryProps> = ({ triggers, isLoading = false }) => {
  const isPhone = useMediaQuery('(max-width: 767px)');
  const isWide = useMediaQuery('(min-width: 1180px)');
  const { language, t } = useUiLanguage();

  const statusBadge = (trigger: AlertTriggerItem) => (
    <Badge variant={statusVariant(trigger.status)} className="whitespace-nowrap">
      {statusLabel(trigger.status, t)}
    </Badge>
  );

  const renderRows = () => {
    if (isPhone) {
      return (
        <ul data-testid="alert-trigger-list" className={ALERT_PHONE_LIST}>
          {triggers.map((trigger) => (
            <li key={trigger.id} data-testid="alert-trigger-row" className={ALERT_PHONE_ITEM}>
              <div data-line="1" className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 font-mono text-sm font-medium text-foreground [overflow-wrap:anywhere]">{trigger.target?.trim() ? trigger.target : <MissingValue />}</span>
                <AlertTime value={triggerTime(trigger)} className="shrink-0 text-sm text-secondary-text" />
              </div>
              <AlertSubline
                className={ALERT_PHONE_SUBLINE}
                parts={[
                  statusLabel(trigger.status, t),
                  <span key="observed" className="inline-flex items-center gap-x-1">{t('alerts.trigger.observed')} <AlertFigure value={trigger.observedValue} /></span>,
                  <span key="threshold" className="inline-flex items-center gap-x-1">{t('alerts.trigger.threshold')} <AlertFigure value={trigger.threshold} /></span>,
                  ...phaseQualityParts(trigger, language, t),
                  trigger.dataSource ?? '',
                  triggerReason(trigger),
                ]}
              />
            </li>
          ))}
        </ul>
      );
    }

    if (!isWide) {
      return (
        <table className={ALERT_TABLE} data-testid="alert-trigger-table" data-layout="tablet">
          <thead className={ALERT_HEAD_ROW}>
            <tr>
              <th className={ALERT_HEAD}>{t('alerts.trigger.target')}</th>
              <th className={ALERT_HEAD}>{t('alerts.trigger.status')}</th>
              <th className={ALERT_NUM_HEAD}>{t('alerts.trigger.observed')}</th>
              <th className={ALERT_NUM_HEAD}>{t('alerts.trigger.threshold')}</th>
              <th className={ALERT_NUM_HEAD}>{t('alerts.trigger.dataTime')}</th>
            </tr>
          </thead>
          <tbody>
            {triggers.map((trigger) => (
              <tr key={trigger.id} className={ALERT_ROW}>
                <td className={ALERT_CELL}>
                  <div className="font-mono text-foreground [overflow-wrap:anywhere]">{trigger.target?.trim() ? trigger.target : <MissingValue />}</div>
                  <AlertSubline
                    className={ALERT_TABLET_SUBLINE}
                    parts={[...phaseQualityParts(trigger, language, t), trigger.dataSource ?? '', triggerReason(trigger)]}
                  />
                </td>
                <td className={ALERT_CELL}>{statusBadge(trigger)}</td>
                <td className={cn(ALERT_NUM_CELL, 'text-secondary-text')}><AlertFigure value={trigger.observedValue} /></td>
                <td className={cn(ALERT_NUM_CELL, 'text-secondary-text')}><AlertFigure value={trigger.threshold} /></td>
                <td className={cn(ALERT_NUM_CELL, 'text-xs text-secondary-text')}><AlertTime value={triggerTime(trigger)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    return (
      <table className={ALERT_TABLE} data-testid="alert-trigger-table" data-layout="wide">
        <thead className={ALERT_HEAD_ROW}>
          <tr>
            <th className={ALERT_HEAD}>{t('alerts.trigger.status')}</th>
            <th className={ALERT_HEAD}>{t('alerts.trigger.phaseQuality')}</th>
            <th className={ALERT_HEAD}>{t('alerts.trigger.target')}</th>
            <th className={ALERT_NUM_HEAD}>{t('alerts.trigger.observed')}</th>
            <th className={ALERT_NUM_HEAD}>{t('alerts.trigger.threshold')}</th>
            <th className={ALERT_HEAD}>{t('alerts.trigger.dataSource')}</th>
            <th className={ALERT_NUM_HEAD}>{t('alerts.trigger.dataTime')}</th>
            <th className={ALERT_HEAD}>{t('alerts.trigger.reason')}</th>
          </tr>
        </thead>
        <tbody>
          {triggers.map((trigger) => (
            <tr key={trigger.id} className={ALERT_ROW}>
              <td className={ALERT_CELL}>{statusBadge(trigger)}</td>
              <td className={ALERT_CELL}>{renderPhaseQuality(trigger, language, t)}</td>
              <td className={cn(ALERT_CELL, 'font-mono text-secondary-text')}>{trigger.target?.trim() ? trigger.target : <MissingValue />}</td>
              <td className={cn(ALERT_NUM_CELL, 'text-secondary-text')}><AlertFigure value={trigger.observedValue} /></td>
              <td className={cn(ALERT_NUM_CELL, 'text-secondary-text')}><AlertFigure value={trigger.threshold} /></td>
              <td className={cn(ALERT_CELL, 'text-secondary-text')}>{trigger.dataSource || <MissingValue />}</td>
              <td className={cn(ALERT_NUM_CELL, 'text-xs text-secondary-text')}><AlertTime value={triggerTime(trigger)} /></td>
              <td className={cn(ALERT_CELL, 'text-secondary-text [overflow-wrap:anywhere]')}>{triggerReason(trigger) || <MissingValue />}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  return (
    <DeskPanel title={t('alerts.trigger.title')}>
      {isLoading ? <p role="status" className="px-4 pb-4 text-sm text-muted-text">{t('alerts.trigger.loading')}</p> : null}
      {!isLoading && triggers.length === 0 ? (
        <div className="px-4 pb-4">
          <EmptyState
            title={t('alerts.trigger.emptyTitle')}
            description={t('alerts.trigger.emptyDescription')}
          />
        </div>
      ) : null}
      {!isLoading && triggers.length > 0 ? <div className="border-t border-border">{renderRows()}</div> : null}
    </DeskPanel>
  );
};
