import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import { selectDashboard } from '../../../utils/reportDesk';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import { ReportPlanPanel } from '../ReportPlanPanel';

afterEach(() => {
  window.localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
});

describe('ReportPlanPanel (spec: Action plan checklist uses status marks)', () => {
  it('renders the checklist as labelled status marks without the emoji prefix', () => {
    window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh-TW');
    const dashboard = selectDashboard({
      details: {
        rawResult: {
          dashboard: {
            battlePlan: {
              actionChecklist: ['❌ 檢查項1：多頭排列', '✅ 檢查項2：乖離率合理', '⚠️ 檢查項3：量能配合'],
            },
          },
        },
      },
    });
    render(
      <UiLanguageProvider>
        <ReportPlanPanel dashboard={dashboard} />
      </UiLanguageProvider>,
    );
    const panel = screen.getByTestId('report-plan-panel');
    const items = screen.getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['不符多頭排列', '通過乖離率合理', '待查量能配合']);
    expect(items.map((item) => item.querySelector('[data-status]')?.getAttribute('data-status'))).toEqual(['fail', 'pass', 'check']);
    expect(panel.textContent).not.toMatch(/[❌✅⚠]/u);
  });

  it('renders the new-format checklist the same way (spec: New-format checklist on the plan tab)', () => {
    window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh-TW');
    const dashboard = selectDashboard({
      details: {
        rawResult: {
          dashboard: {
            battlePlan: {
              actionChecklist: ['◆ 檢查項1：多頭排列', '■ 檢查項2：乖離率合理', '□ 檢查項3：量能配合'],
            },
          },
        },
      },
    });
    render(
      <UiLanguageProvider>
        <ReportPlanPanel dashboard={dashboard} />
      </UiLanguageProvider>,
    );
    const panel = screen.getByTestId('report-plan-panel');
    const items = screen.getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['不符多頭排列', '通過乖離率合理', '待查量能配合']);
    expect(items.map((item) => item.querySelector('[data-status]')?.getAttribute('data-status'))).toEqual(['fail', 'pass', 'check']);
    expect(panel.textContent).not.toMatch(/[■□◆]/u);
  });
});
