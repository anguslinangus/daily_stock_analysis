import type React from 'react';
import { cn } from '../../utils/cn';

export type StickyActionBarState = 'dirty' | 'saving' | 'error' | 'saved';

interface StickyActionBarProps {
  children?: React.ReactNode;
  className?: string;
  /** Left-side status text, announced politely to assistive technology. */
  status?: React.ReactNode;
  /** Error row rendered above the button row. */
  error?: React.ReactNode;
  'data-state'?: StickyActionBarState;
  /** When set, the bar becomes a labelled `region` landmark. */
  ariaLabel?: string;
  statusId?: string;
  /**
   * `false` when the page renders a persistent `StickyActionBarLiveStatus` outside the bar: the visible
   * status is then hidden from assistive technology (no live region, no id) so it is announced once,
   * by the node that already existed before the bar mounted.
   */
  liveStatus?: boolean;
}

interface StickyActionBarLiveStatusProps {
  id?: string;
  children?: React.ReactNode;
}

/**
 * Always-mounted, visually hidden polite live region for a conditionally rendered bar. A live region
 * inserted together with its text is often not announced, so the page keeps this node mounted and
 * only swaps its text (plain string preferred).
 */
export const StickyActionBarLiveStatus: React.FC<StickyActionBarLiveStatusProps> = ({ id, children }) => (
  <div id={id} aria-live="polite" aria-atomic="true" className="sr-only" data-sticky-action-live="">
    {children}
  </div>
);

const BAR_CLASS =
  'sticky bottom-[calc(4rem+env(safe-area-inset-bottom)+0.75rem)] z-20 rounded-[var(--radius)] border border-border bg-card p-3 md:bottom-4';

export const StickyActionBar: React.FC<StickyActionBarProps> = ({
  children,
  className = '',
  status,
  error,
  ariaLabel,
  statusId,
  liveStatus = true,
  'data-state': dataState,
}) => {
  const extended = status !== undefined
    || error !== undefined
    || dataState !== undefined
    || ariaLabel !== undefined
    || liveStatus === false;

  if (!extended) {
    return (
      <div className={cn(BAR_CLASS, className)}>
        <div className="flex flex-wrap items-center justify-end gap-2">{children}</div>
      </div>
    );
  }

  return (
    <div
      role={ariaLabel ? 'region' : undefined}
      aria-label={ariaLabel}
      data-state={dataState}
      className={cn(BAR_CLASS, className)}
    >
      {error ? <div className="mb-3" data-sticky-action-error="">{error}</div> : null}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <div
          id={liveStatus ? statusId : undefined}
          aria-live={liveStatus ? 'polite' : undefined}
          aria-hidden={liveStatus ? undefined : true}
          className="mr-auto min-w-0 text-sm text-secondary-text"
        >
          {status}
        </div>
        {children}
      </div>
    </div>
  );
};
