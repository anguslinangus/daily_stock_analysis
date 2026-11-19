import React, { useId, useState } from 'react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { cn } from '../../utils/cn';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'danger-subtle';
  size?: 'xsm' | 'sm' | 'md' | 'lg' | 'xl';
  /**
   * Pending state. Passing the prop (even `false`) reserves room for the loading label, so the
   * button keeps the same width while the request is pending.
   */
  isLoading?: boolean;
  /** Loading label naming the action in progress (for example 加入中…); defaults to the generic 處理中… */
  loadingText?: string;
  /**
   * Why the button is disabled, shown as visible muted text under the button and linked through
   * `aria-describedby`. Only shown while the button is disabled and not loading.
   *
   * Passing the prop at all (even `undefined` while enabled) wraps the button in a stable container,
   * so toggling `disabled` never adds or removes a sibling in the caller's layout.
   */
  disabledReason?: string;
  /**
   * Where the reason sits. `below` (default) keeps a reserved line under the button, so nothing moves
   * when the reason appears. `overlay` is for dense single-row bars (the shell top bar): from 768px it
   * floats just left of the button, vertically centred, without taking space; below 768px the wrapper dissolves (`display: contents`)
   * and the reason becomes its own reserved full-width row at the end of the caller's flex row, which
   * must wrap (`max-md:flex-wrap`). Either way the line is reserved, so toggling never moves anything.
   */
  disabledReasonPlacement?: 'below' | 'overlay';
  /** Layout classes for the wrapper rendered when `disabledReason` is passed (for example `flex-1`, `shrink-0`). */
  wrapperClassName?: string;
}

// Below 768px every size presents at least a 44×44 hit area (touch targets).
const BUTTON_SIZE_STYLES = {
  xsm: 'h-6 rounded-[var(--radius)] px-2 text-sm',
  sm: 'h-9 rounded-[var(--radius)] px-3 text-sm',
  md: 'h-10 rounded-[var(--radius)] px-4 text-sm',
  lg: 'h-11 rounded-[var(--radius)] px-5 text-sm',
  xl: 'h-12 rounded-[var(--radius)] px-6 text-sm',
} as const;

// Night desk: the primary action is an inverse neutral button; the selection hue never fills a control.
// Pressed styles use `active:` without a hover media query so they also show on touch screens.
// Hover fills use `enabled:hover:` so a disabled button never lights up under the pointer.
const PRIMARY_STYLES = 'border border-foreground bg-foreground text-background enabled:hover:border-foreground/88 enabled:hover:bg-foreground/88 active:border-foreground/78 active:bg-foreground/78';
const NEUTRAL_STYLES = 'border border-input bg-transparent text-foreground enabled:hover:bg-hover active:border-foreground/40 active:bg-pressed';
// The danger fill steps toward --foreground (darker by day, lighter at night) so its label keeps AA contrast.
const DANGER_STYLES = 'border border-danger bg-danger text-destructive-foreground enabled:hover:border-[color-mix(in_srgb,hsl(var(--destructive))_88%,hsl(var(--foreground)))] enabled:hover:bg-[color-mix(in_srgb,hsl(var(--destructive))_88%,hsl(var(--foreground)))] active:border-[color-mix(in_srgb,hsl(var(--destructive))_76%,hsl(var(--foreground)))] active:bg-[color-mix(in_srgb,hsl(var(--destructive))_76%,hsl(var(--foreground)))]';

const BUTTON_VARIANT_STYLES = {
  primary: PRIMARY_STYLES,
  secondary: NEUTRAL_STYLES,
  outline: NEUTRAL_STYLES,
  ghost: 'border border-transparent bg-transparent text-secondary-text enabled:hover:border-input enabled:hover:bg-hover enabled:hover:text-foreground active:border-foreground/40 active:bg-pressed active:text-foreground',
  danger: DANGER_STYLES,
  'danger-subtle': 'border border-danger/60 bg-danger/10 text-danger enabled:hover:bg-danger/15 active:border-danger active:bg-danger/25',
} as const;

/** Variant class lists, exported for the interaction feedback governance test. */
export const BUTTON_VARIANT_CLASSES: Readonly<Record<keyof typeof BUTTON_VARIANT_STYLES, string>> = BUTTON_VARIANT_STYLES;

const LAYER = 'col-start-1 row-start-1 inline-flex items-center justify-center gap-2';

const Spinner: React.FC = () => (
  <svg
    className="h-4 w-4 motion-safe:animate-spin text-current"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    />
  </svg>
);

