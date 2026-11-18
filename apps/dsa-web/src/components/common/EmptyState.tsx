import type React from 'react';
import { cn } from '../../utils/cn';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  /** Heading level of the title (default `h3`). */
  titleAs?: 'h1' | 'h2' | 'h3';
  children?: React.ReactNode;
  'data-testid'?: string;
}

/**
 * Night desk empty state (the only rendering): left-aligned, solid 1px --border box on --card,
 * 14px title, 13px description, left action row and no icon. The root keeps `data-variant="desk"`
 * so tests and the sweep probes can find empty states.
 */
export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  action,
  className = '',
  titleAs = 'h3',
  children,
  ...rest
}) => {
  const TitleTag = titleAs;

  return (
    <div
      data-variant="desk"
      data-testid={rest['data-testid']}
      className={cn('rounded-[var(--radius)] border border-border bg-card px-4 py-4 text-left', className)}
    >
      <TitleTag className="text-sm font-semibold text-foreground">{title}</TitleTag>
      {description ? <p className="mt-1 text-[13px] leading-5 text-secondary-text">{description}</p> : null}
      {action ? <div className="mt-3 flex flex-wrap items-center justify-start gap-2">{action}</div> : null}
      {children}
    </div>
  );
};
