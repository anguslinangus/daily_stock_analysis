import type React from 'react';
import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Badge, Button, ConfirmDialog, EmptyState, MissingValue, Pagination, Select } from '../common';
import { DeskPanel, TemplateFigures } from '../report/DeskPanel';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { cn } from '../../utils/cn';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { formatUiText, type UiLanguage } from '../../i18n/uiText';
import {
  ALERT_DIRECTION_LABELS,
  ALERT_ENABLED_FILTER_OPTIONS,
  ALERT_LIST_TEXT,
  ALERT_MARKET_LIGHT_STATUS_LABELS,
  ALERT_MARKET_REGION_LABELS,
  ALERT_SCOPE_LABELS,
  ALERT_SEVERITY_LABELS,
  ALERT_TYPE_FILTER_OPTIONS,
  ALERT_TYPE_LABELS,
} from '../../locales/featureText';
import type { AlertRuleItem, AlertType, StoredMarketRegion } from '../../types/alerts';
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
import { AlertSubline, AlertTime } from './AlertTableParts';

export type AlertRuleEnabledFilter = 'all' | 'enabled' | 'disabled';
export type AlertTypeFilter = 'all' | AlertType;
export type AlertRuleBusyAction = 'test' | 'toggle' | 'delete';

export interface AlertRuleBusyState {
  id: number;
  action: AlertRuleBusyAction;
}

function formatParameters(rule: AlertRuleItem, language: UiLanguage): string {
  const directionLabels = ALERT_DIRECTION_LABELS[language];
  if (rule.alertType === 'market_light_status') {
    const statuses = rule.parameters.statuses ?? [];
    return statuses.length > 0
      ? statuses.map((status) => ALERT_MARKET_LIGHT_STATUS_LABELS[language][status] ?? status).join(' / ')
      : '—';
  }
  if (rule.alertType === 'market_light_score_drop') {
    return formatUiText(ALERT_LIST_TEXT[language].scoreDropAtLeast, { value: rule.parameters.minDrop ?? '—' });
  }
  if (rule.alertType === 'price_cross') {
    return `${rule.parameters.direction === 'below' ? directionLabels.belowPrice : directionLabels.abovePrice} ${rule.parameters.price ?? '—'}`;
  }
  if (rule.alertType === 'price_change_percent') {
    return `${rule.parameters.direction === 'down' ? directionLabels.downChange : directionLabels.upChange} ${rule.parameters.changePct ?? '—'}%`;
  }
  if (rule.alertType === 'volume_spike') {
    return `${rule.parameters.multiplier ?? '—'}x`;
  }
  if (rule.alertType === 'ma_price_cross') {
    return `${rule.parameters.direction === 'below' ? directionLabels.belowThreshold : directionLabels.aboveThreshold} MA${rule.parameters.window ?? '—'}`;
  }
  if (rule.alertType === 'rsi_threshold') {
    return `RSI${rule.parameters.period ?? '—'} ${rule.parameters.direction === 'below' ? directionLabels.belowThreshold : directionLabels.aboveThreshold} ${rule.parameters.threshold ?? '—'}`;
  }
  if (rule.alertType === 'macd_cross' || rule.alertType === 'kdj_cross') {
    const direction = rule.parameters.direction === 'bearish_cross' ? directionLabels.bearishCross : directionLabels.bullishCross;
    if (rule.alertType === 'macd_cross') {
      return `MACD(${rule.parameters.fastPeriod ?? '—'},${rule.parameters.slowPeriod ?? '—'},${rule.parameters.signalPeriod ?? '—'}) ${direction}`;
    }
    return `KDJ(${rule.parameters.period ?? '—'},${rule.parameters.kPeriod ?? '—'},${rule.parameters.dPeriod ?? '—'}) ${direction}`;
  }
  if (rule.alertType === 'portfolio_stop_loss') {
    return rule.parameters.mode === 'breach' ? directionLabels.stopLossBreach : directionLabels.stopLossNear;
  }
  if (rule.alertType === 'portfolio_concentration') return 'top_weight_pct';
  if (rule.alertType === 'portfolio_drawdown') return 'max_drawdown_pct';
  if (rule.alertType === 'portfolio_price_stale') return 'price_stale / price_available';
  return `CCI${rule.parameters.period ?? '—'} ${rule.parameters.direction === 'below' ? directionLabels.belowThreshold : directionLabels.aboveThreshold} ${rule.parameters.threshold ?? '—'}`;
}

