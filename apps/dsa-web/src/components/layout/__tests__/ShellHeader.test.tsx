import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import { UI_TEXT } from '../../../i18n/uiText';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { NAV_ITEMS } from '../navItems';
import { ShellHeader } from '../ShellHeader';
import { ShellSlotProvider } from '../ShellSlotContext';

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

function renderAt(path: string) {
  localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh-TW');
  render(
    <MemoryRouter initialEntries={[path]}>
      <UiLanguageProvider>
        <ThemeProvider>
          <ShellSlotProvider>
            <ShellHeader />
          </ShellSlotProvider>
        </ThemeProvider>
      </UiLanguageProvider>
    </MemoryRouter>,
  );
  return screen.getByTestId('shell-top-bar');
}

const zhTw = UI_TEXT['zh-TW'];

describe('ShellHeader title resolution', () => {
  afterEach(() => {
    localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
  });

  it('gives every navigation entry a page title key', () => {
    expect(NAV_ITEMS.every((item) => item.titleKey.startsWith('layout.route.'))).toBe(true);
  });

  it.each([
    ['/', 'layout.route.home.title'],
    ['/chat/abc', 'layout.route.chat.title'],
    ['/settings', 'layout.route.settings.title'],
    ['/unknown', 'layout.appFallbackTitle'],
  ] as const)('shows %s as %s', (path, key) => {
    const topBar = renderAt(path);
    expect(within(topBar).getByText(zhTw[key])).toBeInTheDocument();
  });

  it('titles /alerts/rules/12 from the alerts entry of NAV_ITEMS (警示)', () => {
    const alerts = NAV_ITEMS.find((item) => item.key === 'alerts');
    expect(alerts).toBeDefined();
    const topBar = renderAt('/alerts/rules/12');
    expect(zhTw[alerts!.titleKey]).toBe('警示');
    expect(within(topBar).getByText('警示')).toBeInTheDocument();
  });
});
