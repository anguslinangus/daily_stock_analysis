import type React from 'react';
import { cn } from '../../utils/cn';

type HomeDeskLayoutProps = {
  /** True at 1180px and up, where the history column is rendered inline. */
  showLeft: boolean;
  left?: React.ReactNode;
  center: React.ReactNode;
  /**
   * Right-column panels as two stacks (score + key levels, checklist + risk). They sit side by
   * side from 768px to 1023px and stack in one 300px column from 1024px. Omit to let the center
   * span the right column too (market review, empty state).
   */
  right?: [React.ReactNode, React.ReactNode] | null;
  /** A new report is loading: the right column masks its figures (`aria-busy`, --hover bars from index.css). */
  rightBusy?: boolean;
  /** Content after every column (the phone compact history list). */
  footer?: React.ReactNode;
};

/**
 * Night desk workspace grid: 264px / flexible / 300px from 1180px, flexible / 300px from 1024px,
 * one column below. Columns carry `data-desk-column` for tests and acceptance checks.
 */
export const HomeDeskLayout: React.FC<HomeDeskLayoutProps> = ({ showLeft, left, center, right, rightBusy = false, footer }) => {
  const hasRight = Boolean(right);
  return (
    <div
      data-testid="home-desk"
      className={cn(
        'grid min-w-0 grid-cols-1 items-start gap-3 md:gap-4',
        // showLeft is only true at 1180px and up, so its templates need no breakpoint prefix
        // (mixing lg: and min-[1180px]: templates would let the cascade order decide).
        showLeft
          ? (hasRight ? 'grid-cols-[264px_minmax(0,1fr)_300px]' : 'grid-cols-[264px_minmax(0,1fr)]')
          : hasRight && 'lg:grid-cols-[minmax(0,1fr)_300px]',
      )}
    >
      {showLeft ? (
        <div
          data-desk-column="left"
          className="sticky top-[68px] flex h-[calc(100dvh-92px)] min-h-0 min-w-0 flex-col gap-4"
        >
          {left}
        </div>
      ) : null}
      <div data-desk-column="center" className="flex min-w-0 flex-col gap-3 md:gap-4">
        {center}
      </div>
      {right ? (
        <div
          data-desk-column="right"
          data-report-region=""
          aria-busy={rightBusy || undefined}
          className="flex min-w-0 flex-col gap-3 md:grid md:grid-cols-2 md:gap-4 lg:flex lg:flex-col"
        >
          <div className="flex min-w-0 flex-col gap-3 md:gap-4">{right[0]}</div>
          <div className="flex min-w-0 flex-col gap-3 md:gap-4">{right[1]}</div>
        </div>
      ) : null}
      {footer ? <div className={cn('min-w-0', showLeft ? 'col-span-full' : hasRight && 'lg:col-span-2')}>{footer}</div> : null}
    </div>
  );
};
