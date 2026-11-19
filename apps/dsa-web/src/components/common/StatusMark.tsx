import type React from 'react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { UiTextKey } from '../../i18n/uiText';
import { cn } from '../../utils/cn';
import type { StatusMarkState } from '../../utils/reportMarks';
import { MISSING_FIGURE } from '../../utils/signedNumber';

export type { StatusMarkState } from '../../utils/reportMarks';

interface StatusMarkProps {
  state: StatusMarkState;
  /** Panel rows show the 通過／待查／不符 label; inside Markdown the label is screen-reader only. */
  showLabel?: boolean;
  className?: string;
}

const SHAPE_CLASS: Record<Exclude<StatusMarkState, 'none'>, string> = {
  pass: 'h-1.5 w-1.5 bg-success',
  check: 'h-1.5 w-1.5 border border-warning',
  fail: 'h-1.5 w-1.5 rotate-45 bg-danger',
};

const LABEL: Record<Exclude<StatusMarkState, 'none'>, { key: UiTextKey; className: string }> = {
  pass: { key: 'report.checklist.pass', className: 'text-success' },
  check: { key: 'report.checklist.check', className: 'text-warning' },
  fail: { key: 'report.checklist.fail', className: 'text-danger' },
};

/**
 * Night desk status mark: a 6px CSS shape (filled square, outlined square, diamond) so the three states
 * stay distinguishable in grayscale and without color, plus an optional status-colored label.
 */
export const StatusMark: React.FC<StatusMarkProps> = ({ state, showLabel = false, className }) => {
  const { t } = useUiLanguage();

  if (state === 'none') {
    return (
      <span
        data-status="none"
        aria-hidden={showLabel ? undefined : true}
        className={cn('inline-flex flex-none whitespace-nowrap text-xs font-medium text-muted-text', className)}
      >
        {MISSING_FIGURE}
      </span>
    );
  }

  const shape = <span aria-hidden="true" className={cn('inline-block flex-none', SHAPE_CLASS[state])} />;

  const label = LABEL[state];

  if (!showLabel) {
    // Inside Markdown the shape stands alone on screen; screen readers still hear the state word.
    return (
      <span data-status={state} className={cn('inline-flex flex-none items-center', className)}>
        {shape}
        <span className="sr-only">{t(label.key)}</span>
      </span>
    );
  }

  return (
    <span
      data-status={state}
      className={cn('inline-flex flex-none items-center gap-1.5 whitespace-nowrap text-xs font-medium', label.className, className)}
    >
      {shape}
      <span>{t(label.key)}</span>
    </span>
  );
};
