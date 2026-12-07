import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { analysisApi, DuplicateTaskError } from '../../api/analysis';
import { agentApi } from '../../api/agent';
import { historyApi } from '../../api/history';
import { systemConfigApi } from '../../api/systemConfig';
import { UiLanguageProvider } from '../../contexts/UiLanguageContext';
import { useTaskStream } from '../../hooks/useTaskStream';
import { useStockPoolStore } from '../../stores';
import type { RunFlowSnapshot } from '../../types/runFlow';
import { getReportText, normalizeReportLanguage } from '../../utils/reportLanguage';
import { UI_LANGUAGE_STORAGE_KEY } from '../../utils/uiLanguage';
import { MarketClock } from '../../components/layout/MarketClock';
import { ShellSlotProvider, useShellSlotContent } from '../../components/layout/ShellSlotContext';
import { clearStockKlineCache } from '../../hooks/useStockKline';
import HomePage from '../HomePage';
import { ToastViewport } from '../../components/common/ToastViewport';
import { dismissToast, useToastStore } from '../../stores/toastStore';

// HomePage places its search and analysis controls in the shell top bar slot; render the slot
// next to the page the way ShellHeader does.
const ShellSlotOutlet = () => {
  const slot = useShellSlotContent();
  return slot ? <div data-testid="shell-top-bar-slot">{slot}</div> : null;
};

// Viewport width used by the matchMedia stub; the desk layout reads its breakpoints from it.
let viewportWidth = 1440;
const stubViewport = (width: number) => {
  viewportWidth = width;
};
const matchesQuery = (query: string): boolean => {
  const min = /min-width:\s*(\d+)px/.exec(query);
  const max = /max-width:\s*(\d+)px/.exec(query);
  if (min) return viewportWidth >= Number(min[1]);
  if (max) return viewportWidth <= Number(max[1]);
  return false;
};

const HomeWithShellSlot = () => (
  <ShellSlotProvider>
    <ShellSlotOutlet />
    <HomePage />
  </ShellSlotProvider>
);

const navigateMock = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

vi.mock('../../api/history', () => ({
  historyApi: {
    getList: vi.fn(),
    getDetail: vi.fn(),
    getNews: vi.fn().mockResolvedValue({ total: 0, items: [] }),
    getMarkdown: vi.fn().mockResolvedValue('# report'),
    getDiagnostics: vi.fn(),
    getRecordFlow: vi.fn(),
    getStockBarList: vi.fn().mockResolvedValue({ total: 0, items: [] }),
    deleteByCode: vi.fn(),
  },
}));

vi.mock('../../api/analysis', async () => {
  const actual = await vi.importActual<typeof import('../../api/analysis')>('../../api/analysis');
  return {
    ...actual,
    analysisApi: {
      analyzeAsync: vi.fn(),
      triggerMarketReview: vi.fn(),
      getStatus: vi.fn(),
      getTasks: vi.fn(),
      getTaskFlow: vi.fn(),
    },
  };
});

vi.mock('../../api/systemConfig', () => ({
  systemConfigApi: {
    getConfig: vi.fn(),
    getSetupStatus: vi.fn(),
    getWatchlist: vi.fn().mockResolvedValue([]),
    addToWatchlist: vi.fn().mockResolvedValue([]),
    removeFromWatchlist: vi.fn().mockResolvedValue([]),
  },
}));

vi.mock('../../api/agent', () => ({
  agentApi: {
    getSkills: vi.fn(),
  },
}));

vi.mock('../../hooks/useTaskStream', () => ({
  useTaskStream: vi.fn(),
}));

let stockIndexItems: Array<{
  canonicalCode: string;
  displayCode: string;
  aliases?: string[];
  assetType: string;
}> = [];
let stockIndexLoading = false;
let stockIndexFallback = false;
let stockIndexLoaded = true;

vi.mock('../../api/stocks', () => ({
  stocksApi: { getHistory: vi.fn().mockResolvedValue([]) },
}));

vi.mock('../../hooks/useStockIndex', () => ({
  useStockIndex: () => ({
    index: stockIndexItems,
    loading: stockIndexLoading,
    error: null,
    fallback: stockIndexFallback,
    loaded: stockIndexLoaded,
  }),
}));

const historyItem = {
  id: 1,
  queryId: 'q-1',
  stockCode: '600519',
  stockName: '贵州茅台',
  sentimentScore: 82,
  operationAdvice: '买入',
  createdAt: '2026-03-18T08:00:00Z',
};

const historyReport = {
  meta: {
    id: 1,
    queryId: 'q-1',
    stockCode: '600519',
    stockName: '贵州茅台',
    reportType: 'detailed' as const,
    reportLanguage: 'zh' as const,
    createdAt: '2026-03-18T08:00:00Z',
  },
  summary: {
    analysisSummary: '趋势维持强势',
    operationAdvice: '继续观察买点',
    trendPrediction: '短线震荡偏强',
    sentimentScore: 78,
  },
};

function configureWatchlistBatch(count: number): string[] {
  const codes = Array.from({ length: count }, (_, index) => `T${String(index + 1).padStart(3, '0')}`);
  vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue(codes);
  vi.mocked(historyApi.getStockBarList).mockResolvedValue({
    total: codes.length,
    items: codes.map((code, index) => ({
      id: 500 + index,
      stockCode: code,
      stockName: code,
      reportType: 'detailed',
      sentimentScore: 60,
      operationAdvice: '观察',
      analysisCount: 1,
      lastAnalysisTime: '2026-01-01T09:00:00+08:00',
    })),
  });
  vi.mocked(historyApi.getList).mockResolvedValue({
    total: 0,
    page: 1,
    limit: 20,
    items: [],
  });
  return codes;
}

const marketReviewHistoryItem = {
  id: 2,
  queryId: 'market-review-q-1',
  stockCode: 'MARKET',
  stockName: '大盘复盘',
  reportType: 'market_review' as const,
  createdAt: '2026-03-18T08:00:00Z',
};

const marketReviewHistoryReport = {
  meta: {
    id: 2,
    queryId: 'market-review-q-1',
    stockCode: 'MARKET',
    stockName: '大盘复盘',
    reportType: 'market_review' as const,
    reportLanguage: 'zh' as const,
    createdAt: '2026-03-18T08:00:00Z',
  },
  summary: {
    analysisSummary: '大盘复盘摘要',
    operationAdvice: '查看复盘',
    trendPrediction: '大盘复盘',
    sentimentScore: 50,
  },
};

const runFlowSnapshot: RunFlowSnapshot = {
  taskId: 'task-1',
  traceId: 'trace-1',
  stockCode: '600519',
  stockName: '贵州茅台',
  status: 'running',
  generatedAt: '2026-06-08T08:00:00Z',
  summary: {
    elapsedMs: 1200,
    failedAttempts: 0,
    fallbackCount: 0,
    dataSourceCount: 1,
    eventCount: 1,
  },
  lanes: [
    { id: 'entry', label: '入口', order: 1 },
    { id: 'analysis', label: '分析引擎', order: 2 },
  ],
  nodes: [
    {
      id: 'request',
      lane: 'entry',
      kind: 'entry',
      label: '用户请求',
      status: 'success',
    },
    {
      id: 'analysis',
      lane: 'analysis',
      kind: 'analysis',
      label: '分析流程',
      status: 'running',
    },
  ],
  edges: [
    {
      id: 'request-analysis',
      from: 'request',
      to: 'analysis',
      kind: 'control',
      status: 'running',
      label: '调度',
    },
  ],
  events: [
    {
      id: 'evt-1',
      timestamp: '2026-06-08T08:00:00Z',
      severity: 'info',
      type: 'task_started',
      nodeId: 'analysis',
      title: '任务开始',
    },
  ],
};

const toastMessages = () => useToastStore.getState().toasts.map((toast) => toast.message);

