import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AlertsPage from '../AlertsPage';
import { dismissToast, useToastStore } from '../../stores/toastStore';
import { UiLanguageProvider } from '../../contexts/UiLanguageContext';
import { UI_LANGUAGE_STORAGE_KEY } from '../../utils/uiLanguage';

const {
  listRules,
  createRule,
  deleteRule,
  enableRule,
  disableRule,
  testRule,
  listTriggers,
  listNotifications,
} = vi.hoisted(() => ({
  listRules: vi.fn(),
  createRule: vi.fn(),
  deleteRule: vi.fn(),
  enableRule: vi.fn(),
  disableRule: vi.fn(),
  testRule: vi.fn(),
  listTriggers: vi.fn(),
  listNotifications: vi.fn(),
}));

vi.mock('../../api/alerts', () => ({
  alertsApi: {
    listRules,
    createRule,
    deleteRule,
    enableRule,
    disableRule,
    testRule,
    listTriggers,
    listNotifications,
  },
}));

vi.mock('../../api/portfolio', () => ({
  portfolioApi: {
    getAccounts: vi.fn().mockResolvedValue({ accounts: [] }),
  },
}));

const parsedError = {
  title: '加载失败',
  message: '告警 API 不可用',
  rawMessage: '告警 API 不可用',
  category: 'http_error' as const,
  status: 500,
};

const rule = {
  id: 1,
  name: '茅台价格突破',
  targetScope: 'single_symbol' as const,
  target: '600519',
  alertType: 'price_cross' as const,
  parameters: { direction: 'above' as const, price: 1800 },
  severity: 'warning' as const,
  enabled: true,
  source: 'api',
  createdAt: '2026-05-18T09:00:00',
  updatedAt: '2026-05-18T09:30:00',
};

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((promiseResolve) => {
    resolve = promiseResolve;
  });
  return { promise, resolve };
}

// Width-driven matchMedia stub (the alert tables switch layout at 768px and 1180px).
function stubViewport(width: number) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => {
      const min = /min-width:\s*(\d+)px/.exec(query);
      const max = /max-width:\s*(\d+)px/.exec(query);
      const matches = min ? width >= Number(min[1]) : max ? width <= Number(max[1]) : false;
      return {
        matches, media: query, onchange: null, addListener: vi.fn(), removeListener: vi.fn(),
        addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
      };
    }),
  });
}

afterEach(() => {
  delete (window as { matchMedia?: unknown }).matchMedia;
  window.localStorage.clear();
});

beforeEach(() => {
  vi.clearAllMocks();
  listRules.mockResolvedValue({ items: [rule], total: 1, page: 1, pageSize: 20 });
  listTriggers.mockResolvedValue({
    items: [
      {
        id: 10,
        ruleId: 1,
        target: '600519',
        observedValue: 1801,
        threshold: 1800,
        reason: '600519 price above 1800',
        dataSource: 'realtime_quote',
        dataTimestamp: '2026-05-18T09:30:00',
        triggeredAt: '2026-05-18T09:30:01',
        status: 'triggered',
      },
    ],
    total: 1,
    page: 1,
    pageSize: 20,
  });
  listNotifications.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 });
  testRule.mockResolvedValue({
    ruleId: 1,
    status: 'triggered',
    triggered: true,
    observedValue: 1801,
    message: '600519 price above 1800',
  });
  createRule.mockResolvedValue(rule);
  disableRule.mockResolvedValue({ ...rule, enabled: false });
  enableRule.mockResolvedValue(rule);
  deleteRule.mockResolvedValue({ deleted: 1 });
});

