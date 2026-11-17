import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ScoreGauge } from '../ScoreGauge';

describe('ScoreGauge', () => {
  it('renders a single-hue arc without gradients or glow filters', () => {
    const { container } = render(<ScoreGauge score={42} />);

    expect(container.querySelector('linearGradient')).toBeNull();
    expect(container.querySelector('filter')).toBeNull();
    expect(screen.getByTestId('score-gauge-arc')).toHaveAttribute('stroke', 'hsl(var(--primary))');
  });
});
