import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FigureStrip } from '../FigureStrip';

const items = [
  { key: 'win', label: '胜率', value: '62.5%', lead: true },
  { key: 'dir', label: '方向准确率', value: '58.0%' },
  { key: 'ret', label: '平均报酬', value: '+1.20%' },
  { key: 'sl', label: '停损触发率', value: '—', hint: '无样本' },
];

describe('FigureStrip', () => {
  it('renders a dl with one cell per item, a 30px lead and 20px siblings', () => {
    const { container } = render(<FigureStrip items={items} ariaLabel="整体表现" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.tagName).toBe('DL');
    expect(root).toHaveAttribute('data-figure-strip');
    expect(root).toHaveAttribute('aria-label', '整体表现');
    expect(root).toHaveClass('rounded-[var(--radius)]', 'border', 'border-border');
    const cells = root.querySelectorAll(':scope > [data-figure-cell]');
    expect(cells).toHaveLength(4);
    const values = Array.from(cells).map((cell) => cell.querySelector('dd[data-figure]') as HTMLElement);
    expect(values[0]).toHaveClass('text-[30px]', 'font-mono');
    values.slice(1).forEach((value) => {
      expect(value).toHaveClass('text-[20px]', 'font-mono');
      expect(value).not.toHaveClass('text-[30px]');
    });
    expect(cells[0].querySelector('dt')).toHaveClass('text-xs', 'text-muted-text');
  });

  it('spans the lead and an odd tail across both phone columns and resets them at 768px', () => {
    const { container } = render(<FigureStrip items={items} ariaLabel="整体表现" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveClass('grid-cols-2', 'md:grid-flow-col', 'md:auto-cols-fr');
    const cells = Array.from(root.querySelectorAll<HTMLElement>('[data-figure-cell]'));
    expect(cells[0]).toHaveClass('col-span-2', 'md:col-span-1');
    expect(cells[1]).not.toHaveClass('col-span-2');
    expect(cells[2]).not.toHaveClass('col-span-2');
    expect(cells[3]).toHaveClass('col-span-2', 'md:col-span-1');
  });

  it('does not span the tail when the remaining cells are even', () => {
    const { container } = render(<FigureStrip items={items.slice(0, 3)} ariaLabel="x" />);
    const cells = Array.from(container.querySelectorAll<HTMLElement>('[data-figure-cell]'));
    expect(cells[2]).not.toHaveClass('col-span-2');
  });

  it('is one equal-width row from 768px unless a column count is given', () => {
    const { container, rerender } = render(<FigureStrip items={items} ariaLabel="x" />);
    const root = () => container.firstElementChild as HTMLElement;
    expect(root()).toHaveClass('md:grid-flow-col', 'md:auto-cols-fr', 'md:grid-cols-none');
    rerender(<FigureStrip items={items} ariaLabel="x" columns={4} />);
    expect(root()).toHaveClass('md:grid-flow-row', 'md:grid-cols-4');
    expect(root()).not.toHaveClass('md:grid-flow-col');
    expect(root()).not.toHaveClass('md:grid-cols-none');
  });
});
