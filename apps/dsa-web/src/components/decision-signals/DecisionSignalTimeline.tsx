import type React from 'react';
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState, InlineAlert } from '../common';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { DecisionSignalItem } from '../../types/decisionSignals';
import { buildDecisionActionLabelMap, getDecisionActionLabel } from '../../utils/decisionAction';
import { getDecisionSignalProfileLabel } from '../../utils/decisionSignalProfile';
import { MISSING_FIGURE } from '../../utils/signedNumber';
import {
  getDecisionSignalHorizonLabel,
} from '../../utils/decisionSignalLabels';
import { STATUS_LABEL_KEYS, formatConfidence, formatDateTime, formatNumber } from './signalFormat';
import {
  buildTimelineData,
  getTimelineLegendStyle,
  type ActionFamily,
  type PointShape,
  type TimelineDatum,
} from '../../utils/decisionSignalTimeline';

const RANK_LABELS: Record<number, string> = {
  [-3]: 'sell',
  [-2]: 'reduce',
  [-1]: 'avoid',
  0: 'watch / alert',
  1: 'hold',
  2: 'add',
  3: 'buy',
};

export type DecisionSignalTimelineProps = {
  items: DecisionSignalItem[];
  selectedId?: number | null;
  loading?: boolean;
  error?: string | null;
  truncated?: boolean;
  onSelect: (item: DecisionSignalItem) => void;
};

type TimelineShapeProps = {
  cx?: number;
  cy?: number;
  payload?: TimelineDatum;
};

function getTimelineDatumFromClick(value: unknown): TimelineDatum | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as { item?: unknown; payload?: unknown };
  if (record.item && typeof record.item === 'object') return value as TimelineDatum;
  if (record.payload && typeof record.payload === 'object') return record.payload as TimelineDatum;
  return null;
}

/** A legend swatch drawn with the same shape, fill and stroke as the active points it explains. */
export const TimelineLegendSwatch: React.FC<{ family: ActionFamily; shape?: PointShape }> = ({ family, shape = 'circle' }) => {
  const { fill, stroke } = getTimelineLegendStyle(family);
  return (
    <svg width={10} height={10} viewBox="0 0 10 10" aria-hidden="true" data-testid={`timeline-legend-${family}${shape === 'diamond' ? '-diamond' : ''}`}>
      {shape === 'diamond' ? (
        <rect x={2} y={2} width={6} height={6} rx={1} fill={fill} stroke={stroke} strokeWidth={1} opacity={0.92} transform="rotate(45 5 5)" />
      ) : (
        <circle cx={5} cy={5} r={4} fill={fill} stroke={stroke} strokeWidth={1} opacity={0.92} />
      )}
    </svg>
  );
};

const TimelinePointShape: React.FC<TimelineShapeProps> = ({ cx = 0, cy = 0, payload }) => {
  if (!payload) return null;
  const opacity = payload.terminal ? 0.46 : 0.92;
  const statusRing = (
    <circle
      data-testid={`timeline-status-ring-${payload.item.id}`}
      cx={cx}
      cy={cy}
      r={payload.radius + 4}
      fill="none"
      stroke={payload.stroke}
      strokeDasharray={payload.statusDasharray}
      strokeWidth={1.5}
      opacity={payload.terminal ? 0.55 : 0.85}
    />
  );
  if (payload.shape === 'diamond') {
    const size = payload.radius;
    return (
      <g>
        {statusRing}
        <rect
          data-testid={`timeline-point-${payload.item.id}`}
          x={cx - size}
          y={cy - size}
          width={size * 2}
          height={size * 2}
          rx={2}
          fill={payload.fill}
          opacity={opacity}
          stroke={payload.stroke}
          strokeWidth={payload.strokeWidth}
          transform={`rotate(45 ${cx} ${cy})`}
        />
      </g>
    );
  }
  return (
    <g>
      {statusRing}
      <circle
        data-testid={`timeline-point-${payload.item.id}`}
        cx={cx}
        cy={cy}
        r={payload.radius}
        fill={payload.fill}
        opacity={opacity}
        stroke={payload.stroke}
        strokeWidth={payload.strokeWidth}
      />
    </g>
  );
};

type TimelineTooltipProps = {
  active?: boolean;
  payload?: Array<{ payload?: TimelineDatum }>;
};

