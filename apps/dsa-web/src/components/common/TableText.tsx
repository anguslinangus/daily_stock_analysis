import type React from 'react';
import { cn } from '../../utils/cn';

/** Muted em dash for a missing table or figure value. */
export const MissingValue: React.FC<{ className?: string }> = ({ className }) => (
  <span className={cn('text-muted-text', className)}>—</span>
);

interface SublineProps {
  parts: React.ReactNode[];
  className?: string;
  as?: 'div' | 'p' | 'span';
  /** Keep each field on one line (fields still wrap as whole units). */
  nowrapItems?: boolean;
}

/**
 * Secondary fields joined by ・. Each separator travels with the field after it, so a wrap never
 * leaves an orphan dot at a line end or start. Empty parts (null, undefined, false, '') are skipped.
 */
export const Subline: React.FC<SublineProps> = ({ parts, className, as: Tag = 'div', nowrapItems = false }) => {
  const visible = parts.filter((part) => part !== null && part !== undefined && part !== false && part !== '');
  if (visible.length === 0) return null;
  return (
    <Tag className={cn('flex min-w-0 flex-wrap items-center gap-x-1', className)}>
      {visible.map((part, index) => (
        <span
          key={index}
          className={cn('inline-flex min-w-0 items-center gap-x-1', nowrapItems ? 'whitespace-nowrap' : undefined)}
        >
          {index > 0 ? <span aria-hidden="true">・</span> : null}
          <span className={cn('min-w-0', nowrapItems ? undefined : '[overflow-wrap:anywhere]')}>{part}</span>
        </span>
      ))}
    </Tag>
  );
};
