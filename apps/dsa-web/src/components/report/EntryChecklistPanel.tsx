import type React from 'react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { cn } from '../../utils/cn';
import { checklistMarkState, parseChecklistItem, type ChecklistItem } from '../../utils/reportMarks';
import { StatusMark } from '../common/StatusMark';
import { DeskPanel, TemplateFigures } from './DeskPanel';

type EntryChecklistPanelProps = {
  items: string[];
  nextCheckTime?: string | null;
};

/**
 * Checklist rows: a labelled status mark, then the item text without its emoji and 檢查項N： prefix.
 * `framed` rows carry the panel's top rule and padding; the plan tab's section already provides both.
 */
export const ChecklistRows: React.FC<{ items: ChecklistItem[]; framed?: boolean }> = ({ items, framed = true }) => (
  <ul className={framed ? undefined : 'space-y-1'}>
    {items.map((item, index) => (
      <li
        key={`${index}-${item.text}`}
        data-check={item.state}
        className={cn(
          'grid grid-cols-[3.25rem_minmax(0,1fr)] items-baseline gap-2 leading-relaxed text-secondary-text',
          framed ? 'border-t border-border px-4 py-[7px] text-[12.5px]' : '',
        )}
      >
        <StatusMark state={checklistMarkState(item.state)} showLabel />
        <span className="min-w-0 break-words">{item.text}</span>
      </li>
    ))}
  </ul>
);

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
        <ChecklistRows items={parsed} />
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
