import type React from 'react';
import { useCallback, useEffect, useRef } from 'react';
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
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  // Escape closes; Tab and Shift+Tab cycle inside the dialog (it is modal).
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) {
        return;
      }
      const focusable = [...panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )].filter((element) => !element.closest('[hidden], [aria-hidden="true"]'));
      if (focusable.length === 0) {
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !panelRef.current.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !panelRef.current.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    },
    [onClose]
  );

  // Move focus into the dialog on open and give it back to the opener on close.
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();
    return () => {
      if (opener && opener.isConnected) {
        opener.focus();
      }
    };
  }, [isOpen]);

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
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className={cn('relative flex w-full flex-col bg-card', panelClass)}
        >
          <div className="flex items-center justify-between border-b border-border/60 px-6 py-4">
            {title ? (
              <h2 id={titleId} className="text-lg font-semibold text-foreground">{title}</h2>
            ) : <div />}
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-input bg-card text-secondary-text transition-colors hover:bg-hover hover:text-foreground active:border-foreground/40 active:bg-pressed active:text-foreground md:h-10 md:w-10"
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
