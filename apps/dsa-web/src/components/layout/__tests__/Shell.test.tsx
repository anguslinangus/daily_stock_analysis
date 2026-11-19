import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { useEffect } from 'react';
import { Shell } from '../Shell';
import { useShellSlot } from '../ShellSlotContext';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';

const mockLogout = vi.fn().mockResolvedValue(undefined);

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    authEnabled: true,
    logout: mockLogout,
  }),
}));

vi.mock('../../../stores/agentChatStore', () => ({
  useAgentChatStore: (selector: (state: { completionBadge: boolean }) => unknown) =>
    selector({ completionBadge: true }),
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

describe('Shell', () => {
  afterEach(() => {
    delete (window as { dsaDesktop?: unknown }).dsaDesktop;
  });
  it.skip('renders navigation, theme toggle and completion badge', () => {
    render(
      <MemoryRouter initialEntries={['/chat']}>
        <ThemeProvider>
          <Shell>
            <div>page content</div>
          </Shell>
        </ThemeProvider>
      </MemoryRouter>
    );

    expect(screen.getAllByRole('button', { name: '切换主题' }).length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: '问股' })).toBeInTheDocument();
    expect(screen.getByTestId('chat-completion-badge')).toBeInTheDocument();
    const logoutButton = screen.getByRole('button', { name: '退出' });
    expect(logoutButton).toBeInTheDocument();
    expect(logoutButton).toHaveClass('cursor-pointer');
  });

  it.skip('opens the theme menu from the sidebar toggle', async () => {
    render(
      <MemoryRouter initialEntries={['/chat']}>
        <ThemeProvider>
          <Shell>
            <div>page content</div>
          </Shell>
        </ThemeProvider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getAllByRole('button', { name: '切换主题' })[0]);

    expect(await screen.findByRole('menu', { name: '盘面主题' })).toBeInTheDocument();
  });

  it('hides the desktop update entry outside Electron runtime', () => {
    render(
      <MemoryRouter initialEntries={['/chat']}>
        <ThemeProvider>
          <Shell>
            <div>page content</div>
          </Shell>
        </ThemeProvider>
      </MemoryRouter>
    );

    expect(screen.queryByRole('button', { name: '桌面端更新' })).not.toBeInTheDocument();
  });

  it('shows the desktop update entry in Electron runtime', async () => {
    (window as { dsaDesktop?: unknown }).dsaDesktop = {
      version: '3.30.0',
      getUpdateState: vi.fn().mockResolvedValue({ status: 'idle', currentVersion: '3.30.0' }),
      checkForUpdates: vi.fn(),
      openReleasePage: vi.fn(),
      onUpdateStateChange: vi.fn(() => () => undefined),
    };

    render(
      <MemoryRouter initialEntries={['/chat']}>
        <ThemeProvider>
          <Shell>
            <div>page content</div>
          </Shell>
        </ThemeProvider>
      </MemoryRouter>
    );

    expect(await screen.findByRole('button', { name: '桌面端更新' })).toBeInTheDocument();
  });

  it('renders the 84px icon rail with all ten routes on an opaque surface', () => {
    render(
      <MemoryRouter initialEntries={['/backtest']}>
        <ThemeProvider>
          <Shell>
            <div>page content</div>
          </Shell>
        </ThemeProvider>
      </MemoryRouter>
    );

    const rail = screen.getByTestId('shell-rail');
    expect(rail).toHaveClass('w-[84px]', 'md:flex', 'bg-background', 'border-r');
    expect(rail).toHaveAttribute('data-surface', 'card');
    expect(rail.className).not.toMatch(/backdrop|shadow-/);
    const nav = within(rail).getByRole('navigation', { name: '主导航' });
    expect(within(nav).getAllByRole('link')).toHaveLength(10);
    expect(within(nav).getByRole('link', { name: '回测' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: '首页' })).not.toHaveAttribute('aria-current');
  });

  it('uses a five-target bottom tab bar instead of the menu button and drawer at phone widths', () => {
    render(
      <MemoryRouter initialEntries={['/settings']}>
        <ThemeProvider>
          <Shell>
            <div>page content</div>
          </Shell>
        </ThemeProvider>
      </MemoryRouter>
    );

    expect(screen.queryByRole('button', { name: '打开导航菜单' })).not.toBeInTheDocument();
    const bar = screen.getByTestId('mobile-tab-bar');
    expect(bar.parentElement).toHaveClass('md:hidden');
    expect(within(bar).getAllByRole('link')).toHaveLength(4);
    expect(within(bar).getByRole('button', { name: '更多' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('main')).toHaveClass('pb-[calc(4rem+env(safe-area-inset-bottom)+0.75rem)]', 'md:pb-4');
  });

  it('renders an opaque top bar with the page title, both market times and the switches', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/backtest']}>
        <ThemeProvider>
          <Shell>
            <div>page content</div>
          </Shell>
        </ThemeProvider>
      </MemoryRouter>
    );

    const topBar = screen.getByTestId('shell-top-bar');
    expect(topBar).toHaveClass('h-[52px]', 'bg-background', 'border-b', 'border-border');
    expect(topBar.className).not.toMatch(/backdrop|bg-background\//);
    expect(within(topBar).getByText('回测')).toBeInTheDocument();
    expect(container.querySelectorAll('header time')).toHaveLength(2);
    expect(within(topBar).getByRole('group', { name: '市场时间' })).toBeInTheDocument();
    expect(within(topBar).getByRole('button', { name: '切换主题' })).toBeInTheDocument();
    expect(within(topBar).getByRole('button', { name: '切换界面语言' })).toBeInTheDocument();
    expect(screen.queryByTestId('shell-top-bar-slot')).not.toBeInTheDocument();
  });

  it('exposes the rail as the only 主導覽 landmark at desktop widths with no complementary wrapper (zh-TW)', () => {
    localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh-TW');
    try {
      render(
        <MemoryRouter initialEntries={['/']}>
          <UiLanguageProvider>
            <ThemeProvider>
              <Shell>
                <div>page content</div>
              </Shell>
            </ThemeProvider>
          </UiLanguageProvider>
        </MemoryRouter>
      );

      // 1440px: the rail wrapper is shown from md and the tab bar wrapper is md:hidden.
      const navs = screen.getAllByRole('navigation', { name: '主導覽' });
      expect(navs).toHaveLength(1);
      const rail = screen.getByTestId('shell-rail');
      expect(rail).toContainElement(navs[0]);
      expect(rail.tagName).toBe('DIV');
      expect(rail).not.toHaveAttribute('aria-label');
      expect(rail).not.toHaveAttribute('role');
      expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
      const tabBarNav = screen.getByRole('navigation', { name: '底部導覽' });
      expect(tabBarNav.closest('.md\\:hidden')).not.toBeNull();
      expect(rail).not.toContainElement(tabBarNav);
    } finally {
      localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
    }
  });

  it('names the phone tab bar landmark Bottom navigation in en, distinct from the hidden rail', () => {
    localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'en');
    try {
      render(
        <MemoryRouter initialEntries={['/']}>
          <UiLanguageProvider>
            <ThemeProvider>
              <Shell>
                <div>page content</div>
              </Shell>
            </ThemeProvider>
          </UiLanguageProvider>
        </MemoryRouter>
      );

      // 390px: only the md:hidden tab bar is displayed; the rail wrapper is `hidden` below md.
      const bottom = screen.getAllByRole('navigation', { name: 'Bottom navigation' });
      expect(bottom).toHaveLength(1);
      expect(bottom[0].closest('.md\\:hidden')).not.toBeNull();
      const main = screen.getAllByRole('navigation', { name: 'Main navigation' });
      expect(main).toHaveLength(1);
      expect(screen.getByTestId('shell-rail')).toHaveClass('hidden');
      expect(screen.getByTestId('shell-rail')).toContainElement(main[0]);
    } finally {
      localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
    }
  });

  it('names /decision-signals 決策訊號 in the rail and the top bar in zh-TW', () => {
    localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh-TW');
    try {
      render(
        <MemoryRouter initialEntries={['/decision-signals']}>
          <UiLanguageProvider>
            <ThemeProvider>
              <Shell>
                <div>page content</div>
              </Shell>
            </ThemeProvider>
          </UiLanguageProvider>
        </MemoryRouter>
      );

      expect(within(screen.getByTestId('shell-top-bar')).getByText('決策訊號')).toBeInTheDocument();
      expect(screen.getAllByRole('link', { name: '決策訊號' }).length).toBeGreaterThan(0);
      expect(screen.queryByText('AI 建議')).not.toBeInTheDocument();
    } finally {
      localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
    }
  });

  it('names /alerts 警示 in the rail and the top bar in zh-TW', () => {
    localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh-TW');
    try {
      render(
        <MemoryRouter initialEntries={['/alerts']}>
          <UiLanguageProvider>
            <ThemeProvider>
              <Shell>
                <div>page content</div>
              </Shell>
            </ThemeProvider>
          </UiLanguageProvider>
        </MemoryRouter>
      );

      expect(within(screen.getByTestId('shell-top-bar')).getByText('警示')).toBeInTheDocument();
      expect(screen.getAllByRole('link', { name: '警示' }).length).toBeGreaterThan(0);
      expect(screen.queryByText('告警')).not.toBeInTheDocument();
    } finally {
      localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
    }
  });

  it('scrolls back to the top on a route change but not on a search-only change', () => {
    const Nav = () => {
      const navigate = useNavigate();
      return (
        <>
          <button type="button" onClick={() => navigate('/settings')}>go settings</button>
          <button type="button" onClick={() => navigate('/settings?category=agent')}>go agent</button>
        </>
      );
    };
    render(
      <MemoryRouter initialEntries={['/']}>
        <ThemeProvider>
          <Shell>
            <Nav />
          </Shell>
        </ThemeProvider>
      </MemoryRouter>
    );

    document.documentElement.scrollTop = 551;
    fireEvent.click(screen.getByRole('button', { name: 'go settings' }));
    expect(document.documentElement.scrollTop).toBe(0);

    document.documentElement.scrollTop = 300;
    fireEvent.click(screen.getByRole('button', { name: 'go agent' }));
    expect(document.documentElement.scrollTop).toBe(300);
    document.documentElement.scrollTop = 0;
  });

  it('renders page controls placed through the shell slot', () => {
    const PageWithSlot = () => {
      const { setSlot } = useShellSlot();
      useEffect(() => {
        setSlot(<button type="button">page action</button>);
        return () => setSlot(null);
      }, [setSlot]);
      return <div>page content</div>;
    };

    render(
      <MemoryRouter initialEntries={['/']}>
        <ThemeProvider>
          <Shell>
            <PageWithSlot />
          </Shell>
        </ThemeProvider>
      </MemoryRouter>
    );

    expect(within(screen.getByTestId('shell-top-bar-slot')).getByRole('button', { name: 'page action' })).toBeInTheDocument();
    expect(within(screen.getByTestId('shell-top-bar')).getByText('首页')).toBeInTheDocument();
  });

  it('wraps the slot onto its own full-width row after the title below 768px', () => {
    const PageWithSlot = () => {
      const { setSlot } = useShellSlot();
      useEffect(() => {
        setSlot(<button type="button">page action</button>);
        return () => setSlot(null);
      }, [setSlot]);
      return <div>page content</div>;
    };

    render(
      <MemoryRouter initialEntries={['/']}>
        <ThemeProvider>
          <Shell>
            <PageWithSlot />
          </Shell>
        </ThemeProvider>
      </MemoryRouter>
    );

    const topBar = screen.getByTestId('shell-top-bar');
    const slot = screen.getByTestId('shell-top-bar-slot');
    // Phone: the bar wraps and the slot is ordered last at full width; md and up stay one 52px row.
    expect(topBar).toHaveClass('flex-wrap', 'min-h-[52px]', 'md:h-[52px]', 'md:flex-nowrap');
    expect(slot).toHaveClass('order-last', 'basis-full', 'md:order-none', 'md:basis-auto');
    const title = within(topBar).getByText('首页');
    expect(title.compareDocumentPosition(slot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows a confirmation dialog before logout', async () => {
    render(
      <MemoryRouter initialEntries={['/chat']}>
        <ThemeProvider>
          <Shell>
            <div>page content</div>
          </Shell>
        </ThemeProvider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: '退出' }));

    expect(await screen.findByRole('heading', { name: '退出登录' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '确认退出' }));
    expect(mockLogout).toHaveBeenCalled();
  });
});
