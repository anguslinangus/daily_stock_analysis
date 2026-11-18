/**
 * Pure helpers for the home K-line chart: moving averages, candle direction and price-axis ticks.
 */

export type CandleDirection = 'up' | 'down';

/**
 * Simple moving average of `values` over `window`, aligned with the input.
 * A point is null until `window` values exist up to and including it.
 */
export function computeSma(values: readonly number[], window: number): Array<number | null> {
  if (!Number.isInteger(window) || window <= 0) {
    return values.map(() => null);
  }
  const result: Array<number | null> = [];
  let sum = 0;
  for (let index = 0; index < values.length; index += 1) {
    sum += values[index];
    if (index >= window) {
      sum -= values[index - window];
    }
    result.push(index >= window - 1 ? sum / window : null);
  }
  return result;
}

/** A close equal to the open counts as up (hollow), like a doji on most charting software. */
export function toCandleDirection(bar: { open: number; close: number }): CandleDirection {
  return bar.close >= bar.open ? 'up' : 'down';
}

const NICE_STEPS = [1, 2, 2.5, 5, 10];

/**
 * Evenly spaced "nice" tick values inside [min, max], aiming for about `count` ticks.
 * Steps are 1, 2, 2.5 or 5 times a power of ten, so prices of tens or hundreds land on
 * integers or multiples of 0.5.
 */
export function pickTicks(min: number, max: number, count: number): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || count < 2) {
    return [];
  }
  if (max < min) {
    return pickTicks(max, min, count);
  }
  if (max === min) {
    return [min];
  }
  const rawStep = (max - min) / (count - 1);
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const step = (NICE_STEPS.find((candidate) => candidate * magnitude >= rawStep) ?? 10) * magnitude;
  const first = Math.ceil(min / step) * step;
  const ticks: number[] = [];
  // Round to the step's precision so 0.1 + 0.2 style drift never leaks into labels.
  const decimals = Math.max(0, -Math.floor(Math.log10(step)) + 1);
  for (let value = first; value <= max + step * 1e-9; value += step) {
    ticks.push(Number(value.toFixed(decimals)));
  }
  return ticks;
}
