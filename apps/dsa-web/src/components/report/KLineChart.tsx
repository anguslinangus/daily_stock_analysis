import type React from 'react';
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { CartesianGrid, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from 'recharts';
import { useTheme } from 'next-themes';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { UiTextKey } from '../../i18n/uiText';
import { useCssColors } from '../../hooks/useCssColors';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { KLINE_RANGES, useStockKline, type KLineRange } from '../../hooks/useStockKline';
import { pickTicks, toCandleDirection, type CandleDirection } from '../../utils/kline';
import { cn } from '../../utils/cn';
import { formatFullDate, formatKlineVolume, formatPrice, formatShortDate, formatSignedPercent } from '../../utils/reportFigures';

export type KLineChartProps = {
  code: string;
  stockName?: string;
  takeProfit?: number | null;
  stopLoss?: number | null;
  range: KLineRange;
  onRangeChange: (range: KLineRange) => void;
  /** The report's daily bar date: the chart ends there; newer bars are only mentioned below. */
  endDate?: string | null;
};

type ChartRow = {
  index: number;
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  rawVolume: number | null;
  changePercent: number | null;
  span: [number, number];
  dir: CandleDirection;
  ma5: number | null;
  ma10: number | null;
  ma20: number | null;
};

const TOKENS = ['--card', '--market-up', '--market-down', '--foreground', '--muted-text', '--primary', '--border'] as const;
type ChartColors = Record<(typeof TOKENS)[number], string>;

const AXIS_WIDTH = 52;
/** Top margin of the price pane (recharts `margin.top`); the plot spans PLOT_TOP..pane height. */
const PLOT_TOP = 8;
const PLOT_LEFT = 8;
const X_AXIS_HEIGHT = 22;
const DESKTOP_HEIGHT = 330;
const PHONE_HEIGHT = 240;
/** Fallback width before the container is measured (and in test environments without layout). */
const FALLBACK_WIDTH = 720;

const RANGE_LABEL_KEYS: Record<KLineRange, UiTextKey> = {
  '1M': 'report.kline.range.1M',
  '2M': 'report.kline.range.2M',
  '6M': 'report.kline.range.6M',
  '1Y': 'report.kline.range.1Y',
};

const useContainerWidth = (): [React.RefCallback<HTMLDivElement>, number] => {
  const [width, setWidth] = useState(0);
  const observerRef = useRef<ResizeObserver | null>(null);
  const ref = useCallback((node: HTMLDivElement | null) => {
    observerRef.current?.disconnect();
    observerRef.current = null;
    if (!node) {
      return;
    }
    setWidth(node.clientWidth);
    if (typeof ResizeObserver === 'undefined') {
      return;
    }
    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width;
      if (typeof next === 'number') {
        setWidth(Math.round(next));
      }
    });
    observer.observe(node);
    observerRef.current = observer;
  }, []);
  useEffect(() => () => observerRef.current?.disconnect(), []);
  return [ref, width];
};

type CandleLayerProps = {
  rows: ChartRow[];
  colors: ChartColors;
  plotWidth: number;
  priceToY: (value: number) => number;
};

/**
 * Candles drawn as plain SVG over the recharts price pane (same x mapping as the index axis:
 * bar i is centred at PLOT_LEFT + (i + 0.5) × band). Drawing ~250 candles directly is several
 * times cheaper than one recharts Bar shape per candle, which keeps a cached range switch fast.
 */
