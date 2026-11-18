import type React from 'react';
import { EmptyState } from '../common';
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
import type { AlertNotificationItem } from '../../types/alerts';

const notificationChannelLabel: Record<string, string> = {
  __cooldown__: '业务冷却',
  __cooldown_read_failed__: '冷却读取失败',
  __noise_suppressed__: '通知降噪',
  __no_channel__: '无可用渠道',
  __dispatch__: '通知调度',
  __context__: '会话渠道',
};

function formatNotificationChannel(channel: string): string {
  return notificationChannelLabel[channel] ?? channel;
}

function formatNotificationStatus(notification: AlertNotificationItem): string {
  if (notification.success) return '成功';
  if (notification.errorCode === 'cooldown_active') return '冷却抑制';
  if (notification.errorCode === 'cooldown_read_failed') return '冷却读取失败';
  if (notification.errorCode === 'noise_suppressed') return '降噪抑制';
  if (notification.errorCode === 'no_channel') return '无渠道';
  return '失败';
}

interface AlertNotificationHistoryProps {
  notifications: AlertNotificationItem[];
  isLoading?: boolean;
}

export const AlertNotificationHistory: React.FC<AlertNotificationHistoryProps> = ({ notifications, isLoading = false }) => {
  const isPhone = useMediaQuery('(max-width: 767px)');
  const isWide = useMediaQuery('(min-width: 1180px)');

  const renderRows = () => {
    if (isPhone) {
      return (
        <ul data-testid="alert-notification-list" className={ALERT_PHONE_LIST}>
          {notifications.map((notification) => (
            <li key={notification.id} data-testid="alert-notification-row" className={ALERT_PHONE_ITEM}>
              <div data-line="1" className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 text-sm font-medium text-foreground [overflow-wrap:anywhere]">
                  {formatNotificationChannel(notification.channel)}
                </span>
                <span className="shrink-0 text-sm text-secondary-text">{formatNotificationStatus(notification)}</span>
              </div>
              <AlertSubline
                className={ALERT_PHONE_SUBLINE}
                parts={[
                  notification.errorCode ?? '',
                  notification.latencyMs == null ? '' : <AlertFigure key="latency" value={notification.latencyMs} suffix="ms" />,
                  <AlertTime key="time" value={notification.createdAt} />,
                  notification.diagnostics ?? '',
                ]}
              />
            </li>
          ))}
        </ul>
      );
    }

    if (!isWide) {
      return (
        <table className={ALERT_TABLE} data-testid="alert-notification-table" data-layout="tablet">
          <thead className={ALERT_HEAD_ROW}>
            <tr>
              <th className={ALERT_HEAD}>渠道</th>
              <th className={ALERT_HEAD}>状态</th>
              <th className={ALERT_NUM_HEAD}>耗时</th>
              <th className={ALERT_NUM_HEAD}>时间</th>
            </tr>
          </thead>
          <tbody>
            {notifications.map((notification) => (
              <tr key={notification.id} className={ALERT_ROW}>
                <td className={ALERT_CELL}>
                  <div className="text-foreground [overflow-wrap:anywhere]">{formatNotificationChannel(notification.channel)}</div>
                  <AlertSubline
                    className={ALERT_TABLET_SUBLINE}
                    parts={[notification.errorCode ?? '', notification.diagnostics ?? '']}
                  />
                </td>
                <td className={ALERT_CELL}>{formatNotificationStatus(notification)}</td>
                <td className={cn(ALERT_NUM_CELL, 'text-secondary-text')}>
                  <AlertFigure value={notification.latencyMs} suffix="ms" />
                </td>
                <td className={cn(ALERT_NUM_CELL, 'text-xs text-secondary-text')}><AlertTime value={notification.createdAt} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    }

    return (
      <table className={ALERT_TABLE} data-testid="alert-notification-table" data-layout="wide">
        <thead className={ALERT_HEAD_ROW}>
          <tr>
            <th className={ALERT_HEAD}>渠道</th>
            <th className={ALERT_HEAD}>状态</th>
            <th className={ALERT_HEAD}>错误码</th>
            <th className={ALERT_NUM_HEAD}>耗时</th>
            <th className={ALERT_NUM_HEAD}>时间</th>
            <th className={ALERT_HEAD}>诊断</th>
          </tr>
        </thead>
        <tbody>
          {notifications.map((notification) => (
            <tr key={notification.id} className={ALERT_ROW}>
              <td className={ALERT_CELL}>{formatNotificationChannel(notification.channel)}</td>
              <td className={ALERT_CELL}>{formatNotificationStatus(notification)}</td>
              <td className={cn(ALERT_CELL, 'font-mono text-secondary-text')}>{notification.errorCode ?? <MissingValue />}</td>
              <td className={cn(ALERT_NUM_CELL, 'text-secondary-text')}>
                <AlertFigure value={notification.latencyMs} suffix="ms" />
              </td>
              <td className={cn(ALERT_NUM_CELL, 'text-xs text-secondary-text')}><AlertTime value={notification.createdAt} /></td>
              <td className={cn(ALERT_CELL, 'text-secondary-text [overflow-wrap:anywhere]')}>{notification.diagnostics ?? <MissingValue />}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  return (
    <DeskPanel title="通知尝试记录">
      {isLoading ? <p role="status" className="px-4 pb-4 text-sm text-muted-text">正在加载通知尝试记录</p> : null}
      {!isLoading && notifications.length === 0 ? (
        <div className="px-4 pb-4">
          <EmptyState
            variant="desk"
            title="暂无通知尝试记录"
            description="告警触发后每次通知发送的渠道、结果与耗时会列在这里；触发仍会按已配置的通知渠道发送。"
          />
        </div>
      ) : null}
      {!isLoading && notifications.length > 0 ? <div className="border-t border-border">{renderRows()}</div> : null}
    </DeskPanel>
  );
};
