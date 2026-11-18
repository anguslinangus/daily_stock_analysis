import type React from 'react';
import { useId, useRef } from 'react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { UiTextKey } from '../../i18n/uiText';
import { cn } from '../../utils/cn';

export type ReportTabKey = 'kline' | 'report' | 'news' | 'plan' | 'raw';

const REPORT_TAB_KEYS: ReportTabKey[] = ['kline', 'report', 'news', 'plan', 'raw'];

const TAB_LABEL_KEYS: Record<ReportTabKey, UiTextKey> = {
  kline: 'report.tabs.kline',
  report: 'report.tabs.report',
  news: 'report.tabs.news',
  plan: 'report.tabs.plan',
  raw: 'report.tabs.raw',
};

type ReportTabsProps = {
  value: ReportTabKey;
  onChange: (key: ReportTabKey) => void;
  panels: Record<ReportTabKey, React.ReactNode>;
  className?: string;
};

/**
 * Underline tabs on a full-width 1px rule. The selected tab carries --foreground text and a 1px
 * --primary line drawn as ::after, so no element is filled with the selection hue. Arrow keys
 * wrap; Home and End jump to the ends (roving tabindex).
 */
export const ReportTabs: React.FC<ReportTabsProps> = ({ value, onChange, panels, className }) => {
  const { t } = useUiLanguage();
  const baseId = useId();
  const tabRefs = useRef<Partial<Record<ReportTabKey, HTMLButtonElement | null>>>({});

  const select = (key: ReportTabKey) => {
    onChange(key);
    tabRefs.current[key]?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = REPORT_TAB_KEYS.length - 1;
    let next: number | null = null;
    if (event.key === 'ArrowRight') next = index === last ? 0 : index + 1;
    else if (event.key === 'ArrowLeft') next = index === 0 ? last : index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    if (next !== null) {
      event.preventDefault();
      select(REPORT_TAB_KEYS[next]);
    }
  };

  return (
    <div className={cn('min-w-0', className)}>
      <div
        role="tablist"
        aria-label={t('report.tabs.label')}
        className="flex min-w-0 gap-[22px] overflow-x-auto border-b border-border px-[18px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {REPORT_TAB_KEYS.map((key, index) => {
          const selected = key === value;
          return (
            <button
              key={key}
              ref={(node) => {
                tabRefs.current[key] = node;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${key}`}
              aria-selected={selected}
              // Only the rendered panel exists, so only the selected tab points at it.
              aria-controls={selected ? `${baseId}-panel-${key}` : undefined}
              tabIndex={selected ? 0 : -1}
              data-tab={key}
              onClick={() => select(key)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                "relative min-h-11 shrink-0 whitespace-nowrap py-[9px] text-[13px] transition-colors md:min-h-10",
                "after:pointer-events-none after:absolute after:inset-x-0 after:-bottom-px after:h-px after:content-['']",
                selected ? 'text-foreground after:bg-primary' : 'text-secondary-text hover:text-foreground',
              )}
            >
              {t(TAB_LABEL_KEYS[key])}
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id={`${baseId}-panel-${value}`}
        aria-labelledby={`${baseId}-tab-${value}`}
        data-tab-panel={value}
        tabIndex={0}
        className="min-w-0 focus-visible:[outline-offset:-2px]"
      >
        {panels[value]}
      </div>
    </div>
  );
};