const CandleLayer = memo(({ rows, colors, plotWidth, priceToY }: CandleLayerProps) => {
  const band = plotWidth / Math.max(1, rows.length);
  const bodyWidth = Math.min(band, Math.max(3, band * 0.62));
  return (
    <g>
      {rows.map((row) => {
        const color = row.dir === 'up' ? colors['--market-up'] : colors['--market-down'];
        const center = PLOT_LEFT + (row.index + 0.5) * band;
        const bodyTop = priceToY(Math.max(row.open, row.close));
        const bodyHeight = Math.max(1, priceToY(Math.min(row.open, row.close)) - bodyTop);
        return (
          <g key={row.index} data-candle={row.dir}>
            <line x1={center} x2={center} y1={priceToY(row.high)} y2={priceToY(row.low)} stroke={color} strokeWidth={1} />
            <rect
              data-candle-body={row.dir}
              x={center - bodyWidth / 2}
              y={bodyTop}
              width={bodyWidth}
              height={bodyHeight}
              fill={row.dir === 'up' ? colors['--card'] : color}
              stroke={color}
              strokeWidth={1}
            />
          </g>
        );
      })}
    </g>
  );
});
CandleLayer.displayName = 'CandleLayer';

type VolumeLayerProps = {
  rows: ChartRow[];
  colors: ChartColors;
  plotWidth: number;
  height: number;
  maxVolume: number;
  opacity: number;
};

const VolumeLayer = memo(({ rows, colors, plotWidth, height, maxVolume, opacity }: VolumeLayerProps) => {
  const band = plotWidth / Math.max(1, rows.length);
  const barWidth = Math.min(band, Math.max(3, band * 0.62));
  return (
    <g>
      {rows.map((row) => {
        const barHeight = (row.volume / maxVolume) * height;
        if (barHeight <= 0) {
          return null;
        }
        return (
          <rect
            key={row.index}
            data-volume-bar={row.dir}
            x={PLOT_LEFT + (row.index + 0.5) * band - barWidth / 2}
            y={height - barHeight}
            width={barWidth}
            height={barHeight}
            fill={row.dir === 'up' ? colors['--market-up'] : colors['--market-down']}
            fillOpacity={opacity}
          />
        );
      })}
    </g>
  );
});
VolumeLayer.displayName = 'VolumeLayer';

type TickProps = { x?: number | string; y?: number | string; payload?: { value?: unknown } };


/**
 * Night desk daily K-line: hollow up candles, filled down candles, volume pane, MA5/10/20,
 * dashed target and stop lines, and the latest close tagged on the price axis.
 */
