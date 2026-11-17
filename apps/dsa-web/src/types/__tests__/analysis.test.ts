import { describe, expect, it } from 'vitest';
import { getSentimentColor } from '../analysis';

describe('getSentimentColor', () => {
  it('returns the neutral muted-text token for every score', () => {
    expect(getSentimentColor(10)).toBe('hsl(var(--muted-text))');
    expect(getSentimentColor(50)).toBe('hsl(var(--muted-text))');
    expect(getSentimentColor(90)).toBe('hsl(var(--muted-text))');
  });
});
