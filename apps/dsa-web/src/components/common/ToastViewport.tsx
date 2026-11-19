import type React from 'react';
import { X } from 'lucide-react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { useToastStore } from '../../stores/toastStore';
import { cn } from '../../utils/cn';

interface ToastViewportProps {
  className?: string;
}

/**
 * The one app-wide live region for action results. Always mounted by the shell so screen readers
 * announce each success toast; it floats above the page and never pushes the layout. Each toast
 * stays 5 seconds and pauses while the pointer is over it or focus is inside it; the countdown
 * resumes only after both the pointer has left and focus has moved out.
 */
export const ToastViewport: React.FC<ToastViewportProps> = ({ className = '' }) => {
  const { t } = useUiLanguage();
  const toasts = useToastStore((state) => state.toasts);
  const dismissToast = useToastStore((state) => state.dismissToast);
  const pauseToast = useToastStore((state) => state.pauseToast);
  const resumeToast = useToastStore((state) => state.resumeToast);

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="toast-viewport"
      className={cn(
        'pointer-events-none fixed bottom-[calc(4rem+env(safe-area-inset-bottom)+0.75rem)] right-3 z-[130] flex w-[360px] max-w-[calc(100vw-24px)] flex-col gap-2 md:bottom-5 md:right-5',
        className,
      )}
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          data-toast-id={toast.id}
          className="pointer-events-auto flex items-center gap-2 rounded-[var(--radius)] border border-border bg-popover py-1.5 pl-4 pr-1.5 text-sm text-popover-foreground shadow-[0_12px_28px_rgba(0,0,0,0.24)]"
          onMouseEnter={() => pauseToast(toast.id, 'hover')}
          onMouseLeave={() => resumeToast(toast.id, 'hover')}
          onFocus={() => pauseToast(toast.id, 'focus')}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) resumeToast(toast.id, 'focus');
          }}
        >
          <p className="min-w-0 flex-1 break-words py-1.5">{toast.message}</p>
          {toast.action ? (
            <button
              type="button"
              className="inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius)] px-2 text-sm font-medium text-primary-text underline-offset-2 hover:underline active:bg-pressed md:min-h-9"
              onClick={() => {
                toast.action?.onSelect();
                dismissToast(toast.id);
              }}
            >
              {toast.action.label}
            </button>
          ) : null}
          <button
            type="button"
            aria-label={t('toast.dismiss')}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius)] text-secondary-text hover:bg-hover hover:text-foreground active:bg-pressed md:h-9 md:w-9"
            onClick={() => dismissToast(toast.id)}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
};
