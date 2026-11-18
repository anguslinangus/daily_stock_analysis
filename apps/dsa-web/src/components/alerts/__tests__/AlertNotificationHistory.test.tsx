import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import type { AlertNotificationItem } from '../../../types/alerts';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import { AlertNotificationHistory } from '../AlertNotificationHistory';

const HAN = /[㐀-鿿]/;

const notifications: AlertNotificationItem[] = [
  { id: 1, channel: 'feishu', attempt: 1, success: true, retryable: false, latencyMs: 120, createdAt: '2026-03-19T10:00:00Z' },
  { id: 2, channel: '__cooldown__', attempt: 1, success: false, errorCode: 'cooldown_active', retryable: false, createdAt: '2026-03-19T10:05:00Z' },
  { id: 3, channel: 'email', attempt: 2, success: false, errorCode: 'smtp_error', retryable: true, latencyMs: 900, diagnostics: 'smtp timeout', createdAt: '2026-03-19T10:10:00Z' },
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

function renderWithLanguage(language: string, items: AlertNotificationItem[] = notifications, isLoading = false) {
  window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, language);
  return render(
    <UiLanguageProvider>
      <AlertNotificationHistory notifications={items} isLoading={isLoading} />
    </UiLanguageProvider>,
  );
}

describe('AlertNotificationHistory', () => {
  afterEach(() => {
    window.localStorage.clear();
    delete (window as { matchMedia?: unknown }).matchMedia;
  });

  it('shows Traditional Chinese headers and labels in zh-TW', () => {
    stubWideViewport();
    renderWithLanguage('zh-TW');

    expect(screen.getByText('通知嘗試記錄')).toBeInTheDocument();
    const table = screen.getByTestId('alert-notification-table');
    const headers = within(table).getAllByRole('columnheader').map((cell) => cell.textContent);
    expect(headers).toEqual(['通道', '狀態', '錯誤碼', '耗時', '時間', '診斷']);
    expect(within(table).getByText('業務冷卻')).toBeInTheDocument();
    expect(within(table).getByText('冷卻抑制')).toBeInTheDocument();
    expect(within(table).getByText('失敗')).toBeInTheDocument();
  });

  it('keeps the Simplified Chinese wording in zh', () => {
    renderWithLanguage('zh');

    expect(screen.getByText('通知尝试记录')).toBeInTheDocument();
    expect(screen.getByText('业务冷却')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: '渠道' })).toBeInTheDocument();
  });

  it('renders no Han characters in en', () => {
    stubWideViewport();
    const { container, unmount } = renderWithLanguage('en');

    expect(screen.getByText('Notification attempts')).toBeInTheDocument();
    expect(screen.getByText('Rule cooldown')).toBeInTheDocument();
    expect(screen.getByText('Suppressed by cooldown')).toBeInTheDocument();
    expect(container.textContent).not.toMatch(HAN);
    unmount();

    const empty = renderWithLanguage('en', []);
    expect(screen.getByText('No notification attempts')).toBeInTheDocument();
    expect(empty.container.textContent).not.toMatch(HAN);
  });
});
