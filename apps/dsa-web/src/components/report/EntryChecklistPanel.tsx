import type React from 'react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { UiTextKey } from '../../i18n/uiText';
import { parseChecklistItem, type ChecklistState } from '../../utils/reportDesk';
import { DeskPanel, TemplateFigures } from './DeskPanel';

type EntryChecklistPanelProps = {
  items: string[];
  nextCheckTime?: string | null;
};

const STATE_STYLE: Record<ChecklistState, { labelKey: UiTextKey | null; className: string }> = {
  pass: { labelKey: 'report.checklist.pass', className: 'text-[hsl(var(--market-up))]' },
  check: { labelKey: 'report.checklist.check', className: 'text-[hsl(var(--color-warning))]' },
  fail: { labelKey: 'report.checklist.fail', className: 'text-[hsl(var(--market-down))]' },
  unknown: { labelKey: null, className: 'text-muted-text' },
};

/** The report's action checklist as 通過／待查／不符 rows, with the next check time below. */
export const EntryChecklistPanel: React.FC<EntryChecklistPanelProps> = ({ items, nextCheckTime }) => {
  const { t } = useUiLanguage();
  const parsed = items.map(parseChecklistItem);
  const passed = parsed.filter((item) => item.state === 'pass').length;
  const title = parsed.length > 0
    ? <TemplateFigures template={t('report.checklist.title')} params={{ passed, total: parsed.length }} />
    : t('report.checklist.heading');

  return (
    <DeskPanel title={title} data-testid="entry-checklist-panel">
      {parsed.length > 0 ? (
        <ul>
          {parsed.map((item, index) => {
            const style = STATE_STYLE[item.state];
            return (
              <li
                key={`${index}-${item.text}`}
                data-check={item.state}
                className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 border-t border-border px-4 py-[7px] text-[12.5px] leading-relaxed text-secondary-text"
              >
                <span className={`min-w-[30px] text-xs font-medium ${style.className}`}>
                  {style.labelKey ? t(style.labelKey) : '—'}
                </span>
                <span className="min-w-0 break-words">{item.text}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="border-t border-border px-4 py-3 text-xs text-muted-text">{t('report.checklist.empty')}</p>
      )}
      {nextCheckTime ? (
        <p className="border-t border-border px-4 py-3 text-xs text-muted-text">
          {t('report.checklist.nextCheck')} <span className="font-mono font-medium text-foreground" data-figure="">{nextCheckTime}</span>
        </p>
      ) : null}
    </DeskPanel>
  );
};
