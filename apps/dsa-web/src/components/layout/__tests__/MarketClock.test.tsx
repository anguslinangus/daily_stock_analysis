import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import type { MarketPhaseSummary, MarketPhaseValue } from '../../../types/analysis';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import { MarketClock } from '../MarketClock';
import { ShellSlotProvider, useSetShellMarketPhase, useShellSlot, useShellSlotContent } from '../ShellSlotContext';

const phaseSummary = (phase: MarketPhaseValue, market = 'us'): MarketPhaseSummary => ({ market, phase, warnings: [] });
const FIXED = new Date('2026-11-16T09:54:00Z');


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


describe('MarketClock phase label', () => {
  afterEach(() => {
    window.localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
  });

  const renderZhTw = (node: React.ReactElement) => {
    window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh-TW');
    return render(<UiLanguageProvider>{node}</UiLanguageProvider>);
  };

  it('shows 報告時 US · 盤前 before the zone times in zh-TW', () => {
    renderZhTw(<MarketClock now={() => FIXED} phase={phaseSummary('premarket')} />);
    const group = screen.getByRole('group', { name: /^市場時間/ });
    expect(group.textContent?.startsWith('報告時 US · 盤前')).toBe(true);
    expect(group).toHaveTextContent('美東 04:54');
  });

  it.each([
    ['intraday', 'bg-[hsl(var(--market-up))]'],
    ['premarket', 'bg-[hsl(var(--color-warning))]'],
    ['postmarket', 'bg-[hsl(var(--color-warning))]'],
    ['non_trading', 'bg-muted-text'],
    ['unknown', 'bg-muted-text'],
  ] as const)('colours the %s dot with %s', (phase, className) => {
    const { container } = renderZhTw(<MarketClock now={() => FIXED} phase={phaseSummary(phase)} />);
    const dot = container.querySelector('[data-phase-dot]');
    expect(dot).toHaveClass('h-1.5', 'w-1.5', className);
  });

  it('keeps only the dot visible from 768px to 1179px and names the phase on the group', () => {
    renderZhTw(<MarketClock now={() => FIXED} phase={phaseSummary('premarket')} />);
    expect(screen.getByRole('group', { name: '市場時間・報告時 US · 盤前' })).toBeInTheDocument();
    const text = screen.getByText('報告時 US · 盤前');
    expect(text).toHaveClass('sr-only', 'min-[1180px]:not-sr-only');
  });

  it('hides Taipei below 1180px while keeping New York', () => {
    const { container } = renderZhTw(<MarketClock now={() => FIXED} phase={phaseSummary('premarket')} />);
    const zones = [...container.querySelectorAll('time')].map((node) => node.parentElement);
    expect(zones[0]).not.toHaveClass('hidden');
    expect(zones[1]).toHaveClass('hidden', 'min-[1180px]:inline');
  });

  it('reads the phase from the shell context and drops it when cleared', () => {
    const Page = () => {
      const setPhase = useSetShellMarketPhase();
      return (
        <>
          <button type="button" onClick={() => setPhase(phaseSummary('premarket'))}>set</button>
          <button type="button" onClick={() => setPhase(null)}>clear</button>
        </>
      );
    };
    renderZhTw(
      <ShellSlotProvider>
        <MarketClock now={() => FIXED} />
        <Page />
      </ShellSlotProvider>,
    );
    expect(screen.queryByTestId('market-clock-phase')).not.toBeInTheDocument();
    act(() => screen.getByRole('button', { name: 'set' }).click());
    expect(screen.getByTestId('market-clock-phase')).toHaveTextContent('報告時 US · 盤前');
    act(() => screen.getByRole('button', { name: 'clear' }).click());
    expect(screen.queryByTestId('market-clock-phase')).not.toBeInTheDocument();
  });
});
