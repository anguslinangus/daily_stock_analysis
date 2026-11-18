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
import { getMarketPhaseSummaryLabel } from '../../utils/marketPhase';

const statusLabel: Record<string, string> = {
  triggered: '已触发',
  skipped: '已跳过',
  degraded: '降级',
  failed: '失败',
};

function statusVariant(status: string): 'success' | 'warning' | 'danger' | 'default' {
  if (status === 'triggered') return 'success';
  if (status === 'skipped' || status === 'degraded') return 'warning';
  if (status === 'failed') return 'danger';
  return 'default';
}

function phaseQuality(trigger: AlertTriggerItem): { phase: string; quality: string; limitations: string } {
  const phase = getMarketPhaseSummaryLabel(trigger.marketPhaseSummary, 'zh');
  const quality = trigger.analysisContextPackOverview?.dataQuality?.level;
  const limitations = trigger.analysisContextPackOverview?.dataQuality?.limitations?.slice(0, 2) ?? [];
  return {
    phase: phase ? phase.replace('市场阶段: ', '').replace('市场阶段：', '') : '',
    quality: quality ? `质量：${quality}` : '',
    limitations: limitations.join('；'),
  };
}

function phaseQualityParts(trigger: AlertTriggerItem): string[] {
  const { phase, quality, limitations } = phaseQuality(trigger);
  return [phase, quality, limitations].filter(Boolean);
}

function renderPhaseQuality(trigger: AlertTriggerItem): React.ReactNode {
  const { phase, quality, limitations } = phaseQuality(trigger);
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

  const statusBadge = (trigger: AlertTriggerItem) => (
    <Badge variant={statusVariant(trigger.status)} className="whitespace-nowrap">
      {statusLabel[trigger.status] ?? trigger.status}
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
                  statusLabel[trigger.status] ?? trigger.status,
                  <span key="observed" className="inline-flex items-center gap-x-1">观察值 <AlertFigure value={trigger.observedValue} /></span>,
                  <span key="threshold" className="inline-flex items-center gap-x-1">阈值 <AlertFigure value={trigger.threshold} /></span>,
                  ...phaseQualityParts(trigger),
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
              <th className={ALERT_HEAD}>目标</th>
              <th className={ALERT_HEAD}>状态</th>
              <th className={ALERT_NUM_HEAD}>观察值</th>
              <th className={ALERT_NUM_HEAD}>阈值</th>
              <th className={ALERT_NUM_HEAD}>数据时间</th>
            </tr>
          </thead>
          <tbody>
            {triggers.map((trigger) => (
              <tr key={trigger.id} className={ALERT_ROW}>
                <td className={ALERT_CELL}>
                  <div className="font-mono text-foreground [overflow-wrap:anywhere]">{trigger.target?.trim() ? trigger.target : <MissingValue />}</div>
                  <AlertSubline
                    className={ALERT_TABLET_SUBLINE}
                    parts={[...phaseQualityParts(trigger), trigger.dataSource ?? '', triggerReason(trigger)]}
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
            <th className={ALERT_HEAD}>状态</th>
            <th className={ALERT_HEAD}>阶段 / 质量</th>
            <th className={ALERT_HEAD}>目标</th>
            <th className={ALERT_NUM_HEAD}>观察值</th>
            <th className={ALERT_NUM_HEAD}>阈值</th>
            <th className={ALERT_HEAD}>数据源</th>
            <th className={ALERT_NUM_HEAD}>数据时间</th>
            <th className={ALERT_HEAD}>原因</th>
          </tr>
        </thead>
        <tbody>
          {triggers.map((trigger) => (
            <tr key={trigger.id} className={ALERT_ROW}>
              <td className={ALERT_CELL}>{statusBadge(trigger)}</td>
              <td className={ALERT_CELL}>{renderPhaseQuality(trigger)}</td>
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
    <DeskPanel title="触发历史">
      {isLoading ? <p role="status" className="px-4 pb-4 text-sm text-muted-text">正在加载触发历史</p> : null}
      {!isLoading && triggers.length === 0 ? (
        <div className="px-4 pb-4">
          <EmptyState
            title="暂无触发历史"
            description="后台评估记录的 triggered、skipped、degraded 和 failed 结果会列在这里；正常未触发不会写入历史。"
          />
        </div>
      ) : null}
      {!isLoading && triggers.length > 0 ? <div className="border-t border-border">{renderRows()}</div> : null}
    </DeskPanel>
  );
};
