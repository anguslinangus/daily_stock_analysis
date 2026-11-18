import React from 'react';
import { cn } from '../../utils/cn';

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'history';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  className?: string;
  style?: React.CSSProperties;
}

// Night desk: badges draw no fill, so their text sits directly on the row (≥4.5:1 on --card and --hover).
const variantStyles: Record<BadgeVariant, string> = {
  default: 'border-input text-secondary-text',
  success: 'border-success/40 text-success',
  warning: 'border-warning/40 text-warning',
  danger: 'border-danger/40 text-danger',
  info: 'border-input text-secondary-text',
  history: 'border-input text-secondary-text',
};

/**
 * Badge component with neutral and semantic status variants: status-colored text with a 1px border, no fill.
 */
export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  size = 'sm',
  className = '',
  style,
  ...rest
}) => {
  const sizeStyles = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm';

  return (
    <span
      {...rest}
      style={style}
      className={cn(
        'inline-flex items-center gap-1 rounded-[2px] border font-medium',
        sizeStyles,
        variantStyles[variant],
        className,
      )}
    >
      {children}
    </span>
  );
};
