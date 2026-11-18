import { describe, expect, it } from 'vitest';
import type { DecisionSignalItem } from '../../types/decisionSignals';
import { getTimelineLegendStyle, getTimelinePointStyle } from '../decisionSignalTimeline';

const baseSignal: DecisionSignalItem = {
  id: 1,
  stockCode: 'PLTR',
  stockName: 'Palantir',
  market: 'us',
  sourceType: 'analysis',
  sourceReportId: 7,
  triggerSource: 'web',
  action: 'watch',
  confidence: 0.5,
  score: 50,
  horizon: '3d',
  planQuality: 'complete',
  status: 'active',
  createdAt: '2026-06-17T09:30:00',
  metadata: {},
};

describe('getTimelinePointStyle colours', () => {
  it('uses market-up for bullish actions and market-down for defensive actions', () => {
    const buy = getTimelinePointStyle({ ...baseSignal, action: 'buy' });
    const sell = getTimelinePointStyle({ ...baseSignal, action: 'sell' });
    expect(buy.fill).toBe('hsl(var(--market-up))');
    expect(buy.stroke).toBe('hsl(var(--market-up))');
    expect(sell.fill).toBe('hsl(var(--market-down))');
    expect(sell.stroke).toBe('hsl(var(--market-down))');
  });

  it('uses the neutral ink for neutral actions and muted text for terminal signals', () => {
    expect(getTimelinePointStyle({ ...baseSignal, action: 'watch' }).fill).toBe('hsl(var(--foreground))');
    expect(getTimelinePointStyle({ ...baseSignal, action: 'alert' }).stroke).toBe('hsl(var(--foreground))');
    expect(getTimelinePointStyle({ ...baseSignal, action: 'buy', status: 'expired' }).fill).toBe('hsl(var(--muted-text))');
  });

  it('never uses the selection hue for any action or status', () => {
    const actions = ['buy', 'add', 'hold', 'watch', 'alert', 'avoid', 'reduce', 'sell'] as const;
    const statuses = ['active', 'expired', 'invalidated', 'closed', 'archived'] as const;
    for (const action of actions) {
      for (const status of statuses) {
        const style = getTimelinePointStyle({ ...baseSignal, action, status });
        expect(style.fill).not.toContain('--primary');
        expect(style.stroke).not.toContain('--primary');
      }
    }
    expect(getTimelineLegendStyle('neutral')).toEqual({ fill: 'hsl(var(--foreground))', stroke: 'hsl(var(--foreground))' });
  });
});
