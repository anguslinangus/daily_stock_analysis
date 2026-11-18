import type React from 'react';
import { cn } from '../../utils/cn';

export interface FigureStripItem {
  key: string;
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  /** The answer figure (30px). At most one item per strip should lead. */
  lead?: boolean;
}

/** Fixed column count from 768px up, for strips with more than six items that cannot share one row. */
export type FigureStripColumns = 3 | 4;

const COLUMN_CLASSES: Record<FigureStripColumns, string> = {
  3: 'md:grid-flow-row md:grid-cols-3',
  4: 'md:grid-flow-row md:grid-cols-4',
};

interface FigureStripProps {
  items: FigureStripItem[];
  ariaLabel: string;
  /** Overrides the single equal-width row from 768px up (strips with more than six items only). */
  columns?: FigureStripColumns;
  className?: string;
}

/**
 * Night desk KPI row: one opaque --card container split into equal cells by 1px --border lines.
 * Labels 12px --muted-text above `data-figure` values (lead 30px, others 20px).
 * Below 768px: two columns, the lead spans the first row and an odd tail spans the last row.
 * From 768px: one equal-width row, unless `columns` fixes a column count.
 */
export const FigureStrip: React.FC<FigureStripProps> = ({ items, ariaLabel, columns, className }) => {
  const leadIndex = items.findIndex((item) => item.lead);
  const others = items.filter((_, index) => index !== leadIndex);
  const lastOther = others[others.length - 1];
  const oddTail = others.length % 2 === 1;

  return (
    <dl
      data-figure-strip=""
      aria-label={ariaLabel}
      className={cn(
        'grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius)] border border-border bg-border md:auto-cols-fr md:grid-flow-col md:grid-cols-none',
        columns ? COLUMN_CLASSES[columns] : undefined,
        className,
      )}
    >
      {items.map((item, index) => {
        const isLead = index === leadIndex;
        const spansRow = isLead || (oddTail && item === lastOther);
        return (
          <div
            key={item.key}
            data-figure-cell=""
            data-lead={isLead ? 'true' : undefined}
            className={cn('min-w-0 bg-card px-4 py-3', spansRow ? 'col-span-2 md:col-span-1' : undefined)}
          >
            <dt className="text-xs text-muted-text">{item.label}</dt>
            <dd
              data-figure=""
              className={cn(
                'mt-1 truncate font-mono font-medium leading-tight text-foreground',
                isLead ? 'text-[30px]' : 'text-[20px]',
              )}
            >
              {item.value}
            </dd>
            {item.hint ? <dd className="mt-1 text-xs text-muted-text">{item.hint}</dd> : null}
          </div>
        );
      })}
    </dl>
  );
};
