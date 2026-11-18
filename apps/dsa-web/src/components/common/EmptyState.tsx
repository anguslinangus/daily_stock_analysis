import type React from 'react';
import { cn } from '../../utils/cn';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  /**
   * `desk` (night desk): left-aligned, solid 1px --border box on --card, 14px title, 13px
   * description, left action row and no icon tile. `default` keeps the dashed centered card.
   */
  variant?: 'default' | 'desk';
  /** Heading level of the title (default `h3`). */
  titleAs?: 'h1' | 'h2' | 'h3';
  children?: React.ReactNode;
  'data-testid'?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  action,
  className = '',
  variant = 'default',
  titleAs = 'h3',
  children,
  ...rest
}) => {
  const TitleTag = titleAs;

  if (variant === 'desk') {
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
  }

  return (
    <div
      data-variant="default"
      data-testid={rest['data-testid']}
      className={cn('rounded-[var(--radius)] border border-dashed border-border/60 bg-card/50 px-6 py-10 text-center', className)}
    >
      {icon ? <div className="mb-4 flex justify-center text-muted-text">{icon}</div> : null}
      <TitleTag className="text-base font-semibold text-foreground">{title}</TitleTag>
      {description ? <p className="mx-auto mt-2 max-w-md text-sm text-secondary-text">{description}</p> : null}
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
      {children}
    </div>
  );
};
