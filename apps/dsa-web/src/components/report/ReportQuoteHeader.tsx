import type React from 'react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { UiTextKey } from '../../i18n/uiText';
import { cn } from '../../utils/cn';
import { formatKlineVolume, formatPrice, formatSignedNumber, formatSignedPercent } from '../../utils/reportFigures';

export type QuoteOhlc = {
  open: number | null;
  high: number | null;
  low: number | null;
  prevClose: number | null;
  volume: number | null;
  /** Volume already formatted by the source (the report snapshot), used when `volume` is null. */
  volumeText?: string | null;
};

type ReportQuoteHeaderProps = {
  code: string;
  name?: string;
  price?: number | null;
  changePct?: number | null;
  ohlc?: QuoteOhlc | null;
  /** Report-level controls (watchlist, share image) placed at the end of the title line. */
  actions?: React.ReactNode;
  /** Data caveat shown at the end of the figures row, e.g. 日線未完成 for a partial daily bar. */
  caveat?: string | null;
};

const directionClass = (value: number | null | undefined): string => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value === 0) {
    return 'text-muted-text';
  }
  return value > 0 ? 'text-[hsl(var(--market-up))]' : 'text-[hsl(var(--market-down))]';
};

/**
 * Quote line of the center panel: code (h1), name, price and change, then an open / high / low /
 * previous close / range / volume row that wraps. Below 768px the price moves to its own line.
 */
export const ReportQuoteHeader: React.FC<ReportQuoteHeaderProps> = ({ code, name, price, changePct, ohlc, actions, caveat }) => {
  const { t, language } = useUiLanguage();
  const hasPrice = typeof price === 'number' && Number.isFinite(price);
  const hasChange = typeof changePct === 'number' && Number.isFinite(changePct);
  // The report stores the change percent; the absolute change is derived from it.
  const changeAmount = hasPrice && hasChange ? price - price / (1 + changePct / 100) : null;
  const amplitude = ohlc && ohlc.high !== null && ohlc.low !== null && ohlc.prevClose
    ? ((ohlc.high - ohlc.low) / ohlc.prevClose) * 100
    : null;
  const ohlcItems: Array<[UiTextKey, string]> = ohlc
    ? [
      ['report.quote.open', formatPrice(ohlc.open)],
      ['report.quote.high', formatPrice(ohlc.high)],
      ['report.quote.low', formatPrice(ohlc.low)],
      ['report.quote.prevClose', formatPrice(ohlc.prevClose)],
      ['report.quote.amplitude', amplitude === null ? '—' : `${amplitude.toFixed(2)}%`],
      ['report.quote.volume', ohlc.volume === null && ohlc.volumeText ? ohlc.volumeText : formatKlineVolume(ohlc.volume, language, t)],
    ]
    : [];

  return (
    <div data-testid="report-quote-header" className="min-w-0 overflow-hidden px-[18px] pt-4">
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-3.5 gap-y-1">
        <h1 className="min-w-0 basis-full break-words text-xl font-bold leading-snug tracking-[-0.01em] text-foreground md:flex-1 md:basis-auto">
          {code}
          {name && name !== code ? (
            <span className="ml-2 break-words text-sm font-normal text-muted-text">{name}</span>
          ) : null}
        </h1>
        {hasPrice ? (
          <span className="font-mono text-[28px] font-medium leading-tight text-foreground md:text-[30px]" data-figure="" data-testid="report-quote-price">
            {formatPrice(price)}
          </span>
        ) : null}
        {hasChange ? (
          <span className={cn('inline-flex gap-3 font-mono text-[15px]', directionClass(changePct))} data-testid="report-quote-change">
            {changeAmount !== null ? <span data-figure="">{formatSignedNumber(changeAmount)}</span> : null}
            <span data-figure="">{formatSignedPercent(changePct)}</span>
          </span>
        ) : null}
        {actions ? <div className="flex shrink-0 items-center gap-2 self-center">{actions}</div> : null}
      </div>
      {ohlcItems.length > 0 || caveat ? (
        <dl className="mt-1.5 flex min-w-0 flex-wrap gap-x-[22px] gap-y-1 text-xs text-muted-text">
          {ohlcItems.map(([labelKey, value]) => (
            <div key={labelKey} className="flex items-baseline gap-1.5">
              <dt>{t(labelKey)}</dt>
              <dd className="font-mono text-foreground" data-figure="">{value}</dd>
            </div>
          ))}
          {caveat ? <div className="text-[hsl(var(--color-warning))]" data-testid="report-quote-caveat">{caveat}</div> : null}
        </dl>
      ) : null}
    </div>
  );
};
