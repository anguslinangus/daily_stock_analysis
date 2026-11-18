import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmptyState } from '../EmptyState';

describe('EmptyState', () => {
  it('keeps the default variant class list unchanged', () => {
    const { container } = render(
      <EmptyState title="暂无数据" description="说明" icon={<svg data-testid="icon" />} action={<button type="button">动作</button>} />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toBe('rounded-[var(--radius)] border border-dashed border-border/60 bg-card/50 px-6 py-10 text-center');
    expect(root.querySelector('h3')?.className).toBe('text-base font-semibold text-foreground');
    expect(screen.getByTestId('icon')).toBeInTheDocument();
  });

  it('renders the desk variant left-aligned in a solid box without an icon tile', () => {
    const { container } = render(
      <EmptyState
        variant="desk"
        title="开始分析"
        description="在上方输入股票代码"
        icon={<svg data-testid="icon" />}
        action={<button type="button">输入代码</button>}
      />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveAttribute('data-variant', 'desk');
    expect(root).toHaveClass('border', 'border-border', 'bg-card', 'text-left', 'rounded-[var(--radius)]');
    expect(root.className).not.toMatch(/border-dashed|text-center/);
    expect(screen.queryByTestId('icon')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '开始分析' })).toHaveClass('text-sm', 'font-semibold');
    expect(screen.getByText('在上方输入股票代码')).toHaveClass('text-[13px]', 'text-secondary-text');
    expect(screen.getByRole('button', { name: '输入代码' }).parentElement).toHaveClass('justify-start');
  });

  it('renders the title as h3 by default and as the requested heading level with titleAs', () => {
    const { rerender, container } = render(<EmptyState variant="desk" title="找不到這個頁面" />);
    expect(container.querySelector('h3')).toHaveTextContent('找不到這個頁面');
    rerender(<EmptyState variant="desk" titleAs="h1" title="找不到這個頁面" />);
    expect(screen.getByRole('heading', { level: 1, name: '找不到這個頁面' })).toBeInTheDocument();
    expect(container.querySelector('h3')).toBeNull();
    rerender(<EmptyState title="暂无" />);
    expect(container.querySelector('h3')).toHaveTextContent('暂无');
  });
});