function isCoolingDown(rule: AlertRuleItem): boolean {
  return rule.cooldownActive === true;
}

function formatTarget(rule: AlertRuleItem, language: UiLanguage): React.ReactNode {
  if (rule.targetScope === 'watchlist') return 'default';
  if (!rule.target?.trim()) return <MissingValue />;
  if (rule.targetScope === 'market') return ALERT_MARKET_REGION_LABELS[language][rule.target as StoredMarketRegion] ?? rule.target;
  if (rule.targetScope === 'portfolio_account' || rule.targetScope === 'portfolio_holdings') {
    const text = ALERT_LIST_TEXT[language];
    return rule.target === 'all'
      ? text.allAccounts
      : formatUiText(text.accountTarget, { target: rule.target });
  }
  return rule.target;
}

function hasChildTargetCooldown(rule: AlertRuleItem): boolean {
  return rule.targetScope === 'watchlist' || rule.targetScope === 'portfolio_holdings';
}

interface AlertRuleListProps {
  rules: AlertRuleItem[];
  total: number;
  page: number;
  pageSize: number;
  className?: string;
  isLoading?: boolean;
  enabledFilter: AlertRuleEnabledFilter;
  alertTypeFilter: AlertTypeFilter;
  onEnabledFilterChange: (value: AlertRuleEnabledFilter) => void;
  onAlertTypeFilterChange: (value: AlertTypeFilter) => void;
  onPageChange: (page: number) => void;
  onToggleEnabled: (rule: AlertRuleItem) => void;
  onDelete: (rule: AlertRuleItem) => void;
  onTest: (rule: AlertRuleItem) => void;
  busyRule?: AlertRuleBusyState | null;
}

