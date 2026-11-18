import { describe, expect, it } from 'vitest';
import { computeSma, pickTicks, toCandleDirection } from '../kline';

describe('computeSma', () => {
  it('omits points before the window fills (spec: closes 10–15, MA5)', () => {
    expect(computeSma([10, 11, 12, 13, 14, 15], 5)).toEqual([null, null, null, null, 12, 13]);
  });

  it('returns all nulls when there are fewer values than the window', () => {
    expect(computeSma([1, 2, 3], 5)).toEqual([null, null, null]);
  });

  it('treats an invalid window as no average', () => {
    expect(computeSma([1, 2], 0)).toEqual([null, null]);
  });
});

describe('toCandleDirection', () => {
  it.each([
    [171.74, 167.99, 'down'],
    [168.21, 168.82, 'up'],
    [170, 170, 'up'],
  ] as const)('open %s close %s is %s', (open, close, direction) => {
    expect(toCandleDirection({ open, close })).toBe(direction);
  });
});

describe('pickTicks', () => {
  it('picks integer steps for a price range in the hundreds', () => {
    const ticks = pickTicks(152.6, 212.94, 6);
    expect(ticks).toEqual([160, 180, 200]);
  });

  it('keeps every tick inside the range and evenly spaced', () => {
    const ticks = pickTicks(164.75, 172.28, 5);
    expect(ticks.length).toBeGreaterThanOrEqual(3);
    expect(ticks.every((tick) => tick >= 164.75 && tick <= 172.28)).toBe(true);
    const steps = ticks.slice(1).map((tick, index) => +(tick - ticks[index]).toFixed(6));
    expect(new Set(steps).size).toBe(1);
    expect(ticks.every((tick) => Number.isInteger(tick * 2))).toBe(true);
  });

  it('handles small prices without floating-point drift', () => {
    expect(pickTicks(2.91, 3.32, 5)).toEqual([3, 3.2]);
    expect(pickTicks(0.1, 0.3, 3)).toEqual([0.1, 0.2, 0.3]);
  });

  it('returns a single tick for a flat range', () => {
    expect(pickTicks(5, 5, 5)).toEqual([5]);
  });
});
