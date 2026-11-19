import type React from 'react';
import { useId } from 'react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { UiTextKey } from '../../i18n/uiText';
import { cn } from '../../utils/cn';
import { UnderlineTabs } from '../common/UnderlineTabs';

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
 * Report tabs on a full-width 1px rule, drawn by the shared UnderlineTabs: the selected tab carries
 * --foreground text and a 1px --primary line (::after), hover shows a 1px --input line, pressing
 * shows --pressed. Arrow keys wrap; Home and End jump to the ends (roving tabindex).
 */
export const ReportTabs: React.FC<ReportTabsProps> = ({ value, onChange, panels, className }) => {
  const { t } = useUiLanguage();
  const baseId = useId();
  const tabId = (key: ReportTabKey) => `${baseId}-tab-${key}`;
  const panelId = (key: ReportTabKey) => `${baseId}-panel-${key}`;

  return (
    <div className={cn('min-w-0', className)}>
      <UnderlineTabs
        ariaLabel={t('report.tabs.label')}
        className="border-b border-border px-[18px]"
        // Only the rendered panel exists, so only the selected tab points at it.
        items={REPORT_TAB_KEYS.map((key) => ({
          id: key,
          label: t(TAB_LABEL_KEYS[key]),
          tabId: tabId(key),
          panelId: panelId(key),
        }))}
        value={value}
        onChange={(id) => onChange(id as ReportTabKey)}
      />
      <div
        role="tabpanel"
        id={panelId(value)}
        aria-labelledby={tabId(value)}
        data-tab-panel={value}
        tabIndex={0}
        className="min-w-0 focus-visible:[outline-offset:-2px]"
      >
        {panels[value]}
      </div>
    </div>
  );
};