/**
 * Button component with multiple variants and terminal-inspired styling.
 */
export const Button: React.FC<ButtonProps> = (allProps) => {
  const {
    children,
    variant = 'primary',
    size = 'md',
    isLoading: isLoadingProp,
    loadingText,
    disabledReason,
    disabledReasonPlacement = 'below',
    wrapperClassName,
    className = '',
    disabled,
    type = 'button',
    'aria-describedby': describedBy,
    ...props
  } = allProps;
  const { t } = useUiLanguage();
  const reasonId = useId();
  // Callers pass `disabledReason={cond ? text : undefined}`; the key being present marks a button whose
  // reason can come and go, so it always gets the same wrapper.
  const hasReasonSlot = Object.prototype.hasOwnProperty.call(allProps, 'disabledReason');
  // The last reason seen keeps the reserved `below` line the same height after the reason clears.
  const [lastReason, setLastReason] = useState(disabledReason ?? '');
  if (disabledReason && disabledReason !== lastReason) setLastReason(disabledReason);
  const isLoading = Boolean(isLoadingProp);
  // A caller that manages a pending state passes `isLoading` (or a `loadingText`); stack both labels in one
  // grid cell so the wider one sets the width and the button never changes size while pending.
  const reservesPendingLabel = isLoadingProp !== undefined || loadingText !== undefined;
  const isDisabled = Boolean(disabled) || isLoading;
  const showReason = Boolean(disabledReason) && Boolean(disabled) && !isLoading;
  const ariaDescribedBy = [describedBy, showReason ? reasonId : undefined].filter(Boolean).join(' ') || undefined;
  const pendingLabel = (
    <>
      <Spinner />
      {loadingText ?? t('common.processing')}
    </>
  );

  const button = (
    <button
      type={type}
      aria-busy={isLoading || undefined}
      aria-describedby={ariaDescribedBy}
      data-variant={variant}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-2 font-medium transition-colors duration-200',
        'max-md:min-h-11 max-md:min-w-11',
        'disabled:cursor-not-allowed disabled:opacity-50',
        BUTTON_SIZE_STYLES[size],
        BUTTON_VARIANT_STYLES[variant],
        className,
      )}
      disabled={isDisabled}
      {...props}
    >
      {reservesPendingLabel ? (
        <span className="grid">
          <span className={cn(LAYER, isLoading && 'invisible')} aria-hidden={isLoading || undefined}>
            {children}
          </span>
          <span className={cn(LAYER, !isLoading && 'invisible')} aria-hidden={!isLoading || undefined}>
            {pendingLabel}
          </span>
        </span>
      ) : (
        children
      )}
    </button>
  );

  if (!hasReasonSlot) {
    return button;
  }

  if (disabledReasonPlacement === 'overlay') {
    return (
      <span className={cn('relative inline-flex max-md:contents', wrapperClassName)} data-disabled-reason-wrapper="">
        {button}
        <span
          id={showReason ? reasonId : undefined}
          data-disabled-reason={showReason ? '' : undefined}
          aria-hidden={showReason ? undefined : true}
          className={cn(
            'text-xs leading-4 text-muted-text',
            'max-md:order-last max-md:block max-md:basis-full',
            // From 768px: vertically centred just left of the button, inside the end of the field before it (clear of
            // its 1px border; the caller reserves that space with padding), so it stays inside a single-row bar and
            // never crosses the bar's bottom border.
            'md:pointer-events-none md:absolute md:right-full md:top-1/2 md:z-10 md:mr-[18px] md:-translate-y-1/2 md:whitespace-nowrap',
            !showReason && 'invisible',
          )}
        >
          {showReason ? disabledReason : lastReason || '\u00a0'}
        </span>
      </span>
    );
  }

  // `below`: the reason line is always in the flow (invisible while not needed) and is kept out of the
  // wrapper's intrinsic width (`w-0 min-w-full`), so neither the button's size nor its neighbours move.
  return (
    <span className={cn('inline-flex flex-col items-stretch gap-1', wrapperClassName)} data-disabled-reason-wrapper="">
      {button}
      <span
        id={showReason ? reasonId : undefined}
        data-disabled-reason={showReason ? '' : undefined}
        aria-hidden={showReason ? undefined : true}
        className={cn('block w-0 min-w-full text-xs leading-4 text-muted-text', !showReason && 'invisible')}
      >
        {showReason ? disabledReason : lastReason || '\u00a0'}
      </span>
    </span>
  );
};
