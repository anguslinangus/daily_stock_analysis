import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { SidebarNav } from '../SidebarNav';

const mockLogout = vi.fn().mockResolvedValue(undefined);

const completionBadgeState = { value: true };

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    authEnabled: true,
    logout: mockLogout,
  }),
}));

vi.mock('../../../stores/agentChatStore', () => ({
  useAgentChatStore: (selector: (state: { completionBadge: boolean }) => unknown) =>
    selector({ completionBadge: completionBadgeState.value }),
}));

describe('SidebarNav', () => {
  it('keeps screening directly after chat without requiring configuration', () => {
    render(<MemoryRouter initialEntries={['/']}><SidebarNav /></MemoryRouter>);

    expect(screen.getByRole('link', { name: '选股' })).toHaveAttribute('href', '/screening');
    const hrefs = screen.getAllByRole('link').map((link) => link.getAttribute('href'));
    expect(hrefs.slice(0, 5)).toEqual(['/', '/chat', '/screening', '/portfolio', '/decision-signals']);
  });

  it('insets the focus ring on nav links so the clipped nav container keeps all four sides', () => {
    render(<MemoryRouter initialEntries={['/']}><SidebarNav /></MemoryRouter>);

    expect(screen.getByRole('link', { name: '选股' })).toHaveClass('focus-visible:[outline-offset:-2px]');
  });

  it('shows the shared completion badge only when chat completion is pending', () => {
    completionBadgeState.value = true;

    const { rerender } = render(
      <MemoryRouter initialEntries={['/chat']}>
        <SidebarNav />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('chat-completion-badge')).toBeInTheDocument();
    expect(screen.getByLabelText('问股有新消息')).toBeInTheDocument();
    // No aria-label on the link: its visible label and the unread dot's label are both announced.
    const chatLink = screen.getByRole('link', { name: /^问股\s*问股有新消息$/ });
    expect(chatLink).not.toHaveAttribute('aria-label');

    completionBadgeState.value = false;
    rerender(
      <MemoryRouter initialEntries={['/chat']}>
        <SidebarNav />
      </MemoryRouter>,
    );

    expect(screen.queryByTestId('chat-completion-badge')).not.toBeInTheDocument();
  });

  it('renders the alerts navigation item and marks it active', () => {
    render(
      <MemoryRouter initialEntries={['/alerts']}>
        <SidebarNav />
      </MemoryRouter>,
    );

    const alertsLink = screen.getByRole('link', { name: '告警' });
    expect(alertsLink).toHaveAttribute('href', '/alerts');
    expect(alertsLink).toHaveAttribute('aria-current', 'page');
    expect(alertsLink).toHaveClass('text-foreground', 'after:bg-primary');
  });

  it('renders the AI signals navigation item and marks it active', () => {
    render(
      <MemoryRouter initialEntries={['/decision-signals']}>
        <SidebarNav />
      </MemoryRouter>,
    );

    const signalsLink = screen.getByRole('link', { name: '决策信号' });
    expect(signalsLink).toHaveAttribute('href', '/decision-signals');
    expect(signalsLink).toHaveAttribute('aria-current', 'page');
    expect(signalsLink).toHaveClass('text-foreground', 'after:bg-primary');
  });

  it('renders the data center navigation item and marks it active', () => {
    render(
      <MemoryRouter initialEntries={['/data']}>
        <SidebarNav />
      </MemoryRouter>,
    );

    const link = screen.getByRole('link', { name: '数据中心' });
    expect(link).toHaveAttribute('href', '/data');
    expect(link).toHaveAttribute('aria-current', 'page');
    expect(link).toHaveClass('text-foreground', 'after:bg-primary');
  });

  it('renders only the icon rail: no drawer variant, no theme or language switches', () => {
    render(<MemoryRouter><SidebarNav /></MemoryRouter>);

    expect(screen.queryByRole('button', { name: '切换主题' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '切换界面语言' })).not.toBeInTheDocument();
    expect(screen.getByText('DSA')).toHaveClass('font-mono');
  });

  it('keeps rail controls outside the scrollable navigation links', () => {
    render(<MemoryRouter><SidebarNav /></MemoryRouter>);

    const nav = screen.getByRole('navigation', { name: '主导航' });
    expect(nav).toHaveClass('min-h-0', 'overflow-y-auto');
    expect(nav).not.toContainElement(screen.getByRole('button', { name: '退出' }));
    // Theme and language switches moved to the top bar and the 更多 sheet.
    expect(screen.queryByRole('button', { name: '切换主题' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: '设置' })).toHaveClass('shrink-0');
  });

  const RAIL_LABELS = ['首页', '问股', '选股', '持仓', '决策信号', '回测', '告警', '数据中心', '用量', '设置'];

  it('lists all ten routes in the rail with settings last, marked by aria-current', () => {
    render(<MemoryRouter initialEntries={['/']}><SidebarNav /></MemoryRouter>);

    const nav = screen.getByRole('navigation', { name: '主导航' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(RAIL_LABELS);
    links.forEach((link) => expect(link).not.toHaveAttribute('aria-label'));
    expect(within(nav).getByRole('link', { name: '首页' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: '首页' })).toHaveClass('text-foreground', 'after:bg-primary');
    expect(within(nav).getByRole('link', { name: '回测' })).toHaveClass('text-muted-text');
    expect(within(nav).getByRole('link', { name: '回测' })).not.toHaveClass('after:bg-primary');
  });

  it('moves aria-current and the selection line when the route changes', () => {
    const GoBacktest = () => {
      const navigate = useNavigate();
      return <button type="button" onClick={() => navigate('/backtest')}>go backtest</button>;
    };
    render(<MemoryRouter initialEntries={['/']}><SidebarNav /><GoBacktest /></MemoryRouter>);

    fireEvent.click(screen.getByRole('button', { name: 'go backtest' }));

    const nav = screen.getByRole('navigation', { name: '主导航' });
    expect(within(nav).getByRole('link', { name: '回测' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: '回测' })).toHaveClass('after:bg-primary');
    expect(within(nav).getByRole('link', { name: '首页' })).not.toHaveAttribute('aria-current');
    expect(within(nav).getByRole('link', { name: '首页' })).not.toHaveClass('after:bg-primary');
  });

  it.each(['/settings?category=system', '/settings/'])(
    'explicitly confirms settings draft loss before logout at %s', async (path) => {
      mockLogout.mockClear();
      render(<MemoryRouter initialEntries={[path]}><SidebarNav /></MemoryRouter>);
      fireEvent.click(screen.getByRole('button', { name: '退出' }));
      expect(await screen.findByText(/退出会丢弃本页未保存的设置/)).toBeInTheDocument();
      expect(screen.getByText(/已发出的保存请求不会因退出而撤销/)).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: '取消' }));
      expect(mockLogout).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole('button', { name: '退出' }));
      fireEvent.click(screen.getByRole('button', { name: '确认退出' }));
      expect(mockLogout).toHaveBeenCalledTimes(1);
    },
  );

  it('opens the logout confirmation and confirms logout', async () => {
    render(
      <MemoryRouter initialEntries={['/chat']}>
        <SidebarNav />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: '退出' }));

    expect(await screen.findByRole('heading', { name: '退出登录' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '确认退出' }));
    expect(mockLogout).toHaveBeenCalled();
  });
});
