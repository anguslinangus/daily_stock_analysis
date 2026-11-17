import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MarketClock } from '../MarketClock';
import { ShellSlotProvider, useShellSlot, useShellSlotContent } from '../ShellSlotContext';


describe('MarketClock', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ['2026-11-16T09:54:00Z', '04:54', '17:54'],
    ['2026-07-01T13:30:00Z', '09:30', '21:30'],
  ])('shows New York and Taipei time for %s', (instant, newYork, taipei) => {
    const fixed = new Date(instant);
    const { container } = render(<MarketClock now={() => fixed} />);

    const times = Array.from(container.querySelectorAll('time'));
    expect(times.map((node) => node.textContent)).toEqual([newYork, taipei]);
    times.forEach((node) => expect(node).toHaveAttribute('dateTime', fixed.toISOString()));
    times.forEach((node) => expect(node).toHaveClass('font-mono', 'tabular-nums'));
    expect(screen.getByRole('group', { name: '市场时间' })).toHaveTextContent(`美东 ${newYork}`);
    expect(screen.getByRole('group', { name: '市场时间' })).toHaveTextContent(`台北 ${taipei}`);
  });

  it('refreshes every 30 seconds', () => {
    vi.useFakeTimers();
    let current = new Date('2026-11-16T09:54:00Z');
    const { container } = render(<MarketClock now={() => current} />);
    expect(container.querySelector('time')?.textContent).toBe('04:54');

    current = new Date('2026-11-16T09:55:00Z');
    act(() => {
      vi.advanceTimersByTime(30_000);
    });

    expect(container.querySelector('time')?.textContent).toBe('04:55');
  });
});

describe('ShellSlotContext', () => {
  const Slot = () => <div data-testid="slot">{useShellSlotContent()}</div>;
  const Page = ({ node }: { node: React.ReactNode | null }) => {
    const { setSlot } = useShellSlot();
    return <button type="button" onClick={() => setSlot(node)}>place</button>;
  };

  it('renders what the page places and clears on null', () => {
    const { rerender } = render(
      <ShellSlotProvider><Slot /><Page node={<span>page control</span>} /></ShellSlotProvider>,
    );
    expect(screen.getByTestId('slot')).toBeEmptyDOMElement();

    act(() => screen.getByRole('button', { name: 'place' }).click());
    expect(screen.getByTestId('slot')).toHaveTextContent('page control');

    rerender(<ShellSlotProvider><Slot /><Page node={null} /></ShellSlotProvider>);
    act(() => screen.getByRole('button', { name: 'place' }).click());
    expect(screen.getByTestId('slot')).toBeEmptyDOMElement();
  });
});

