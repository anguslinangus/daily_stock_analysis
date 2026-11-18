import React from 'react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { cn } from '../../utils/cn';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'danger-subtle' | 'settings-primary' | 'settings-secondary' | 'action-primary' | 'action-secondary' | 'home-action-ai' | 'home-action-report';
  size?: 'xsm' | 'sm' | 'md' | 'lg' | 'xl';
  isLoading?: boolean;
  /** Custom loading text. */
  loadingText?: string;
}

const BUTTON_SIZE_STYLES = {
  xsm: 'h-6 rounded-[var(--radius)] px-2 text-sm',
  sm: 'h-9 rounded-[var(--radius)] px-3 text-sm',
  md: 'h-10 rounded-[var(--radius)] px-4 text-sm',
  lg: 'h-11 rounded-[var(--radius)] px-5 text-sm',
  xl: 'h-12 rounded-[var(--radius)] px-6 text-sm',
} as const;

const ACTION_AI_STYLES = 'bg-[var(--home-action-ai-bg)] border border-[var(--home-action-ai-border)] text-[var(--home-action-ai-text)] hover:bg-[var(--home-action-ai-hover-bg)]';
const ACTION_REPORT_STYLES = 'bg-[var(--home-action-report-bg)] border border-[var(--home-action-report-border)] text-[var(--home-action-report-text)] hover:bg-[var(--home-action-report-hover-bg)]';

// Night desk: the primary action is an inverse neutral button; the selection hue never fills a control.
const PRIMARY_STYLES = 'border border-foreground bg-foreground text-background hover:border-foreground/88 hover:bg-foreground/88 active:border-foreground/78 active:bg-foreground/78';
const NEUTRAL_STYLES = 'border border-input bg-transparent text-foreground hover:bg-hover';

const BUTTON_VARIANT_STYLES = {
  primary: PRIMARY_STYLES,
  secondary: NEUTRAL_STYLES,
  'settings-primary': PRIMARY_STYLES,
  'settings-secondary': NEUTRAL_STYLES,
  outline: NEUTRAL_STYLES,
  ghost: 'border border-transparent bg-transparent text-secondary-text hover:border-input hover:bg-hover hover:text-foreground',
  danger: 'border border-danger bg-danger text-destructive-foreground hover:brightness-105',
  'danger-subtle': 'border border-danger/60 bg-danger/10 text-danger hover:bg-danger/15',
  'action-primary': ACTION_AI_STYLES,
  'action-secondary': ACTION_REPORT_STYLES,
  'home-action-ai': ACTION_AI_STYLES,
  'home-action-report': ACTION_REPORT_STYLES,
} as const;

/**
 * Button component with multiple variants and terminal-inspired styling.
 */
export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  loadingText,
  className = '',
  disabled,
  type = 'button',
  ...props
}) => {
  const { t } = useUiLanguage();

  return (
    <button
      type={type}
      aria-busy={isLoading || undefined}
      data-variant={variant}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-2 font-medium transition-all duration-200',
        'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 disabled:transform-none',
        BUTTON_SIZE_STYLES[size],
        BUTTON_VARIANT_STYLES[variant],
        className,
      )}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <span className="flex items-center justify-center gap-2">
          <svg
            className="h-4 w-4 motion-safe:animate-spin text-current"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          {loadingText ?? t('common.processing')}
        </span>
      ) : (
        children
      )}
    </button>
  );
};
