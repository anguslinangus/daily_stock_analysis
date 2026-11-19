import type React from 'react';
import { useId, useRef } from 'react';
import { cn } from '../../utils/cn';

export type UnderlineTabItem = {
  id: string;
  label: React.ReactNode;
  /** `tabs` mode: id of the panel this tab controls (only set it while that panel is rendered). */
  panelId?: string;
  /** Explicit DOM id for the tab, so a panel can name it in `aria-labelledby`. */
  tabId?: string;
};

type UnderlineTabsProps = {
  items: UnderlineTabItem[];
  value: string;
  onChange: (id: string) => void;
  /** `tabs` renders ARIA tabs that switch panels; `filter` renders `aria-pressed` buttons that filter one view. */
  mode?: 'tabs' | 'filter';
  ariaLabel: string;
  className?: string;
  tabClassName?: string;
};

/**
 * Shared underline tab group. Unselected tabs use --secondary-text; on hover the text turns
 * --foreground and a 1px --input underline appears; while pressed any tab shows --pressed; the
 * selected tab has --foreground text and a 1px --primary underline (drawn as ::after inside the tab box, never
 * a fill). The focus ring is inset (-2px offset) so the horizontally scrolling group never clips it.
 * Arrow keys wrap, Home and End jump to the ends. Below 768px every tab is at least 44×44.
 */
export const UnderlineTabs: React.FC<UnderlineTabsProps> = ({
  items,
  value,
  onChange,
  mode = 'tabs',
  ariaLabel,
  className,
  tabClassName,
}) => {
  const baseId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const isTabs = mode === 'tabs';

  const select = (index: number) => {
    const item = items[index];
    if (!item) return;
    onChange(item.id);
    tabRefs.current[index]?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = items.length - 1;
    if (last < 0) return;
    let next: number | null = null;
    if (event.key === 'ArrowRight') next = index === last ? 0 : index + 1;
    else if (event.key === 'ArrowLeft') next = index === 0 ? last : index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    if (next !== null) {
      event.preventDefault();
      select(next);
    }
  };

  const hasSelected = items.some((item) => item.id === value);

  return (
    <div
      role={isTabs ? 'tablist' : 'group'}
      aria-label={ariaLabel}
      className={cn('flex min-w-0 gap-[22px] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden', className)}
    >
      {items.map((item, index) => {
        const selected = item.id === value;
        // With no matching value the first tab stays reachable with Tab (roving tabindex needs one stop).
        const tabStop = selected || (!hasSelected && index === 0);
        return (
          <button
            key={item.id}
            ref={(node) => {
              tabRefs.current[index] = node;
            }}
            type="button"
            id={item.tabId ?? `${baseId}-tab-${item.id}`}
            data-tab={item.id}
            {...(isTabs
              ? {
                  role: 'tab',
                  'aria-selected': selected,
                  'aria-controls': selected ? item.panelId : undefined,
                  tabIndex: tabStop ? 0 : -1,
                }
              : { 'aria-pressed': selected })}
            onClick={() => select(index)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              // The group scrolls horizontally (overflow-x-auto clips anything outside the tab boxes), so the
              // underline sits inside the tab box (bottom-0) and the focus ring is drawn inset.
              'relative min-h-11 min-w-11 shrink-0 whitespace-nowrap py-[9px] text-[13px] transition-colors md:min-h-10 md:min-w-0 focus-visible:[outline-offset:-2px]',
              "after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-px after:content-['']",
              selected
                ? 'text-foreground after:bg-primary active:bg-pressed'
                : 'text-secondary-text hover:text-foreground hover:after:bg-input active:bg-pressed active:text-foreground',
              tabClassName,
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
};
