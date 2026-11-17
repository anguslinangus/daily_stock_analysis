import type React from 'react';
import { useEffect, useCallback } from 'react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { cn } from '../../utils/cn';

let activeDrawerCount = 0;

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  width?: string;
  zIndex?: number;
  side?: 'left' | 'right' | 'bottom';
  backdropClassName?: string;
  /** Accessible name of the close button; defaults to the generic 「關閉抽屜」 label. */
  closeLabel?: string;
}

/**
 * Side drawer component with terminal-inspired styling.
 */
export const Drawer: React.FC<DrawerProps> = ({
  isOpen,
  onClose,
  title,
  children,
  width = 'max-w-2xl',
  zIndex = 50,
  side = 'right',
  backdropClassName,
  closeLabel,
}) => {
  const { t } = useUiLanguage();
  // Close the drawer when Escape is pressed.
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    },
    [onClose]
  );

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      activeDrawerCount++;
      if (activeDrawerCount === 1) {
        document.body.style.overflow = 'hidden';
      }

      return () => {
        document.removeEventListener('keydown', handleKeyDown);
        activeDrawerCount--;
        if (activeDrawerCount === 0) {
          document.body.style.overflow = '';
        }
      };
    }
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  const titleId = title ? `drawer-title-${side}` : undefined;
  const isBottom = side === 'bottom';
  const sidePositionClass = isBottom
    ? 'inset-x-0 bottom-0 items-end'
    : cn('inset-y-0', side === 'left' ? 'left-0 justify-start' : 'right-0 justify-end', width);
  const panelClass = isBottom
    ? 'max-h-[85vh] rounded-t-[var(--radius)] border-t border-border shadow-2xl animate-slide-up pb-[env(safe-area-inset-bottom)]'
    : cn(
        side === 'left' ? 'border-r' : 'border-l',
        side === 'right' ? 'border-border/80' : 'border-border/70 shadow-2xl',
        side === 'left' ? 'animate-slide-in-left' : 'animate-slide-in-right'
      );

  return (
    <div className="fixed inset-0 overflow-hidden" style={{ zIndex }} role="presentation">
      {/* Backdrop */}
      <div
        className={cn(
          'absolute inset-0 bg-background/80 transition-opacity duration-300',
          backdropClassName,
        )}
        onClick={onClose}
      />

      <div className={cn('absolute flex w-full', sidePositionClass)}>
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className={cn('relative flex w-full flex-col bg-card', panelClass)}
        >
          <div className="flex items-center justify-between border-b border-border/60 px-6 py-4">
            {title ? (
              <div>
                {isBottom ? null : <span className="label-uppercase">DETAIL VIEW</span>}
                <h2 id={titleId} className={cn('text-lg font-semibold text-foreground', isBottom ? '' : 'mt-1')}>{title}</h2>
              </div>
            ) : <div />}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-input bg-card text-secondary-text transition-colors hover:bg-hover hover:text-foreground"
              aria-label={closeLabel ?? t('common.closeDrawer')}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-6">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};