export const TimelineTooltip: React.FC<TimelineTooltipProps> = ({ active, payload }) => {
  const { language, t } = useUiLanguage();
  const actionLabels = buildDecisionActionLabelMap(t);
  if (!active || !payload?.[0]?.payload) return null;
  const datum = payload[0].payload;
  const item = datum.item;
  const actionLabel = getDecisionActionLabel(
    item.action,
    item.actionLabel,
    null,
    t('decisionSignals.action'),
    actionLabels,
  ) ?? item.action;
  return (
    <div data-testid="timeline-tooltip" className="rounded-[var(--radius)] border border-border bg-card px-3 py-2 text-xs shadow-none">
      <div className="font-semibold text-foreground">{item.stockName || item.stockCode}</div>
      <div className="mt-2 grid gap-1 text-secondary-text">
        <span>{t('decisionSignals.createdAt')}: <span className="font-mono" data-figure="">{formatDateTime(item.createdAt, language)}</span></span>
        <span>{t('decisionSignals.action')}: {actionLabel}</span>
        <span>{t('decisionSignals.score')}: <span className="font-mono" data-figure="">{formatNumber(item.score)}</span></span>
        <span>{t('decisionSignals.confidence')}: <span className="font-mono" data-figure="">{formatConfidence(item.confidence)}</span></span>
        <span>{t('decisionSignals.horizon')}: {getDecisionSignalHorizonLabel(item.horizon, t)}</span>
        <span>{t('decisionSignals.status')}: {t(STATUS_LABEL_KEYS[item.status])}</span>
        <span>{t('decisionSignals.sourceReport')}: {item.sourceReportId ? `#${item.sourceReportId}` : <span className="text-muted-text">{MISSING_FIGURE}</span>}</span>
        <span>{t('decisionSignals.profile')}: {getDecisionSignalProfileLabel(item, t)}</span>
      </div>
    </div>
  );
};

export const DecisionSignalTimeline: React.FC<DecisionSignalTimelineProps> = ({
  items,
  selectedId = null,
  loading = false,
  error = null,
  truncated = false,
  onSelect,
}) => {
  const { language, t } = useUiLanguage();
  const data = buildTimelineData(items);
  const selectedDatum = selectedId === null ? null : data.find((datum) => datum.item.id === selectedId);
  const selectedIndex = selectedDatum?.index ?? null;

  if (loading) {
    return <p className="text-sm text-secondary-text">{t('common.loading')}...</p>;
  }

  if (error) {
    return <InlineAlert variant="danger" title={t('decisionSignals.timelineErrorTitle')} message={error} />;
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title={t('decisionSignals.timelineEmptyTitle')}
        description={t('decisionSignals.timelineEmptyDescription')}
      />
    );
  }

  return (
    <div className="space-y-3">
      {truncated ? (
        <InlineAlert
          variant="warning"
          title={t('decisionSignals.timelineTruncatedTitle')}
          message={t('decisionSignals.timelineTruncatedDescription')}
        />
      ) : null}
      <div className="h-[320px] min-h-[320px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 18, right: 40, bottom: 20, left: 4 }}>
            <CartesianGrid stroke="hsl(var(--border))" vertical={false} />
            <XAxis
              dataKey="x"
              type="number"
              domain={['dataMin', 'dataMax']}
              tickFormatter={(value) => formatDateTime(new Date(Number(value)).toISOString(), language)}
              tick={{ fontSize: 11, fill: 'currentColor', fontFamily: 'var(--font-mono-stack)' }}
              stroke="hsl(var(--muted-text))"
            />
            <YAxis
              dataKey="rank"
              type="number"
              domain={[-3.5, 3.5]}
              ticks={[-3, -2, -1, 0, 1, 2, 3]}
              tickFormatter={(value) => RANK_LABELS[Number(value)] ?? String(value)}
              tick={{ fontSize: 11, fill: 'currentColor' }}
              stroke="hsl(var(--muted-text))"
              width={76}
            />
            <ChartTooltip
              cursor={{ stroke: 'hsl(var(--input))', strokeDasharray: '3 3' }}
              content={(props: unknown) => <TimelineTooltip {...(props as TimelineTooltipProps)} />}
            />
            <Scatter
              data={data}
              dataKey="rank"
              isAnimationActive={false}
              onClick={(value: unknown) => {
                const datum = getTimelineDatumFromClick(value);
                if (datum) onSelect(datum.item);
              }}
              shape={(props: unknown) => <TimelinePointShape {...(props as TimelineShapeProps)} />}
            />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap gap-3 text-xs text-secondary-text">
        <span className="inline-flex items-center gap-1.5"><TimelineLegendSwatch family="bullish" />{t('decisionSignals.timelineFamilyBullish')}</span>
        <span className="inline-flex items-center gap-1.5"><TimelineLegendSwatch family="defensive" />{t('decisionSignals.timelineFamilyDefensive')}</span>
        <span className="inline-flex items-center gap-1.5"><TimelineLegendSwatch family="neutral" />{t('decisionSignals.timelineFamilyNeutral')}</span>
        <span className="inline-flex items-center gap-1.5"><TimelineLegendSwatch family="neutral" shape="diamond" />{t('decisionSignals.timelineAlertShape')}</span>
        {selectedIndex !== null ? <span>{t('decisionSignals.timelineSelected', { index: selectedIndex + 1 })}</span> : null}
      </div>
    </div>
  );
};
