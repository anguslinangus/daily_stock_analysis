import type React from 'react';
import { useEffect, useState } from 'react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { UiTextKey } from '../../i18n/uiText';
import type { MarketPhaseSummary, MarketPhaseValue } from '../../types/analysis';
import { getMarketPhaseSummaryValue } from '../../utils/marketPhase';
import { cn } from '../../utils/cn';
import { useShellMarketPhase } from './ShellSlotContext';

type MarketClockProps = {
  /** Injectable clock for tests; defaults to the system time. */
  now?: () => Date;
  /** Market phase to label; when omitted the clock reads the page-provided phase from the shell context. */
  phase?: MarketPhaseSummary | null;
};

/** Status dot colour per phase: live session up, pre/post and breaks warning, anything else neutral. */
const PHASE_DOT_CLASS: Partial<Record<MarketPhaseValue, string>> = {
  intraday: 'bg-[hsl(var(--market-up))]',
  premarket: 'bg-[hsl(var(--color-warning))]',
  lunch_break: 'bg-[hsl(var(--color-warning))]',
  closing_auction: 'bg-[hsl(var(--color-warning))]',
  postmarket: 'bg-[hsl(var(--color-warning))]',
};

const REFRESH_MS = 30_000;

// Taipei is hidden from 768px to 1179px so the top bar keeps room for the page slot.
const ZONES: Array<{ key: string; timeZone: string; labelKey: UiTextKey; className?: string }> = [
  { key: 'new-york', timeZone: 'America/New_York', labelKey: 'layout.marketClock.newYork' },
  { key: 'taipei', timeZone: 'Asia/Taipei', labelKey: 'layout.marketClock.taipei', className: 'hidden min-[1180px]:inline' },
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

export const MarketClock: React.FC<MarketClockProps> = ({ now = systemNow, phase }) => {
  const { t, language } = useUiLanguage();
  const contextPhase = useShellMarketPhase();
  const summary = phase === undefined ? contextPhase : phase;
  const phaseValue = getMarketPhaseSummaryValue(summary, language);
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
  const phaseText = summary && phaseValue ? `${t('layout.marketClock.phaseFromReport')} ${phaseValue}` : null;

  return (
    <div
      role="group"
      aria-label={phaseText ? `${t('layout.marketClock.label')}・${phaseText}` : t('layout.marketClock.label')}
      className="flex shrink-0 items-center gap-3 text-xs text-secondary-text min-[1180px]:gap-[18px]"
    >
      {summary && phaseValue ? (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap" data-testid="market-clock-phase">
          <i
            aria-hidden="true"
            data-phase-dot={summary.phase}
            className={cn('inline-block h-1.5 w-1.5 rounded-full', PHASE_DOT_CLASS[summary.phase] ?? 'bg-muted-text')}
          />
          {/* 768–1179px keeps only the dot so a page slot fits; the text stays for screen readers. */}
          <span className="sr-only min-[1180px]:not-sr-only">{phaseText}</span>
        </span>
      ) : null}
      {entries.map((entry) => (
        <span key={entry.key} className={cn('whitespace-nowrap', entry.className)}>
          {t(entry.labelKey)}{' '}
          <time dateTime={isoString} className="font-mono font-medium tabular-nums text-foreground" data-figure="">{entry.value}</time>
        </span>
      ))}
    </div>
  );
};