export const AlertRuleList: React.FC<AlertRuleListProps> = ({
  rules,
  total,
  page,
  pageSize,
  className,
  isLoading = false,
  enabledFilter,
  alertTypeFilter,
  onEnabledFilterChange,
  onAlertTypeFilterChange,
  onPageChange,
  onToggleEnabled,
  onDelete,
  onTest,
  busyRule = null,
}) => {
  const { language } = useUiLanguage();
  const text = ALERT_LIST_TEXT[language];
  const [pendingDelete, setPendingDelete] = useState<AlertRuleItem | null>(null);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const isPhone = useMediaQuery('(max-width: 767px)');
  const isWide = useMediaQuery('(min-width: 1180px)');
  const isRuleBusy = (rule: AlertRuleItem) => busyRule?.id === rule.id;
  const isRuleActionBusy = (rule: AlertRuleItem, action: AlertRuleBusyAction) => (
    busyRule?.id === rule.id && busyRule.action === action
  );

  const severityVariant = (rule: AlertRuleItem) => (
    rule.severity === 'critical' ? 'danger' : rule.severity === 'warning' ? 'warning' : 'default'
  );
  const severityLabel = (rule: AlertRuleItem) => ALERT_SEVERITY_LABELS[language][rule.severity] ?? rule.severity;
  const scopeLabel = (rule: AlertRuleItem) => ALERT_SCOPE_LABELS[language][rule.targetScope] ?? rule.targetScope;
  const enabledLabel = (rule: AlertRuleItem) => (rule.enabled ? text.enabled : text.disabled);
  const cooldownParts = (rule: AlertRuleItem): React.ReactNode[] => [
    <span key="state" className="inline-flex items-center gap-x-1">
      <span>{isCoolingDown(rule) ? text.coolingDown : text.notCoolingDown}</span>
      {rule.cooldownUntil ? <AlertTime value={rule.cooldownUntil} /> : null}
    </span>,
    hasChildTargetCooldown(rule) ? <span key="child">{text.childTargetCooldown}</span> : null,
  ];

  const renderActions = (rule: AlertRuleItem) => {
    const buttonClass = cn('rounded-[var(--radius)]', isPhone && 'h-11 px-3');
    return (
      <div className={cn('flex justify-end', isPhone ? 'flex-nowrap gap-1.5' : isWide ? 'flex-nowrap gap-2' : 'flex-wrap gap-2')}>
        <Button
          size="xsm"
          variant="outline"
          className={buttonClass}
          onClick={() => onTest(rule)}
          isLoading={isRuleActionBusy(rule, 'test')}
          loadingText={text.testing}
          disabled={isRuleBusy(rule) && !isRuleActionBusy(rule, 'test')}
        >
          {text.test}
        </Button>
        <Button
          size="xsm"
          variant="secondary"
          className={buttonClass}
          aria-pressed={rule.enabled}
          onClick={() => onToggleEnabled(rule)}
          isLoading={isRuleActionBusy(rule, 'toggle')}
          loadingText={rule.enabled ? text.disabling : text.enabling}
          disabled={isRuleBusy(rule) && !isRuleActionBusy(rule, 'toggle')}
        >
          {rule.enabled ? text.disable : text.enable}
        </Button>
        <Button
          size="xsm"
          variant="danger-subtle"
          className={cn(buttonClass, isPhone && 'w-11 px-0')}
          aria-label={formatUiText(text.deleteAria, { name: rule.name })}
          onClick={() => setPendingDelete(rule)}
          disabled={isRuleBusy(rule)}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          {isPhone ? null : text.delete}
        </Button>
      </div>
    );
  };

  const typeBadges = (rule: AlertRuleItem) => (
    <div className="flex flex-col items-start gap-1">
      <Badge variant="info" className="whitespace-nowrap">{ALERT_TYPE_LABELS[language][rule.alertType]}</Badge>
      <Badge variant={severityVariant(rule)} className="whitespace-nowrap">{severityLabel(rule)}</Badge>
    </div>
  );
  const enabledBadge = (rule: AlertRuleItem) => (
    <Badge variant={rule.enabled ? 'success' : 'default'} className="whitespace-nowrap">{enabledLabel(rule)}</Badge>
  );

  const renderRules = () => {
    if (isPhone) {
      return (
        <ul data-testid="alert-rule-list" className={ALERT_PHONE_LIST}>
          {rules.map((rule) => (
            <li key={rule.id} data-testid="alert-rule-row" className={ALERT_PHONE_ITEM}>
              <div data-line="1" className="flex items-start justify-between gap-3">
                <div className="min-w-0 pt-1">
                  <div className="font-medium text-foreground [overflow-wrap:anywhere]">{rule.name}</div>
                  <div className="font-mono text-xs text-secondary-text">{formatTarget(rule, language)}</div>
                </div>
                <div className="shrink-0">{renderActions(rule)}</div>
              </div>
              <AlertSubline
                className={ALERT_PHONE_SUBLINE}
                parts={[
                  ALERT_TYPE_LABELS[language][rule.alertType],
                  severityLabel(rule),
                  scopeLabel(rule),
                  formatParameters(rule, language),
                  enabledLabel(rule),
                  ...cooldownParts(rule),
                  <AlertTime key="updated" value={rule.updatedAt ?? rule.createdAt} />,
                  formatUiText(text.source, { source: rule.source }),
                ]}
              />
            </li>
          ))}
        </ul>
      );
    }

    if (!isWide) {
      return (
        <table className={ALERT_TABLE} data-testid="alert-rule-table" data-layout="tablet">
          <thead className={ALERT_HEAD_ROW}>
            <tr>
              <th className={ALERT_HEAD}>{text.rule}</th>
              <th className={ALERT_HEAD}>{text.type}</th>
              <th className={ALERT_HEAD}>{text.target}</th>
              <th className={ALERT_HEAD}>{text.status}</th>
              <th className={cn(ALERT_HEAD, 'text-right')}>{text.action}</th>
            </tr>
          </thead>
          <tbody>
            {rules.map((rule) => (
              <tr key={rule.id} className={ALERT_ROW}>
                <td className={ALERT_CELL}>
                  <div className="font-medium text-foreground [overflow-wrap:anywhere]">{rule.name}</div>
                  <AlertSubline
                    className={ALERT_TABLET_SUBLINE}
                    parts={[
                      formatParameters(rule, language),
                      ...cooldownParts(rule),
                      <AlertTime key="updated" value={rule.updatedAt ?? rule.createdAt} />,
                      formatUiText(text.source, { source: rule.source }),
                    ]}
                  />
                </td>
                <td className={ALERT_CELL}>{typeBadges(rule)}</td>
                <td className={cn(ALERT_CELL, 'text-secondary-text')}>
                  <div className="font-mono">{formatTarget(rule, language)}</div>
                  <div className="mt-1 text-xs">{scopeLabel(rule)}</div>
                </td>
                <td className={ALERT_CELL}>{enabledBadge(rule)}</td>
                <td className={ALERT_CELL}>{renderActions(rule)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    return (
      <table className={ALERT_TABLE} data-testid="alert-rule-table" data-layout="wide">
        <thead className={ALERT_HEAD_ROW}>
          <tr>
            <th className={ALERT_HEAD}>{text.rule}</th>
            <th className={ALERT_HEAD}>{text.target}</th>
            <th className={ALERT_HEAD}>{text.type}</th>
            <th className={ALERT_HEAD}>{text.parameters}</th>
            <th className={ALERT_HEAD}>{text.status}</th>
            <th className={ALERT_HEAD}>{text.cooldown}</th>
            <th className={ALERT_NUM_HEAD}>{text.updatedAt}</th>
            <th className={cn(ALERT_HEAD, 'text-right')}>{text.action}</th>
          </tr>
        </thead>
        <tbody>
          {rules.map((rule) => (
            <tr key={rule.id} className={ALERT_ROW}>
              <td className={ALERT_CELL}>
                <div className="font-medium text-foreground [overflow-wrap:anywhere]">{rule.name}</div>
                <div className="mt-1 text-xs text-muted-text">{formatUiText(text.source, { source: rule.source })}</div>
              </td>
              <td className={cn(ALERT_CELL, 'text-secondary-text')}>
                <div className="font-mono">{formatTarget(rule, language)}</div>
                <div className="mt-1 text-xs">{scopeLabel(rule)}</div>
              </td>
              <td className={ALERT_CELL}>{typeBadges(rule)}</td>
              <td className={cn(ALERT_CELL, 'whitespace-nowrap text-secondary-text')}>{formatParameters(rule, language)}</td>
              <td className={ALERT_CELL}>{enabledBadge(rule)}</td>
              <td className={cn(ALERT_CELL, 'text-xs text-secondary-text')}>
                <div className="whitespace-nowrap">{isCoolingDown(rule) ? text.coolingDown : text.notCoolingDown}</div>
                <div className="mt-1"><AlertTime value={rule.cooldownUntil} /></div>
                {hasChildTargetCooldown(rule) ? (
                  <div className="mt-1 text-muted-text">{text.childTargetCooldown}</div>
                ) : null}
              </td>
              <td className={cn(ALERT_NUM_CELL, 'text-xs text-secondary-text')}>
                <AlertTime value={rule.updatedAt ?? rule.createdAt} />
              </td>
              <td className={ALERT_CELL}>{renderActions(rule)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  return (
    <DeskPanel
      title={(
        <>
          <span>{text.title}</span>
          <span aria-hidden="true">・</span>
          <TemplateFigures template={text.subtitle} params={{ total }} />
        </>
      )}
      className={className}
    >
      <div className="grid gap-3 px-4 pb-4 md:grid-cols-2 [&_select]:rounded-[var(--radius)]">
        <Select
          label={text.enabledFilter}
          value={enabledFilter}
          options={ALERT_ENABLED_FILTER_OPTIONS[language]}
          onChange={(value) => {
            onEnabledFilterChange(value as AlertRuleEnabledFilter);
          }}
        />
        <Select
          label={text.alertTypeFilter}
          value={alertTypeFilter}
          options={ALERT_TYPE_FILTER_OPTIONS[language]}
          onChange={(value) => {
            onAlertTypeFilterChange(value as AlertTypeFilter);
          }}
        />
      </div>

      {rules.length === 0 ? (
        <div className="px-4 pb-4">
          <EmptyState
            title={isLoading ? text.loadingRules : text.emptyTitle}
            description={text.emptyDescription}
          />
        </div>
      ) : (
        <div className="min-h-0 flex-1 border-t border-border">{renderRules()}</div>
      )}

      <Pagination
        currentPage={page}
        totalPages={totalPages}
        onPageChange={onPageChange}
        className="px-4 py-4 [&_button]:rounded-[var(--radius)]"
      />

      <ConfirmDialog
        isOpen={pendingDelete != null}
        title={text.deleteTitle}
        message={pendingDelete ? formatUiText(text.deleteMessage, { name: pendingDelete.name }) : ''}
        confirmText={text.delete}
        cancelText={text.cancel}
        isDanger
        onConfirm={() => {
          if (pendingDelete) {
            onDelete(pendingDelete);
          }
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </DeskPanel>
  );
};
