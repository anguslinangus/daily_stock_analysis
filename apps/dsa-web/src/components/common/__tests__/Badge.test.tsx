import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Badge } from '../Badge';

const VARIANTS = ['default', 'success', 'warning', 'danger', 'info', 'history'] as const;

describe('Badge', () => {
  it.each(VARIANTS)('draws the %s variant with a 1px border, 2px corners and no fill', (variant) => {
    render(<Badge variant={variant}>label</Badge>);
    const badge = screen.getByText('label');
    const classes = badge.className.split(/\s+/);
    expect(classes.filter((name) => name.startsWith('bg-'))).toEqual([]);
    expect(classes).toContain('border');
    expect(classes).toContain('rounded-[2px]');
    expect(classes).not.toContain('rounded-full');
  });

  it.each([
    ['success', 'text-success', 'border-success/40'],
    ['warning', 'text-warning', 'border-warning/40'],
    ['danger', 'text-danger', 'border-danger/40'],
    ['default', 'text-secondary-text', 'border-input'],
  ] as const)('colors the %s variant text and border from the same token', (variant, text, border) => {
    render(<Badge variant={variant}>tone</Badge>);
    expect(screen.getByText('tone')).toHaveClass(text, border);
  });
});
