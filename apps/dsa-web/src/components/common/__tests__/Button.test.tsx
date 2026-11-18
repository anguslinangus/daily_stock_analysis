import { render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { Button } from '../Button';

describe('Button', () => {
  it('renders children', () => {
    render(<Button>Click me</Button>);

    expect(screen.getByRole('button', { name: 'Click me' })).toBeInTheDocument();
  });

  it('uses button type by default and exposes the selected variant', () => {
    render(<Button variant="danger">Delete</Button>);

    const button = screen.getByRole('button', { name: 'Delete' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('data-variant', 'danger');
    expect(button.className).toContain('bg-danger');
  });

  it('disables the button when loading and shows loading text', () => {
    render(<Button isLoading loadingText="Saving">Save</Button>);

    const button = screen.getByRole('button', { name: /saving/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Saving')).toBeInTheDocument();
    // The spinner only turns when the user has not asked for reduced motion.
    const spinner = button.querySelector('svg');
    expect(spinner).toHaveClass('motion-safe:animate-spin');
    expect(spinner).not.toHaveClass('animate-spin');
  });

  it('renders the primary variant as an inverse neutral button without the selection hue', () => {
    render(<Button>Analyze</Button>);

    const button = screen.getByRole('button', { name: 'Analyze' });
    expect(button).toHaveAttribute('data-variant', 'primary');
    expect(button).toHaveClass('bg-foreground', 'text-background', 'border-foreground');
    expect(button.className).not.toMatch(/\bbg-primary\b/);
  });

  it.each(['secondary', 'outline'] as const)('draws the %s variant with a neutral --input border', (variant) => {
    render(<Button variant={variant}>Neutral</Button>);

    const button = screen.getByRole('button', { name: 'Neutral' });
    expect(button).toHaveClass('border-input', 'bg-transparent', 'text-foreground');
    expect(button.className).not.toMatch(/\bbg-primary\b/);
  });

  it('supports the danger-subtle variant', () => {
    render(<Button variant="danger-subtle">Bulk Delete</Button>);

    const button = screen.getByRole('button', { name: 'Bulk Delete' });
    expect(button).toHaveAttribute('data-variant', 'danger-subtle');
    expect(button.className).toContain('border-danger/60');
    expect(button.className).toContain('bg-danger/10');
  });

  it.each(['primary', 'secondary', 'outline', 'ghost', 'danger', 'danger-subtle'] as const)(
    'offers the %s variant',
    (variant) => {
      render(<Button variant={variant}>Variant</Button>);

      const button = screen.getByRole('button', { name: 'Variant' });
      expect(button).toHaveAttribute('data-variant', variant);
      expect(button.className).not.toMatch(/var\(--(home-action|settings)/);
    },
  );

  it('narrows the variant type to exactly the six night desk variants', () => {
    // Checked by `tsc -b`: retired settings/action/home-action variants no longer type-check.
    expectTypeOf<NonNullable<ComponentProps<typeof Button>['variant']>>().toEqualTypeOf<
      'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'danger-subtle'
    >();
  });
});
