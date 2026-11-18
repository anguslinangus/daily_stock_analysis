import type React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import type { UiLanguage } from '../../../i18n/uiText';
import type { SetupStatusResponse } from '../../../types/systemConfig';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import { SETUP_REMINDER_DISMISSED_KEY, SetupReminderBar } from '../SetupReminderBar';

const renderWithUi = (language: UiLanguage, node: React.ReactElement) => {
  window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, language);
  return render(<UiLanguageProvider>{node}</UiLanguageProvider>);
};

const llmCheck = {
  key: 'llm_primary',
  title: 'LLM 主渠道',
  category: 'ai_model' as const,
  required: true,
  status: 'needs_action' as const,
  message: '尚未配置',
};

const stockListCheck = {
  key: 'stock_list',
  title: '自选股',
  category: 'base' as const,
  required: true,
  status: 'needs_action' as const,
  message: '尚未配置',
};

// jsdom has no layout: make every element report overflow (or not) for the CSS truncation check.
const mockTextOverflow = (overflowing: boolean) => {
  vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(overflowing ? 240 : 120);
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(120);
};

// The full sentence is the desktop line (`hidden sm:inline`); the tooltip only repeats it when cut off.
const fullMessage = () => screen.getByTestId('setup-reminder-message').querySelector('.sm\\:inline')?.textContent;

const makeStatus = (overrides: Partial<SetupStatusResponse> = {}): SetupStatusResponse => ({
  isComplete: false,
  readyForSmoke: false,
  requiredMissingKeys: ['llm_primary'],
  nextStepKey: 'llm_primary',
  checks: [
    llmCheck,
    { key: 'notify', title: '通知', category: 'notification', required: false, status: 'needs_action', message: '' },
    { key: 'db', title: '数据库', category: 'system', required: true, status: 'configured', message: '' },
  ],
  ...overrides,
});

beforeEach(() => {
  window.sessionStorage.clear();
});

afterEach(() => {
  window.localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});

