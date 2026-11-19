import type React from 'react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { DeskDashboard } from '../../utils/reportDesk';
import { parseChecklistItem } from '../../utils/reportMarks';
import { ChecklistRows } from './EntryChecklistPanel';

type ReportPlanPanelProps = {
  dashboard: DeskDashboard;
};

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="border-t border-border px-[18px] py-3 first:border-t-0">
    <h3 className="mb-1.5 text-xs font-medium text-muted-text">{title}</h3>
    {children}
  </section>
);

/** 作戰計畫 tab: position strategy, the checklist as status-mark rows, watch conditions and the next check time. */
export const ReportPlanPanel: React.FC<ReportPlanPanelProps> = ({ dashboard }) => {
  const { t } = useUiLanguage();
  const { positionStrategy, actionChecklist, watchConditions, nextCheckTime } = dashboard;
  const strategyRows = ([
    ['report.plan.suggestedPosition', positionStrategy.suggestedPosition],
    ['report.plan.entryPlan', positionStrategy.entryPlan],
    ['report.plan.riskControl', positionStrategy.riskControl],
  ] as const).filter((row): row is readonly [typeof row[0], string] => Boolean(row[1]));

  if (strategyRows.length === 0 && actionChecklist.length === 0 && watchConditions.length === 0 && !nextCheckTime) {
    return <p className="px-[18px] py-6 text-sm text-secondary-text">{t('report.plan.empty')}</p>;
  }

  return (
    <div className="py-1 text-[13px] leading-relaxed text-secondary-text" data-testid="report-plan-panel">
      {strategyRows.length > 0 ? (
        <Section title={t('report.plan.position')}>
          <dl className="space-y-1.5">
            {strategyRows.map(([labelKey, value]) => (
              <div key={labelKey} className="grid gap-x-3 sm:grid-cols-[6rem_minmax(0,1fr)]">
                <dt className="text-muted-text">{t(labelKey)}</dt>
                <dd className="min-w-0 break-words text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
        </Section>
      ) : null}
      {actionChecklist.length > 0 ? (
        <Section title={t('report.plan.checklist')}>
          <ChecklistRows items={actionChecklist.map(parseChecklistItem)} framed={false} />
        </Section>
      ) : null}
      {watchConditions.length > 0 ? (
        <Section title={t('report.plan.watchConditions')}>
          <ul className="list-disc space-y-1 pl-4">
            {watchConditions.map((item, index) => (
              <li key={`${index}-${item}`} className="break-words">{item}</li>
            ))}
          </ul>
        </Section>
      ) : null}
      {nextCheckTime ? (
        <Section title={t('report.checklist.nextCheck')}>
          <p className="font-mono text-foreground" data-figure="">{nextCheckTime}</p>
        </Section>
      ) : null}
    </div>
  );
};