describe('AlertsPage', () => {
  it('names the page 警示 in zh-TW with one hidden h1 and the document title', async () => {
    window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh-TW');
    render(<UiLanguageProvider><AlertsPage /></UiLanguageProvider>);

    await screen.findByText('茅台价格突破');
    const headings = document.querySelectorAll('h1');
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveClass('sr-only');
    expect(headings[0]).toHaveTextContent(/^警示$/);
    expect(document.title.startsWith('警示')).toBe(true);
  });

  it('shows desk empty states when there are no rules, triggers, or notifications', async () => {
    listRules.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 });
    listTriggers.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 });
    render(<AlertsPage />);

    const rulesEmpty = (await screen.findByText('暂无告警规则')).closest('[data-variant]');
    expect(rulesEmpty).toHaveAttribute('data-variant', 'desk');
    expect(rulesEmpty).toHaveTextContent('已创建的告警规则会列在这里');
    expect((await screen.findByText('暂无触发历史')).closest('[data-variant]')).toHaveAttribute('data-variant', 'desk');
    expect((await screen.findByText('暂无通知尝试记录')).closest('[data-variant]')).toHaveAttribute('data-variant', 'desk');
    expect(document.querySelector('[data-variant="default"]')).toBeNull();
  });

  it('renders the rule list as two-line rows below 768px and keeps the enable switch working', async () => {
    stubViewport(390);
    render(<AlertsPage />);

    await screen.findByText('茅台价格突破');
    expect(screen.queryByTestId('alert-rule-table')).not.toBeInTheDocument();
    const rows = within(screen.getByTestId('alert-rule-list')).getAllByTestId('alert-rule-row');
    expect(rows).toHaveLength(1);
    expect(rows[0].children).toHaveLength(2);
    expect(within(rows[0]).getByText('上破 1800')).toBeInTheDocument();
    expect(within(rows[0]).getByText('已启用')).toBeInTheDocument();

    const toggle = within(rows[0]).getByRole('button', { name: '停用' });
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(toggle);
    await waitFor(() => expect(disableRule).toHaveBeenCalledWith(1));
    await waitFor(() => expect(listRules).toHaveBeenCalledTimes(2));
    // Trigger history is also a list of two-line rows on a phone.
    expect(within(await screen.findByTestId('alert-trigger-list')).getAllByTestId('alert-trigger-row')).toHaveLength(1);
  });

  it('shows every rule column at 1180px and above with figures in mono', async () => {
    stubViewport(1440);
    render(<AlertsPage />);

    await screen.findByText('茅台价格突破');
    const table = screen.getByTestId('alert-rule-table');
    expect(table).toHaveAttribute('data-layout', 'wide');
    expect(within(table).getAllByRole('columnheader')).toHaveLength(8);
    expect(table.className).not.toMatch(/min-w-/);
    const figures = table.querySelectorAll('[data-figure]');
    expect(figures.length).toBeGreaterThan(0);
    figures.forEach((figure) => expect(figure).toHaveClass('font-mono'));
    expect(await screen.findByTestId('alert-trigger-table')).toHaveAttribute('data-layout', 'wide');
  });

  it.each([
    [1180, 'stacked', 'wide'],
    [1280, 'stacked', 'wide'],
    [1440, 'stacked', 'wide'],
    [1600, 'side-by-side', 'wide'],
  ])('at %ipx lays the create form %s and keeps rule headers and pills on one line', async (width, layout, tableLayout) => {
    stubViewport(width);
    listRules.mockResolvedValue({
      items: [rule, { ...rule, id: 2, name: '已停用规则', enabled: false }],
      total: 2,
      page: 1,
      pageSize: 20,
    });
    render(<AlertsPage />);

    await screen.findByText('茅台价格突破');
    const container = screen.getByTestId('alert-rules-layout');
    expect(container).toHaveAttribute('data-layout', layout);
    if (layout === 'stacked') {
      expect(container).toHaveClass('grid-cols-1');
      expect(container.className).not.toMatch(/grid-cols-\[380px/);
    } else {
      expect(container).toHaveClass('grid-cols-[380px_minmax(0,1fr)]');
    }
    expect(container.firstElementChild).toHaveTextContent('创建告警规则');

    const table = screen.getByTestId('alert-rule-table');
    expect(table).toHaveAttribute('data-layout', tableLayout);
    within(table).getAllByRole('columnheader').forEach((header) => expect(header).toHaveClass('whitespace-nowrap'));
    ['价格突破', '警告', '已启用', '已停用'].forEach((label) => {
      within(table).getAllByText(label).forEach((pill) => expect(pill).toHaveClass('whitespace-nowrap'));
    });
  });

  it('shows the enable action of a disabled rule as a secondary button', async () => {
    stubViewport(1440);
    listRules.mockResolvedValue({ items: [{ ...rule, enabled: false }], total: 1, page: 1, pageSize: 20 });
    render(<AlertsPage />);

    await screen.findByText('茅台价格突破');
    const enable = within(screen.getByTestId('alert-rule-table')).getByRole('button', { name: '启用' });
    expect(enable).toHaveAttribute('aria-pressed', 'false');
    expect(enable).toHaveClass('bg-transparent', 'border-input');
    expect(enable.className).not.toMatch(/\bbg-foreground\b|\bbg-primary\b/);
  });

  it('keeps at most five rule columns between 768px and 1179px', async () => {
    stubViewport(1024);
    render(<AlertsPage />);

    await screen.findByText('茅台价格突破');
    const table = screen.getByTestId('alert-rule-table');
    expect(table).toHaveAttribute('data-layout', 'tablet');
    expect(within(table).getAllByRole('columnheader')).toHaveLength(5);
    // Moved fields stay in the identity subline.
    expect(within(table).getByText('上破 1800')).toBeInTheDocument();
    expect(within(table).getByText('来源：api')).toBeInTheDocument();
  });

  it('pages the rule list through pagination', async () => {
    const page2Rule = { ...rule, id: 2, name: '第二页规则', target: 'AAPL' };
    listRules.mockImplementation(async (query: { page?: number }) => (
      query.page === 2
        ? { items: [page2Rule], total: 21, page: 2, pageSize: 20 }
        : { items: [rule], total: 21, page: 1, pageSize: 20 }
    ));
    render(<AlertsPage />);

    expect(await screen.findByText('茅台价格突破')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '2' }));
    expect(await screen.findByText('第二页规则')).toBeInTheDocument();
    expect(listRules).toHaveBeenLastCalledWith({ enabled: undefined, alertType: undefined, page: 2, pageSize: 20 });
  });

  it('discloses environment rules even when the database rule list is empty', async () => {
    listRules.mockResolvedValue({
      items: [], total: 0, page: 1, pageSize: 20,
      ruleSources: { legacyConfigured: 2, legacyEffective: 1 },
    });
    render(<AlertsPage />);
    expect(await screen.findByText('存在环境变量告警规则')).toBeInTheDocument();
    expect(screen.getByText(/配置了 2 条有效规则.*去重后有 1 条/)).toBeInTheDocument();
    expect(screen.getByText(/删除或禁用页面规则不会停用环境规则/)).toBeInTheDocument();
  });

  it('keeps the warning when enabled database rules currently cover all environment rules', async () => {
    listRules.mockResolvedValue({
      items: [rule], total: 1, page: 1, pageSize: 20,
      ruleSources: { legacyConfigured: 1, legacyEffective: 0 },
    });
    render(<AlertsPage />);
    expect(await screen.findByText('存在环境变量告警规则')).toBeInTheDocument();
    expect(screen.getByText(/去重后有 0 条/)).toBeInTheDocument();
  });

  it('does not warn when no valid environment rules are configured', async () => {
    listRules.mockResolvedValue({
      items: [rule], total: 1, page: 1, pageSize: 20,
      ruleSources: { legacyConfigured: 0, legacyEffective: 0 },
    });
    render(<AlertsPage />);
    expect(await screen.findByText('茅台价格突破')).toBeInTheDocument();
    expect(screen.queryByText('存在环境变量告警规则')).not.toBeInTheDocument();
  });

  it('loads rules, trigger history, and notification empty state', async () => {
    render(<AlertsPage />);

    expect(screen.queryByText('管理事件告警、日线技术指标、自选股、持仓/账户联动和大盘红绿灯规则，执行一次性测试，并查看后台评估任务记录的触发历史。')).not.toBeInTheDocument();
    expect(screen.queryByText('Alert Center')).not.toBeInTheDocument();
    expect(await screen.findByText('茅台价格突破')).toBeInTheDocument();
    expect(await screen.findByText('600519 price above 1800')).toBeInTheDocument();
    expect(await screen.findByText('暂无通知尝试记录')).toBeInTheDocument();
    expect(listRules).toHaveBeenCalledWith({
      enabled: undefined,
      alertType: undefined,
      page: 1,
      pageSize: 20,
    });
    expect(listTriggers).toHaveBeenCalledWith({ page: 1, pageSize: 20 });
    expect(listNotifications).toHaveBeenCalledWith({ page: 1, pageSize: 20 });
  });

  it('runs a dry-run test and renders only declared response fields', async () => {
    listTriggers.mockResolvedValueOnce({ items: [], total: 0, page: 1, pageSize: 20 });
    render(<AlertsPage />);

    fireEvent.click(await screen.findByRole('button', { name: '测试' }));

    await waitFor(() => expect(testRule).toHaveBeenCalledWith(1));
    expect(await screen.findByText('测试结果')).toBeInTheDocument();
    expect(screen.getByText(/600519 price above 1800/)).toBeInTheDocument();
    expect(screen.getByText(/观察值：1801/)).toBeInTheDocument();
    expect(screen.queryByText(/realtime_quote/)).not.toBeInTheDocument();
  });

  it('renders batch dry-run summary and target results', async () => {
    testRule.mockResolvedValueOnce({
      ruleId: 1,
      targetScope: 'watchlist',
      status: 'triggered',
      triggered: true,
      observedValue: 11,
      message: 'Evaluated 2 targets',
      evaluatedCount: 2,
      triggeredCount: 1,
      degradedCount: 1,
      skippedCount: 0,
      targetResults: [
        {
          target: '600519',
          displayTarget: '自选股 - 600519',
          status: 'triggered',
          recordStatus: 'triggered',
          triggered: true,
          observedValue: 11,
          message: 'triggered',
        },
        {
          target: '000001',
          displayTarget: '自选股 - 000001',
          status: 'not_triggered',
          recordStatus: 'degraded',
          triggered: false,
          observedValue: null,
          message: 'degraded',
        },
      ],
    });
    render(<AlertsPage />);

    fireEvent.click(await screen.findByRole('button', { name: '测试' }));

    expect(await screen.findByText(/评估 2 · 触发 1 · 降级 1 · 跳过 0/)).toBeInTheDocument();
    expect(screen.getByText('自选股 - 600519')).toBeInTheDocument();
    expect(screen.getByText(/not_triggered \/ degraded/)).toBeInTheDocument();
  });

  it('creates a rule through the page form and reloads rules', async () => {
    render(<AlertsPage />);

    await screen.findByText('茅台价格突破');
    fireEvent.change(screen.getByLabelText('标的代码'), { target: { value: 'aapl' } });
    fireEvent.change(screen.getByLabelText('价格阈值'), { target: { value: '200' } });
    fireEvent.click(screen.getByRole('button', { name: '创建规则' }));

    await waitFor(() => {
      expect(createRule).toHaveBeenCalledWith(expect.objectContaining({
        target: 'AAPL',
        alertType: 'price_cross',
        parameters: { direction: 'above', price: 200 },
      }));
    });
    await waitFor(() => {
      expect(useToastStore.getState().toasts.map((toast) => toast.message)).toContain('已创建告警规则「茅台价格突破」');
    });
  });

  it.each([
    ['PLTR 突破', 'PLTR', 'price_cross', '已创建告警规则「PLTR 突破」'],
    ['', 'PLTR', 'price_cross', '已创建告警规则「PLTR 价格突破」'],
    [undefined, 'AAPL', 'volume_spike', '已创建告警规则「AAPL 成交量放大」'],
  ])('names a created rule without a name by target and type label (name=%s)', async (name, target, alertType, expected) => {
    for (const toast of useToastStore.getState().toasts) dismissToast(toast.id);
    createRule.mockResolvedValueOnce({ ...rule, id: 7, name, target, alertType });
    render(<AlertsPage />);

    await screen.findByText('茅台价格突破');
    fireEvent.change(screen.getByLabelText('标的代码'), { target: { value: 'pltr' } });
    fireEvent.change(screen.getByLabelText('价格阈值'), { target: { value: '30' } });
    fireEvent.click(screen.getByRole('button', { name: '创建规则' }));

    await waitFor(() => expect(useToastStore.getState().toasts).toHaveLength(1));
    const message = useToastStore.getState().toasts[0].message;
    expect(message).toBe(expected);
    expect(message).not.toContain('{');
  });

  it('keeps create form values when create API fails', async () => {
    createRule.mockRejectedValueOnce({ parsedError });
    render(<AlertsPage />);

    await screen.findByText('茅台价格突破');
    fireEvent.change(screen.getByLabelText('标的代码'), { target: { value: 'aapl' } });
    fireEvent.change(screen.getByLabelText('价格阈值'), { target: { value: '200' } });
    fireEvent.click(screen.getByRole('button', { name: '创建规则' }));

    expect(await screen.findByText('加载失败')).toBeInTheDocument();
    expect(screen.getByLabelText('标的代码')).toHaveValue('aapl');
    expect(screen.getByLabelText('价格阈值')).toHaveValue(200);

    // The failure sits inside the form block with a retry that resends the same request.
    const alert = screen.getByText('加载失败').closest('[role="alert"]') as HTMLElement;
    expect(screen.getByRole('button', { name: '创建规则' }).closest('form')).toContainElement(alert);
    fireEvent.click(within(alert).getByRole('button', { name: '重试' }));
    await waitFor(() => expect(createRule).toHaveBeenCalledTimes(2));
    expect(createRule.mock.calls[1][0]).toEqual(createRule.mock.calls[0][0]);
    await waitFor(() => expect(screen.queryByText('加载失败')).not.toBeInTheDocument());
    // A successful retry resets the form exactly like a normal create.
    await waitFor(() => expect(screen.getByLabelText('标的代码')).toHaveValue(''));
  });

  it('retries with the current form values, not the payload that failed', async () => {
    createRule.mockRejectedValueOnce({ parsedError });
    render(<AlertsPage />);

    await screen.findByText('茅台价格突破');
    fireEvent.change(screen.getByLabelText('标的代码'), { target: { value: 'aapl' } });
    fireEvent.change(screen.getByLabelText('价格阈值'), { target: { value: '100' } });
    fireEvent.click(screen.getByRole('button', { name: '创建规则' }));

    const alert = (await screen.findByText('加载失败')).closest('[role="alert"]') as HTMLElement;
    expect(createRule.mock.calls[0][0]).toEqual(expect.objectContaining({ parameters: { direction: 'above', price: 100 } }));
    fireEvent.change(screen.getByLabelText('价格阈值'), { target: { value: '120' } });
    fireEvent.click(within(alert).getByRole('button', { name: '重试' }));

    await waitFor(() => expect(createRule).toHaveBeenCalledTimes(2));
    expect(createRule.mock.calls[1][0]).toEqual(expect.objectContaining({
      target: 'AAPL',
      parameters: { direction: 'above', price: 120 },
    }));
    await waitFor(() => expect(screen.getByLabelText('价格阈值')).toHaveValue(null));
  });

  it('clamps rules pagination when a mutation leaves the current page empty', async () => {
    const page2Rule = { ...rule, id: 2, name: '第二页规则', target: 'AAPL' };
    listRules
      .mockResolvedValueOnce({ items: [rule], total: 21, page: 1, pageSize: 20 })
      .mockResolvedValueOnce({ items: [page2Rule], total: 21, page: 2, pageSize: 20 })
      .mockResolvedValueOnce({ items: [], total: 20, page: 2, pageSize: 20 })
      .mockResolvedValue({ items: [rule], total: 20, page: 1, pageSize: 20 });

    render(<AlertsPage />);

    expect(await screen.findByText('茅台价格突破')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '2' }));
    expect(await screen.findByText('第二页规则')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('删除 第二页规则'));
    fireEvent.click(await screen.findByRole('button', { name: '删除' }));

    await waitFor(() => expect(deleteRule).toHaveBeenCalledWith(2));
    await waitFor(() => {
      expect(listRules).toHaveBeenCalledWith({
        enabled: undefined,
        alertType: undefined,
        page: 1,
        pageSize: 20,
      });
    });
    expect(await screen.findByText('茅台价格突破')).toBeInTheDocument();
  });

  it('keeps the latest rules response when filter requests resolve out of order', async () => {
    const initialRequest = createDeferred<{ items: Array<typeof rule>; total: number; page: number; pageSize: number }>();
    const filteredRequest = createDeferred<{ items: Array<typeof rule>; total: number; page: number; pageSize: number }>();
    const staleRule = { ...rule, id: 3, name: '旧筛选规则', enabled: true };
    const filteredRule = { ...rule, id: 4, name: '停用规则', enabled: false };
    listRules
      .mockReset()
      .mockReturnValueOnce(initialRequest.promise)
      .mockReturnValueOnce(filteredRequest.promise);

    render(<AlertsPage />);

    fireEvent.change(screen.getByLabelText('启停状态'), { target: { value: 'disabled' } });
    await waitFor(() => expect(listRules).toHaveBeenCalledTimes(2));

    filteredRequest.resolve({ items: [filteredRule], total: 1, page: 1, pageSize: 20 });
    expect(await screen.findByText('停用规则')).toBeInTheDocument();

    initialRequest.resolve({ items: [staleRule], total: 1, page: 1, pageSize: 20 });
    await waitFor(() => expect(screen.queryByText('旧筛选规则')).not.toBeInTheDocument());
    expect(screen.getByText('停用规则')).toBeInTheDocument();
  });

  it('refreshes toggle results with the latest enabled filter after a pending mutation', async () => {
    const enabledRule = { ...rule, name: '可停用规则', enabled: true };
    const disabledRule = { ...rule, id: 2, name: '已停用规则', enabled: false };
    const otherEnabledRule = { ...rule, id: 3, name: '其他启用规则', enabled: true };
    const disableRequest = createDeferred<typeof disabledRule>();
    let mutationApplied = false;

    disableRule.mockReturnValueOnce(disableRequest.promise);
    listRules.mockImplementation(async (query: { enabled?: boolean }) => {
      if (query.enabled === false) {
        return {
          items: mutationApplied ? [disabledRule, { ...enabledRule, enabled: false }] : [disabledRule],
          total: mutationApplied ? 2 : 1,
          page: 1,
          pageSize: 20,
        };
      }
      return {
        items: [mutationApplied ? { ...enabledRule, enabled: false } : enabledRule, disabledRule, otherEnabledRule],
        total: 3,
        page: 1,
        pageSize: 20,
      };
    });

    render(<AlertsPage />);

    expect(await screen.findByText('其他启用规则')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: '停用' })[0]);
    fireEvent.change(screen.getByLabelText('启停状态'), { target: { value: 'disabled' } });

    await waitFor(() => expect(screen.queryByText('其他启用规则')).not.toBeInTheDocument());
    await act(async () => {
      mutationApplied = true;
      disableRequest.resolve({ ...enabledRule, enabled: false });
    });

    await waitFor(() => expect(listRules).toHaveBeenLastCalledWith({
      enabled: false,
      alertType: undefined,
      page: 1,
      pageSize: 20,
    }));
    expect(screen.getByLabelText('启停状态')).toHaveValue('disabled');
    expect(screen.getByText('可停用规则')).toBeInTheDocument();
    expect(screen.queryByText('其他启用规则')).not.toBeInTheDocument();
  });

  it('refreshes create results with the latest type filter after a pending mutation', async () => {
    const priceRule = { ...rule, name: '价格规则', alertType: 'price_cross' as const };
    const volumeRule = { ...rule, id: 2, name: '成交量规则', alertType: 'volume_spike' as const };
    const createRequest = createDeferred<typeof priceRule>();

    createRule.mockReturnValueOnce(createRequest.promise);
    listRules.mockImplementation(async (query: { alertType?: string }) => {
      if (query.alertType === 'volume_spike') {
        return { items: [volumeRule], total: 1, page: 1, pageSize: 20 };
      }
      if (query.alertType === 'price_cross') {
        return { items: [priceRule], total: 1, page: 1, pageSize: 20 };
      }
      return { items: [priceRule, volumeRule], total: 2, page: 1, pageSize: 20 };
    });

    render(<AlertsPage />);

    expect(await screen.findByText('价格规则')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('标的代码'), { target: { value: 'aapl' } });
    fireEvent.change(screen.getByLabelText('价格阈值'), { target: { value: '200' } });
    fireEvent.click(screen.getByRole('button', { name: '创建规则' }));
    fireEvent.change(screen.getAllByLabelText('规则类型')[1], { target: { value: 'volume_spike' } });

    await waitFor(() => expect(screen.queryByText('价格规则')).not.toBeInTheDocument());
    await act(async () => {
      createRequest.resolve(priceRule);
    });

    await waitFor(() => expect(listRules).toHaveBeenLastCalledWith({
      enabled: undefined,
      alertType: 'volume_spike',
      page: 1,
      pageSize: 20,
    }));
    expect(screen.getAllByLabelText('规则类型')[1]).toHaveValue('volume_spike');
    expect(screen.getByText('成交量规则')).toBeInTheDocument();
    expect(screen.queryByText('价格规则')).not.toBeInTheDocument();
  });

  it('refreshes delete results with the latest page after a pending mutation', async () => {
    const page2Rule = { ...rule, id: 2, name: '第二页待删规则', target: 'AAPL' };
    const deleteRequest = createDeferred<{ deleted: number }>();

    deleteRule.mockReturnValueOnce(deleteRequest.promise);
    listRules.mockImplementation(async (query: { page?: number }) => {
      if (query.page === 2) {
        return { items: [page2Rule], total: 21, page: 2, pageSize: 20 };
      }
      return { items: [rule], total: 21, page: 1, pageSize: 20 };
    });

    render(<AlertsPage />);

    expect(await screen.findByText('茅台价格突破')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '2' }));
    expect(await screen.findByText('第二页待删规则')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('删除 第二页待删规则'));
    fireEvent.click(await screen.findByRole('button', { name: '删除' }));
    fireEvent.click(screen.getByRole('button', { name: '1' }));

    expect(await screen.findByText('茅台价格突破')).toBeInTheDocument();
    await act(async () => {
      deleteRequest.resolve({ deleted: 1 });
    });

    await waitFor(() => expect(listRules).toHaveBeenLastCalledWith({
      enabled: undefined,
      alertType: undefined,
      page: 1,
      pageSize: 20,
    }));
    expect(screen.getByText('茅台价格突破')).toBeInTheDocument();
    expect(screen.queryByText('第二页待删规则')).not.toBeInTheDocument();
  });

  it('renders API errors through ApiErrorAlert', async () => {
    listRules.mockRejectedValueOnce({ parsedError });

    render(<AlertsPage />);

    expect(await screen.findByText('加载失败')).toBeInTheDocument();
    expect(screen.getByText('告警 API 不可用')).toBeInTheDocument();
  });
});
