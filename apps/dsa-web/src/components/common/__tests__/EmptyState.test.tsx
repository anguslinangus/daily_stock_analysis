import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmptyState } from '../EmptyState';

describe('EmptyState', () => {
  it('has a single rendering: left-aligned solid box with data-variant="desk" and no icon', () => {
    const { container } = render(
      <EmptyState
        title="开始分析"
        description="在上方输入股票代码"
        action={<button type="button">输入代码</button>}
      />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveAttribute('data-variant', 'desk');
    expect(root).toHaveClass('border', 'border-border', 'bg-card', 'text-left', 'rounded-[var(--radius)]');
    expect(root.className).not.toMatch(/border-dashed|text-center/);
    expect(root.querySelector('svg')).toBeNull();
    expect(screen.getByRole('heading', { name: '开始分析' })).toHaveClass('text-sm', 'font-semibold');
    expect(screen.getByText('在上方输入股票代码')).toHaveClass('text-[13px]', 'text-secondary-text');
    expect(screen.getByRole('button', { name: '输入代码' }).parentElement).toHaveClass('justify-start');
  });

  it('renders the title as h3 by default and as the requested heading level with titleAs', () => {
    const { rerender, container } = render(<EmptyState title="找不到這個頁面" />);
    expect(container.querySelector('h3')).toHaveTextContent('找不到這個頁面');
    rerender(<EmptyState titleAs="h1" title="找不到這個頁面" />);
    expect(screen.getByRole('heading', { level: 1, name: '找不到這個頁面' })).toBeInTheDocument();
    expect(container.querySelector('h3')).toBeNull();
  });
});
