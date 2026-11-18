import type React from 'react';
import { useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { SetupStatusResponse } from '../../types/systemConfig';
import { StatusDot, Tooltip } from '../common';
import { useTextOverflow } from '../../hooks/useTextOverflow';

export const SETUP_REMINDER_DISMISSED_KEY = 'dsa.setupReminder.dismissed';

interface SetupReminderBarProps {
  status: SetupStatusResponse;
  onNavigate: (to: string) => void;
  onDismissed?: () => void;
}

/** 缺項簽章：排序後的 requiredMissingKeys，以逗號串接。 */
const getSetupReminderSignature = (status: SetupStatusResponse): string =>
  [...(status.requiredMissingKeys || [])].sort().join(',');

const readDismissedSignature = (): string | null => {
  try {
    return window.sessionStorage.getItem(SETUP_REMINDER_DISMISSED_KEY);
  } catch {
    return null;
  }
};

const writeDismissedSignature = (signature: string): void => {
  try {
    window.sessionStorage.setItem(SETUP_REMINDER_DISMISSED_KEY, signature);
  } catch {
    // storage 不可用時退回元件 state（本頁存活期間有效）。
  }
};

/**
 * 首頁設定提醒列：中性單行，可於目前分頁工作階段內關閉，
 * 「前往設定」直接帶入第一個待處理必填項的分類。
 */
export const SetupReminderBar: React.FC<SetupReminderBarProps> = ({ status, onNavigate, onDismissed }) => {
  const { language, t } = useUiLanguage();
  const [locallyDismissed, setLocallyDismissed] = useState<string | null>(null);
  const [messageRef, messageTruncated] = useTextOverflow<HTMLParagraphElement>(
    `${status.checks.map((check) => check.title).join(',')}|${language}`,
  );

  const signature = getSetupReminderSignature(status);
  if (locallyDismissed === signature || readDismissedSignature() === signature) {
    return null;
  }

  const requiredNeedsAction = status.checks.filter((check) => check.required && check.status === 'needs_action');
  const labels = requiredNeedsAction
    .map((check) => check.title)
    .slice(0, 3)
    .join(language === 'en' ? ', ' : '、');
  const message = labels
    ? t('home.setupReminderWithLabels', { labels })
    : t('home.setupReminderGeneric');
  // 390 寬時完整句會把缺項名稱截掉（觸控裝置看不到 title），手機只顯示缺項並允許兩行。
  const compactMessage = labels ? t('home.setupReminderMissingShort', { labels }) : message;
  const firstCategory = requiredNeedsAction[0]?.category;
  const target = firstCategory ? `/settings?category=${encodeURIComponent(firstCategory)}` : '/settings';

  const handleNavigate = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    onNavigate(target);
  };

  const handleDismiss = () => {
    writeDismissedSignature(signature);
    setLocallyDismissed(signature);
    onDismissed?.();
  };

  return (
    <div
      role="status"
      data-testid="setup-reminder-bar"
      className="flex min-h-11 sm:min-h-10 items-center gap-2 rounded-[var(--radius)] border border-subtle bg-card/60 py-1 pl-3 pr-1 text-sm"
    >
      <StatusDot tone="warning" className="h-2 w-2" />
      <Tooltip content={message} disabled={!messageTruncated} className="min-w-0 flex-1">
        <p
          ref={messageRef}
          className="min-w-0 flex-1 line-clamp-2 break-words leading-5 text-foreground sm:line-clamp-none sm:truncate"
          data-testid="setup-reminder-message"
        >
          <span className="hidden sm:inline">{message}</span>
          <span className="sm:hidden" aria-hidden="true" data-testid="setup-reminder-message-compact">
            {compactMessage}
          </span>
          <span className="sr-only sm:hidden">{message}</span>
        </p>
      </Tooltip>
      <a
        href={target}
        onClick={handleNavigate}
        className="inline-flex h-11 sm:h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-[var(--radius)] px-2 text-sm font-medium text-foreground underline-offset-4 hover:bg-hover hover:underline"
      >
        {t('home.setupReminderAction')}
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
      <button
        type="button"
        onClick={handleDismiss}
        aria-label={t('home.setupReminderDismiss')}
        className="flex h-11 w-11 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-[var(--radius)] text-muted-text hover:bg-hover hover:text-foreground"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
};
