import type React from 'react';
import type { AllocationRow } from '../../utils/allocation';
import { cn } from '../../utils/cn';

interface AllocationBarListProps {
  rows: AllocationRow[];
  /** `largest`: the first non-其他 row's bar is the chart's main series (--primary); the rest stay grey. */
  emphasis?: 'largest' | 'none';
  barHeight?: 4 | 6;
  ariaLabel: string;
  className?: string;
  /** Weight label; one decimal by default (`42.0%`). */
  formatWeight?: (weightPct: number) => string;
  /** Optional figure shown before the weight on the right of the name (for example a token count). */
  renderValue?: (row: AllocationRow, index: number) => React.ReactNode;
  /** Optional subline under a row's bar (for example the value and the position count). */
  renderDetail?: (row: AllocationRow, index: number) => React.ReactNode;
}

const clampPct = (value: number): number => Math.min(100, Math.max(0, value));

/**
 * Ranked horizontal bar list (night desk): name left, one-decimal percentage right in tabular
 * mono, and a thin bar on a --hover track under the name. A zero weight draws no bar.
 */
export const AllocationBarList: React.FC<AllocationBarListProps> = ({
  rows,
  emphasis = 'none',
  barHeight = 6,
  ariaLabel,
  className,
  formatWeight = (weightPct) => `${weightPct.toFixed(1)}%`,
  renderValue,
  renderDetail,
}) => (
  <ul role="list" aria-label={ariaLabel} className={cn('space-y-2.5', className)}>
    {rows.map((row, index) => {
      const isEmphasized = emphasis === 'largest' && index === 0 && !row.isOther;
      const width = clampPct(row.weightPct);
      return (
        <li key={`${row.name}-${index}`} data-allocation-row="" data-other={row.isOther ? '' : undefined} className="min-w-0">
          <div className="flex items-baseline justify-between gap-3 text-[13px]">
            <span className="min-w-0 truncate text-foreground">{row.name}</span>
            {renderValue ? (
              <span className="ml-auto flex shrink-0 items-baseline gap-3">
                {renderValue(row, index)}
                <span className="font-mono text-secondary-text" data-figure="">
                  {formatWeight(row.weightPct)}
                </span>
              </span>
            ) : (
              <span className="shrink-0 font-mono text-secondary-text" data-figure="">
                {formatWeight(row.weightPct)}
              </span>
            )}
          </div>
          <div
            aria-hidden="true"
            className="mt-1 w-full overflow-hidden rounded-[2px] bg-hover"
            style={{ height: barHeight }}
          >
            {width > 0 ? (
              <div
                data-bar=""
                data-emphasis={isEmphasized ? 'largest' : undefined}
                className={cn('h-full rounded-[2px]', isEmphasized ? 'bg-primary' : 'bg-muted-text')}
                style={{ width: `${width}%` }}
              />
            ) : null}
          </div>
          {renderDetail ? renderDetail(row, index) : null}
        </li>
      );
    })}
  </ul>
);
