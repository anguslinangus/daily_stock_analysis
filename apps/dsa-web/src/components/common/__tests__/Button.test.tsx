import { render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { Button, BUTTON_VARIANT_CLASSES } from '../Button';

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

  it.each(['primary', 'secondary', 'outline', 'ghost', 'danger', 'danger-subtle'] as const)(
    'gives the %s variant a pressed (:active) background or border without a hover media query',
    (variant) => {
      render(<Button variant={variant}>Press</Button>);

      const button = screen.getByRole('button', { name: 'Press' });
      expect(button.className).toMatch(/(?:^|\s)active:(?:bg|border)-/);
      expect(BUTTON_VARIANT_CLASSES[variant]).toMatch(/(?:^|\s)active:(?:bg|border)-/);
      expect(button.className).not.toMatch(/(?:^|\s)(?:hover|active):(?:-?translate|scale|shadow)/);
    },
  );

  it.each(['secondary', 'outline', 'ghost'] as const)('presses the neutral %s variant to --pressed', (variant) => {
    render(<Button variant={variant}>Neutral</Button>);

    expect(screen.getByRole('button', { name: 'Neutral' })).toHaveClass('active:bg-pressed', 'active:border-foreground/40');
  });

  it('stacks the rest label and the pending label in one grid cell so the width never changes', () => {
    const { rerender } = render(<Button isLoading={false} loadingText="Adding…">Add to watchlist</Button>);

    const button = screen.getByRole('button', { name: 'Add to watchlist' });
    const rest = screen.getByText('Add to watchlist');
    const pending = screen.getByText('Adding…');
    expect(rest.parentElement).toBe(pending.parentElement);
    expect(rest.parentElement).toHaveClass('grid');
    expect(rest).toHaveClass('col-start-1', 'row-start-1');
    expect(pending).toHaveClass('col-start-1', 'row-start-1', 'invisible');
    expect(rest).not.toHaveClass('invisible');
    expect(button).not.toHaveAttribute('aria-busy');

    rerender(<Button isLoading loadingText="Adding…">Add to watchlist</Button>);

    const busy = screen.getByRole('button', { name: 'Adding…' });
    expect(busy).toBe(button);
    expect(busy).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Add to watchlist')).toHaveClass('invisible');
    expect(screen.getByText('Adding…')).not.toHaveClass('invisible');
    expect(screen.getByText('Add to watchlist').parentElement).toBe(screen.getByText('Adding…').parentElement);
  });

  it('renders children directly when the caller manages no pending state', () => {
    render(<Button><span>Plain</span></Button>);

    expect(screen.getByText('Plain').parentElement).toBe(screen.getByRole('button', { name: 'Plain' }));
  });

  it('links a visible disabled reason through aria-describedby and keeps pointer events', () => {
    render(<Button disabled disabledReason="Enter a stock code first">Analyze</Button>);

    const button = screen.getByRole('button', { name: 'Analyze' });
    expect(button).toBeDisabled();
    const reasonId = button.getAttribute('aria-describedby');
    expect(reasonId).toBeTruthy();
    const reason = document.getElementById(reasonId as string);
    expect(reason).toHaveTextContent('Enter a stock code first');
    expect(reason).toBeVisible();
    expect(reason).toHaveClass('text-xs', 'text-muted-text');
    expect(button).toHaveAccessibleDescription('Enter a stock code first');
    expect(button.className).not.toMatch(/pointer-events-none/);
    expect(button).toHaveClass('disabled:cursor-not-allowed');
  });

  it('hides the disabled reason while the button is enabled and keeps an existing description', () => {
    render(
      <>
        <span id="hint">hint</span>
        <Button disabledReason="Enter a stock code first" aria-describedby="hint">Analyze</Button>
      </>,
    );

    const button = screen.getByRole('button', { name: 'Analyze' });
    expect(button).toHaveAttribute('aria-describedby', 'hint');
    expect(button).toHaveAccessibleDescription('hint');
    expect(document.querySelector('[data-disabled-reason]')).toBeNull();
    // The reserved line stays in the layout but is invisible and hidden from assistive tech.
    const placeholder = screen.getByText('Enter a stock code first');
    expect(placeholder).toHaveAttribute('aria-hidden', 'true');
    expect(placeholder).toHaveClass('invisible');
  });

  it('keeps the same wrapper and sibling structure when disabled toggles, so the layout never moves', () => {
    const { rerender, container } = render(
      <div data-testid="row"><Button disabled disabledReason="Choose a CSV file" wrapperClassName="flex-1">Parse</Button></div>,
    );
    const row = container.firstElementChild as HTMLElement;
    const wrapper = row.firstElementChild as HTMLElement;
    const button = screen.getByRole('button', { name: 'Parse' });
    expect(row.children).toHaveLength(1);
    expect(wrapper).toHaveClass('flex-1');
    expect(wrapper.children).toHaveLength(2);
    const reasonLine = wrapper.children[1] as HTMLElement;
    // The reason does not add to the wrapper's intrinsic width (the button keeps its own width).
    expect(reasonLine).toHaveClass('w-0', 'min-w-full');

    rerender(<div data-testid="row"><Button disabledReason={undefined} wrapperClassName="flex-1">Parse</Button></div>);
    expect(row.children).toHaveLength(1);
    expect(row.firstElementChild).toBe(wrapper);
    expect(screen.getByRole('button', { name: 'Parse' })).toBe(button);
    expect(wrapper.children).toHaveLength(2);
    expect(wrapper.children[1]).toBe(reasonLine);
    expect(reasonLine).toHaveClass('invisible');
    expect(reasonLine).toHaveTextContent('Choose a CSV file');

    rerender(<div data-testid="row"><Button disabled disabledReason="Choose a CSV file" wrapperClassName="flex-1">Parse</Button></div>);
    expect(row.firstElementChild).toBe(wrapper);
    expect(wrapper.children[1]).toBe(reasonLine);
    expect(reasonLine).not.toHaveClass('invisible');
  });

  it('floats an overlay reason under the button without taking layout space', () => {
    render(<Button disabled disabledReason="Enter a code" disabledReasonPlacement="overlay" wrapperClassName="shrink-0">Analyze</Button>);

    const button = screen.getByRole('button', { name: 'Analyze' });
    expect(button).toHaveAccessibleDescription('Enter a code');
    const reason = document.querySelector('[data-disabled-reason]') as HTMLElement;
    // From 768px it floats left of the button, centred in the row (never below the bar); below 768px it is
    // its own full-width row in the caller's flex row.
    expect(reason).toHaveClass('md:absolute', 'md:right-full', 'md:top-1/2', 'md:-translate-y-1/2', 'max-md:basis-full', 'max-md:order-last');
    expect(reason.className).not.toMatch(/md:top-full/);
    expect(reason.parentElement).toHaveClass('relative', 'shrink-0', 'max-md:contents');
  });

  it('keeps the overlay reason line reserved (invisible) after the button is enabled', () => {
    const { rerender } = render(<Button disabled disabledReason="Enter a code" disabledReasonPlacement="overlay">Analyze</Button>);
    const wrapper = screen.getByRole('button', { name: 'Analyze' }).parentElement as HTMLElement;
    const line = wrapper.children[1];

    rerender(<Button disabledReason={undefined} disabledReasonPlacement="overlay">Analyze</Button>);
    expect(wrapper.children[1]).toBe(line);
    expect(line).toHaveClass('invisible');
    expect(line).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('button', { name: 'Analyze' })).not.toHaveAttribute('aria-describedby');
  });

  it('renders no wrapper for a button that never takes a disabled reason', () => {
    const { container } = render(<Button disabled>Plain</Button>);

    expect(container.firstElementChild).toBe(screen.getByRole('button', { name: 'Plain' }));
  });

  it.each(['primary', 'secondary', 'outline', 'ghost', 'danger', 'danger-subtle'] as const)(
    'limits %s hover fills to enabled buttons',
    (variant) => {
      const hoverClasses = BUTTON_VARIANT_CLASSES[variant].split(/\s+/).filter((token) => token.includes('hover:'));
      expect(hoverClasses.length).toBeGreaterThan(0);
      for (const token of hoverClasses) expect(token, token).toMatch(/^enabled:hover:/);
    },
  );

  it('gives every size a 44px hit area below 768px', () => {
    render(<Button size="xsm">Tiny</Button>);

    expect(screen.getByRole('button', { name: 'Tiny' })).toHaveClass('max-md:min-h-11', 'max-md:min-w-11');
  });
});
