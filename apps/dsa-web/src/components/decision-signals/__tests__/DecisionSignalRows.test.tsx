import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DecisionSignalItem } from '../../../types/decisionSignals';
import { DecisionSignalRows } from '../DecisionSignalRows';

const baseSignal: DecisionSignalItem = {
  id: 1,
  stockCode: '600519',
  stockName: '贵州茅台',
  market: 'cn',
  sourceType: 'analysis',
  triggerSource: 'web',
  action: 'buy',
  confidence: 0.645,
  score: 72,
  horizon: '3d',
  entryLow: 165.2,
  entryHigh: 168,
  stopLoss: null,
  targetPrice: 180,
  planQuality: 'complete',
  status: 'active',
  createdAt: '2026-06-17T09:30:00',
};

const second: DecisionSignalItem = { ...baseSignal, id: 2, stockCode: '000001', stockName: '平安银行', action: 'watch', score: null };

function mockViewport(width: number) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => {
      const max = /max-width:\s*(\d+)px/.exec(query);
      const min = /min-width:\s*(\d+)px/.exec(query);
      const matches = max ? width <= Number(max[1]) : min ? width >= Number(min[1]) : false;
      return {
        matches,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      };
    }),
  });
}

describe('DecisionSignalRows', () => {
  afterEach(() => {
    delete (window as { matchMedia?: unknown }).matchMedia;
  });

  it.each([
    { field: 'score', header: '评分', shown: '72' },
    { field: 'confidence', header: '置信度', shown: '64.5%' },
    { field: 'stop loss', header: '止损', shown: '—' },
    { field: 'entry range', header: '入场区间', shown: '165.2–168' },
  ])('formats $field as $shown in a right-aligned column at 1440px', ({ header, shown }) => {
    mockViewport(1440);
    render(<DecisionSignalRows items={[baseSignal]} onSelect={vi.fn()} />);
    const table = screen.getByRole('table');
    const headers = within(table).getAllByRole('columnheader');
    const columnIndex = headers.findIndex((cell) => cell.textContent === header);
    expect(columnIndex).toBeGreaterThan(-1);
    expect(headers[columnIndex]).toHaveClass('text-right');
    const cell = within(table).getAllByRole('row')[1].querySelectorAll('td')[columnIndex];
    expect(cell).toHaveClass('text-right');
    expect(cell).toHaveTextContent(shown);
    if (shown === '—') {
      expect(cell.querySelector('span')).toHaveClass('text-muted-text');
    } else {
      expect(cell.querySelector('[data-figure]')).toHaveClass('font-mono');
    }
  });

  it('renders nine columns at 1440px and five with a price subline at 1024px', () => {
    mockViewport(1440);
    const { unmount } = render(<DecisionSignalRows items={[baseSignal]} onSelect={vi.fn()} />);
    expect(screen.getAllByRole('columnheader')).toHaveLength(9);
    unmount();
    mockViewport(1024);
    render(<DecisionSignalRows items={[baseSignal]} onSelect={vi.fn()} />);
    expect(screen.getAllByRole('columnheader')).toHaveLength(5);
    const row = screen.getAllByRole('row')[1];
    const firstCell = row.querySelector('td') as HTMLElement;
    expect(firstCell).toHaveTextContent('165.2–168');
    // Action and status badges share one unwrapped line; focus outlines the whole row.
    expect(row.querySelectorAll('td')[1].firstElementChild).toHaveClass('flex-nowrap', 'whitespace-nowrap');
    expect(row.className).toContain('has-[button:focus-visible]:outline-ring');
  });

  it('marks the open row and opens a row with Enter on its button', () => {
    mockViewport(1440);
    const onSelect = vi.fn();
    render(<DecisionSignalRows items={[baseSignal, second]} selectedId={2} onSelect={onSelect} />);
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows[0]).toHaveAttribute('aria-selected', 'false');
    expect(rows[1]).toHaveAttribute('aria-selected', 'true');
    expect(rows[1]).toHaveClass('bg-hover');
    expect(rows[1].querySelector('td')?.className).toContain('inset_1px_0_0_hsl(var(--primary))');
    expect(rows[1].className).not.toMatch(/bg-primary/);

    const button = screen.getByRole('button', { name: '查看 贵州茅台 决策信号详情' });
    button.focus();
    fireEvent.keyDown(button, { key: 'Enter' });
    fireEvent.click(button);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(baseSignal);
  });

  it('renders two-line list rows below 768px', () => {
    mockViewport(390);
    const onSelect = vi.fn();
    const { container } = render(<DecisionSignalRows items={[baseSignal, second]} selectedId={1} onSelect={onSelect} />);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    const list = container.querySelector('ul') as HTMLElement;
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveAttribute('aria-selected', 'true');
    expect(items[0]).toHaveTextContent('贵州茅台');
    expect(items[0]).toHaveTextContent('600519');
    expect(items[1]).toHaveTextContent('—');
    fireEvent.click(within(items[1]).getByRole('button'));
    expect(onSelect).toHaveBeenCalledWith(second);
  });
});