export const KLineChart: React.FC<KLineChartProps> = ({
  code,
  stockName,
  takeProfit,
  stopLoss,
  range,
  onRangeChange,
  endDate,
}) => {
  const { t, language } = useUiLanguage();
  const { resolvedTheme } = useTheme();
  const isPhone = useMediaQuery('(max-width: 767px)');
  const colors = useCssColors(TOKENS);
  const { bars, ma5, ma10, ma20, newerBar, status, retry } = useStockKline(code, range, endDate);
  const [containerRef, measuredWidth] = useContainerWidth();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  // Only keyboard stepping is announced; pointer hover stays silent for screen readers.
  const [announce, setAnnounce] = useState(false);
  const keyboardHintId = useId();

  useEffect(() => {
    // A resize moves every candle, so a pinned tooltip would point at the wrong bar.
    const dismiss = () => setActiveIndex(null);
    window.addEventListener('resize', dismiss);
    return () => window.removeEventListener('resize', dismiss);
  }, []);

  const height = isPhone ? PHONE_HEIGHT : DESKTOP_HEIGHT;
  const width = measuredWidth > 0 ? measuredWidth : FALLBACK_WIDTH;
  const volumePaneHeight = Math.round(height * 0.2);
  const pricePaneHeight = height - volumePaneHeight - X_AXIS_HEIGHT;
  const volumeOpacity = resolvedTheme === 'light' ? 0.35 : 0.45;

  const rows = useMemo<ChartRow[]>(() => bars.map((bar, index) => ({
    index,
    date: bar.date,
    open: bar.open,
    high: bar.high,
    low: bar.low,
    close: bar.close,
    volume: bar.volume ?? 0,
    rawVolume: bar.volume,
    changePercent: bar.changePercent,
    span: [bar.low, bar.high],
    dir: toCandleDirection(bar),
    ma5: ma5[index] ?? null,
    ma10: ma10[index] ?? null,
    ma20: ma20[index] ?? null,
  })), [bars, ma10, ma20, ma5]);

  const last = rows.length > 0 ? rows[rows.length - 1] : null;
  // Ranges that cross a year show the year on the axis; the accessible name always has it.
  const spansYears = rows.length > 0 && rows[0].date.slice(0, 4) !== rows[rows.length - 1].date.slice(0, 4);
  const axisDate = (date: string) => (spansYears ? formatFullDate(date) : formatShortDate(date));
  const references = useMemo(
    () => [
      typeof takeProfit === 'number' && Number.isFinite(takeProfit)
        ? { key: 'target', value: takeProfit, color: colors['--market-up'], label: t('report.kline.target') }
        : null,
      typeof stopLoss === 'number' && Number.isFinite(stopLoss)
        ? { key: 'stop', value: stopLoss, color: colors['--market-down'], label: t('report.kline.stop') }
        : null,
    ].filter((entry): entry is { key: string; value: number; color: string; label: string } => entry !== null),
    [colors, stopLoss, t, takeProfit],
  );

  const domain = useMemo<[number, number]>(() => {
    if (rows.length === 0) {
      return [0, 1];
    }
    const values = rows.flatMap((row) => [row.low, row.high]).concat(references.map((entry) => entry.value));
    const min = Math.min(...values);
    const max = Math.max(...values);
    const pad = (max - min || Math.abs(max) || 1) * 0.04;
    return [min - pad, max + pad];
  }, [references, rows]);
  const priceTicks = useMemo(() => pickTicks(domain[0], domain[1], 6), [domain]);
  // Price distance covered by ~14px of the price pane: half the close tag plus a gap.
  const closeTagClearance = ((domain[1] - domain[0]) * 14) / Math.max(1, pricePaneHeight - 8);
  const gutterValues = [last?.close, takeProfit, stopLoss].filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
  const maxVolume = useMemo(() => Math.max(1, ...rows.map((row) => row.volume)), [rows]);

  const dateTickIndexes = useMemo(() => {
    if (rows.length === 0) {
      return [];
    }
    const count = Math.min(rows.length, isPhone ? 4 : 6);
    if (count === 1) {
      return [0];
    }
    const lastIndex = rows.length - 1;
    return Array.from(new Set(Array.from({ length: count }, (_, step) => Math.round((lastIndex * step) / (count - 1)))));
  }, [isPhone, rows.length]);


  const plotWidth = Math.max(1, width - PLOT_LEFT - AXIS_WIDTH);
  const indexFromClientX = useCallback((clientX: number, element: HTMLElement): number | null => {
    if (rows.length === 0) {
      return null;
    }
    const rect = element.getBoundingClientRect();
    const offset = clientX - rect.left - PLOT_LEFT;
    if (offset < 0 || offset > plotWidth) {
      return null;
    }
    return Math.min(rows.length - 1, Math.max(0, Math.floor((offset / plotWidth) * rows.length)));
  }, [plotWidth, rows.length]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (rows.length === 0) {
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      setAnnounce(true);
      const delta = event.key === 'ArrowLeft' ? -1 : 1;
      setActiveIndex((current) => {
        const base = current ?? rows.length - 1;
        return Math.min(rows.length - 1, Math.max(0, current === null ? base : base + delta));
      });
    } else if (event.key === 'Escape') {
      setActiveIndex(null);
    }
  };

  const activeRow = activeIndex !== null ? rows[activeIndex] ?? null : null;
  const isReady = status === 'ready' && last !== null;
  const ariaLabel = last
    ? t('report.kline.ariaLabel', {
      code: stockName ? `${code} ${stockName}` : code,
      from: formatFullDate(rows[0].date),
      to: formatFullDate(last.date),
      close: formatPrice(last.close),
    })
    : t('report.kline.empty');

  // Right-gutter tags (latest close, target, stop) laid out in HTML so they never sit on the
  // candles; tags closer than one tag height are pushed apart.
  const priceToY = useCallback(
    (value: number) => PLOT_TOP + ((domain[1] - value) / Math.max(1e-9, domain[1] - domain[0])) * (pricePaneHeight - PLOT_TOP),
    [domain, pricePaneHeight],
  );
  const gutterTags = (() => {
    if (!last) {
      return [];
    }
    const closeColor = last.dir === 'up' ? colors['--market-up'] : colors['--market-down'];
    const tags = [
      { key: 'close', value: last.close, color: closeColor, boxed: true, label: t('report.quote.close') },
      ...references.map((entry) => ({ key: entry.key, value: entry.value, color: entry.color, boxed: false, label: entry.label })),
    ].map((tag) => ({ ...tag, y: priceToY(tag.value) })).sort((left, right) => left.y - right.y);
    const TAG_HEIGHT = 16;
    for (let index = 1; index < tags.length; index += 1) {
      if (tags[index].y - tags[index - 1].y < TAG_HEIGHT) {
        tags[index].y = tags[index - 1].y + TAG_HEIGHT;
      }
    }
    return tags;
  })();

  const renderPriceTick = ({ x, y, payload }: TickProps) => {
    const value = payload?.value;
    const tx = Number(x) || 0;
    const ty = Number(y) || 0;
    // Ticks under the latest-close tag are dropped so the tag never collides with them.
    if (typeof value !== 'number' || gutterValues.some((tagValue) => Math.abs(value - tagValue) < closeTagClearance)) {
      return <g />;
    }
    return (
      <text x={tx + 8} y={ty + 4} fontSize={11} fill={colors['--muted-text']} className="font-mono" data-figure="">
        {formatPrice(value, value % 1 === 0 ? 0 : undefined)}
      </text>
    );
  };

  const renderDateTick = ({ x, y, payload }: TickProps) => {
    const index = payload?.value;
    const tx = Number(x) || 0;
    const ty = Number(y) || 0;
    const row = typeof index === 'number' ? rows[index] : undefined;
    if (!row) {
      return <g />;
    }
    const anchor = index === 0 ? 'start' : index === rows.length - 1 ? 'end' : 'middle';
    return (
      <text x={tx} y={ty + 12} textAnchor={anchor} fontSize={11} fill={colors['--muted-text']} className="font-mono" data-figure="">
        {axisDate(row.date)}
      </text>
    );
  };

  const xDomain: [number, number] = [-0.5, Math.max(0, rows.length - 0.5)];
  const sharedMargin = { top: PLOT_TOP, right: 0, bottom: 0, left: PLOT_LEFT };

  const renderBody = () => {
    if (status === 'error' || status === 'empty') {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-secondary-text">
          <p>{t(status === 'error' ? 'report.kline.error' : 'report.kline.empty')}</p>
          <button
            type="button"
            onClick={retry}
            className="min-h-11 px-3 text-sm font-medium text-foreground underline decoration-primary underline-offset-4 hover:text-foreground/80"
          >
            {t('report.kline.retry')}
          </button>
        </div>
      );
    }
    if (status === 'idle') {
      return <div className="flex h-full items-center justify-center text-sm text-secondary-text">{t('report.kline.empty')}</div>;
    }
    if (status === 'loading' || !last) {
      return (
        <div className="flex h-full items-center justify-center border-y border-border text-xs text-muted-text" aria-busy="true">
          {t('report.kline.loading')}
        </div>
      );
    }
    return (
      <div
        className="relative"
        onMouseMove={(event) => {
          setAnnounce(false);
          setActiveIndex(indexFromClientX(event.clientX, event.currentTarget));
        }}
        onMouseLeave={() => setActiveIndex(null)}
      >
        {/* Candles and volume sit under the recharts layers (grid, MA lines, reference lines). */}
        <svg className="pointer-events-none absolute left-0 top-0" width={width} height={pricePaneHeight} aria-hidden="true">
          <CandleLayer rows={rows} colors={colors} plotWidth={plotWidth} priceToY={priceToY} />
        </svg>
        <svg className="pointer-events-none absolute left-0" style={{ top: pricePaneHeight }} width={width} height={volumePaneHeight} aria-hidden="true">
          <VolumeLayer rows={rows} colors={colors} plotWidth={plotWidth} height={volumePaneHeight} maxVolume={maxVolume} opacity={volumeOpacity} />
        </svg>
        <ComposedChart width={width} height={pricePaneHeight} data={rows} margin={sharedMargin} barCategoryGap={0}>
          <CartesianGrid horizontal vertical={false} stroke={colors['--border']} />
          <XAxis dataKey="index" type="number" domain={xDomain} hide />
          <YAxis
            orientation="right"
            width={AXIS_WIDTH}
            domain={domain}
            ticks={priceTicks}
            axisLine={false}
            tickLine={false}
            tick={renderPriceTick}
            allowDataOverflow
          />
          <Line dataKey="ma5" type="linear" dot={false} activeDot={false} stroke={colors['--foreground']} strokeWidth={1} isAnimationActive={false} connectNulls={false} data-series="ma5" />
          <Line dataKey="ma10" type="linear" dot={false} activeDot={false} stroke={colors['--muted-text']} strokeWidth={1.2} isAnimationActive={false} connectNulls={false} data-series="ma10" />
          <Line dataKey="ma20" type="linear" dot={false} activeDot={false} stroke={colors['--primary']} strokeWidth={1.4} isAnimationActive={false} connectNulls={false} data-series="ma20" />
          {references.map((entry) => (
            <ReferenceLine
              key={entry.key}
              y={entry.value}
              stroke={entry.color}
              strokeDasharray="3 3"
              strokeWidth={1}
            />
          ))}
          {activeRow ? <ReferenceLine x={activeRow.index} stroke={colors['--muted-text']} strokeWidth={1} /> : null}
        </ComposedChart>
        <ComposedChart
          width={width}
          height={volumePaneHeight + X_AXIS_HEIGHT}
          data={rows}
          margin={{ ...sharedMargin, top: 0 }}
          barCategoryGap={0}
        >
          <CartesianGrid horizontal={false} vertical={false} />
          <XAxis
            dataKey="index"
            type="number"
            domain={xDomain}
            ticks={dateTickIndexes}
            interval={0}
            height={X_AXIS_HEIGHT}
            axisLine={{ stroke: colors['--border'] }}
            tickLine={false}
            tick={renderDateTick}
          />
          <YAxis orientation="right" width={AXIS_WIDTH} domain={[0, maxVolume]} axisLine={false} tickLine={false} tick={false} />
          {activeRow ? <ReferenceLine x={activeRow.index} stroke={colors['--muted-text']} strokeWidth={1} /> : null}
        </ComposedChart>
        {gutterTags.map((tag) => (
          <span
            key={tag.key}
            data-testid={tag.key === 'close' ? 'kline-last-close' : `kline-${tag.key}-tag`}
            data-figure=""
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute right-0.5 flex h-4 items-center justify-center rounded-[2px] bg-card font-mono text-[11px] leading-none',
              tag.boxed ? 'border' : 'border border-dashed',
            )}
            style={{ top: tag.y - 8, width: AXIS_WIDTH - 4, color: tag.color, borderColor: tag.color }}
          >
            {formatPrice(tag.value)}
          </span>
        ))}
        <span
          className="pointer-events-none absolute font-mono text-[11px] text-muted-text"
          style={{ right: 8, top: pricePaneHeight + 2 }}
          aria-hidden="true"
        >
          {t('report.kline.volume')}
        </span>
        {activeRow ? (
          <div
            aria-hidden="true"
            data-testid="kline-tooltip"
            className={cn(
              'pointer-events-none absolute top-2 z-10 min-w-[9.5rem] rounded-[var(--radius)] border border-border bg-card px-3 py-2 text-xs text-secondary-text',
              activeRow.index > rows.length / 2 ? 'left-3' : 'right-16',
            )}
          >
            <p className="font-mono text-foreground" data-figure="">{activeRow.date}</p>
            {([
              ['report.quote.open', formatPrice(activeRow.open)],
              ['report.quote.high', formatPrice(activeRow.high)],
              ['report.quote.low', formatPrice(activeRow.low)],
              ['report.quote.close', formatPrice(activeRow.close)],
              ['report.quote.volume', formatKlineVolume(activeRow.rawVolume, language, t)],
              ['report.kline.change', formatSignedPercent(activeRow.changePercent)],
            ] as Array<[UiTextKey, string]>).map(([labelKey, value]) => (
              <p key={labelKey} className="flex justify-between gap-4">
                <span>{t(labelKey)}</span>
                <span className="font-mono text-foreground" data-figure="">{value}</span>
              </p>
            ))}
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <div className="min-w-0">
      <div className="flex min-h-10 items-center justify-end px-1">
        <div role="group" aria-label={t('report.kline.rangeLabel')} className="flex items-center gap-3.5">
          {KLINE_RANGES.map((option) => {
            const selected = option === range;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={selected}
                data-range={option}
                onClick={() => onRangeChange(option)}
                className={cn(
                  'min-h-11 min-w-11 border-b px-0.5 font-mono text-xs transition-colors md:min-h-10 md:min-w-0',
                  selected
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-secondary-text hover:text-foreground',
                )}
              >
                {t(RANGE_LABEL_KEYS[option])}
              </button>
            );
          })}
        </div>
      </div>
      <div
        ref={containerRef}
        data-testid="kline-chart"
        data-status={status}
        // Only the drawn chart is an image; the error state keeps its 重試 button reachable.
        role={isReady ? 'img' : undefined}
        aria-label={isReady ? ariaLabel : undefined}
        aria-roledescription={isReady ? t('report.kline.roleDescription') : undefined}
        aria-describedby={isReady ? keyboardHintId : undefined}
        tabIndex={isReady ? 0 : undefined}
        onKeyDown={isReady ? handleKeyDown : undefined}
        onBlur={() => {
          setActiveIndex(null);
          setAnnounce(false);
        }}
        // The global :focus-visible outline is drawn inset so the clipped chart box cannot hide it.
        className="relative w-full min-w-0 overflow-hidden focus-visible:[outline-offset:-2px]"
        style={{ height }}
      >
        {renderBody()}
      </div>
      <span id={keyboardHintId} className="sr-only">{t('report.kline.keyboardHint')}</span>
      <span className="sr-only" aria-live="polite">
        {activeRow && announce
          ? `${activeRow.date} ${t('report.quote.open')} ${formatPrice(activeRow.open)} ${t('report.quote.high')} ${formatPrice(activeRow.high)} ${t('report.quote.low')} ${formatPrice(activeRow.low)} ${t('report.quote.close')} ${formatPrice(activeRow.close)}`
          : ''}
      </span>
      {last ? (
        <div className="flex flex-wrap items-center gap-4 px-2 pt-2 text-xs text-muted-text">
          {[
            ['MA5', colors['--foreground']],
            ['MA10', colors['--muted-text']],
            ['MA20', colors['--primary']],
          ].map(([label, color]) => (
            <span key={label} className="inline-flex items-center gap-1.5 font-mono">
              {/* The swatch is the line it explains, drawn as a 2px top border (a line, not a fill). */}
              <i aria-hidden="true" className="inline-block w-3 border-t-2" style={{ borderTopColor: color }} />
              {label}
            </span>
          ))}
          {references.map((entry) => (
            <span key={entry.key} className="inline-flex items-center gap-1.5 font-mono" style={{ color: entry.color }} data-testid={`kline-${entry.key}-legend`}>
              <i aria-hidden="true" className="inline-block w-3 border-t border-dashed" style={{ borderTopColor: entry.color }} />
              <span data-figure="">{`${entry.label} ${formatPrice(entry.value)}`}</span>
            </span>
          ))}
          <span className="font-mono" data-figure="">{t('report.kline.until', { date: axisDate(last.date) })}</span>
          {newerBar ? (
            <span className="font-mono" data-figure="" data-testid="kline-newer-bar">
              {t('report.kline.latest', { date: axisDate(newerBar.date), close: formatPrice(newerBar.close) })}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
