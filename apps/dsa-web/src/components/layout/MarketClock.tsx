import type React from 'react';
import { useEffect, useState } from 'react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { UiTextKey } from '../../i18n/uiText';

type MarketClockProps = {
  /** Injectable clock for tests; defaults to the system time. */
  now?: () => Date;
};

const REFRESH_MS = 30_000;

const ZONES: Array<{ key: string; timeZone: string; labelKey: UiTextKey }> = [
  { key: 'new-york', timeZone: 'America/New_York', labelKey: 'layout.marketClock.newYork' },
  { key: 'taipei', timeZone: 'Asia/Taipei', labelKey: 'layout.marketClock.taipei' },
];

const createFormatter = (timeZone: string): Intl.DateTimeFormat | null => {
  try {
    return new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  } catch {
    // Time zone unsupported by this runtime: the clock is simply not rendered.
    return null;
  }
};

/** 24-hour HH:mm in the given time zone, or null when Intl cannot format it. */
const formatZoneTime = (date: Date, timeZone: string): string | null => {
  const formatter = createFormatter(timeZone);
  if (!formatter) {
    return null;
  }
  const parts = formatter.formatToParts(date);
  const hour = parts.find((part) => part.type === 'hour')?.value;
  const minute = parts.find((part) => part.type === 'minute')?.value;
  return hour && minute ? `${hour}:${minute}` : null;
};

const systemNow = () => new Date();

export const MarketClock: React.FC<MarketClockProps> = ({ now = systemNow }) => {
  const { t } = useUiLanguage();
  const [current, setCurrent] = useState<Date>(() => now());

  useEffect(() => {
    const timer = window.setInterval(() => setCurrent(now()), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [now]);

  const entries = ZONES.map((zone) => ({ ...zone, value: formatZoneTime(current, zone.timeZone) }));
  if (entries.some((entry) => entry.value === null)) {
    return null;
  }

  const isoString = current.toISOString();

  return (
    <div
      role="group"
      aria-label={t('layout.marketClock.label')}
      className="flex shrink-0 items-center gap-[18px] text-xs text-secondary-text"
    >
      {entries.map((entry) => (
        <span key={entry.key} className="whitespace-nowrap">
          {t(entry.labelKey)}{' '}
          <time dateTime={isoString} className="font-mono font-medium tabular-nums text-foreground">{entry.value}</time>
        </span>
      ))}
    </div>
  );
};
