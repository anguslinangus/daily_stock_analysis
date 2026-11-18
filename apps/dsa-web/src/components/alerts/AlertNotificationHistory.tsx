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
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { UiTextKey, UiTextParams } from '../../i18n/uiText';

type Translate = (key: UiTextKey, params?: UiTextParams) => string;

const NOTIFICATION_CHANNEL_LABEL_KEYS: Record<string, UiTextKey> = {
  __cooldown__: 'alerts.notification.channel.cooldown',
  __cooldown_read_failed__: 'alerts.notification.channel.cooldownReadFailed',
  __noise_suppressed__: 'alerts.notification.channel.noiseSuppressed',
  __no_channel__: 'alerts.notification.channel.noChannel',
  __dispatch__: 'alerts.notification.channel.dispatch',
  __context__: 'alerts.notification.channel.context',
};

function formatNotificationChannel(channel: string, t: Translate): string {
  const key = NOTIFICATION_CHANNEL_LABEL_KEYS[channel];
  return key ? t(key) : channel;
}

function formatNotificationStatus(notification: AlertNotificationItem, t: Translate): string {
  if (notification.success) return t('alerts.notification.status.success');
  if (notification.errorCode === 'cooldown_active') return t('alerts.notification.status.cooldownActive');
  if (notification.errorCode === 'cooldown_read_failed') return t('alerts.notification.status.cooldownReadFailed');
  if (notification.errorCode === 'noise_suppressed') return t('alerts.notification.status.noiseSuppressed');
  if (notification.errorCode === 'no_channel') return t('alerts.notification.status.noChannel');
  return t('alerts.notification.status.failed');
}

interface AlertNotificationHistoryProps {
  notifications: AlertNotificationItem[];
  isLoading?: boolean;
}

export const AlertNotificationHistory: React.FC<AlertNotificationHistoryProps> = ({ notifications, isLoading = false }) => {
  const isPhone = useMediaQuery('(max-width: 767px)');
  const isWide = useMediaQuery('(min-width: 1180px)');
  const { t } = useUiLanguage();

  const renderRows = () => {
    if (isPhone) {
      return (
        <ul data-testid="alert-notification-list" className={ALERT_PHONE_LIST}>
          {notifications.map((notification) => (
            <li key={notification.id} data-testid="alert-notification-row" className={ALERT_PHONE_ITEM}>
              <div data-line="1" className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 text-sm font-medium text-foreground [overflow-wrap:anywhere]">
                  {formatNotificationChannel(notification.channel, t)}
                </span>
                <span className="shrink-0 text-sm text-secondary-text">{formatNotificationStatus(notification, t)}</span>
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
              <th className={ALERT_HEAD}>{t('alerts.notification.channel')}</th>
              <th className={ALERT_HEAD}>{t('alerts.notification.status')}</th>
              <th className={ALERT_NUM_HEAD}>{t('alerts.notification.duration')}</th>
              <th className={ALERT_NUM_HEAD}>{t('alerts.notification.time')}</th>
            </tr>
          </thead>
          <tbody>
            {notifications.map((notification) => (
              <tr key={notification.id} className={ALERT_ROW}>
                <td className={ALERT_CELL}>
                  <div className="text-foreground [overflow-wrap:anywhere]">{formatNotificationChannel(notification.channel, t)}</div>
                  <AlertSubline
                    className={ALERT_TABLET_SUBLINE}
                    parts={[notification.errorCode ?? '', notification.diagnostics ?? '']}
                  />
                </td>
                <td className={ALERT_CELL}>{formatNotificationStatus(notification, t)}</td>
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
            <th className={ALERT_HEAD}>{t('alerts.notification.channel')}</th>
            <th className={ALERT_HEAD}>{t('alerts.notification.status')}</th>
            <th className={ALERT_HEAD}>{t('alerts.notification.errorCode')}</th>
            <th className={ALERT_NUM_HEAD}>{t('alerts.notification.duration')}</th>
            <th className={ALERT_NUM_HEAD}>{t('alerts.notification.time')}</th>
            <th className={ALERT_HEAD}>{t('alerts.notification.diagnostics')}</th>
          </tr>
        </thead>
        <tbody>
          {notifications.map((notification) => (
            <tr key={notification.id} className={ALERT_ROW}>
              <td className={ALERT_CELL}>{formatNotificationChannel(notification.channel, t)}</td>
              <td className={ALERT_CELL}>{formatNotificationStatus(notification, t)}</td>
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
    <DeskPanel title={t('alerts.notification.title')}>
      {isLoading ? <p role="status" className="px-4 pb-4 text-sm text-muted-text">{t('alerts.notification.loading')}</p> : null}
      {!isLoading && notifications.length === 0 ? (
        <div className="px-4 pb-4">
          <EmptyState
            title={t('alerts.notification.emptyTitle')}
            description={t('alerts.notification.emptyDescription')}
          />
        </div>
      ) : null}
      {!isLoading && notifications.length > 0 ? <div className="border-t border-border">{renderRows()}</div> : null}
    </DeskPanel>
  );
};
