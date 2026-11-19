import type React from 'react';
import { localizeParsedApiError, nextStepKeyFor, primaryMessageFor, type ParsedApiError } from '../../api/error';
import { useUiLanguage } from '../../contexts/UiLanguageContext';

interface ApiErrorAlertProps {
  error: ParsedApiError;
  className?: string;
  actionLabel?: string;
  onAction?: () => void;
  dismissLabel?: string;
  onDismiss?: () => void;
  /** What the user can do next; defaults to the `errors.nextStep.<category>` text for the error's category. */
  nextStep?: string;
}

export const ApiErrorAlert: React.FC<ApiErrorAlertProps> = ({
  error,
  className = '',
  actionLabel,
  onAction,
  dismissLabel,
  onDismiss,
  nextStep,
}) => {
  const { language, t } = useUiLanguage();
  // Raw backend / runtime text never becomes the primary line: show our wording, keep it in 詳情.
  const display = error.messageIsRaw ? { ...error, message: primaryMessageFor(error) } : error;
  const { title, message } = localizeParsedApiError(display, language);
  const hasAction = Boolean(actionLabel && onAction);
  // 預設下一步若提到按鈕，只在真的有渲染按鈕時才帶入按鈕名稱；沒有按鈕時改用不提按鈕的說法。
  const nextStepText = nextStep ?? t(nextStepKeyFor(error, { hasAction }), { action: actionLabel ?? '' });
  // 詳情比對沿用原始 message，避免換語言後把同一段原文重複顯示成「詳情」。
  const showDetails = error.rawMessage.trim() && error.rawMessage.trim() !== display.message.trim();

  return (
    <div
      className={`rounded-[var(--radius)] border border-[hsl(var(--color-danger-alert-border)/0.3)] bg-[hsl(var(--color-danger-alert-bg)/0.1)] px-4 py-3 text-[hsl(var(--color-danger-alert-text))] ${className}`}
      role="alert"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold">{title}</p>
          <p className="mt-1 whitespace-pre-line break-words text-xs opacity-90">{message}</p>
          {nextStepText ? (
            <p className="mt-1 break-words text-xs font-medium" data-next-step="">
              {t('errors.nextStepLabel')}
              {nextStepText}
            </p>
          ) : null}
        </div>
        {onDismiss ? (
          <button
            type="button"
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md border border-[hsl(var(--color-danger-alert-border)/0.3)] bg-[hsl(var(--color-danger-alert-bg)/0.1)] px-2 py-1 text-[11px] text-[hsl(var(--color-danger-alert-text))] transition-colors hover:bg-[hsl(var(--color-danger-alert-bg)/0.18)] active:border-[hsl(var(--color-danger-alert-border)/0.6)] active:bg-[hsl(var(--color-danger-alert-bg)/0.26)] md:min-h-7 md:min-w-0"
            onClick={onDismiss}
          >
            {dismissLabel ?? t('common.close')}
          </button>
        ) : null}
      </div>
      {showDetails ? (
        <details className="mt-3 rounded-[var(--radius)] border border-subtle bg-hover px-3 py-2">
          <summary className="cursor-pointer text-xs text-[hsl(var(--color-danger-alert-text))] opacity-90">{t('common.details')}</summary>
          <pre className="mt-2 whitespace-pre-wrap break-words text-[11px] leading-5 text-[hsl(var(--color-danger-alert-text))] opacity-85">
            {error.rawMessage}
          </pre>
        </details>
      ) : null}
      {actionLabel && onAction ? (
        <button
          type="button"
          className="mt-3 inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-[hsl(var(--color-danger-alert-border)/0.3)] bg-[hsl(var(--color-danger-alert-bg)/0.1)] px-3 py-1.5 text-xs font-medium text-[hsl(var(--color-danger-alert-text))] transition-colors hover:bg-[hsl(var(--color-danger-alert-bg)/0.18)] active:border-[hsl(var(--color-danger-alert-border)/0.6)] active:bg-[hsl(var(--color-danger-alert-bg)/0.26)] md:min-h-8"
          onClick={onAction}
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
};