describe('SetupReminderBar', () => {
  it('names the missing required check and deep-links to its settings category', () => {
    const onNavigate = vi.fn();
    renderWithUi('zh-TW', <SetupReminderBar status={makeStatus()} onNavigate={onNavigate} />);

    const bar = screen.getByTestId('setup-reminder-bar');
    expect(bar).toHaveAttribute('role', 'status');
    expect(fullMessage()).toBe('設定未完成：缺少 LLM 主渠道');
    expect(screen.getByTestId('setup-reminder-message')).not.toHaveAttribute('title');

    const link = screen.getByRole('link', { name: '前往設定' });
    expect(link).toHaveAttribute('href', '/settings?category=ai_model');
    fireEvent.click(link);
    expect(onNavigate).toHaveBeenCalledWith('/settings?category=ai_model');
  });

  it('shows only the missing items below sm, wrapping to two lines instead of truncating', () => {
    renderWithUi('zh-TW', <SetupReminderBar status={makeStatus()} onNavigate={vi.fn()} />);
    const message = screen.getByTestId('setup-reminder-message');
    expect(message.className).toContain('line-clamp-2');
    expect(message.className).not.toMatch(/(^|\s)truncate(\s|$)/);
    expect(message.className).toContain('sm:truncate');

    const compact = screen.getByTestId('setup-reminder-message-compact');
    expect(compact).toHaveTextContent(/^缺少 LLM 主渠道$/);
    expect(compact).toHaveClass('sm:hidden');
    expect(compact).toHaveAttribute('aria-hidden', 'true');
    // 手機上螢幕報讀器仍讀到完整句；桌面顯示完整句
    const fullSentences = within(message).getAllByText('設定未完成：缺少 LLM 主渠道');
    expect(fullSentences.map((node) => node.className)).toEqual(['hidden sm:inline', 'sr-only sm:hidden']);
  });

  it('shows the full sentence in a Tooltip only while the message is cut off', () => {
    mockTextOverflow(true);
    const { unmount } = renderWithUi('zh-TW', <SetupReminderBar status={makeStatus()} onNavigate={vi.fn()} />);
    const trigger = screen.getByTestId('setup-reminder-message').parentElement as HTMLElement;
    expect(trigger).toHaveClass('inline-flex', 'min-w-0', 'flex-1');
    fireEvent.mouseEnter(trigger);
    expect(screen.getByRole('tooltip')).toHaveTextContent('設定未完成：缺少 LLM 主渠道');
    fireEvent.mouseLeave(trigger);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    unmount();

    vi.restoreAllMocks();
    mockTextOverflow(false);
    renderWithUi('zh-TW', <SetupReminderBar status={makeStatus()} onNavigate={vi.fn()} />);
    fireEvent.mouseEnter(screen.getByTestId('setup-reminder-message').parentElement as HTMLElement);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('keeps the generic copy as the compact text when no labels exist', () => {
    renderWithUi('zh-TW', (
      <SetupReminderBar status={makeStatus({ checks: [] })} onNavigate={vi.fn()} />
    ));
    expect(screen.getByTestId('setup-reminder-message-compact')).toHaveTextContent('設定未完成，部分功能暫不可用');
  });

  it('lets modifier clicks fall through to the browser for new-tab opening', () => {
    const onNavigate = vi.fn();
    renderWithUi('zh-TW', <SetupReminderBar status={makeStatus()} onNavigate={onNavigate} />);
    fireEvent.click(screen.getByRole('link', { name: '前往設定' }), { metaKey: true });
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('falls back to /settings and generic copy without a required needs_action check', () => {
    const onNavigate = vi.fn();
    renderWithUi('zh-TW', (
      <SetupReminderBar
        status={makeStatus({ checks: [{ ...llmCheck, required: false }] })}
        onNavigate={onNavigate}
      />
    ));
    expect(fullMessage()).toBe('設定未完成，部分功能暫不可用');
    expect(screen.getByRole('link', { name: '前往設定' })).toHaveAttribute('href', '/settings');
  });

  it('joins at most three labels with the language separator', () => {
    const checks = ['A', 'B', 'C', 'D'].map((title, index) => ({ ...llmCheck, key: `k${index}`, title }));
    const { unmount } = renderWithUi('en', <SetupReminderBar status={makeStatus({ checks })} onNavigate={vi.fn()} />);
    expect(fullMessage()).toBe('Setup incomplete: missing A, B, C');
    expect(screen.getByRole('button', { name: 'Hide setup reminder for now' })).toBeInTheDocument();
    unmount();
    renderWithUi('zh', <SetupReminderBar status={makeStatus({ checks })} onNavigate={vi.fn()} />);
    expect(fullMessage()).toBe('设置未完成：缺少 A、B、C');
  });

  it('dismisses for this session keyed by the missing-key signature', () => {
    const onDismissed = vi.fn();
    const { unmount } = renderWithUi('zh-TW', (
      <SetupReminderBar status={makeStatus()} onNavigate={vi.fn()} onDismissed={onDismissed} />
    ));

    fireEvent.click(screen.getByRole('button', { name: '暫時隱藏設定提醒' }));
    expect(screen.queryByTestId('setup-reminder-bar')).toBeNull();
    expect(window.sessionStorage.getItem(SETUP_REMINDER_DISMISSED_KEY)).toBe('llm_primary');
    expect(onDismissed).toHaveBeenCalledTimes(1);
    unmount();

    // 同分頁回到首頁：同簽章仍不顯示
    const remount = renderWithUi('zh-TW', <SetupReminderBar status={makeStatus()} onNavigate={vi.fn()} />);
    expect(screen.queryByTestId('setup-reminder-bar')).toBeNull();
    remount.unmount();

    // 缺項組合改變（簽章 llm_primary,stock_list）時重新出現
    renderWithUi('zh-TW', (
      <SetupReminderBar
        status={makeStatus({
          requiredMissingKeys: ['stock_list', 'llm_primary'],
          checks: [llmCheck, stockListCheck],
        })}
        onNavigate={vi.fn()}
      />
    ));
    expect(screen.getByTestId('setup-reminder-bar')).toBeInTheDocument();
    expect(fullMessage()).toBe('設定未完成：缺少 LLM 主渠道、自选股');
  });

  it('shows again in a new session', () => {
    window.sessionStorage.setItem(SETUP_REMINDER_DISMISSED_KEY, 'llm_primary');
    const { unmount } = renderWithUi('zh-TW', <SetupReminderBar status={makeStatus()} onNavigate={vi.fn()} />);
    expect(screen.queryByTestId('setup-reminder-bar')).toBeNull();
    unmount();
    window.sessionStorage.clear();
    renderWithUi('zh-TW', <SetupReminderBar status={makeStatus()} onNavigate={vi.fn()} />);
    expect(screen.getByTestId('setup-reminder-bar')).toBeInTheDocument();
  });

  it('stays dismissible when sessionStorage throws', () => {
    const originalGetItem = Storage.prototype.getItem;
    const originalSetItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function (this: Storage, key: string) {
      if (this === window.sessionStorage) {
        throw new Error('blocked');
      }
      return originalGetItem.call(this, key);
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
      if (this === window.sessionStorage) {
        throw new Error('blocked');
      }
      originalSetItem.call(this, key, value);
    });
    renderWithUi('zh-TW', <SetupReminderBar status={makeStatus()} onNavigate={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '暫時隱藏設定提醒' }));
    expect(screen.queryByTestId('setup-reminder-bar')).toBeNull();
  });
});
