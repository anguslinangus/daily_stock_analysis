import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { MobileTabBar } from '../MobileTabBar';
import { MOBILE_MORE_NAV_ITEMS, MOBILE_PRIMARY_NAV_ITEMS } from '../navItems';

const authState = { authEnabled: false };
const mockLogout = vi.fn().mockResolvedValue(undefined);

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({ authEnabled: authState.authEnabled, logout: mockLogout }),
}));

vi.mock('../../../stores/agentChatStore', () => ({
  useAgentChatStore: (selector: (state: { completionBadge: boolean }) => unknown) =>
    selector({ completionBadge: false }),
}));

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-color-scheme: dark)',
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

const renderAt = (path: string) => render(
  <MemoryRouter initialEntries={[path]}>
    <ThemeProvider>
      <MobileTabBar items={MOBILE_PRIMARY_NAV_ITEMS} moreItems={MOBILE_MORE_NAV_ITEMS} />
      <Routes>
        <Route path="*" element={<div data-testid="route-marker" />} />
        <Route path="/settings" element={<div>settings page</div>} />
      </Routes>
    </ThemeProvider>
  </MemoryRouter>,
);

describe('MobileTabBar', () => {
  it('renders five targets with accessible names', () => {
    renderAt('/');

    const bar = screen.getByTestId('mobile-tab-bar');
    const links = within(bar).getAllByRole('link');
    expect(links.map((link) => link.textContent?.trim())).toEqual(['首页', '问股', '选股', '持仓']);
    for (const name of ['首页', '问股', '选股', '持仓']) {
      expect(within(bar).getByRole('link', { name })).toBeInTheDocument();
    }
    expect(within(bar).getByRole('button', { name: '更多' })).toBeInTheDocument();
  });

  it('marks the current primary route with aria-current', () => {
    renderAt('/screening');

    const bar = screen.getByTestId('mobile-tab-bar');
    expect(within(bar).getByRole('link', { name: '选股' })).toHaveAttribute('aria-current', 'page');
    expect(within(bar).getByRole('link', { name: '首页' })).not.toHaveAttribute('aria-current');
    expect(within(bar).getByRole('button', { name: '更多' })).not.toHaveAttribute('aria-current');
  });

  it('marks 更多 as current when the route lives in the more sheet', () => {
    renderAt('/backtest');

    const bar = screen.getByTestId('mobile-tab-bar');
    expect(within(bar).getByRole('button', { name: '更多' })).toHaveAttribute('aria-current', 'page');
    within(bar).getAllByRole('link').forEach((link) => {
      expect(link).not.toHaveAttribute('aria-current');
    });
  });

  it('lists the secondary routes plus theme and language switches in the sheet', () => {
    renderAt('/');

    fireEvent.click(screen.getByRole('button', { name: '更多' }));

    const sheet = screen.getByRole('dialog');
    expect(within(sheet).getAllByRole('link').map((link) => link.getAttribute('aria-label'))).toEqual([
      '回测', '决策信号', '告警', '数据中心', '用量', '设置',
    ]);
    expect(within(sheet).getByRole('button', { name: '切换主题' })).toBeInTheDocument();
    expect(within(sheet).getByRole('button', { name: '切换界面语言' })).toBeInTheDocument();
  });

  it('closes on Escape and returns focus to 更多', () => {
    renderAt('/');
    const moreButton = screen.getByRole('button', { name: '更多' });

    fireEvent.click(moreButton);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(moreButton).toHaveFocus();
  });

  it('closes after choosing a destination, returns focus, and marks 更多 current', () => {
    renderAt('/');
    const moreButton = screen.getByRole('button', { name: '更多' });

    fireEvent.click(moreButton);
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('link', { name: '设置' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('settings page')).toBeInTheDocument();
    expect(moreButton).toHaveFocus();
    expect(moreButton).toHaveAttribute('aria-current', 'page');
  });

  it('marks 更多 as the current item while the drawer is open, then gives the marking back to 首页', () => {
    renderAt('/');
    const bar = screen.getByTestId('mobile-tab-bar');
    const home = within(bar).getByRole('link', { name: '首页' });
    const moreButton = within(bar).getByRole('button', { name: '更多' });
    expect(home).toHaveClass('after:bg-primary', 'text-foreground');
    expect(moreButton).not.toHaveClass('after:bg-primary');
    expect(moreButton).toHaveAttribute('aria-expanded', 'false');

    expect(home).toHaveAttribute('aria-current', 'page');

    fireEvent.click(moreButton);
    expect(moreButton).toHaveAttribute('aria-expanded', 'true');
    expect(moreButton).toHaveClass('after:bg-primary', 'text-foreground');
    expect(home).not.toHaveClass('after:bg-primary');
    // Only one item reads as current: the route tab gives up aria-current="page" while the sheet is open.
    expect(home).not.toHaveAttribute('aria-current', 'page');
    expect(bar.querySelectorAll('[aria-current="page"]')).toHaveLength(0);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(moreButton).toHaveAttribute('aria-expanded', 'false');
    expect(moreButton).not.toHaveClass('after:bg-primary');
    expect(home).toHaveClass('after:bg-primary');
    expect(home).toHaveAttribute('aria-current', 'page');
  });

  it('gives every tab a pressed state', () => {
    renderAt('/');
    const bar = screen.getByTestId('mobile-tab-bar');
    for (const target of [...within(bar).getAllByRole('link'), within(bar).getByRole('button', { name: '更多' })]) {
      expect(target).toHaveClass('active:bg-pressed');
    }
  });

  it('names the sheet close control 「关闭」', () => {
    renderAt('/');
    fireEvent.click(screen.getByRole('button', { name: '更多' }));
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: '关闭' })).toBeInTheDocument();
  });

  it('hides logout in the sheet when auth is disabled', () => {
    authState.authEnabled = false;
    renderAt('/');
    fireEvent.click(screen.getByRole('button', { name: '更多' }));
    expect(within(screen.getByRole('dialog')).queryByRole('button', { name: '退出' })).not.toBeInTheDocument();
  });

  it('offers logout in the sheet with the shared confirmation when auth is enabled', async () => {
    authState.authEnabled = true;
    mockLogout.mockClear();
    try {
      renderAt('/');
      const moreButton = screen.getByRole('button', { name: '更多' });
      fireEvent.click(moreButton);
      fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: '退出' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(await screen.findByRole('heading', { name: '退出登录' })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: '取消' }));
      expect(mockLogout).not.toHaveBeenCalled();
      expect(moreButton).toHaveFocus();

      fireEvent.click(moreButton);
      fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: '退出' }));
      fireEvent.click(await screen.findByRole('button', { name: '确认退出' }));
      expect(mockLogout).toHaveBeenCalledTimes(1);
    } finally {
      authState.authEnabled = false;
    }
  });
});
