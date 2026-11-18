import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AllocationBarList } from '../AllocationBarList';
import { buildAllocationRows } from '../../../utils/allocation';

const rows = buildAllocationRows([
  { name: '半導體', value: 42 },
  { name: '金融', value: 18.5 },
  { name: '其他產業', value: 0 },
]);

describe('AllocationBarList', () => {
  it('draws only the largest bar in the selection hue and no bar for a zero weight', () => {
    const { container } = render(<AllocationBarList rows={rows} emphasis="largest" barHeight={6} ariaLabel="集中度" />);
    const items = container.querySelectorAll('[data-allocation-row]');
    expect(items).toHaveLength(3);
    expect(screen.getByRole('list', { name: '集中度' })).toBeInTheDocument();
    expect(items[0].querySelector('[data-bar]')).toHaveClass('bg-primary');
    expect(items[1].querySelector('[data-bar]')).toHaveClass('bg-muted-text');
    expect(items[1].querySelector('[data-bar]')).not.toHaveClass('bg-primary');
    expect(items[2].querySelector('[data-bar]')).toBeNull();
    expect((items[0].querySelector('[data-bar]') as HTMLElement).style.width).toBe('42%');
    expect((items[0].querySelector('[aria-hidden="true"]') as HTMLElement).style.height).toBe('6px');
    const figures = [...container.querySelectorAll('[data-figure]')].map((node) => node.textContent);
    expect(figures).toEqual(['42.0%', '18.5%', '0.0%']);
    expect(container.querySelector('[data-figure]')).toHaveClass('font-mono');
  });

  it('keeps every bar grey with emphasis none', () => {
    const { container } = render(<AllocationBarList rows={rows} emphasis="none" barHeight={4} ariaLabel="曝險" />);
    expect(container.querySelectorAll('.bg-primary')).toHaveLength(0);
    expect((container.querySelector('[aria-hidden="true"]') as HTMLElement).style.height).toBe('4px');
  });

  it('keeps every bar grey and 6px tall by default', () => {
    const { container } = render(<AllocationBarList rows={rows} ariaLabel="預設" />);
    expect(container.querySelectorAll('.bg-primary')).toHaveLength(0);
    expect(container.querySelectorAll('[data-bar].bg-muted-text')).toHaveLength(2);
    expect((container.querySelector('[aria-hidden="true"]') as HTMLElement).style.height).toBe('6px');
  });

  it('never emphasizes an 其他 row even when it is first', () => {
    const { container } = render(
      <AllocationBarList rows={[{ name: '其他', weightPct: 60, isOther: true }]} emphasis="largest" ariaLabel="x" />,
    );
    expect(container.querySelectorAll('.bg-primary')).toHaveLength(0);
  });
});
