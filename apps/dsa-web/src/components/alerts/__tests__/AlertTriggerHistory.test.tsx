import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import type { AlertTriggerItem } from '../../../types/alerts';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import { AlertTriggerHistory } from '../AlertTriggerHistory';

const HAN = /[㐀-鿿]/;

const triggers: AlertTriggerItem[] = [
  { id: 1, target: '600519', observedValue: 1810, threshold: 1800, status: 'triggered', dataSource: 'tushare', dataTimestamp: '2026-03-19T10:00:00Z', reason: 'price above' },
  { id: 2, target: 'AAPL', observedValue: null, threshold: 200, status: 'failed', dataSource: 'yfinance', triggeredAt: '2026-03-19T11:00:00Z', diagnostics: 'timeout' },
];

function stubWideViewport() {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('min-width: 1180px'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

function renderWithLanguage(language: string, items: AlertTriggerItem[] = triggers, isLoading = false) {
  window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, language);
  return render(
    <UiLanguageProvider>
      <AlertTriggerHistory triggers={items} isLoading={isLoading} />
    </UiLanguageProvider>,
  );
}

describe('AlertTriggerHistory', () => {
  afterEach(() => {
    window.localStorage.clear();
    delete (window as { matchMedia?: unknown }).matchMedia;
  });

  it('shows Traditional Chinese headers and status labels in zh-TW', () => {
    stubWideViewport();
    renderWithLanguage('zh-TW');

    expect(screen.getByText('觸發歷史')).toBeInTheDocument();
    const table = screen.getByTestId('alert-trigger-table');
    const headers = within(table).getAllByRole('columnheader').map((cell) => cell.textContent);
    expect(headers).toEqual(['狀態', '階段 / 品質', '目標', '觀察值', '閾值', '資料來源', '資料時間', '原因']);
    expect(within(table).getByText('已觸發')).toBeInTheDocument();
    expect(within(table).getByText('失敗')).toBeInTheDocument();
  });

  it('keeps the Simplified Chinese wording in zh', () => {
    renderWithLanguage('zh');

    expect(screen.getByText('触发历史')).toBeInTheDocument();
    expect(screen.getByText('已触发')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: '数据时间' })).toBeInTheDocument();
  });

  it('renders no Han characters in en', () => {
    stubWideViewport();
    const { container, unmount } = renderWithLanguage('en');

    expect(screen.getByText('Trigger history')).toBeInTheDocument();
    expect(screen.getByText('Triggered')).toBeInTheDocument();
    expect(container.textContent).not.toMatch(HAN);
    unmount();

    const empty = renderWithLanguage('en', []);
    expect(screen.getByText('No trigger history')).toBeInTheDocument();
    expect(empty.container.textContent).not.toMatch(HAN);
    empty.unmount();

    const loading = renderWithLanguage('en', [], true);
    expect(screen.getByRole('status')).toHaveTextContent('Loading trigger history');
    expect(loading.container.textContent).not.toMatch(HAN);
  });
});