describe('HomePage', () => {
  beforeEach(() => {
    for (const toast of useToastStore.getState().toasts) dismissToast(toast.id);
    vi.clearAllMocks();
    clearStockKlineCache();
    stubViewport(1440);
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: (query: string) => ({
        matches: matchesQuery(query),
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }),
    });
    navigateMock.mockReset();
    stockIndexItems = [];
    stockIndexLoading = false;
    stockIndexFallback = false;
    stockIndexLoaded = true;
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh');
    useStockPoolStore.getState().resetDashboardState();
    vi.mocked(analysisApi.getTasks).mockResolvedValue({
      total: 0,
      pending: 0,
      processing: 0,
      tasks: [],
    });
    vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue([]);
    vi.mocked(agentApi.getSkills).mockResolvedValue({ skills: [], default_skill_id: '' });
    vi.mocked(historyApi.getDiagnostics).mockResolvedValue({
      status: 'unknown',
      statusLabel: '未知',
      reason: '旧报告或诊断证据不足，无法判断本次运行状态',
      components: {},
      copyText: 'data_status: unknown',
    });
    vi.mocked(historyApi.getRecordFlow).mockResolvedValue(runFlowSnapshot);
    vi.mocked(analysisApi.getTaskFlow).mockResolvedValue(runFlowSnapshot);
    vi.mocked(systemConfigApi.getSetupStatus).mockResolvedValue({
      isComplete: true,
      readyForSmoke: true,
      requiredMissingKeys: [],
      nextStepKey: null,
      checks: [],
    });
  });

  it('renders the dashboard workspace and auto-loads the first report', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 1,
      page: 1,
      limit: 20,
      items: [historyItem],
    });
    vi.mocked(historyApi.getDetail).mockResolvedValue(historyReport);
    vi.mocked(analysisApi.analyzeAsync).mockResolvedValue({
      taskId: 'task-1',
      status: 'pending',
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    const dashboard = await screen.findByTestId('home-dashboard');
    expect(dashboard).toBeInTheDocument();
    expect(screen.getByTestId('home-dashboard-scroll')).toBeInTheDocument();
    // 1440 wide: history, report and evidence columns side by side.
    const desk = screen.getByTestId('home-desk');
    expect(desk).toHaveClass('grid-cols-[264px_minmax(0,1fr)_300px]');
    await waitFor(() => {
      expect(['left', 'center', 'right'].every((column) => dashboard.querySelector(`[data-desk-column="${column}"]`))).toBe(true);
    });
    expect(within(dashboard.querySelector('[data-desk-column="left"]') as HTMLElement).getByTestId('home-stock-workspace')).toBeInTheDocument();
    expect(screen.getByLabelText('股票代码')).toBeInTheDocument();
    expect(await screen.findByText('趋势维持强势')).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: getReportText(normalizeReportLanguage(historyReport.meta.reportLanguage)).fullReport,
      }),
    ).toBeInTheDocument();
    expect(historyApi.getMarkdown).not.toHaveBeenCalled();
  });

  it('loads markdown only after opening the full report drawer', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 1,
      page: 1,
      limit: 20,
      items: [historyItem],
    });
    vi.mocked(historyApi.getDetail).mockResolvedValue(historyReport);
    vi.mocked(historyApi.getMarkdown).mockResolvedValue('# Full Markdown Report');

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    const fullReportButton = await screen.findByRole('button', {
      name: getReportText(normalizeReportLanguage(historyReport.meta.reportLanguage)).fullReport,
    });
    expect(historyApi.getMarkdown).not.toHaveBeenCalled();

    fireEvent.click(fullReportButton);

    await waitFor(() => {
      expect(historyApi.getMarkdown).toHaveBeenCalledWith(historyReport.meta.id);
    });
    expect(await screen.findByRole('heading', { name: 'Full Markdown Report' })).toBeInTheDocument();
  });

  it('shows the empty report workspace when history is empty', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    expect(await screen.findByText('开始分析')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '开始分析', level: 3 })).toBeInTheDocument();
    // The hint no longer says “left”: below 1180px the history lives in a drawer.
    expect(screen.getByText('在上方输入股票代码或名称，按「分析」产生报告。')).toBeInTheDocument();
    expect(screen.getByText('暂无个股记录')).toBeInTheDocument();

    const startPanel = screen.getByRole('heading', { name: '开始分析', level: 3 }).closest('[data-variant]') as HTMLElement;
    expect(startPanel).toHaveAttribute('data-variant', 'desk');
    expect(startPanel.className).not.toMatch(/border-dashed|text-center/);
    expect(screen.getByTestId('home-start-panel').parentElement?.className ?? '').not.toMatch(/items-center/);
    expect(screen.queryByTestId('home-start-recent')).not.toBeInTheDocument();

    fireEvent.click(within(startPanel).getByRole('button', { name: '输入代码' }));
    expect(document.activeElement).toBe(screen.getByLabelText('股票代码'));
  });

  it('shows the A-share rejection message for 600519 and does not start an analysis', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );
    expect(await screen.findByText('开始分析')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('股票代码'), { target: { value: '600519' } });
    await act(async () => {
      useStockPoolStore.getState().setQuery('600519');
      await useStockPoolStore.getState().submitAnalysis();
    });

    expect(await screen.findByText(/已不再支持陆股（沪深京）代码：600519/)).toBeInTheDocument();
    expect(analysisApi.analyzeAsync).not.toHaveBeenCalled();
    expect(useStockPoolStore.getState().isAnalyzing).toBe(false);
  });

  it('leaves recent records to the phone history list below 768px instead of repeating them in the start panel', async () => {
    stubViewport(390);
    const records = Array.from({ length: 7 }, (_, index) => ({
      ...historyItem,
      id: 200 + index,
      queryId: `qp-${index}`,
      stockCode: `60010${index}`,
      stockName: `手机${index}`,
      createdAt: `2026-03-1${index}T08:00:00Z`,
    }));
    vi.mocked(historyApi.getList).mockResolvedValue({ total: 7, page: 1, limit: 20, items: records });
    vi.mocked(historyApi.getDetail).mockRejectedValue(new Error('detail failed'));

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    expect(await screen.findByTestId('home-start-panel')).toBeInTheDocument();
    expect(screen.queryByTestId('home-start-recent')).not.toBeInTheDocument();
    expect(await screen.findByTestId('home-compact-history')).toHaveTextContent('手机6');
  });

  it('lists the five most recent records in the start panel and opens the first', async () => {
    const records = Array.from({ length: 7 }, (_, index) => ({
      ...historyItem,
      id: 100 + index,
      queryId: `q-${index}`,
      stockCode: `60000${index}`,
      stockName: `样本${index}`,
      createdAt: `2026-03-1${index}T08:00:00Z`,
    }));
    vi.mocked(historyApi.getList).mockResolvedValue({ total: 7, page: 1, limit: 20, items: records });
    vi.mocked(historyApi.getDetail)
      .mockRejectedValueOnce(new Error('detail failed'))
      .mockResolvedValue(historyReport);

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    const recent = await screen.findByTestId('home-start-recent');
    const buttons = within(recent).getAllByRole('button');
    expect(buttons).toHaveLength(5);
    expect(buttons[0]).toHaveTextContent('样本6');
    expect(buttons[4]).toHaveTextContent('样本2');

    fireEvent.click(buttons[0]);
    await waitFor(() => expect(historyApi.getDetail).toHaveBeenLastCalledWith(106));
  });

  it('opens the run-flow drawer from an active task in TaskPanel', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });
    vi.mocked(analysisApi.getTasks).mockResolvedValue({
      total: 1,
      pending: 0,
      processing: 1,
      tasks: [
        {
          taskId: 'task-1',
          traceId: 'trace-1',
          stockCode: '600519',
          stockName: '贵州茅台',
          status: 'processing',
          progress: 35,
          message: '分析中',
          reportType: 'detailed',
          createdAt: '2026-06-08T08:00:00Z',
        },
      ],
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('button', { name: '查看 贵州茅台 运行流' }));

    await waitFor(() => {
      expect(analysisApi.getTaskFlow).toHaveBeenCalledWith('task-1');
    });
    expect(await screen.findByTestId('run-flow-panel')).toBeInTheDocument();
    expect(screen.getByText('贵州茅台 运行流')).toBeInTheDocument();
  });

  it('opens the run-flow drawer from completed report diagnostics', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 1,
      page: 1,
      limit: 20,
      items: [historyItem],
    });
    vi.mocked(historyApi.getDetail).mockResolvedValue(historyReport);

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    // Run diagnostics live in the 原始資料 tab of the report.
    fireEvent.click(await screen.findByRole('tab', { name: '原始资料' }));
    fireEvent.click(await screen.findByText('运行状态'));
    fireEvent.click(screen.getByRole('button', { name: '查看历史记录 1 运行流' }));

    await waitFor(() => {
      expect(historyApi.getRecordFlow).toHaveBeenCalledWith(1);
    });
    expect(await screen.findByTestId('run-flow-panel')).toBeInTheDocument();
    expect(screen.getByText('贵州茅台 历史运行流')).toBeInTheDocument();
  });

  it('shows market review history in the stock bar', async () => {
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({
      total: 1,
      items: [{
        id: 11,
        stockCode: 'AAPL',
        stockName: 'Apple',
        reportType: 'detailed',
        sentimentScore: 72,
        operationAdvice: '观察',
        analysisCount: 2,
        lastAnalysisTime: '2026-03-19T08:00:00Z',
      }],
    });
    vi.mocked(historyApi.getList).mockImplementation((params: { reportType?: string } = {}) => {
      if (params.reportType === 'market_review') {
        return Promise.resolve({
          total: 1,
          page: 1,
          limit: 10,
          items: [marketReviewHistoryItem],
        });
      }
      return Promise.resolve({
        total: 0,
        page: 1,
        limit: 20,
        items: [],
      });
    });
    vi.mocked(historyApi.getDetail).mockResolvedValue(marketReviewHistoryReport);

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('button', { name: /MARKET/ })).toBeInTheDocument();
    const newerStockButton = await screen.findByRole('button', { name: /AAPL/ });
    const marketButton = await screen.findByRole('button', { name: /MARKET/ });
    expect(newerStockButton.compareDocumentPosition(marketButton) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByText('大盘复盘历史')).not.toBeInTheDocument();
    expect(historyApi.getList).toHaveBeenCalledWith({
      stockCode: 'MARKET',
      reportType: 'market_review',
      page: 1,
      limit: 10,
    });

    fireEvent.click(await screen.findByRole('button', { name: /MARKET/ }));

    expect(await screen.findByText('大盘复盘摘要')).toBeInTheDocument();
  });

  it('treats timezone-less stock-bar timestamps as Shanghai local time for watchlist pending state', async () => {
    const todayInShanghai = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date());
    vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue(['600519']);
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({
      total: 1,
      items: [{
        id: 11,
        stockCode: '600519',
        stockName: '贵州茅台',
        reportType: 'detailed',
        sentimentScore: 72,
        operationAdvice: '观察',
        analysisCount: 2,
        lastAnalysisTime: `${todayInShanghai}T23:30:00`,
      }],
    });
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));

    expect(await screen.findByLabelText('今日已分析')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '仅未分析' })).toBeDisabled();
    expect(analysisApi.analyzeAsync).not.toHaveBeenCalled();
  });

  it('marks an activated stock-bar row selected in the same frame, masks the report, and restores the previous row on failure with 重试', async () => {
    const pltr = { id: 31, stockCode: 'PLTR', stockName: 'Palantir', reportType: 'detailed', sentimentScore: 42, operationAdvice: '观望', analysisCount: 1, lastAnalysisTime: '2026-11-16T17:57:00+08:00' };
    const aapl = { ...pltr, id: 32, stockCode: 'AAPL', stockName: 'Apple' };
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({ total: 2, items: [pltr, aapl] });
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 2,
      page: 1,
      limit: 20,
      items: [
        { ...historyItem, id: 31, stockCode: 'PLTR', stockName: 'Palantir' },
        { ...historyItem, id: 32, stockCode: 'AAPL', stockName: 'Apple' },
      ],
    });
    let rejectDetail: (reason: unknown) => void = () => undefined;
    vi.mocked(historyApi.getDetail)
      .mockResolvedValueOnce({
        ...historyReport,
        meta: { ...historyReport.meta, id: 31, stockCode: 'PLTR', stockName: 'Palantir' },
      })
      .mockImplementationOnce(() => new Promise((_resolve, reject) => {
        rejectDetail = reject;
      }))
      .mockResolvedValue({
        ...historyReport,
        meta: { ...historyReport.meta, id: 32, stockCode: 'AAPL', stockName: 'Apple' },
        summary: { ...historyReport.summary, analysisSummary: 'AAPL 报告已打开' },
      });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    const workspace = await screen.findByTestId('home-stock-workspace');
    const rowButton = (name: RegExp) => within(workspace).getAllByRole('button', { name }).find((button) => !button.hasAttribute('aria-label')) as HTMLElement;
    await within(workspace).findAllByRole('button', { name: /Palantir/ });
    const pltrButton = rowButton(/Palantir/);
    await waitFor(() => expect(pltrButton).toHaveAttribute('aria-current', 'true'));
    const aaplButton = rowButton(/Apple/);

    fireEvent.click(aaplButton);
    // Same frame as the click: the AAPL row is selected and the report region is busy.
    expect(aaplButton).toHaveAttribute('aria-current', 'true');
    expect(aaplButton.closest('.selectable-row')).toHaveClass('selectable-row-selected');
    expect(pltrButton).not.toHaveAttribute('aria-current');
    expect(screen.getByTestId('home-dashboard-scroll')).toHaveAttribute('aria-busy', 'true');
    // The right column masks the outgoing report's figures too, and actions on it wait for the new report.
    const rightColumn = document.querySelector('[data-desk-column="right"]');
    if (rightColumn) {
      expect(rightColumn).toHaveAttribute('aria-busy', 'true');
      expect(rightColumn).toHaveAttribute('data-report-region');
    }
    const quotePanel = screen.getByTestId('report-quote-panel');
    expect(within(quotePanel).getByRole('button', { name: /自选/ })).toBeDisabled();
    expect(within(quotePanel).getByRole('button', { name: /分享/ })).toBeDisabled();

    await act(async () => {
      rejectDetail(new Error('detail failed'));
    });
    await waitFor(() => expect(pltrButton).toHaveAttribute('aria-current', 'true'));
    expect(aaplButton).not.toHaveAttribute('aria-current');
    expect(screen.getByTestId('home-dashboard-scroll')).not.toHaveAttribute('aria-busy');
    expect(document.querySelector('[data-desk-column="right"][aria-busy]')).toBeNull();
    expect(within(screen.getByTestId('report-quote-panel')).getByRole('button', { name: /自选/ })).toBeEnabled();
    const alert = await screen.findByRole('alert');
    fireEvent.click(within(alert).getByRole('button', { name: '重试' }));

    await waitFor(() => expect(historyApi.getDetail).toHaveBeenLastCalledWith(32));
    expect(await screen.findByText('AAPL 报告已打开')).toBeInTheDocument();
    expect(aaplButton).toHaveAttribute('aria-current', 'true');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('opens the latest report when clicking a watchlist row and marks it selected', async () => {
    vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue(['600519']);
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({
      total: 1,
      items: [{
        id: 21,
        stockCode: '600519',
        stockName: '贵州茅台',
        reportType: 'detailed',
        sentimentScore: 88,
        operationAdvice: '买入',
        analysisCount: 1,
        lastAnalysisTime: '2026-03-19T09:00:00+08:00',
      }],
    });
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });
    vi.mocked(historyApi.getDetail).mockResolvedValue({
      ...historyReport,
      meta: {
        ...historyReport.meta,
        id: 21,
      },
      summary: {
        ...historyReport.summary,
        analysisSummary: '自选股详情已打开',
      },
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));

    const rowButton = await screen.findByRole('button', { name: '打开 600519 最新分析详情' });
    fireEvent.click(rowButton);

    await waitFor(() => {
      expect(historyApi.getDetail).toHaveBeenCalledWith(21);
    });
    expect(await screen.findByText('自选股详情已打开')).toBeInTheDocument();
    expect(rowButton).toHaveAttribute('aria-current', 'true');
  });

  it('keeps index and same-code stock watchlist rows independent when stock-bar and active tasks coexist (PR #2312)', async () => {
    stockIndexItems = [
      { canonicalCode: 'sh000016', displayCode: 'sh000016', aliases: ['000016.SH'], assetType: 'index' },
    ];
    // The index watchlist input is the raw ALIAS form (`000016.SH`) while the
    // stock-bar items and active tasks stay on the parser canonical
    // (`sh000016`) — the registry-resolved identity must bridge them without
    // crossing into the bare `000016` stock row.
    vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue(['000016.SH', '000016']);
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({
      total: 2,
      items: [
        {
          id: 61,
          stockCode: 'sh000016',
          stockName: '上证50',
          reportType: 'detailed',
          sentimentScore: 70,
          operationAdvice: '观察',
          analysisCount: 3,
          lastAnalysisTime: '2026-03-19T09:00:00+08:00',
          assetType: 'index',
        },
        {
          id: 62,
          stockCode: '000016',
          stockName: '深康佳A',
          reportType: 'detailed',
          sentimentScore: 75,
          operationAdvice: '买入',
          analysisCount: 1,
          lastAnalysisTime: '2026-03-19T09:00:00+08:00',
          assetType: 'stock',
        },
      ],
    });
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });
    vi.mocked(analysisApi.getTasks).mockResolvedValue({
      total: 2,
      pending: 1,
      processing: 1,
      tasks: [
        {
          taskId: 'task-index',
          stockCode: 'sh000016',
          stockName: '上证50',
          status: 'processing',
          progress: 40,
          reportType: 'detailed',
          createdAt: '2026-03-19T08:00:00Z',
          assetType: 'index',
        },
        {
          taskId: 'task-stock',
          stockCode: '000016',
          stockName: '深康佳A',
          status: 'pending',
          progress: 0,
          reportType: 'detailed',
          createdAt: '2026-03-19T08:00:00Z',
          assetType: 'stock',
        },
      ],
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));

    // The alias-form watchlist row (`000016.SH`) must pair with the INDEX
    // stock-bar row and the INDEX task through the registry-resolved identity;
    // the bare `000016` row must pair with the STOCK row/task. Before the fix
    // the shared stock-normalization key folded both rows to the stock identity.
    const indexRow = await screen.findByTestId('watchlist-row-000016.SH');
    const stockRow = screen.getByTestId('watchlist-row-000016');

    expect(indexRow).toHaveTextContent('上证50');
    expect(indexRow).not.toHaveTextContent('深康佳A');
    await waitFor(() => expect(indexRow).toHaveTextContent('任务分析中'));
    expect(indexRow).not.toHaveTextContent('任务等待中');

    expect(stockRow).toHaveTextContent('深康佳A');
    expect(stockRow).not.toHaveTextContent('上证50');
    expect(stockRow).toHaveTextContent('任务等待中');
    expect(stockRow).not.toHaveTextContent('任务分析中');
  });

  it('keeps the watchlist workspace loading and defers history lookup until the index registry is ready (PR #2312)', async () => {
    stockIndexItems = [
      { canonicalCode: 'sh000016', displayCode: 'sh000016', aliases: ['000016.SH'], assetType: 'index' },
    ];
    stockIndexLoading = true;
    stockIndexLoaded = false;
    vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue(['000016.SH']);
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({ total: 0, items: [] });
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });

    const view = render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));

    // Registry still loading: the watchlist stays in the loading state, rows
    // are not rendered, and no per-code history lookup runs — no transient
    // fallback stock bucketing inside the load window.
    expect(screen.getByTestId('home-stock-workspace')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByTestId('watchlist-row-000016.SH')).not.toBeInTheDocument();
    });
    const analyzeAllButton = screen.getByRole('button', { name: '分析全部' });
    expect(analyzeAllButton).toBeDisabled();
    fireEvent.click(analyzeAllButton);
    expect(analysisApi.analyzeAsync).not.toHaveBeenCalled();

    stockIndexLoading = false;
    stockIndexLoaded = true;
    view.rerender(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    // Ready: the alias row renders through the registry-resolved canonical
    // identity, and the deferred missing-history lookup now runs for the raw
    // watchlist code (the backend resolves the alias to the index record and
    // the result is keyed by the canonical identity).
    await waitFor(() => expect(screen.getByTestId('watchlist-row-000016.SH')).toBeInTheDocument());
    expect(historyApi.getList).toHaveBeenCalledWith(
      expect.objectContaining({ stockCode: '000016.SH', limit: 1 }),
      expect.anything(),
    );
  });

  it('does not open details when removing a watchlist row', async () => {
    vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue(['600519']);
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({
      total: 1,
      items: [{
        id: 21,
        stockCode: '600519',
        stockName: '贵州茅台',
        reportType: 'detailed',
        sentimentScore: 88,
        operationAdvice: '买入',
        analysisCount: 1,
        lastAnalysisTime: '2026-03-19T09:00:00+08:00',
      }],
    });
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });
    vi.mocked(systemConfigApi.removeFromWatchlist).mockResolvedValue([]);

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));
    fireEvent.click(await screen.findByRole('button', { name: '从自选股移除 600519' }));

    await waitFor(() => {
      expect(systemConfigApi.removeFromWatchlist).toHaveBeenCalledWith('600519');
    });
    expect(historyApi.getDetail).not.toHaveBeenCalled();
  });

  it('shows explicit feedback when a watchlist row has no report details yet', async () => {
    vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue(['AAPL']);
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({
      total: 0,
      items: [],
    });
    vi.mocked(historyApi.getList).mockImplementation((params: { stockCode?: string; limit?: number } = {}) => {
      if (params.stockCode === 'AAPL' && params.limit === 1) {
        return Promise.resolve({
          total: 0,
          page: 1,
          limit: 1,
          items: [],
        });
      }

      return Promise.resolve({
        total: 0,
        page: 1,
        limit: params.limit ?? 20,
        items: [],
      });
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));
    const rowButton = await screen.findByRole('button', { name: '暂无 AAPL 的分析详情，可先分析' });
    fireEvent.click(rowButton);

    expect(await screen.findByRole('alert')).toHaveTextContent('暂无分析详情，可先分析。');
    expect(historyApi.getDetail).not.toHaveBeenCalled();
  });

  it('blocks pending watchlist submission when the stock-bar refresh after completion fails', async () => {
    const todayInShanghai = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date());
    vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue(['600519']);
    vi.mocked(historyApi.getStockBarList)
      .mockResolvedValueOnce({
        total: 1,
        items: [{
          id: 11,
          stockCode: '600519',
          stockName: '贵州茅台',
          reportType: 'detailed',
          sentimentScore: 72,
          operationAdvice: '观察',
          analysisCount: 1,
          lastAnalysisTime: '2026-01-01T09:00:00+08:00',
        }],
      })
      .mockRejectedValueOnce(new Error('temporary stock-bar failure'))
      .mockResolvedValueOnce({
        total: 1,
        items: [{
          id: 13,
          stockCode: '600519',
          stockName: '贵州茅台',
          reportType: 'detailed',
          sentimentScore: 80,
          operationAdvice: '观察',
          analysisCount: 2,
          lastAnalysisTime: `${todayInShanghai}T10:00:00+08:00`,
        }],
      });
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));
    expect(await screen.findByLabelText('今日未分析')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '仅未分析' })).toBeEnabled();

    const taskStreamOptions = vi.mocked(useTaskStream).mock.calls.at(-1)?.[0];
    act(() => {
      taskStreamOptions?.onTaskCompleted?.({
        taskId: 'task-600519',
        stockCode: '600519',
        stockName: '贵州茅台',
        status: 'completed',
        progress: 100,
        reportType: 'detailed',
        createdAt: '2026-03-18T08:00:00Z',
      });
    });

    expect(await screen.findByLabelText('今日状态未知')).toBeInTheDocument();
    const analyzePendingButton = screen.getByRole('button', { name: '仅未分析' });
    expect(analyzePendingButton).toBeDisabled();
    fireEvent.click(analyzePendingButton);
    expect(analysisApi.analyzeAsync).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '刷新自选股列表' }));

    expect(await screen.findByLabelText('今日已分析')).toBeInTheDocument();
    expect(historyApi.getStockBarList).toHaveBeenCalledTimes(3);
  });

  it('keeps a stale fallback row unknown when the completion stock-bar refresh fails', async () => {
    let rejectCompletionStockBar!: (reason?: unknown) => void;
    const completionStockBarPromise = new Promise<Awaited<ReturnType<typeof historyApi.getStockBarList>>>((_, reject) => {
      rejectCompletionStockBar = reject;
    });
    vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue(['AAPL']);
    vi.mocked(historyApi.getStockBarList)
      .mockResolvedValueOnce({
        total: 1,
        items: [{
          id: 11,
          stockCode: '600519',
          stockName: '贵州茅台',
          reportType: 'detailed',
          sentimentScore: 72,
          operationAdvice: '观察',
          analysisCount: 1,
          lastAnalysisTime: '2026-01-01T09:00:00+08:00',
        }],
      })
      .mockReturnValueOnce(completionStockBarPromise);
    vi.mocked(historyApi.getList).mockImplementation((params: { stockCode?: string; limit?: number } = {}) => {
      if (params.stockCode === 'AAPL') {
        return Promise.resolve({
          total: 1,
          page: 1,
          limit: 1,
          items: [{
            id: 12,
            queryId: 'q-aapl-old',
            stockCode: 'AAPL',
            stockName: 'Apple',
            reportType: 'detailed' as const,
            sentimentScore: 68,
            operationAdvice: '中性',
            createdAt: '2026-01-01T09:20:00+08:00',
          }],
        });
      }
      return Promise.resolve({
        total: 0,
        page: 1,
        limit: params.limit ?? 20,
        items: [],
      });
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));
    expect(await screen.findByLabelText('今日未分析')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '仅未分析' })).toBeEnabled();

    const taskStreamOptions = vi.mocked(useTaskStream).mock.calls.at(-1)?.[0];
    act(() => {
      taskStreamOptions?.onTaskCompleted?.({
        taskId: 'task-aapl',
        stockCode: 'AAPL',
        stockName: 'Apple',
        status: 'completed',
        progress: 100,
        reportType: 'detailed',
        createdAt: '2026-03-18T08:00:00Z',
      });
    });

    expect(await screen.findByLabelText('确认今日状态中')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '打开 AAPL 最新分析详情' })).not.toBeInTheDocument();

    await act(async () => {
      rejectCompletionStockBar(new Error('temporary stock-bar failure'));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(await screen.findByLabelText('今日状态未知')).toBeInTheDocument();
    const unavailableDetailButton = screen.getByRole('button', {
      name: 'AAPL 的最新分析详情暂时无法确认，请稍后重试',
    });
    expect(screen.queryByRole('button', { name: '打开 AAPL 最新分析详情' })).not.toBeInTheDocument();
    fireEvent.click(unavailableDetailButton);
    expect(await screen.findByRole('alert')).toHaveTextContent('最新分析详情暂时无法确认，请稍后重试。');
    expect(historyApi.getDetail).not.toHaveBeenCalled();
    const analyzePendingButton = screen.getByRole('button', { name: '仅未分析' });
    expect(analyzePendingButton).toBeDisabled();
    fireEvent.click(analyzePendingButton);
    expect(analysisApi.analyzeAsync).not.toHaveBeenCalled();
  });

  it('blocks a stale stock-bar detail while a manual refresh is pending', async () => {
    let resolveStockBarRefresh!: (response: Awaited<ReturnType<typeof historyApi.getStockBarList>>) => void;
    const stockBarRefreshPromise = new Promise<Awaited<ReturnType<typeof historyApi.getStockBarList>>>((resolve) => {
      resolveStockBarRefresh = resolve;
    });
    const staleStockBarItem = {
      id: 11,
      stockCode: '600519',
      stockName: '贵州茅台',
      reportType: 'detailed' as const,
      sentimentScore: 72,
      operationAdvice: '观察',
      analysisCount: 1,
      lastAnalysisTime: '2026-01-01T09:00:00+08:00',
    };
    vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue(['600519']);
    vi.mocked(historyApi.getStockBarList)
      .mockResolvedValueOnce({ total: 1, items: [staleStockBarItem] })
      .mockReturnValueOnce(stockBarRefreshPromise);
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));
    expect(await screen.findByRole('button', { name: '打开 600519 最新分析详情' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '刷新自选股列表' }));

    expect(await screen.findByLabelText('确认今日状态中')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '打开 600519 最新分析详情' })).not.toBeInTheDocument();
    expect(historyApi.getDetail).not.toHaveBeenCalled();

    await act(async () => {
      resolveStockBarRefresh({
        total: 1,
        items: [{ ...staleStockBarItem, id: 13 }],
      });
      await stockBarRefreshPromise;
    });

    expect(await screen.findByRole('button', { name: '打开 600519 最新分析详情' })).toBeInTheDocument();
  });

  it('stays unsettled when a completion refresh is superseded by a manual refresh', async () => {
    let resolveCompletionRefresh!: (response: Awaited<ReturnType<typeof historyApi.getStockBarList>>) => void;
    let resolveManualRefresh!: (response: Awaited<ReturnType<typeof historyApi.getStockBarList>>) => void;
    const completionRefreshPromise = new Promise<Awaited<ReturnType<typeof historyApi.getStockBarList>>>((resolve) => {
      resolveCompletionRefresh = resolve;
    });
    const manualRefreshPromise = new Promise<Awaited<ReturnType<typeof historyApi.getStockBarList>>>((resolve) => {
      resolveManualRefresh = resolve;
    });
    const oldFallbackItem = {
      id: 12,
      queryId: 'q-aapl-old',
      stockCode: 'AAPL',
      stockName: 'Apple',
      reportType: 'detailed' as const,
      sentimentScore: 68,
      operationAdvice: '中性',
      createdAt: '2026-01-01T09:20:00+08:00',
    };
    vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue(['AAPL']);
    vi.mocked(historyApi.getStockBarList)
      .mockResolvedValueOnce({ total: 0, items: [] })
      .mockReturnValueOnce(completionRefreshPromise)
      .mockReturnValueOnce(manualRefreshPromise);
    vi.mocked(historyApi.getList).mockImplementation((params: { stockCode?: string; limit?: number } = {}) => (
      Promise.resolve({
        total: params.stockCode === 'AAPL' ? 1 : 0,
        page: 1,
        limit: params.limit ?? 20,
        items: params.stockCode === 'AAPL' ? [oldFallbackItem] : [],
      })
    ));

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));
    expect(await screen.findByRole('button', { name: '打开 AAPL 最新分析详情' })).toBeInTheDocument();

    const taskStreamOptions = vi.mocked(useTaskStream).mock.calls.at(-1)?.[0];
    act(() => {
      taskStreamOptions?.onTaskCompleted?.({
        taskId: 'task-aapl-overlap',
        stockCode: 'AAPL',
        stockName: 'Apple',
        status: 'completed',
        progress: 100,
        reportType: 'detailed',
        createdAt: '2026-03-18T08:00:00Z',
      });
    });
    expect(await screen.findByLabelText('确认今日状态中')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '刷新自选股列表' }));

    await act(async () => {
      resolveCompletionRefresh({ total: 0, items: [] });
      await completionRefreshPromise;
      await Promise.resolve();
    });

    expect(screen.getByLabelText('确认今日状态中')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '打开 AAPL 最新分析详情' })).not.toBeInTheDocument();

    await act(async () => {
      resolveManualRefresh({
        total: 1,
        items: [{
          id: 13,
          stockCode: 'AAPL',
          stockName: 'Apple',
          reportType: 'detailed',
          sentimentScore: 80,
          operationAdvice: '观察',
          analysisCount: 2,
          lastAnalysisTime: '2026-03-18T10:00:00+08:00',
        }],
      });
      await manualRefreshPromise;
    });

    expect(await screen.findByRole('button', { name: '打开 AAPL 最新分析详情' })).toBeInTheDocument();
  });

  it('falls back to watchlist history lookup when watchlist code is outside stock-bar window', async () => {
    const todayInShanghai = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date());
    vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue(['AAPL']);
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({
      total: 1,
      items: [{
        id: 11,
        stockCode: '600519',
        stockName: '贵州茅台',
        reportType: 'detailed',
        sentimentScore: 72,
        operationAdvice: '观察',
        analysisCount: 2,
        lastAnalysisTime: `${todayInShanghai}T22:00:00`,
      }],
    });
    vi.mocked(historyApi.getList).mockImplementation((params: { stockCode?: string } = {}) => {
      if (params.stockCode === 'AAPL') {
        return Promise.resolve({
          total: 1,
          page: 1,
          limit: 1,
          items: [{
            id: 12,
            queryId: 'q-aapl',
            stockCode: 'AAPL',
            stockName: 'Apple',
            reportType: 'detailed' as const,
            sentimentScore: 68,
            operationAdvice: '中性',
            createdAt: `${todayInShanghai}T09:20:00`,
          }],
        });
      }
      if (params.stockCode) {
        return Promise.resolve({
          total: 0,
          page: 1,
          limit: 1,
          items: [],
        });
      }
      if ('startDate' in params) {
        return Promise.resolve({
          total: 1,
          page: 1,
          limit: 100,
          items: [{
            id: 12,
            queryId: 'q-aapl',
            stockCode: 'AAPL',
            stockName: 'Apple',
            reportType: 'detailed' as const,
            sentimentScore: 68,
            operationAdvice: '中性',
            createdAt: `${todayInShanghai}T09:20:00`,
          }],
        });
      }

      return Promise.resolve({
        total: 0,
        page: 1,
        limit: 20,
        items: [],
      });
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));

    expect(await screen.findByLabelText('今日已分析')).toBeInTheDocument();
    const analyzePendingButton = screen.getByRole('button', { name: '仅未分析' });
    expect(analyzePendingButton).toBeDisabled();
    fireEvent.click(analyzePendingButton);
    expect(analysisApi.analyzeAsync).not.toHaveBeenCalled();
    expect(screen.queryByText('今天还没有分析结果')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: '今日' }));
    expect(await screen.findByRole('button', { name: /Apple/ })).toBeInTheDocument();
  });

  it('limits concurrent fallback history lookups for large watchlists', async () => {
    const codes = Array.from({ length: 10 }, (_, index) => `T${String(index + 1).padStart(3, '0')}`);
    type HistoryListResponse = Awaited<ReturnType<typeof historyApi.getList>>;
    const pending = new Map<string, (response: HistoryListResponse) => void>();
    let inFlight = 0;
    let maxInFlight = 0;

    vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue(codes);
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({ total: 0, items: [] });
    vi.mocked(historyApi.getList).mockImplementation((
      params: { stockCode?: string; limit?: number } = {},
      options: { signal?: AbortSignal } = {},
    ) => {
      if (!params.stockCode || !codes.includes(params.stockCode)) {
        return Promise.resolve({
          total: 0,
          page: 1,
          limit: params.limit ?? 20,
          items: [],
        });
      }

      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      return new Promise<HistoryListResponse>((resolve) => {
        const stockCode = params.stockCode!;
        const settle = (response: HistoryListResponse) => {
          if (!pending.delete(stockCode)) {
            return;
          }
          inFlight -= 1;
          resolve(response);
        };
        pending.set(stockCode, settle);
        options.signal?.addEventListener('abort', () => {
          settle({ total: 0, page: 1, limit: 1, items: [] });
        }, { once: true });
      });
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    await waitFor(() => expect(pending.size).toBe(4));
    expect(maxInFlight).toBe(4);
    expect(vi.mocked(historyApi.getList).mock.calls
      .filter(([params]) => Boolean(params?.stockCode && codes.includes(params.stockCode)))
      .every(([, options]) => options?.signal instanceof AbortSignal)).toBe(true);

    for (let index = 0; index < codes.length; index += 1) {
      await waitFor(() => expect(pending.size).toBeGreaterThan(0));
      const nextPending = pending.entries().next().value as [string, (response: HistoryListResponse) => void];
      await act(async () => {
        nextPending[1]({
          total: 0,
          page: 1,
          limit: 1,
          items: [],
        });
      });
    }

    await waitFor(() => {
      const stockCodeCalls = vi.mocked(historyApi.getList).mock.calls
        .filter(([params]) => Boolean(params?.stockCode && codes.includes(params.stockCode)));
      expect(stockCodeCalls).toHaveLength(codes.length);
    });
    expect(maxInFlight).toBe(4);
  });

  it('keeps pending watchlist submission disabled while fallback history lookup is unresolved', async () => {
    const todayInShanghai = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date());
    let resolveAaplHistory!: (response: Awaited<ReturnType<typeof historyApi.getList>>) => void;
    const aaplHistoryPromise = new Promise<Awaited<ReturnType<typeof historyApi.getList>>>((resolve) => {
      resolveAaplHistory = resolve;
    });

    vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue(['AAPL']);
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({
      total: 1,
      items: [{
        id: 11,
        stockCode: '600519',
        stockName: '贵州茅台',
        reportType: 'detailed',
        sentimentScore: 72,
        operationAdvice: '观察',
        analysisCount: 2,
        lastAnalysisTime: `${todayInShanghai}T22:00:00`,
      }],
    });
    vi.mocked(historyApi.getList).mockImplementation((params: { stockCode?: string; limit?: number } = {}) => {
      if (params.stockCode === 'AAPL') {
        return aaplHistoryPromise;
      }

      return Promise.resolve({
        total: 0,
        page: 1,
        limit: params.limit ?? 20,
        items: [],
      });
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));

    await waitFor(() => {
      expect(historyApi.getList).toHaveBeenCalledWith(
        { stockCode: 'AAPL', limit: 1 },
        { signal: expect.any(AbortSignal) },
      );
    });
    expect(await screen.findByLabelText('确认今日状态中')).toBeInTheDocument();

    const analyzePendingButton = screen.getByRole('button', { name: '仅未分析' });
    expect(analyzePendingButton).toBeDisabled();
    fireEvent.click(analyzePendingButton);
    expect(analysisApi.analyzeAsync).not.toHaveBeenCalled();

    await act(async () => {
      resolveAaplHistory({
        total: 1,
        page: 1,
        limit: 1,
        items: [{
          id: 12,
          queryId: 'q-aapl',
          stockCode: 'AAPL',
          stockName: 'Apple',
          reportType: 'detailed',
          sentimentScore: 68,
          operationAdvice: '中性',
          createdAt: `${todayInShanghai}T09:20:00`,
        }],
      });
      await aaplHistoryPromise;
    });
    expect(await screen.findByLabelText('今日已分析')).toBeInTheDocument();
  });

  it('does not show no-detail feedback while watchlist fallback history lookup is still pending', async () => {
    const todayInShanghai = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date());
    let resolveAaplHistory!: (response: Awaited<ReturnType<typeof historyApi.getList>>) => void;
    const aaplHistoryPromise = new Promise<Awaited<ReturnType<typeof historyApi.getList>>>((resolve) => {
      resolveAaplHistory = resolve;
    });

    vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue(['AAPL']);
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({
      total: 1,
      items: [{
        id: 11,
        stockCode: '600519',
        stockName: '贵州茅台',
        reportType: 'detailed',
        sentimentScore: 72,
        operationAdvice: '观察',
        analysisCount: 2,
        lastAnalysisTime: `${todayInShanghai}T22:00:00`,
      }],
    });
    vi.mocked(historyApi.getList).mockImplementation((params: { stockCode?: string; limit?: number } = {}) => {
      if (params.stockCode === 'AAPL') {
        return aaplHistoryPromise;
      }

      return Promise.resolve({
        total: 0,
        page: 1,
        limit: params.limit ?? 20,
        items: [],
      });
    });
    vi.mocked(historyApi.getDetail).mockResolvedValue({
      meta: {
        id: 12,
        queryId: 'q-aapl',
        stockCode: 'AAPL',
        stockName: 'Apple',
        reportType: 'detailed',
        reportLanguage: 'zh',
        createdAt: `${todayInShanghai}T09:20:00`,
      },
      summary: {
        analysisSummary: 'Apple 分析摘要',
        operationAdvice: '继续观察',
        trendPrediction: '短线震荡',
        sentimentScore: 68,
      },
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));
    await waitFor(() => {
      expect(historyApi.getList).toHaveBeenCalledWith(
        { stockCode: 'AAPL', limit: 1 },
        { signal: expect.any(AbortSignal) },
      );
    });

    const loadingRow = await screen.findByRole('button', { name: '正在查找 AAPL 的最新分析详情' });
    fireEvent.click(loadingRow);

    expect(await screen.findByRole('alert')).toHaveTextContent('正在查找最新分析详情，请稍候。');
    expect(screen.queryByText('暂无分析详情，可先分析。')).not.toBeInTheDocument();
    expect(historyApi.getDetail).not.toHaveBeenCalled();

    await act(async () => {
      resolveAaplHistory({
        total: 1,
        page: 1,
        limit: 1,
        items: [{
          id: 12,
          queryId: 'q-aapl',
          stockCode: 'AAPL',
          stockName: 'Apple',
          reportType: 'detailed',
          sentimentScore: 68,
          operationAdvice: '中性',
          createdAt: `${todayInShanghai}T09:20:00`,
        }],
      });
      await aaplHistoryPromise;
    });

    const readyRow = await screen.findByRole('button', { name: '打开 AAPL 最新分析详情' });
    fireEvent.click(readyRow);
    await waitFor(() => {
      expect(historyApi.getDetail).toHaveBeenCalledWith(12);
    });
  });

  it('keeps watchlist fallback rows loading while stock-bar refresh has failed but history lookup is still pending', async () => {
    let resolveAaplHistory!: (response: Awaited<ReturnType<typeof historyApi.getList>>) => void;
    const aaplHistoryPromise = new Promise<Awaited<ReturnType<typeof historyApi.getList>>>((resolve) => {
      resolveAaplHistory = resolve;
    });

    vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue(['AAPL']);
    vi.mocked(historyApi.getStockBarList).mockRejectedValue(new Error('stock-bar unavailable'));
    vi.mocked(historyApi.getList).mockImplementation((params: { stockCode?: string; limit?: number } = {}) => {
      if (params.stockCode === 'AAPL') {
        return aaplHistoryPromise;
      }

      return Promise.resolve({
        total: 0,
        page: 1,
        limit: params.limit ?? 20,
        items: [],
      });
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));

    await waitFor(() => {
      expect(historyApi.getList).toHaveBeenCalledWith(
        { stockCode: 'AAPL', limit: 1 },
        { signal: expect.any(AbortSignal) },
      );
    });

    const loadingRow = await screen.findByRole('button', { name: '正在查找 AAPL 的最新分析详情' });
    expect(screen.getByLabelText('确认今日状态中')).toBeInTheDocument();
    fireEvent.click(loadingRow);

    expect(await screen.findByRole('alert')).toHaveTextContent('正在查找最新分析详情，请稍候。');
    expect(screen.queryByText('暂无分析详情，可先分析。')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '仅未分析' })).toBeDisabled();

    await act(async () => {
      resolveAaplHistory({
        total: 0,
        page: 1,
        limit: 1,
        items: [],
      });
      await aaplHistoryPromise;
    });

    expect(await screen.findByLabelText('今日状态未知')).toBeInTheDocument();
  });

  it('does not show no-detail feedback while a failed stock-bar refresh still has a pending fallback detail lookup', async () => {
    const todayInShanghai = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date());
    let resolveAaplHistory!: (response: Awaited<ReturnType<typeof historyApi.getList>>) => void;
    const aaplHistoryPromise = new Promise<Awaited<ReturnType<typeof historyApi.getList>>>((resolve) => {
      resolveAaplHistory = resolve;
    });

    vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue(['AAPL']);
    vi.mocked(historyApi.getStockBarList).mockRejectedValue(new Error('stock-bar unavailable'));
    vi.mocked(historyApi.getList).mockImplementation((params: { stockCode?: string; limit?: number } = {}) => {
      if (params.stockCode === 'AAPL') {
        return aaplHistoryPromise;
      }

      return Promise.resolve({
        total: 0,
        page: 1,
        limit: params.limit ?? 20,
        items: [],
      });
    });
    vi.mocked(historyApi.getDetail).mockResolvedValue({
      meta: {
        id: 12,
        queryId: 'q-aapl',
        stockCode: 'AAPL',
        stockName: 'Apple',
        reportType: 'detailed',
        reportLanguage: 'zh',
        createdAt: `${todayInShanghai}T09:20:00`,
      },
      summary: {
        analysisSummary: 'Apple 分析摘要',
        operationAdvice: '继续观察',
        trendPrediction: '短线震荡',
        sentimentScore: 68,
      },
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));
    await waitFor(() => {
      expect(historyApi.getList).toHaveBeenCalledWith(
        { stockCode: 'AAPL', limit: 1 },
        { signal: expect.any(AbortSignal) },
      );
    });

    const loadingRow = await screen.findByRole('button', { name: '正在查找 AAPL 的最新分析详情' });
    fireEvent.click(loadingRow);

    expect(await screen.findByRole('alert')).toHaveTextContent('正在查找最新分析详情，请稍候。');
    expect(screen.queryByText('暂无分析详情，可先分析。')).not.toBeInTheDocument();

    await act(async () => {
      resolveAaplHistory({
        total: 1,
        page: 1,
        limit: 1,
        items: [{
          id: 12,
          queryId: 'q-aapl',
          stockCode: 'AAPL',
          stockName: 'Apple',
          reportType: 'detailed',
          sentimentScore: 68,
          operationAdvice: '中性',
          createdAt: `${todayInShanghai}T09:20:00`,
        }],
      });
      await aaplHistoryPromise;
    });

    expect(await screen.findByRole('button', {
      name: 'AAPL 的最新分析详情暂时无法确认，请稍后重试',
    })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '打开 AAPL 最新分析详情' })).not.toBeInTheDocument();
    expect(historyApi.getDetail).not.toHaveBeenCalled();
    expect(screen.getByLabelText('今日状态未知')).toBeInTheDocument();
  });

  it('retries a failed per-code lookup but keeps detail blocked while upstream state is unknown', async () => {
    let aaplLookupCount = 0;
    vi.mocked(systemConfigApi.getWatchlist)
      .mockResolvedValueOnce(['AAPL'])
      .mockRejectedValue(new Error('watchlist unavailable'));
    vi.mocked(historyApi.getStockBarList).mockRejectedValue(new Error('stock-bar unavailable'));
    vi.mocked(historyApi.getList).mockImplementation((params: { stockCode?: string; limit?: number } = {}) => {
      if (params.stockCode === 'AAPL') {
        aaplLookupCount += 1;
        if (aaplLookupCount === 1) {
          return Promise.reject(new Error('detail unavailable'));
        }
        return Promise.resolve({
          total: 1,
          page: 1,
          limit: 1,
          items: [{
            id: 12,
            queryId: 'q-aapl-recovered',
            stockCode: 'AAPL',
            stockName: 'Apple',
            reportType: 'detailed' as const,
            sentimentScore: 68,
            operationAdvice: 'neutral',
            createdAt: '2026-03-18T09:20:00+08:00',
          }],
        });
      }
      return Promise.resolve({
        total: 0,
        page: 1,
        limit: params.limit ?? 20,
        items: [],
      });
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));
    expect(await screen.findByRole('button', { name: 'AAPL 的最新分析详情暂时无法确认，请稍后重试' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '刷新自选股列表' }));

    await waitFor(() => expect(aaplLookupCount).toBe(2));
    expect(await screen.findByRole('button', {
      name: 'AAPL 的最新分析详情暂时无法确认，请稍后重试',
    })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '打开 AAPL 最新分析详情' })).not.toBeInTheDocument();
  });

  it('waits for stock-bar load before launching watchlist fallback lookups', async () => {
    let resolveStockBar!: (response: Awaited<ReturnType<typeof historyApi.getStockBarList>>) => void;
    const stockBarPromise = new Promise<Awaited<ReturnType<typeof historyApi.getStockBarList>>>((resolve) => {
      resolveStockBar = resolve;
    });

    vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue(['AAPL']);
    vi.mocked(historyApi.getStockBarList).mockReturnValue(stockBarPromise);
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));

    expect(await screen.findByLabelText('确认今日状态中')).toBeInTheDocument();
    expect(
      vi.mocked(historyApi.getList).mock.calls.some(([params]) => params?.stockCode === 'AAPL'),
    ).toBe(false);

    await act(async () => {
      resolveStockBar({
        total: 0,
        items: [],
      });
      await stockBarPromise;
    });

    await waitFor(() => {
      expect(historyApi.getList).toHaveBeenCalledWith(
        { stockCode: 'AAPL', limit: 1 },
        { signal: expect.any(AbortSignal) },
      );
    });
  });

  it('keeps failed fallback history lookups out of pending submission', async () => {
    vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue(['AAPL']);
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({
      total: 1,
      items: [{
        id: 11,
        stockCode: '600519',
        stockName: '贵州茅台',
        reportType: 'detailed',
        sentimentScore: 72,
        operationAdvice: '观察',
        analysisCount: 2,
        lastAnalysisTime: '2026-03-18T22:00:00',
      }],
    });
    vi.mocked(historyApi.getList).mockImplementation((params: { stockCode?: string; limit?: number } = {}) => {
      if (params.stockCode === 'AAPL') {
        return Promise.reject(new Error('temporary history failure'));
      }

      return Promise.resolve({
        total: 0,
        page: 1,
        limit: params.limit ?? 20,
        items: [],
      });
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));

    expect(await screen.findByLabelText('今日状态未知')).toBeInTheDocument();
    const analyzePendingButton = screen.getByRole('button', { name: '仅未分析' });
    expect(analyzePendingButton).toBeDisabled();
    fireEvent.click(analyzePendingButton);
    expect(analysisApi.analyzeAsync).not.toHaveBeenCalled();
  });

  it('loads the Today ranking from paginated history instead of the capped stock bar', async () => {
    const todayInShanghai = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date());
    const rangeStart = new Date(`${todayInShanghai}T12:00:00Z`);
    rangeStart.setUTCDate(rangeStart.getUTCDate() - 1);
    const rangeEnd = new Date(`${todayInShanghai}T12:00:00Z`);
    rangeEnd.setUTCDate(rangeEnd.getUTCDate() + 1);
    const startDate = rangeStart.toISOString().slice(0, 10);
    const endDate = rangeEnd.toISOString().slice(0, 10);
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({
      total: 1,
      items: [{
        id: 11,
        stockCode: '600519',
        stockName: '贵州茅台',
        reportType: 'detailed',
        sentimentScore: 72,
        operationAdvice: '观察',
        analysisCount: 2,
        lastAnalysisTime: `${todayInShanghai}T10:00:00`,
      }],
    });
    vi.mocked(historyApi.getList).mockImplementation((params: {
      startDate?: string;
      endDate?: string;
      reportType?: string;
      page?: number;
      limit?: number;
    } = {}) => {
      if (params.startDate === startDate && params.endDate === endDate && params.limit === 100) {
        if (params.page === 1) {
          return Promise.resolve({
            total: 101,
            page: 1,
            limit: 100,
            items: Array.from({ length: 100 }, (_, index) => ({
              id: 31 + index,
              queryId: `q-today-${index}`,
              stockCode: index === 0 ? 'AAPL' : `T${index.toString().padStart(3, '0')}`,
              stockName: index === 0 ? 'Apple' : `Stock ${index}`,
              reportType: 'detailed' as const,
              sentimentScore: index === 0 ? 61 : 50,
              operationAdvice: '观察',
              createdAt: `${todayInShanghai}T09:${String(index % 60).padStart(2, '0')}:00`,
            })),
          });
        }

        return Promise.resolve({
          total: 101,
          page: 2,
          limit: 100,
          items: [{
            id: 32,
            queryId: 'q-nvda-today',
            stockCode: 'NVDA',
            stockName: 'NVIDIA',
            reportType: 'detailed' as const,
            sentimentScore: 93,
            operationAdvice: '买入',
            createdAt: `${todayInShanghai}T11:00:00`,
          }],
        });
      }

      return Promise.resolve({
        total: 0,
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        items: [],
      });
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '今日' }));

    await waitFor(() => {
      expect(historyApi.getList).toHaveBeenCalledWith({
        startDate,
        endDate,
        page: 2,
        limit: 100,
      });
    });

    const highScoreButton = await screen.findByRole('button', { name: /NVIDIA/ });
    const lowerScoreButton = screen.getByRole('button', { name: /Apple/ });
    expect(highScoreButton).toBeInTheDocument();
    expect(
      highScoreButton.compareDocumentPosition(lowerScoreButton) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('keeps the task panel collapsed after task stream updates', async () => {
    window.sessionStorage.setItem('dsa.home.taskPanelCollapsed', 'false');
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });
    vi.mocked(analysisApi.getTasks).mockResolvedValue({
      total: 2,
      pending: 1,
      processing: 1,
      tasks: [
        {
          taskId: 'task-1',
          traceId: 'trace-1',
          stockCode: '600519',
          stockName: '贵州茅台',
          status: 'processing',
          progress: 35,
          message: '分析中',
          reportType: 'detailed',
          createdAt: '2026-06-08T08:00:00Z',
        },
        {
          taskId: 'task-2',
          stockCode: 'AAPL',
          stockName: 'Apple',
          status: 'pending',
          progress: 0,
          message: '等待中',
          reportType: 'detailed',
          createdAt: '2026-06-08T08:01:00Z',
        },
      ],
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    const collapseButton = await screen.findByRole('button', { name: '折叠任务面板' });
    fireEvent.click(collapseButton);

    expect(await screen.findByTestId('task-panel-collapsed-summary')).toHaveTextContent('1 进行中');
    expect(screen.queryByTestId('task-panel-item')).not.toBeInTheDocument();

    const taskStreamOptions = vi.mocked(useTaskStream).mock.calls.at(-1)?.[0];
    act(() => {
      taskStreamOptions?.onTaskProgress?.({
        taskId: 'task-1',
        traceId: 'trace-1',
        stockCode: '600519',
        stockName: '贵州茅台',
        status: 'processing',
        progress: 72,
        message: '分析进度更新',
        reportType: 'detailed',
        createdAt: '2026-06-08T08:00:00Z',
      });
    });

    expect(await screen.findByRole('button', { name: '展开任务面板' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByTestId('task-panel-collapsed-summary')).toHaveTextContent('1 进行中');
    expect(screen.getByTestId('task-panel-collapsed-summary')).toHaveTextContent('1 等待中');
    expect(screen.queryByTestId('task-panel-item')).not.toBeInTheDocument();
  });

  it('keeps the task panel usable when sessionStorage access is blocked', async () => {
    const sessionGetItemSpy = vi.spyOn(window.sessionStorage, 'getItem').mockImplementation((key: string) => {
      if (key === 'dsa.home.taskPanelCollapsed') {
        throw new DOMException('Access denied', 'SecurityError');
      }
      return null;
    });
    const sessionSetItemSpy = vi.spyOn(window.sessionStorage, 'setItem').mockImplementation((key: string, value: string) => {
      void value;
      if (key === 'dsa.home.taskPanelCollapsed') {
        throw new DOMException('Access denied', 'SecurityError');
      }
    });
    try {
      vi.mocked(historyApi.getList).mockResolvedValue({
        total: 0,
        page: 1,
        limit: 20,
        items: [],
      });
      vi.mocked(analysisApi.getTasks).mockResolvedValue({
        total: 2,
        pending: 1,
        processing: 1,
        tasks: [
          {
            taskId: 'task-1',
            traceId: 'trace-1',
            stockCode: '600519',
            stockName: '贵州茅台',
            status: 'processing',
            progress: 35,
            message: '分析中',
            reportType: 'detailed',
            createdAt: '2026-06-08T08:00:00Z',
          },
          {
            taskId: 'task-2',
            stockCode: 'AAPL',
            stockName: 'Apple',
            status: 'pending',
            progress: 0,
            message: '等待中',
            reportType: 'detailed',
            createdAt: '2026-06-08T08:01:00Z',
          },
        ],
      });

      render(
        <MemoryRouter>
          <HomeWithShellSlot />
        </MemoryRouter>,
      );

      expect(await screen.findByTestId('task-panel-collapsed-summary')).toHaveTextContent('1 进行中');

      fireEvent.click(screen.getByRole('button', { name: '展开任务面板' }));

      expect(await screen.findByRole('button', { name: '折叠任务面板' })).toHaveAttribute('aria-expanded', 'true');
    } finally {
      sessionGetItemSpy.mockRestore();
      sessionSetItemSpy.mockRestore();
    }
  });

  it('keeps Shanghai-day records that fall on the previous server date', async () => {
    const todayInShanghai = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date());
    const rangeStart = new Date(`${todayInShanghai}T12:00:00Z`);
    rangeStart.setUTCDate(rangeStart.getUTCDate() - 1);
    const rangeEnd = new Date(`${todayInShanghai}T12:00:00Z`);
    rangeEnd.setUTCDate(rangeEnd.getUTCDate() + 1);
    const startDate = rangeStart.toISOString().slice(0, 10);
    const endDate = rangeEnd.toISOString().slice(0, 10);

    vi.mocked(historyApi.getStockBarList).mockResolvedValue({ total: 0, items: [] });
    vi.mocked(historyApi.getList).mockImplementation((params: {
      startDate?: string;
      endDate?: string;
      page?: number;
      limit?: number;
    } = {}) => {
      if (params.startDate === startDate && params.endDate === endDate) {
        return Promise.resolve({
          total: 1,
          page: 1,
          limit: 100,
          items: [{
            id: 71,
            queryId: 'q-shanghai-boundary',
            stockCode: 'AAPL',
            stockName: 'Apple',
            reportType: 'detailed' as const,
            sentimentScore: 88,
            operationAdvice: '买入',
            createdAt: `${startDate}T16:30:00Z`,
          }],
        });
      }

      return Promise.resolve({
        total: 0,
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        items: [],
      });
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '今日' }));

    expect(await screen.findByRole('button', { name: /Apple/ })).toBeInTheDocument();
  });

  it('shows an error instead of capped stock-bar fallback when Today ranking load fails', async () => {
    const todayInShanghai = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date());
    const rangeStart = new Date(`${todayInShanghai}T12:00:00Z`);
    rangeStart.setUTCDate(rangeStart.getUTCDate() - 1);
    const rangeEnd = new Date(`${todayInShanghai}T12:00:00Z`);
    rangeEnd.setUTCDate(rangeEnd.getUTCDate() + 1);
    const startDate = rangeStart.toISOString().slice(0, 10);
    const endDate = rangeEnd.toISOString().slice(0, 10);
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({
      total: 1,
      items: [{
        id: 11,
        stockCode: 'AAPL',
        stockName: 'Apple',
        reportType: 'detailed',
        sentimentScore: 72,
        operationAdvice: '观察',
        analysisCount: 2,
        lastAnalysisTime: `${todayInShanghai}T10:00:00`,
      }],
    });
    vi.mocked(historyApi.getList).mockImplementation((params: { startDate?: string; endDate?: string } = {}) => {
      if (params.startDate === startDate && params.endDate === endDate) {
        return Promise.reject(new Error('today history failed'));
      }

      return Promise.resolve({
        total: 0,
        page: 1,
        limit: 20,
        items: [],
      });
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '今日' }));

    expect(await screen.findByText('今日排行加载失败')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Apple/ })).not.toBeInTheDocument();
  });

  it('refreshes the Today ranking after a stock analysis task completes', async () => {
    const todayInShanghai = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date());
    const rangeStart = new Date(`${todayInShanghai}T12:00:00Z`);
    rangeStart.setUTCDate(rangeStart.getUTCDate() - 1);
    const rangeEnd = new Date(`${todayInShanghai}T12:00:00Z`);
    rangeEnd.setUTCDate(rangeEnd.getUTCDate() + 1);
    const startDate = rangeStart.toISOString().slice(0, 10);
    const endDate = rangeEnd.toISOString().slice(0, 10);
    let taskCompleted = false;
    vi.mocked(historyApi.getStockBarList).mockImplementation(() => Promise.resolve({
      total: 1,
      items: [{
        id: taskCompleted ? 12 : 11,
        stockCode: taskCompleted ? 'NVDA' : 'AAPL',
        stockName: taskCompleted ? 'NVIDIA' : 'Apple',
        reportType: 'detailed',
        sentimentScore: taskCompleted ? 93 : 72,
        operationAdvice: taskCompleted ? '买入' : '观察',
        analysisCount: 1,
        lastAnalysisTime: `${todayInShanghai}T${taskCompleted ? '11' : '10'}:00:00`,
      }],
    }));
    vi.mocked(historyApi.getList).mockImplementation((params: {
      startDate?: string;
      endDate?: string;
      page?: number;
      limit?: number;
    } = {}) => {
      if (params.startDate === startDate && params.endDate === endDate) {
        return Promise.resolve({
          total: 1,
          page: 1,
          limit: 100,
          items: [{
            id: taskCompleted ? 12 : 11,
            queryId: taskCompleted ? 'q-nvda-today' : 'q-aapl-today',
            stockCode: taskCompleted ? 'NVDA' : 'AAPL',
            stockName: taskCompleted ? 'NVIDIA' : 'Apple',
            reportType: 'detailed' as const,
            sentimentScore: taskCompleted ? 93 : 72,
            operationAdvice: taskCompleted ? '买入' : '观察',
            createdAt: `${todayInShanghai}T${taskCompleted ? '11' : '10'}:00:00`,
          }],
        });
      }

      return Promise.resolve({
        total: 0,
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        items: [],
      });
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '今日' }));
    expect(await screen.findByRole('button', { name: /Apple/ })).toBeInTheDocument();

    const taskStreamOptions = vi.mocked(useTaskStream).mock.calls.at(-1)?.[0];
    expect(taskStreamOptions).toBeDefined();
    taskCompleted = true;
    act(() => {
      taskStreamOptions?.onTaskCompleted?.({
        taskId: 'task-nvda',
        stockCode: 'NVDA',
        stockName: 'NVIDIA',
        status: 'completed',
        progress: 100,
        reportType: 'detailed',
        createdAt: `${todayInShanghai}T10:59:00`,
        completedAt: `${todayInShanghai}T11:00:00`,
      });
    });

    expect(await screen.findByRole('button', { name: /NVIDIA/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Apple/ })).not.toBeInTheDocument();
  });

  it('refreshes the Today ranking when the dashboard becomes visible', async () => {
    const todayInShanghai = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date());
    let refreshed = false;
    vi.mocked(historyApi.getList).mockImplementation((params: { startDate?: string } = {}) => {
      if (params.startDate) {
        return Promise.resolve({
          total: 1,
          page: 1,
          limit: 100,
          items: [{
            id: refreshed ? 42 : 41,
            queryId: refreshed ? 'q-nvda-visible' : 'q-aapl-visible',
            stockCode: refreshed ? 'NVDA' : 'AAPL',
            stockName: refreshed ? 'NVIDIA' : 'Apple',
            reportType: 'detailed' as const,
            sentimentScore: refreshed ? 93 : 72,
            operationAdvice: refreshed ? '买入' : '观察',
            createdAt: `${todayInShanghai}T10:00:00`,
          }],
        });
      }

      return Promise.resolve({ total: 0, page: 1, limit: 20, items: [] });
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '今日' }));
    expect(await screen.findByRole('button', { name: /Apple/ })).toBeInTheDocument();

    refreshed = true;
    act(() => {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        value: 'visible',
      });
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(await screen.findByRole('button', { name: /NVIDIA/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Apple/ })).not.toBeInTheDocument();
  });

  it('submits a watchlist in multiple chunks and reports the confirmed totals', async () => {
    configureWatchlistBatch(51);
    vi.mocked(analysisApi.analyzeAsync).mockImplementation(async ({ stockCodes = [] }) => ({
      accepted: stockCodes.map((stockCode, index) => ({
        taskId: `task-${stockCode}-${index}`,
        stockCode,
        status: 'pending' as const,
      })),
      duplicates: [],
      message: 'accepted',
    }));

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));
    const taskRefreshCallsBeforeSubmit = vi.mocked(analysisApi.getTasks).mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: '分析全部' }));

    expect(await screen.findByText('已提交 51 个任务，0 个正在运行')).toBeInTheDocument();
    expect(analysisApi.analyzeAsync).toHaveBeenCalledTimes(2);
    expect(vi.mocked(analysisApi.analyzeAsync).mock.calls[0]?.[0].stockCodes).toHaveLength(50);
    expect(vi.mocked(analysisApi.analyzeAsync).mock.calls[1]?.[0].stockCodes).toHaveLength(1);
    expect(vi.mocked(analysisApi.getTasks).mock.calls.length).toBeGreaterThan(taskRefreshCallsBeforeSubmit);
  });

  it('deduplicates index aliases while keeping the same-code stock in analyze-all (PR #2312)', async () => {
    stockIndexItems = [
      { canonicalCode: 'sh000016', displayCode: 'sh000016', aliases: ['000016.SH'], assetType: 'index' },
    ];
    vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue(['000016.SH', 'sh000016', '000016']);
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({
      total: 2,
      items: [
        {
          id: 71,
          stockCode: 'sh000016',
          stockName: '上证50',
          reportType: 'detailed',
          sentimentScore: 70,
          operationAdvice: '观察',
          analysisCount: 1,
          lastAnalysisTime: '2026-03-19T09:00:00+08:00',
          assetType: 'index',
        },
        {
          id: 72,
          stockCode: '000016',
          stockName: '深康佳A',
          reportType: 'detailed',
          sentimentScore: 75,
          operationAdvice: '买入',
          analysisCount: 1,
          lastAnalysisTime: '2026-03-19T09:00:00+08:00',
          assetType: 'stock',
        },
      ],
    });
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });
    vi.mocked(analysisApi.analyzeAsync).mockImplementation(async ({ stockCodes = [] }) => ({
      accepted: stockCodes.map((stockCode, index) => ({
        taskId: `task-${index}`,
        stockCode,
        status: 'pending' as const,
      })),
      duplicates: [],
      message: 'accepted',
    }));

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));
    fireEvent.click(await screen.findByRole('button', { name: '分析全部' }));

    await waitFor(() => expect(analysisApi.analyzeAsync).toHaveBeenCalledTimes(1));
    expect(vi.mocked(analysisApi.analyzeAsync).mock.calls[0]?.[0].stockCodes).toEqual([
      '000016.SH',
      '000016',
    ]);
  });

  it('reports partial watchlist submission and refreshes accepted tasks after a later chunk fails', async () => {
    configureWatchlistBatch(51);
    vi.mocked(analysisApi.analyzeAsync)
      .mockImplementationOnce(async ({ stockCodes = [] }) => ({
        accepted: stockCodes.slice(0, 45).map((stockCode, index) => ({
          taskId: `task-${stockCode}-${index}`,
          stockCode,
          status: 'pending' as const,
        })),
        duplicates: stockCodes.slice(45).map((stockCode, index) => ({
          stockCode,
          existingTaskId: `existing-${index}`,
          message: 'already running',
        })),
        message: 'accepted',
      }))
      .mockRejectedValueOnce(new Error('gateway timeout'));

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));
    const taskRefreshCallsBeforeSubmit = vi.mocked(analysisApi.getTasks).mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: '分析全部' }));

    const status = await screen.findByText(/已确认提交 45 个任务，5 个正在运行；另有 1 只未确认/);
    expect(status).toHaveTextContent('已停止后续提交并刷新任务列表');
    expect(status).toHaveTextContent('服务端访问外部依赖时超时');
    expect(analysisApi.analyzeAsync).toHaveBeenCalledTimes(2);
    expect(vi.mocked(analysisApi.getTasks).mock.calls.length).toBeGreaterThan(taskRefreshCallsBeforeSubmit);
  });

  it('stops when a successful batch response does not account for every requested stock', async () => {
    configureWatchlistBatch(51);
    vi.mocked(analysisApi.analyzeAsync).mockImplementationOnce(async ({ stockCodes = [] }) => ({
      accepted: stockCodes.slice(0, 40).map((stockCode, index) => ({
        taskId: `task-${stockCode}-${index}`,
        stockCode,
        status: 'pending' as const,
      })),
      duplicates: [],
      message: 'incomplete response',
    }));

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));
    const taskRefreshCallsBeforeSubmit = vi.mocked(analysisApi.getTasks).mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: '分析全部' }));

    const status = await screen.findByText(/已确认提交 40 个任务，0 个正在运行；另有 11 只未确认/);
    expect(status).toHaveTextContent('本组请求 50 只，仅确认 40 只');
    expect(analysisApi.analyzeAsync).toHaveBeenCalledTimes(1);
    expect(vi.mocked(analysisApi.getTasks).mock.calls.length).toBeGreaterThan(taskRefreshCallsBeforeSubmit);
  });

  it('refreshes the task list and reports a full failure when the first chunk fails', async () => {
    configureWatchlistBatch(51);
    vi.mocked(analysisApi.analyzeAsync).mockRejectedValueOnce(new Error('gateway timeout'));

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));
    const taskRefreshCallsBeforeSubmit = vi.mocked(analysisApi.getTasks).mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: '分析全部' }));

    expect(await screen.findByText(/服务端访问外部依赖时超时/)).toBeInTheDocument();
    expect(screen.queryByText(/已确认提交/)).not.toBeInTheDocument();
    expect(analysisApi.analyzeAsync).toHaveBeenCalledTimes(1);
    expect(vi.mocked(analysisApi.getTasks).mock.calls.length).toBeGreaterThan(taskRefreshCallsBeforeSubmit);
  });

  it('counts a single-stock duplicate as a confirmed running task', async () => {
    configureWatchlistBatch(1);
    vi.mocked(analysisApi.analyzeAsync).mockRejectedValueOnce(
      new DuplicateTaskError('T001', 'existing-task', 'T001 is already running'),
    );

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));
    fireEvent.click(screen.getByRole('button', { name: '分析全部' }));

    expect(await screen.findByText('已提交 0 个任务，1 个正在运行')).toBeInTheDocument();
    expect(analysisApi.analyzeAsync).toHaveBeenCalledTimes(1);
  });

  it('continues to the next chunk when a full chunk is accepted+duplicate+rejected', async () => {
    configureWatchlistBatch(51);
    vi.mocked(analysisApi.analyzeAsync)
      .mockImplementationOnce(async ({ stockCodes = [] }) => ({
        accepted: stockCodes.slice(0, 40).map((stockCode, index) => ({
          taskId: `task-${stockCode}-${index}`,
          stockCode,
          status: 'pending' as const,
        })),
        duplicates: stockCodes.slice(40, 45).map((stockCode, index) => ({
          stockCode,
          existingTaskId: `existing-${index}`,
          message: 'already running',
        })),
        rejected: stockCodes.slice(45).map((stockCode) => ({
          stockCode,
          message: 'unregistered CSI index',
        })),
        message: 'accepted',
      }))
      .mockImplementationOnce(async ({ stockCodes = [] }) => ({
        accepted: stockCodes.map((stockCode, index) => ({
          taskId: `task-${stockCode}-${index}`,
          stockCode,
          status: 'pending' as const,
        })),
        duplicates: [],
        message: 'accepted',
      }));

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));
    const taskRefreshCallsBeforeSubmit = vi.mocked(analysisApi.getTasks).mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: '分析全部' }));

    // 40 accepted + 5 duplicates + 5 rejected = 50 = full chunk, so the next
    // chunk is submitted (2 analyzeAsync calls), not reported as incomplete.
    expect(await screen.findByText(/已提交 41 个任务，5 个正在运行，5 个被拒绝/)).toBeInTheDocument();
    expect(analysisApi.analyzeAsync).toHaveBeenCalledTimes(2);
    expect(vi.mocked(analysisApi.getTasks).mock.calls.length).toBeGreaterThan(taskRefreshCallsBeforeSubmit);
  });

  it('removes the MARKET stock bar item after deleting market review history', async () => {
    let isMarketReviewDeleted = false;
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({
      total: 0,
      items: [],
    });
    vi.mocked(historyApi.getList).mockImplementation((params: { reportType?: string } = {}) => {
      if (params.reportType === 'market_review') {
        return Promise.resolve({
          total: isMarketReviewDeleted ? 0 : 1,
          page: 1,
          limit: 10,
          items: isMarketReviewDeleted ? [] : [marketReviewHistoryItem],
        });
      }
      return Promise.resolve({
        total: 0,
        page: 1,
        limit: 20,
        items: [],
      });
    });
    vi.mocked(historyApi.deleteByCode).mockImplementation(async () => {
      isMarketReviewDeleted = true;
      return { deleted: 1 };
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('button', { name: /MARKET/ })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '删除 大盘复盘 历史记录' }));

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /MARKET/ })).not.toBeInTheDocument();
    });
    expect(historyApi.deleteByCode).toHaveBeenCalledWith('MARKET');
  });

  it('surfaces duplicate task warnings from dashboard submission', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });
    vi.mocked(analysisApi.analyzeAsync).mockRejectedValue(
      new DuplicateTaskError('AAPL', 'task-1', '股票 AAPL 正在分析中'),
    );

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    const input = await screen.findByLabelText('股票代码');
    fireEvent.change(input, { target: { value: 'AAPL' } });
    // Night desk: the analyze action is the inverse neutral primary button, never a --primary fill.
    const analyzeButton = within(screen.getByTestId('shell-top-bar-slot')).getByRole('button', { name: '分析' });
    expect(analyzeButton).toHaveAttribute('data-variant', 'primary');
    expect(analyzeButton.className).toContain('bg-foreground');
    expect(analyzeButton.className).not.toMatch(/\bbg-primary\b/);
    fireEvent.click(analyzeButton);

    await waitFor(() => {
      expect(screen.getByText(/股票 AAPL 正在分析中/)).toBeInTheDocument();
    });
    expect(screen.getByText(/股票 AAPL 正在分析中/).closest('[role="alert"]')).toBeInTheDocument();
  });

  it('dismisses the duplicate task banner when its close button is clicked', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    await screen.findByLabelText('股票代码');

    act(() => {
      useStockPoolStore.setState({ duplicateError: '股票 600519 正在分析中，请等待完成' });
    });

    expect(screen.getByText(/股票 600519 正在分析中/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '关闭' }));

    expect(screen.queryByText(/股票 600519 正在分析中/)).not.toBeInTheDocument();
  });

  it('auto-dismisses the duplicate task banner after 5 seconds', async () => {
    vi.useFakeTimers();
    try {
      vi.mocked(historyApi.getList).mockResolvedValue({
        total: 0,
        page: 1,
        limit: 20,
        items: [],
      });

      render(
        <MemoryRouter>
          <HomeWithShellSlot />
        </MemoryRouter>,
      );

      await act(async () => {
        await Promise.resolve();
      });

      act(() => {
        useStockPoolStore.setState({ duplicateError: '股票 600519 正在分析中，请等待完成' });
      });

      expect(screen.getByText(/股票 600519 正在分析中/)).toBeInTheDocument();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(4999);
      });
      expect(screen.getByText(/股票 600519 正在分析中/)).toBeInTheDocument();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1);
      });
      expect(screen.queryByText(/股票 600519 正在分析中/)).not.toBeInTheDocument();
    } finally {
      vi.runOnlyPendingTimers();
      vi.useRealTimers();
    }
  });

  it('restarts the auto-dismiss countdown when a duplicate task is triggered again', async () => {
    vi.useFakeTimers();
    try {
      vi.mocked(historyApi.getList).mockResolvedValue({
        total: 0,
        page: 1,
        limit: 20,
        items: [],
      });

      render(
        <MemoryRouter>
          <HomeWithShellSlot />
        </MemoryRouter>,
      );

      await act(async () => {
        await Promise.resolve();
      });

      act(() => {
        useStockPoolStore.setState({ duplicateError: '股票 600519 正在分析中，请等待完成' });
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(4000);
      });
      expect(screen.getByText(/股票 600519 正在分析中/)).toBeInTheDocument();

      // Trigger the duplicate prompt again (the store clears then re-sets the message).
      act(() => {
        useStockPoolStore.setState({ duplicateError: null });
      });
      act(() => {
        useStockPoolStore.setState({ duplicateError: '股票 600519 正在分析中，请等待完成' });
      });

      // 4s after the restart: still within the fresh 5s window because the countdown reset.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(4000);
      });
      expect(screen.getByText(/股票 600519 正在分析中/)).toBeInTheDocument();

      // Crossing the fresh 5s threshold finally closes the banner.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
      });
      expect(screen.queryByText(/股票 600519 正在分析中/)).not.toBeInTheDocument();
    } finally {
      vi.runOnlyPendingTimers();
      vi.useRealTimers();
    }
  });

  it('announces an accepted analysis, and on a timeout shows the next step with 重试 that resends the same request', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({ total: 0, page: 1, limit: 20, items: [] });
    vi.mocked(analysisApi.analyzeAsync)
      .mockRejectedValueOnce(Object.assign(new Error('timeout of 30000ms exceeded'), { code: 'ECONNABORTED' }))
      .mockResolvedValueOnce({ taskId: 'task-9', status: 'pending' });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
        <ToastViewport />
      </MemoryRouter>,
    );

    const slot = await screen.findByTestId('shell-top-bar-slot');
    fireEvent.change(within(slot).getByRole('combobox', { name: '股票代码' }), { target: { value: 'PLTR' } });
    fireEvent.click(within(slot).getByRole('button', { name: '分析' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('下一步：');
    const firstRequest = vi.mocked(analysisApi.analyzeAsync).mock.calls[0][0];
    fireEvent.click(within(alert).getByRole('button', { name: '重试' }));

    await waitFor(() => expect(analysisApi.analyzeAsync).toHaveBeenCalledTimes(2));
    expect(vi.mocked(analysisApi.analyzeAsync).mock.calls[1][0]).toMatchObject({
      stockCode: firstRequest.stockCode,
      originalQuery: firstRequest.originalQuery,
    });
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    expect(within(screen.getByTestId('toast-viewport')).getByText('已送出分析，完成后会出现在历史清单')).toBeInTheDocument();
    for (const toast of useToastStore.getState().toasts) dismissToast(toast.id);
  });

  it('offers 重试 when 大盘复盘 fails and clears the old error when the retry succeeds', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({ total: 0, page: 1, limit: 20, items: [] });
    vi.mocked(analysisApi.triggerMarketReview)
      .mockRejectedValueOnce(new Error('Request failed with status code 500'))
      .mockResolvedValueOnce({ status: 'accepted', sendNotification: true, message: '大盘复盘任务已提交', region: 'cn', taskId: 'task-2' });
    vi.mocked(analysisApi.getStatus).mockResolvedValue({ taskId: 'task-2', status: 'pending' });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(within(await screen.findByTestId('shell-top-bar-slot')).getByRole('button', { name: '大盘复盘' }));
    const alert = await screen.findByRole('alert');
    fireEvent.click(within(alert).getByRole('button', { name: '重试' }));

    await waitFor(() => expect(analysisApi.triggerMarketReview).toHaveBeenCalledTimes(2));
    // The failure alert (with its 重试) is gone; the in-progress notice that replaced it is a status.
    await waitFor(() => expect(screen.queryByRole('button', { name: '重试' })).not.toBeInTheDocument());
    expect(screen.queryByText('下一步：', { exact: false })).not.toBeInTheDocument();
  });

  it('submits market review from the home toolbar', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });
    vi.mocked(analysisApi.triggerMarketReview).mockResolvedValue({
      status: 'accepted',
      sendNotification: true,
      message: '大盘复盘任务已提交',
      region: 'us',
      taskId: 'task-1',
    });
    vi.mocked(analysisApi.getStatus).mockResolvedValue({
      taskId: 'task-1',
      status: 'completed',
      marketReviewReport: '市场复盘报告示例文本',
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    // The region selector lives in the 分析選項 popover of the top bar slot.
    fireEvent.click(await screen.findByRole('button', { name: '分析选项' }));
    const regionSelector = await screen.findByRole('button', { name: '选择大盘复盘市场' });
    expect(regionSelector).toHaveTextContent('服务器默认');
    expect(regionSelector).not.toHaveTextContent('美股');
    expect(systemConfigApi.getConfig).not.toHaveBeenCalled();

    fireEvent.click(within(screen.getByTestId('shell-top-bar-slot')).getByRole('button', { name: '大盘复盘' }));

    await waitFor(() => {
      expect(analysisApi.triggerMarketReview).toHaveBeenCalledWith({
        sendNotification: true,
        regions: undefined,
      }, 'zh');
    });
    // Success is a toast (role="status"), with the region as an interface label, never backend text.
    await waitFor(() => expect(toastMessages()).toContain('大盘复盘已完成'));
    expect(toastMessages()).toContain('大盘复盘已提交：美股');
    expect(toastMessages().join(' ')).not.toContain('大盘复盘任务已提交');
    expect(await screen.findByText('市场复盘报告示例文本')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(analysisApi.getStatus).toHaveBeenCalledWith('task-1');
  });

  it('submits a one-time multi-market override without saving system config', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });
    vi.mocked(analysisApi.triggerMarketReview).mockResolvedValue({
      status: 'accepted',
      sendNotification: true,
      message: '大盘复盘任务已提交',
      region: 'hk,us',
      taskId: 'task-region',
    });
    vi.mocked(analysisApi.getStatus).mockResolvedValue({
      taskId: 'task-region',
      status: 'completed',
      marketReviewReport: '多市场复盘',
      marketReviewPayload: { kind: 'market_review', region: 'hk,us', sections: [] },
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('button', { name: '分析选项' }));
    fireEvent.click(await screen.findByRole('button', { name: '选择大盘复盘市场' }));
    fireEvent.click(screen.getByRole('checkbox', { name: /港股/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /美股/ }));
    fireEvent.click(within(screen.getByTestId('shell-top-bar-slot')).getByRole('button', { name: '大盘复盘' }));

    await waitFor(() => {
      expect(analysisApi.triggerMarketReview).toHaveBeenCalledWith({
        sendNotification: true,
        regions: ['hk', 'us'],
      }, 'zh');
    });
    expect(systemConfigApi.getConfig).not.toHaveBeenCalled();
  });

  it('keeps report language unset when only the UI language is English', async () => {
    window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'en');
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });
    vi.mocked(analysisApi.analyzeAsync).mockResolvedValue({
      taskId: 'task-1',
      status: 'pending',
    });
    vi.mocked(analysisApi.triggerMarketReview).mockResolvedValue({
      status: 'accepted',
      sendNotification: true,
      message: 'Market review task submitted',
      region: 'us',
      taskId: 'market-task-1',
    });
    vi.mocked(analysisApi.getStatus).mockResolvedValue({
      taskId: 'market-task-1',
      status: 'completed',
      marketReviewReport: 'Market review report',
      marketReviewPayload: {
        kind: 'market_review',
        language: 'en',
        title: 'Market review',
        sections: [],
      },
    });

    render(
      <UiLanguageProvider>
        <MemoryRouter>
          <HomeWithShellSlot />
        </MemoryRouter>
      </UiLanguageProvider>,
    );

    fireEvent.change(await screen.findByLabelText('Stock code'), {
      target: { value: 'AAPL' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Analyze' }));
    fireEvent.click(screen.getByRole('button', { name: 'Market review' }));

    await waitFor(() => {
      expect(analysisApi.analyzeAsync).toHaveBeenCalled();
      expect(analysisApi.triggerMarketReview).toHaveBeenCalledWith({
        sendNotification: true,
        regions: undefined,
      }, 'en');
    });
    expect(vi.mocked(analysisApi.analyzeAsync).mock.calls[0]?.[0]).not.toHaveProperty('reportLanguage');
  });

  it('uses the payload language for live market review controls', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });
    vi.mocked(analysisApi.triggerMarketReview).mockResolvedValue({
      status: 'accepted',
      sendNotification: true,
      message: 'Market review task submitted',
      region: 'us',
      taskId: 'task-1',
    });
    vi.mocked(analysisApi.getStatus).mockResolvedValue({
      taskId: 'task-1',
      status: 'completed',
      marketReviewReport: '# US Market Recap\n\n## Summary\n\nUS market review body',
      marketReviewPayload: {
        kind: 'market_review',
        region: 'us',
        language: 'en',
        title: 'US Market Recap',
        sections: [
          {
            key: 'summary',
            title: 'Summary',
            markdown: 'US market review body',
          },
        ],
      },
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('button', { name: '大盘复盘' }));

    expect(await screen.findByRole('button', { name: 'Copy Markdown Source' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy Plain Text' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '复制 Markdown 源码' })).not.toBeInTheDocument();
  });

  it('scrolls the dashboard to market review feedback after toolbar clicks', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 1,
      page: 1,
      limit: 20,
      items: [historyItem],
    });
    vi.mocked(historyApi.getDetail).mockResolvedValue(historyReport);
    vi.mocked(analysisApi.triggerMarketReview).mockResolvedValue({
      status: 'accepted',
      sendNotification: true,
      message: '大盘复盘任务已提交',
      region: 'cn',
      taskId: 'task-1',
    });
    vi.mocked(analysisApi.getStatus).mockResolvedValue({
      taskId: 'task-1',
      status: 'completed',
      marketReviewReport: '市场复盘报告示例文本',
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    await screen.findByText('趋势维持强势');
    const dashboardScroll = screen.getByTestId('home-dashboard-scroll');
    const scrollToMock = vi.fn(function scrollTo(this: HTMLElement, options?: ScrollToOptions) {
      if (typeof options?.top === 'number') {
        this.scrollTop = options.top;
      }
    });
    Object.defineProperty(dashboardScroll, 'scrollTo', {
      configurable: true,
      value: scrollToMock,
    });
    dashboardScroll.scrollTop = 480;

    fireEvent.click(screen.getByRole('button', { name: '大盘复盘' }));

    await waitFor(() => {
      expect(scrollToMock).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    });
    expect(dashboardScroll.scrollTop).toBe(0);
    await waitFor(() => expect(toastMessages()).toContain('大盘复盘已完成'));
  });

  it('keeps market review results in the main dashboard scroll area', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });
    vi.mocked(analysisApi.triggerMarketReview).mockResolvedValue({
      status: 'accepted',
      sendNotification: true,
      message: '大盘复盘任务已提交',
      region: 'cn',
      taskId: 'task-1',
    });
    vi.mocked(analysisApi.getStatus).mockResolvedValue({
      taskId: 'task-1',
      status: 'completed',
      marketReviewReport: [
        '# A股市场复盘',
        '',
        '> 市场情绪修复',
        '',
        '## 指数概览',
        '',
        '| 指数 | 表现 |',
        '| --- | --- |',
        '| 上证指数 | 震荡走强 |',
        '',
        '## 风险提示',
        '',
        '- 资金回流核心资产',
      ].join('\n'),
      marketReviewPayload: {
        kind: 'market_review',
        region: 'cn',
        title: 'A股市场复盘',
        breadth: {
          upCount: 3200,
          downCount: 1700,
          limitUpCount: 60,
          limitDownCount: 8,
          totalAmount: 9800,
          turnoverUnit: '亿',
        },
        indices: [
          {
            code: '000001',
            name: '上证指数',
            current: 3150.2,
            changePct: 0.62,
            high: 3168.4,
            low: 3120.8,
          },
        ],
        sections: [
          {
            key: 'index_overview',
            title: '指数概览',
            markdown: '| 指数 | 表现 |\n| --- | --- |\n| 上证指数 | 震荡走强 |',
          },
          {
            key: 'risk',
            title: '风险提示',
            markdown: '- 资金回流核心资产',
          },
        ],
      },
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('button', { name: '大盘复盘' }));

    const dashboardScroll = screen.getByTestId('home-dashboard-scroll');
    const marketReviewReport = await screen.findByTestId('market-review-report');
    expect(dashboardScroll).toContainElement(marketReviewReport);
    expect(marketReviewReport.className).not.toContain('max-h-64');
    expect(marketReviewReport.className).not.toContain('overflow-y-auto');
    expect(screen.getByRole('heading', { name: '结构化大盘数据' })).toBeInTheDocument();
    expect(screen.getByText('3200')).toBeInTheDocument();
    expect(screen.getByText('3150.20')).toBeInTheDocument();
    expect(marketReviewReport.querySelector('h2, h3')?.textContent).not.toBe('A股市场复盘');
    expect(screen.getByRole('heading', { name: '指数概览' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '风险提示' })).toBeInTheDocument();
    expect(screen.getAllByRole('table').length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText('# A股市场复盘')).not.toBeInTheDocument();
    expect(screen.queryByText('开始分析')).not.toBeInTheDocument();
  });

  it('shows first-run setup gaps and links to settings', async () => {
    window.sessionStorage.clear();
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });
    vi.mocked(systemConfigApi.getSetupStatus).mockResolvedValue({
      isComplete: false,
      readyForSmoke: false,
      requiredMissingKeys: ['llm_primary', 'stock_list'],
      nextStepKey: 'llm_primary',
      checks: [
        {
          key: 'llm_primary',
          title: 'LLM 主渠道',
          category: 'ai_model',
          required: true,
          status: 'needs_action',
          message: '缺少主模型配置',
        },
        {
          key: 'stock_list',
          title: '自选股',
          category: 'base',
          required: true,
          status: 'needs_action',
          message: '缺少自选股',
        },
      ],
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    const bar = await screen.findByTestId('setup-reminder-bar');
    const message = within(bar).getByTestId('setup-reminder-message');
    expect(message).not.toHaveAttribute('title');
    expect(within(message).getAllByText('设置未完成：缺少 LLM 主渠道、自选股').length).toBeGreaterThan(0);
    expect(within(bar).getByTestId('setup-reminder-message-compact')).toHaveTextContent('缺少 LLM 主渠道、自选股');
    const link = within(bar).getByRole('link', { name: '前往设置' });
    expect(link).toHaveAttribute('href', '/settings?category=ai_model');
    fireEvent.click(link);
    expect(navigateMock).toHaveBeenCalledWith('/settings?category=ai_model');

    fireEvent.click(within(bar).getByRole('button', { name: '暂时隐藏设置提醒' }));
    expect(screen.queryByTestId('setup-reminder-bar')).toBeNull();
    expect(screen.getByTestId('home-dashboard-scroll')).toHaveFocus();
  });

  it('does not render the setup reminder when setup is complete', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });
    vi.mocked(systemConfigApi.getSetupStatus).mockResolvedValue({
      isComplete: true,
      readyForSmoke: true,
      requiredMissingKeys: [],
      nextStepKey: null,
      checks: [],
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(systemConfigApi.getSetupStatus).toHaveBeenCalled();
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.queryByTestId('setup-reminder-bar')).toBeNull();
  });

  it('does not render the setup reminder bar when the setup status request fails', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });
    vi.mocked(systemConfigApi.getSetupStatus).mockRejectedValue(new Error('network down'));

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(systemConfigApi.getSetupStatus).toHaveBeenCalled();
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.queryByTestId('setup-reminder-bar')).toBeNull();
  });

  it('navigates to chat with report context when asking a follow-up question', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 1,
      page: 1,
      limit: 20,
      items: [historyItem],
    });
    vi.mocked(historyApi.getDetail).mockResolvedValue(historyReport);

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    const followUpButton = await screen.findByRole('button', { name: '追问 AI' });
    fireEvent.click(followUpButton);

    expect(navigateMock).toHaveBeenCalledWith(
      '/chat?stock=600519&name=%E8%B4%B5%E5%B7%9E%E8%8C%85%E5%8F%B0&recordId=1',
    );
  });

  it('folds the history column into a left drawer below 1180px', async () => {
    stubViewport(1024);
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({
      total: 1,
      items: [{
        id: 1,
        stockCode: '600519',
        stockName: '贵州茅台',
        sentimentScore: 70,
        operationAdvice: '持有',
        analysisCount: 1,
        lastAnalysisTime: '2026-03-18T08:00:00Z',
      }],
    } as never);
    vi.mocked(historyApi.getList).mockResolvedValue({ total: 0, page: 1, limit: 20, items: [] });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    const dashboard = await screen.findByTestId('home-dashboard');
    expect(dashboard.querySelector('[data-desk-column="left"]')).toBeNull();
    expect(screen.queryByTestId('home-compact-history')).not.toBeInTheDocument();
    const trigger = within(screen.getByTestId('shell-top-bar-slot')).getByRole('button', { name: '历史报告' });
    fireEvent.click(trigger);

    const dialog = await screen.findByRole('dialog', { name: '历史报告' });
    expect(within(dialog).getByTestId('home-stock-workspace')).toBeInTheDocument();
    expect(await within(dialog).findByText('贵州茅台')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '历史报告' })).not.toBeInTheDocument());
  });

  it('ends the phone layout with the latest six history records (not grouped per stock) and 查看全部', async () => {
    stubViewport(390);
    // Eight records of only two stocks: the phone list shows records, newest first.
    const records = Array.from({ length: 8 }, (_, index) => ({
      id: index + 1,
      queryId: `q-${index + 1}`,
      stockCode: index % 2 === 0 ? 'PLTR' : 'AAPL',
      stockName: index % 2 === 0 ? 'Palantir' : 'Apple',
      sentimentScore: 40 + index,
      operationAdvice: '观望',
      createdAt: `2026-03-18T0${index}:00:00Z`,
    }));
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({ total: 0, items: [] });
    vi.mocked(historyApi.getList).mockResolvedValue({ total: 8, page: 1, limit: 20, items: records });
    vi.mocked(historyApi.getDetail).mockResolvedValue(historyReport);

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    const compact = await screen.findByTestId('home-compact-history');
    await waitFor(() => expect(within(compact).getAllByRole('listitem')).toHaveLength(6));
    const scores = within(compact).getAllByText(/^4\d$/).map((node) => node.textContent);
    expect(scores).toEqual(['47', '46', '45', '44', '43', '42']);
    const desk = screen.getByTestId('home-desk');
    expect(desk.lastElementChild?.contains(compact)).toBe(true);
    fireEvent.click(within(compact).getByRole('button', { name: '查看全部' }));
    expect(await screen.findByRole('dialog', { name: '历史报告' })).toBeInTheDocument();
  });

  it('keeps same-stock history range controls in empty result state and allows switching back', async () => {
    const staleReport = {
      ...historyReport,
      meta: {
        ...historyReport.meta,
        createdAt: '2020-01-01T08:00:00Z',
      },
    };

    vi.mocked(historyApi.getStockBarList).mockResolvedValue({
      total: 1,
      items: [
        {
          id: 1,
          stockCode: '600519',
          stockName: '贵州茅台',
          reportType: 'detailed',
          sentimentScore: 58,
          operationAdvice: '继续观察买点',
          analysisCount: 2,
          lastAnalysisTime: '2026-03-21T08:00:00Z',
        },
      ],
    });

    vi.mocked(historyApi.getList).mockImplementation((params: { stockCode?: string; startDate?: string } = {}) => {
      if (!Object.prototype.hasOwnProperty.call(params, 'stockCode')) {
        return Promise.resolve({
          total: 1,
          page: 1,
          limit: 20,
          items: [historyItem],
        });
      }

      return Promise.resolve({
        total: 0,
        page: 1,
        limit: 20,
        items: [],
      });
    });
    vi.mocked(historyApi.getDetail).mockResolvedValue(staleReport);

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    const historyTrendButton = await screen.findByRole('button', { name: '历史趋势' });
    fireEvent.click(historyTrendButton);

    const range30Button = await screen.findByRole('button', { name: '近30天' });
    fireEvent.click(range30Button);

    await waitFor(() => {
      expect(screen.getByText('暂无更多同股历史分析')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: '全部历史' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: '全部历史' }));

    await waitFor(() => {
      expect(screen.queryByText('暂无更多同股历史分析')).not.toBeInTheDocument();
    });
    expect(screen.getAllByRole('button', { name: /贵州茅台/ }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/2次/)).toBeInTheDocument();

    const historyCalls = vi.mocked(historyApi.getList).mock.calls.filter((call) => call[0]?.stockCode === '600519');
    expect(historyCalls).toHaveLength(3);
    expect(historyCalls[1][0]).toHaveProperty('startDate');
    expect(historyCalls[2][0]).not.toHaveProperty('startDate');
  });

  it('renders active task panel content from dashboard state', async () => {
    const activeTask = {
      taskId: 'task-1',
      stockCode: '600519',
      stockName: '贵州茅台',
      status: 'processing' as const,
      progress: 45,
      message: '正在抓取最新行情',
      reportType: 'detailed',
      createdAt: '2026-03-18T08:00:00Z',
    };
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });
    vi.mocked(analysisApi.getTasks).mockResolvedValue({
      total: 1,
      pending: 0,
      processing: 1,
      tasks: [activeTask],
    });

    useStockPoolStore.setState({
      activeTasks: [activeTask],
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    expect(await screen.findByText('分析任务')).toBeInTheDocument();
    expect(screen.getByText('正在抓取最新行情')).toBeInTheDocument();
  });

  it('excludes watchlist rows with active tasks from pending batch submissions', async () => {
    const activeTask = {
      taskId: 'task-600519',
      stockCode: '600519',
      stockName: '贵州茅台',
      status: 'processing' as const,
      progress: 45,
      message: '正在抓取最新行情',
      reportType: 'detailed' as const,
      createdAt: '2026-03-18T08:00:00Z',
    };
    vi.mocked(systemConfigApi.getWatchlist).mockResolvedValue(['600519', 'AAPL']);
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({
      total: 2,
      items: [
        {
          id: 11,
          stockCode: '600519',
          stockName: '贵州茅台',
          reportType: 'detailed',
          sentimentScore: 72,
          operationAdvice: '观察',
          analysisCount: 1,
          lastAnalysisTime: '2026-01-01T09:00:00+08:00',
        },
        {
          id: 12,
          stockCode: 'AAPL',
          stockName: 'Apple',
          reportType: 'detailed',
          sentimentScore: 68,
          operationAdvice: '中性',
          analysisCount: 1,
          lastAnalysisTime: '2026-01-01T09:20:00+08:00',
        },
      ],
    });
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });
    vi.mocked(analysisApi.getTasks).mockResolvedValue({
      total: 1,
      pending: 0,
      processing: 1,
      tasks: [activeTask],
    });
    vi.mocked(analysisApi.analyzeAsync).mockResolvedValue({
      taskId: 'task-aapl',
      status: 'pending',
    });

    useStockPoolStore.setState({
      activeTasks: [activeTask],
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('tab', { name: '自选' }));

    const analyzePendingButton = screen.getByRole('button', { name: '仅未分析' });
    expect(analyzePendingButton).toBeEnabled();
    fireEvent.click(analyzePendingButton);

    await waitFor(() => {
      expect(analysisApi.analyzeAsync).toHaveBeenCalledWith(expect.objectContaining({
        stockCodes: ['AAPL'],
      }), 'zh');
    });
    expect(analysisApi.analyzeAsync).toHaveBeenCalledTimes(1);
    expect(vi.mocked(analysisApi.analyzeAsync).mock.calls[0]?.[0].stockCodes).not.toContain('600519');
  });

  it('refuses to re-analyze a legacy mainland A-share report and shows the rejection message', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 1,
      page: 1,
      limit: 20,
      items: [historyItem],
    });
    vi.mocked(historyApi.getDetail).mockResolvedValue(historyReport);

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    // The stored 600519 report still renders (legacy records stay readable).
    await screen.findByText('趋势维持强势');
    fireEvent.click(screen.getByRole('button', { name: '重新分析' }));

    expect(await screen.findByText(/已不再支持陆股（沪深京）代码：600519/)).toBeInTheDocument();
    expect(analysisApi.analyzeAsync).not.toHaveBeenCalled();
  });

  it('triggers reanalyze for the current report even if the search input has other text', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 1,
      page: 1,
      limit: 20,
      items: [{ ...historyItem, stockCode: 'MSFT', stockName: '微软' }],
    });
    vi.mocked(historyApi.getDetail).mockResolvedValue({
      ...historyReport,
      meta: { ...historyReport.meta, stockCode: 'MSFT', stockName: '微软' },
    });
    vi.mocked(analysisApi.analyzeAsync).mockResolvedValue({
      taskId: 'task-re-1',
      status: 'pending',
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    // Wait for the report to load
    await screen.findByText('趋势维持强势');

    // Type something else in the search box
    const input = screen.getByLabelText('股票代码');
    fireEvent.change(input, { target: { value: 'AAPL' } });

    // Click "Reanalyze"
    const reanalyzeButton = screen.getByRole('button', { name: '重新分析' });
    fireEvent.click(reanalyzeButton);

    // Verify that analyzeAsync is called with the report's stock code, not the search box text
    expect(analysisApi.analyzeAsync).toHaveBeenCalledWith(expect.objectContaining({
      stockCode: 'MSFT',
      originalQuery: 'MSFT',
      forceRefresh: true,
    }));
    expect(vi.mocked(analysisApi.analyzeAsync).mock.calls[0]?.[0]).not.toHaveProperty('reportLanguage');
  });

  it('places search and analyze in the top bar slot and submits with strategy and notify', async () => {
    vi.mocked(agentApi.getSkills).mockResolvedValue({
      default_skill_id: 'bull_trend',
      skills: [{ id: 'growth_quality', name: '成长质量', description: '成长股分析' }],
    });
    vi.mocked(historyApi.getList).mockResolvedValue({ total: 0, page: 1, limit: 20, items: [] });
    vi.mocked(analysisApi.analyzeAsync).mockResolvedValue({ taskId: 'task-slot-1', status: 'pending' });

    // Keeps the shell provider mounted while the page itself can leave (like navigating to /chat).
    const RoutedHome = ({ showHome }: { showHome: boolean }) => (
      <ShellSlotProvider>
        <ShellSlotOutlet />
        {showHome ? <HomePage /> : <div>chat</div>}
      </ShellSlotProvider>
    );
    const view = render(
      <MemoryRouter>
        <RoutedHome showHome />
      </MemoryRouter>,
    );

    const slot = await screen.findByTestId('shell-top-bar-slot');
    const input = within(slot).getByLabelText('股票代码');
    expect(within(slot).getByRole('button', { name: '分析' })).toBeInTheDocument();
    const dashboard = screen.getByTestId('home-dashboard');
    expect(dashboard.querySelector('input[role="combobox"], input[type="text"]')).toBeNull();
    expect(dashboard.querySelector('path[d="M4 6h16M4 12h16M4 18h16"]')).toBeNull();

    fireEvent.click(within(slot).getByRole('button', { name: '分析选项' }));
    fireEvent.click(await screen.findByRole('radio', { name: /成长质量/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: '推送通知' }));
    fireEvent.change(input, { target: { value: 'PLTR' } });
    fireEvent.click(within(slot).getByRole('button', { name: '分析' }));

    await waitFor(() => {
      expect(analysisApi.analyzeAsync).toHaveBeenCalledWith(expect.objectContaining({
        stockCode: 'PLTR',
        originalQuery: 'PLTR',
        selectionSource: 'manual',
        notify: false,
        skills: ['growth_quality'],
      }));
    });

    // Leaving the home route unmounts the page, which clears the slot.
    view.rerender(
      <MemoryRouter>
        <RoutedHome showHome={false} />
      </MemoryRouter>,
    );
    expect(screen.getByText('chat')).toBeInTheDocument();
    expect(screen.queryByTestId('shell-top-bar-slot')).not.toBeInTheDocument();
  });

  it('shows the report in the night desk center column with tabs and the conclusion panel', async () => {
    const overview = {
      blocks: [
        { key: 'quote', label: 'Quote', status: 'fallback' },
        { key: 'daily_bars', label: 'Daily bars', status: 'available' },
      ],
    };
    const firstReport = {
      ...historyReport,
      details: { analysisContextPackOverview: overview },
    };
    const secondReport = {
      ...historyReport,
      meta: { ...historyReport.meta, id: 2, queryId: 'q-2', stockCode: 'AAPL', stockName: 'Apple' },
      summary: { ...historyReport.summary, analysisSummary: '苹果结论' },
    };
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({
      total: 2,
      items: [
        { id: 1, stockCode: '600519', stockName: '贵州茅台', sentimentScore: 82, analysisCount: 1, lastAnalysisTime: '2026-03-18T08:00:00Z' },
        { id: 2, stockCode: 'AAPL', stockName: 'Apple', sentimentScore: 50, analysisCount: 1, lastAnalysisTime: '2026-03-17T08:00:00Z' },
      ],
    } as never);
    vi.mocked(historyApi.getList).mockResolvedValue({ total: 1, page: 1, limit: 20, items: [historyItem] });
    vi.mocked(historyApi.getDetail).mockImplementation(async (id: number) => (id === 2 ? secondReport : firstReport) as never);

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    const conclusion = await screen.findByTestId('report-conclusion-panel');
    expect(within(conclusion).getByText('趋势维持强势')).toBeInTheDocument();
    expect(within(conclusion).getByTestId('analysis-context-summary')).toBeInTheDocument();
    expect(within(conclusion).getByRole('button', { name: '重新分析' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'K 线' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('report-quote-header')).toHaveTextContent('600519');

    fireEvent.click(screen.getByRole('tab', { name: '原始资料' }));
    expect(screen.getByRole('tab', { name: '原始资料' })).toHaveAttribute('aria-selected', 'true');
    expect(within(screen.getByTestId('report-conclusion-panel')).getByTestId('analysis-context-summary')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: '作战计划' }));
    fireEvent.click(await screen.findByRole('button', { name: /^Apple/ }));
    expect(await within(await screen.findByTestId('report-conclusion-panel')).findByText('苹果结论')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: '作战计划' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('此报告没有作战计划')).toBeInTheDocument();
  });

  it('renders a market review report across the center and right columns without tabs', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({ total: 1, page: 1, limit: 20, items: [marketReviewHistoryItem] });
    vi.mocked(historyApi.getDetail).mockResolvedValue(marketReviewHistoryReport as never);
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({ total: 0, items: [] });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    expect(await screen.findByText('大盘复盘摘要')).toBeInTheDocument();
    expect(screen.queryByRole('tablist', { name: '报告分页' })).not.toBeInTheDocument();
    expect(screen.queryByTestId('kline-chart')).not.toBeInTheDocument();
    expect(screen.getByTestId('home-dashboard').querySelector('[data-desk-column="right"]')).toBeNull();
  });

  it('fills the right column and hands the report market phase to the top bar clock', async () => {
    const premarketReport = {
      ...historyReport,
      meta: {
        ...historyReport.meta,
        currentPrice: 167.99,
        marketPhaseSummary: { market: 'us', phase: 'premarket' as const, warnings: [] },
      },
      strategy: { takeProfit: '181.05', idealBuy: '168.00', secondaryBuy: '161.00', stopLoss: '159.50' },
      details: {
        rawResult: {
          dashboard: {
            intelligence: { riskAlerts: ['r1', 'r2'], positiveCatalysts: ['c1'] },
            battlePlan: { actionChecklist: ['✅ 检查项1：乖离率合理', '❌ 检查项2：无重大利空'] },
          },
        },
      },
    };
    vi.mocked(historyApi.getList).mockResolvedValue({ total: 1, page: 1, limit: 20, items: [historyItem] });
    vi.mocked(historyApi.getDetail).mockResolvedValue(premarketReport as never);

    const RoutedHome = ({ showHome }: { showHome: boolean }) => (
      <ShellSlotProvider>
        <MarketClock now={() => new Date('2026-11-16T09:54:00Z')} />
        {showHome ? <HomePage /> : <div>chat</div>}
      </ShellSlotProvider>
    );
    const view = render(
      <MemoryRouter>
        <RoutedHome showHome />
      </MemoryRouter>,
    );

    expect(await screen.findByTestId('market-clock-phase')).toHaveTextContent('报告时 US · 盘前');
    const right = screen.getByTestId('home-dashboard').querySelector('[data-desk-column="right"]') as HTMLElement;
    expect(within(right).getByTestId('score-panel')).toBeInTheDocument();
    expect(within(right).getByTestId('key-levels-panel')).toHaveTextContent('181.05');
    expect(within(right).getByTestId('entry-checklist-panel')).toHaveTextContent('进场检查 1 / 2 通过');
    // At 1440 the risk panel sits at the end of the left column.
    const left = screen.getByTestId('home-dashboard').querySelector('[data-desk-column="left"]') as HTMLElement;
    expect(within(left).getByTestId('risk-catalyst-panel')).toHaveTextContent('风险 2・利好 1');
    expect(screen.queryByTestId('score-gauge-arc')).not.toBeInTheDocument();
    expect(screen.queryByTestId('report-overview-price')).not.toBeInTheDocument();

    view.rerender(
      <MemoryRouter>
        <RoutedHome showHome={false} />
      </MemoryRouter>,
    );
    expect(screen.queryByTestId('market-clock-phase')).not.toBeInTheDocument();
  });

  it.each([
    { width: 1024, column: 'center' },
    { width: 1179, column: 'center' },
    { width: 900, column: 'right' },
    { width: 1180, column: 'left' },
    { width: 1440, column: 'left' },
  ] as const)('places the risk panel in the $column column at $width px', async ({ width, column }) => {
    stubViewport(width);
    const riskReport = {
      ...historyReport,
      details: {
        rawResult: {
          dashboard: { intelligence: { riskAlerts: ['r1', 'r2'], positiveCatalysts: ['c1'] } },
        },
      },
    };
    vi.mocked(historyApi.getList).mockResolvedValue({ total: 1, page: 1, limit: 20, items: [historyItem] });
    vi.mocked(historyApi.getDetail).mockResolvedValue(riskReport as never);

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    const panel = await screen.findByTestId('risk-catalyst-panel');
    const dashboard = screen.getByTestId('home-dashboard');
    expect(screen.getAllByTestId('risk-catalyst-panel')).toHaveLength(1);
    expect(panel.closest('[data-desk-column]')).toHaveAttribute('data-desk-column', column);
    const right = dashboard.querySelector('[data-desk-column="right"]') as HTMLElement;
    expect(within(right).getByTestId('entry-checklist-panel')).toBeInTheDocument();
    if (column === 'center') {
      // Last item of the center column, after the quote panel and its report tabs.
      const center = dashboard.querySelector('[data-desk-column="center"]') as HTMLElement;
      expect(center.lastElementChild).toBe(panel);
      expect(within(center).getByRole('tablist', { name: '报告分页' })).toBeInTheDocument();
      expect(dashboard.querySelector('[data-desk-column="left"]')).toBeNull();
    }
  });

  it.each([1024, 1179, 1180, 1440])('hides the previous report risk panel while a new report loads at %i px', async (width) => {
    stubViewport(width);
    const riskReport = {
      ...historyReport,
      details: {
        rawResult: {
          dashboard: { intelligence: { riskAlerts: ['r1', 'r2'], positiveCatalysts: ['c1'] } },
        },
      },
    };
    vi.mocked(historyApi.getList).mockResolvedValue({ total: 1, page: 1, limit: 20, items: [historyItem] });
    vi.mocked(historyApi.getDetail).mockResolvedValue(riskReport as never);

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    expect(await screen.findByTestId('risk-catalyst-panel')).toBeInTheDocument();
    act(() => {
      useStockPoolStore.setState({ isLoadingReport: true });
    });
    expect(screen.queryByTestId('risk-catalyst-panel')).not.toBeInTheDocument();
    expect(screen.getByTestId('home-dashboard').querySelector('[data-desk-column="right"]')).toBeNull();

    act(() => {
      useStockPoolStore.setState({ isLoadingReport: false });
    });
    expect(await screen.findByTestId('risk-catalyst-panel')).toBeInTheDocument();
  });

  it('renders exactly one visually hidden h1 with the page title when no report is selected', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({ total: 0, page: 1, limit: 20, items: [] });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    expect(await screen.findByTestId('home-start-panel')).toBeInTheDocument();
    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveClass('sr-only');
    expect(headings[0]).toHaveTextContent('首页');
  });

  it('renders exactly one visually hidden h1 for a market review report', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({ total: 1, page: 1, limit: 20, items: [marketReviewHistoryItem] });
    vi.mocked(historyApi.getDetail).mockResolvedValue(marketReviewHistoryReport as never);
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({ total: 0, items: [] });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    expect(await screen.findByText('大盘复盘摘要')).toBeInTheDocument();
    // A `#` line inside the report markdown body renders as an h2 (ReportMarkdownBody), so the
    // sr-only page title is the only h1.
    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveClass('sr-only');
    expect(headings[0]).toHaveTextContent('首页');
  });

  it('keeps the report title as the only h1 for a stock report', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({ total: 1, page: 1, limit: 20, items: [historyItem] });
    vi.mocked(historyApi.getDetail).mockResolvedValue(historyReport as never);

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('tablist', { name: '报告分页' })).toBeInTheDocument();
    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).not.toHaveClass('sr-only');
    expect(within(screen.getByTestId('report-quote-panel')).getByRole('heading', { level: 1 })).toBe(headings[0]);
  });

  it('passes the selected strategy when submitting stock analysis', async () => {
    vi.mocked(agentApi.getSkills).mockResolvedValue({
      default_skill_id: 'bull_trend',
      skills: [
        { id: 'bull_trend', name: '默认多头趋势', description: '趋势分析' },
        { id: 'growth_quality', name: '成长质量', description: '成长股分析' },
      ],
    });
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });
    vi.mocked(analysisApi.analyzeAsync).mockResolvedValue({
      taskId: 'task-strategy-1',
      status: 'pending',
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('button', { name: '分析选项' }));
    fireEvent.click(await screen.findByRole('radio', { name: /成长质量/ }));

    const input = screen.getByLabelText('股票代码');
    fireEvent.change(input, { target: { value: 'AAPL' } });
    fireEvent.click(screen.getByRole('button', { name: '分析' }));

    await waitFor(() => {
      expect(analysisApi.analyzeAsync).toHaveBeenCalledWith(expect.objectContaining({
        stockCode: 'AAPL',
        skills: ['growth_quality'],
      }));
    });
  });

  it('supports keyboard navigation in the strategy menu', async () => {
    vi.mocked(agentApi.getSkills).mockResolvedValue({
      default_skill_id: 'bull_trend',
      skills: [
        { id: 'bull_trend', name: '默认多头趋势', description: '趋势分析' },
        { id: 'growth_quality', name: '成长质量', description: '成长股分析' },
      ],
    });
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 0,
      page: 1,
      limit: 20,
      items: [],
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    const trigger = await screen.findByRole('button', { name: '分析选项' });
    await screen.findByRole('button', { name: '分析' });
    await waitFor(() => expect(agentApi.getSkills).toHaveBeenCalled());
    fireEvent.click(trigger);

    const defaultOption = await screen.findByRole('radio', { name: /默认策略/ });
    await waitFor(() => {
      expect(defaultOption).toHaveFocus();
    });

    fireEvent.keyDown(defaultOption, { key: 'ArrowDown' });
    const bullOption = screen.getByRole('radio', { name: /默认多头趋势/ });
    expect(bullOption).toHaveFocus();

    fireEvent.keyDown(bullOption, { key: 'End' });
    expect(screen.getByRole('radio', { name: /成长质量/ })).toHaveFocus();

    fireEvent.keyDown(screen.getByRole('dialog', { name: '分析选项' }), { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: '分析选项' })).not.toBeInTheDocument();
    });
    expect(trigger).toHaveFocus();
  });

  it('renders market review history reports with a dedicated markdown view', async () => {
    vi.mocked(historyApi.getList).mockResolvedValue({
      total: 1,
      page: 1,
      limit: 20,
      items: [marketReviewHistoryItem],
    });
    vi.mocked(historyApi.getDetail).mockResolvedValue(marketReviewHistoryReport);
    vi.mocked(historyApi.getMarkdown).mockResolvedValue([
      '# 大盘复盘详情',
      '',
      '## 市场情绪与赚钱效应',
      '',
      '**赚钱效应** 改善',
      '',
      '## 行业/主题轮动',
      '',
      '| 方向 | 状态 |',
      '| --- | --- |',
      '| 半导体 | 轮动增强 |',
    ].join('\n'));

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    await screen.findByText('大盘复盘摘要');
    expect(screen.queryByRole('heading', { name: '大盘复盘详情' })).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: '市场情绪与赚钱效应' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '行业/主题轮动' })).toBeInTheDocument();
    expect(screen.getByText('赚钱效应')).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '重新分析' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '追问 AI' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '重新复盘' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '历史趋势' })).toBeInTheDocument();
    expect(historyApi.getMarkdown).toHaveBeenCalledWith(marketReviewHistoryReport.meta.id);

    expect(analysisApi.analyzeAsync).not.toHaveBeenCalled();
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it('clears live market review output when switching to a history report', async () => {
    vi.mocked(historyApi.getList).mockImplementation((params: { reportType?: string } = {}) => {
      if (params.reportType === 'market_review') {
        return Promise.resolve({
          total: 1,
          page: 1,
          limit: 10,
          items: [marketReviewHistoryItem],
        });
      }
      return Promise.resolve({
        total: 1,
        page: 1,
        limit: 20,
        items: [historyItem],
      });
    });
    vi.mocked(historyApi.getStockBarList).mockResolvedValue({
      total: 1,
      items: [
        {
          id: 1,
          stockCode: '600519',
          stockName: '贵州茅台',
          sentimentScore: 82,
          operationAdvice: '买入',
          analysisCount: 1,
          lastAnalysisTime: '2026-03-18T08:00:00Z',
          reportType: 'detailed',
        },
      ],
    });
    vi.mocked(historyApi.getDetail).mockImplementation((recordId: number) => {
      if (recordId === 2) {
        return Promise.resolve(marketReviewHistoryReport);
      }
      return Promise.resolve(historyReport);
    });
    vi.mocked(historyApi.getMarkdown).mockResolvedValue([
      '# 大盘复盘详情',
      '',
      '## 市场情绪与赚钱效应',
      '',
      '**赚钱效应** 改善',
      '',
      '## 行业/主题轮动',
      '',
      '| 方向 | 状态 |',
      '| --- | --- |',
      '| 半导体 | 轮动增强 |',
    ].join('\n'));
    vi.mocked(analysisApi.triggerMarketReview).mockResolvedValue({
      status: 'accepted',
      sendNotification: true,
      message: '大盘复盘任务已提交',
      region: 'cn',
      taskId: 'task-1',
    });
    vi.mocked(analysisApi.getStatus).mockResolvedValue({
      taskId: 'task-1',
      status: 'completed',
      marketReviewReport: '市场复盘报告示例文本',
    });

    render(
      <MemoryRouter>
        <HomeWithShellSlot />
      </MemoryRouter>,
    );

    await screen.findByText('趋势维持强势');

    fireEvent.click(screen.getByRole('button', { name: '大盘复盘' }));

    await waitFor(() => {
      expect(toastMessages()).toContain('大盘复盘已完成');
      expect(screen.getByText('市场复盘报告示例文本')).toBeInTheDocument();
    });

    const marketHistoryButton = await screen.findByRole('button', { name: /MARKET/ });
    fireEvent.click(marketHistoryButton);

    await waitFor(() => {
      expect(screen.queryByText('市场复盘报告示例文本')).not.toBeInTheDocument();
    });
    expect(await screen.findByText('大盘复盘摘要')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '市场情绪与赚钱效应' })).toBeInTheDocument();
    expect(vi.mocked(historyApi.getDetail)).toHaveBeenCalledWith(2);
  });
});
