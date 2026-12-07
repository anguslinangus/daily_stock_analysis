import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { decisionSignalsApi } from '../../api/decisionSignals';
import { createApiError, createParsedApiError } from '../../api/error';
import { UiLanguageProvider } from '../../contexts/UiLanguageContext';
import type { DecisionSignalItem } from '../../types/decisionSignals';
import { UI_LANGUAGE_STORAGE_KEY } from '../../utils/uiLanguage';
import PortfolioPage from '../PortfolioPage';
import { dismissToast, useToastStore } from '../../stores/toastStore';

const {
  getAccounts,
  getSnapshot,
  getRisk,
  refreshFx,
  listImportBrokers,
  listTrades,
  listCashLedger,
  listCorporateActions,
  createTrade,
  deleteTrade,
  createCashLedger,
  deleteCashLedger,
  createCorporateAction,
  deleteCorporateAction,
  parseCsvImport,
  commitCsvImport,
  createAccount,
  deleteAccount,
  analyzePosition,
  listDecisionSignals,
  getLatestDecisionSignals,
} = vi.hoisted(() => ({
  getAccounts: vi.fn(),
  getSnapshot: vi.fn(),
  getRisk: vi.fn(),
  refreshFx: vi.fn(),
  listImportBrokers: vi.fn(),
  listTrades: vi.fn(),
  listCashLedger: vi.fn(),
  listCorporateActions: vi.fn(),
  createTrade: vi.fn(),
  deleteTrade: vi.fn(),
  createCashLedger: vi.fn(),
  deleteCashLedger: vi.fn(),
  createCorporateAction: vi.fn(),
  deleteCorporateAction: vi.fn(),
  parseCsvImport: vi.fn(),
  commitCsvImport: vi.fn(),
  createAccount: vi.fn(),
  deleteAccount: vi.fn(),
  analyzePosition: vi.fn(),
  listDecisionSignals: vi.fn(),
  getLatestDecisionSignals: vi.fn(),
}));

vi.mock('../../api/decisionSignals', () => ({
  decisionSignalsApi: {
    list: listDecisionSignals,
    getLatest: getLatestDecisionSignals,
  },
}));

vi.mock('../../api/portfolio', () => ({
  portfolioApi: {
    getAccounts,
    getSnapshot,
    getRisk,
    refreshFx,
    listImportBrokers,
    listTrades,
    listCashLedger,
    listCorporateActions,
    createTrade,
    deleteTrade,
    createCashLedger,
    deleteCashLedger,
    createCorporateAction,
    deleteCorporateAction,
    parseCsvImport,
    commitCsvImport,
    createAccount,
    deleteAccount,
    analyzePosition,
  },
}));

type AccountItem = {
  id: number;
  name: string;
  market?: 'cn' | 'hk' | 'us' | 'jp' | 'kr' | 'tw';
  baseCurrency?: string;
};

function makeAccounts(items: AccountItem[] = [{ id: 1, name: 'Main' }]) {
  return {
    accounts: items.map((item) => ({
      id: item.id,
      name: item.name,
      broker: 'Demo',
      market: item.market ?? 'us',
      baseCurrency: item.baseCurrency ?? 'CNY',
      isActive: true,
      ownerId: null,
      createdAt: '2026-03-19T00:00:00Z',
      updatedAt: '2026-03-19T00:00:00Z',
    })),
  };
}

function makeSnapshot(options: {
  accountId?: number;
  fxStale?: boolean;
  accountCount?: number;
  dataQuality?: string;
  limitations?: string[];
  positions?: Array<Record<string, unknown>>;
} = {}) {
  const accountId = options.accountId ?? 1;
  return {
    asOf: '2026-03-19',
    costMethod: 'fifo' as const,
    currency: 'CNY',
    accountCount: options.accountCount ?? 1,
    totalCash: 1000,
    totalMarketValue: 2000,
    totalEquity: 3000,
    realizedPnl: 0,
    unrealizedPnl: 0,
    feeTotal: 0,
    taxTotal: 0,
    fxStale: options.fxStale ?? true,
    dataQuality: options.dataQuality ?? 'ok',
    limitations: options.limitations ?? [],
    accounts: [
      {
        accountId,
        accountName: `Account ${accountId}`,
        ownerId: null,
        broker: 'Demo',
        market: 'us',
        baseCurrency: 'CNY',
        asOf: '2026-03-19',
        costMethod: 'fifo' as const,
        totalCash: 1000,
        totalMarketValue: 2000,
        totalEquity: 3000,
        realizedPnl: 0,
        unrealizedPnl: 0,
        feeTotal: 0,
        taxTotal: 0,
        fxStale: options.fxStale ?? true,
        positions: options.positions ?? [],
      },
    ],
  };
}

function makePosition(overrides: Record<string, unknown> = {}) {
  return {
    symbol: '600519',
    market: 'cn',
    currency: 'CNY',
    quantity: 1,
    avgCost: 1500,
    totalCost: 1500,
    lastPrice: 1600,
    marketValueBase: 1600,
    unrealizedPnlBase: 100,
    unrealizedPnlPct: 6.67,
    valuationCurrency: 'CNY',
    priceSource: 'history_close',
    priceDate: '2026-06-17',
    priceStale: false,
    priceAvailable: true,
    ...overrides,
  };
}

function makeRisk(overrides: Record<string, unknown> = {}) {
  return {
    asOf: '2026-03-19',
    accountId: null,
    costMethod: 'fifo' as const,
    currency: 'CNY',
    thresholds: {},
    concentration: {
      totalMarketValue: 0,
      topWeightPct: 0,
      alert: false,
      topPositions: [],
    },
    sectorConcentration: {
      totalMarketValue: 0,
      topWeightPct: 0,
      alert: false,
      topSectors: [],
      coverage: { classifiedCount: 2, unclassifiedCount: 0, failedCount: 0 },
      errors: [],
    },
    drawdown: {
      seriesPoints: 0,
      maxDrawdownPct: 0,
      currentDrawdownPct: 0,
      alert: false,
      fxStale: false,
    },
    stopLoss: {
      nearAlert: false,
      triggeredCount: 0,
      nearCount: 0,
      items: [],
    },
    decisionSignalRisk: {
      available: true,
      total: 0,
      actions: { sell: 0, reduce: 0, alert: 0 },
      items: [],
    },
    ...overrides,
  };
}

function makeDecisionSignal(overrides: Partial<DecisionSignalItem> = {}): DecisionSignalItem {
  return {
    id: 100,
    stockCode: '600519',
    stockName: '贵州茅台',
    market: 'cn',
    sourceType: 'analysis',
    sourceReportId: 1,
    traceId: null,
    marketPhase: 'intraday',
    triggerSource: 'portfolio',
    action: 'hold',
    actionLabel: null,
    confidence: 0.7,
    score: 80,
    horizon: '3d',
    entryLow: null,
    entryHigh: null,
    stopLoss: null,
    targetPrice: null,
    invalidation: null,
    watchConditions: '观察量能',
    reason: '趋势延续',
    riskSummary: '短线回撤风险',
    catalystSummary: null,
    evidence: undefined,
    dataQualitySummary: undefined,
    planQuality: 'partial',
    status: 'active',
    expiresAt: null,
    createdAt: '2026-06-17T08:00:00',
    updatedAt: '2026-06-17T08:00:00',
    metadata: undefined,
    ...overrides,
  };
}

function deferredPromise<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** Matches the innermost element whose whole text is `text` (figures inside it are separate spans). */
const byTextContent = (text: string) => (_: string, element: Element | null) => (
  Boolean(element)
  && element?.textContent === text
  && Array.from(element.children).every((child) => child.textContent !== text)
);

/** A group of the 风险明细 panel, found by its heading. */
const riskDetailGroup = (title: string): HTMLElement => {
  const group = screen.getByRole('heading', { level: 3, name: title }).closest('[data-risk-detail-group]');
  expect(group).not.toBeNull();
  return group as HTMLElement;
};

/** The <dd> of the row whose <dt> reads `label` in a risk detail group. */
const riskDetailValue = (group: HTMLElement, label: string): HTMLElement => {
  const term = within(group).getByText((_, el) => el?.tagName === 'DT' && el.textContent === label);
  return term.nextElementSibling as HTMLElement;
};

async function waitForInitialLoad() {
  await waitFor(() => expect(getAccounts).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(getSnapshot).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(getRisk).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(listTrades).toHaveBeenCalledTimes(1));
}

// Width-driven matchMedia stub (the holdings table switches layout at 768px and 1180px).
let viewportWidth = 1440;
const stubMatchMedia = () => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => {
      const min = /min-width:\s*(\d+)px/.exec(query);
      const max = /max-width:\s*(\d+)px/.exec(query);
      const matches = min ? viewportWidth >= Number(min[1]) : max ? viewportWidth <= Number(max[1]) : false;
      return {
        matches, media: query, onchange: null, addListener: vi.fn(), removeListener: vi.fn(),
        addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
      };
    }),
  });
};

describe('PortfolioPage FX refresh', () => {
  afterEach(() => {
    delete (window as { matchMedia?: unknown }).matchMedia;
  });

  beforeEach(() => {
    viewportWidth = 1440;
    stubMatchMedia();
    vi.clearAllMocks();
    window.localStorage.clear();

    getAccounts.mockResolvedValue(makeAccounts());
    getSnapshot.mockImplementation(async ({ accountId }: { accountId?: number } = {}) => makeSnapshot({ accountId, fxStale: true }));
    getRisk.mockResolvedValue(makeRisk());
    refreshFx.mockResolvedValue({
      asOf: '2026-03-19',
      accountCount: 1,
      refreshEnabled: true,
      disabledReason: null,
      pairCount: 1,
      updatedCount: 1,
      staleCount: 0,
      errorCount: 0,
    });
    listImportBrokers.mockResolvedValue({
      brokers: [{ broker: 'huatai', aliases: [], displayName: '华泰' }],
    });
    listTrades.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 });
    listCashLedger.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 });
    listCorporateActions.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 });
    createTrade.mockResolvedValue({ id: 1 });
    deleteTrade.mockResolvedValue({ deleted: 1 });
    createCashLedger.mockResolvedValue({ id: 1 });
    deleteCashLedger.mockResolvedValue({ deleted: 1 });
    createCorporateAction.mockResolvedValue({ id: 1 });
    deleteCorporateAction.mockResolvedValue({ deleted: 1 });
    parseCsvImport.mockResolvedValue({ broker: 'huatai', recordCount: 0, skippedCount: 0, errorCount: 0, records: [], errors: [] });
    commitCsvImport.mockResolvedValue({
      accountId: 1,
      recordCount: 0,
      insertedCount: 0,
      duplicateCount: 0,
      failedCount: 0,
      dryRun: true,
      errors: [],
    });
    createAccount.mockResolvedValue({ id: 1 });
    deleteAccount.mockResolvedValue({ deleted: 1 });
    analyzePosition.mockResolvedValue({
      taskId: 'task-portfolio-1',
      traceId: 'task-portfolio-1',
      status: 'pending',
      message: '分析任务已加入队列: HK00700',
      analysisPhase: 'auto',
    });
    getLatestDecisionSignals.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 1 });
  });

  function renderEnglishPage() {
    window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'en');
    render(
      <UiLanguageProvider>
        <PortfolioPage />
      </UiLanguageProvider>,
    );
  }

  it('names the document after the top bar page title (持股 in zh-TW)', async () => {
    window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh-TW');
    render(
      <UiLanguageProvider>
        <PortfolioPage />
      </UiLanguageProvider>,
    );

    await waitForInitialLoad();
    expect(document.title).toBe('持股 - DSA');
    window.localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
  });

  it('uses fast portfolio valuation for page snapshot and risk loads', async () => {
    render(<PortfolioPage />);

    await waitForInitialLoad();

    expect(getSnapshot).toHaveBeenCalledWith({ accountId: undefined, costMethod: 'fifo', includeRealtime: false });
    expect(getRisk).toHaveBeenCalledWith({ accountId: undefined, costMethod: 'fifo', includeRealtime: false });
  });

  it('colours unrealized PnL with market direction tokens and leaves zero uncoloured', async () => {
    getSnapshot.mockImplementation(async ({ accountId }: { accountId?: number } = {}) => makeSnapshot({
      accountId,
      positions: [
        makePosition({ symbol: '600001', unrealizedPnlBase: 100, unrealizedPnlPct: 6.67 }),
        makePosition({ symbol: '600002', unrealizedPnlBase: -80, unrealizedPnlPct: -5.33 }),
        makePosition({ symbol: '600003', unrealizedPnlBase: 0, unrealizedPnlPct: 0 }),
      ],
    }));

    render(<PortfolioPage />);
    await waitForInitialLoad();

    const cellsWith = (symbol: string, className: string) => {
      const row = screen.getAllByText(symbol).map((node) => node.closest('tr')).find(Boolean) as HTMLElement;
      return Array.from(row.querySelectorAll('td')).filter((cell) => cell.classList.contains(className));
    };
    await waitFor(() => expect(cellsWith('600001', 'text-market-up')).toHaveLength(2));
    expect(cellsWith('600002', 'text-market-down')).toHaveLength(2);
    expect(cellsWith('600003', 'text-muted-text')).toHaveLength(2);
    expect(cellsWith('600003', 'text-market-up')).toHaveLength(0);
  });

  it('signs profit and loss, colours it by direction and sets numeric cells as mono figures', async () => {
    getSnapshot.mockImplementation(async ({ accountId }: { accountId?: number } = {}) => makeSnapshot({
      accountId,
      positions: [
        makePosition({ symbol: '600001', unrealizedPnlBase: 1234.5, unrealizedPnlPct: 6.67 }),
        makePosition({ symbol: '600002', unrealizedPnlBase: -88, unrealizedPnlPct: -5.33 }),
        makePosition({ symbol: '600003', unrealizedPnlBase: 0, unrealizedPnlPct: 0 }),
      ],
    }));

    render(<PortfolioPage />);
    await waitForInitialLoad();

    const headings = document.querySelectorAll('h1');
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('持仓');
    expect(headings[0]).toHaveClass('sr-only');

    const table = await screen.findByTestId('portfolio-position-table');
    expect(table.closest('.overflow-x-auto')).toBeNull();
    expect(table.className).not.toMatch(/min-w-/);
    const pnlOf = (symbol: string) => {
      const row = within(table).getByText(symbol).closest('tr') as HTMLElement;
      return within(row).getAllByRole('cell').at(-4)?.querySelector('[data-figure]') as HTMLElement;
    };
    await waitFor(() => expect(pnlOf('600001')).toHaveTextContent('+1,234.50'));
    expect(pnlOf('600001')).toHaveClass('font-mono', 'text-market-up');
    expect(pnlOf('600002')).toHaveTextContent('\u221288.00');
    expect(pnlOf('600002')).toHaveClass('text-market-down');
    expect(pnlOf('600003')).toHaveTextContent('0.00');
    expect(pnlOf('600003').textContent).not.toMatch(/[+\u2212]/);
    expect(pnlOf('600003')).toHaveClass('text-muted-text');

    const firstRow = within(table).getByText('600001').closest('tr') as HTMLElement;
    const cells = within(firstRow).getAllByRole('cell');
    expect(cells[2]).toHaveAttribute('data-figure');
    expect(cells[2]).toHaveClass('text-right', 'font-mono', 'whitespace-nowrap');
    within(table).getAllByRole('columnheader').slice(2, 8).forEach((header) => expect(header).toHaveClass('text-right'));
    expect(within(table).getByRole('columnheader', { name: '市值（CNY）' })).toBeInTheDocument();
    expect(pnlOf('600001').textContent).toBe('+1,234.50');

    const summary = screen.getByTestId('portfolio-summary');
    expect(summary.querySelectorAll('[data-figure]')).toHaveLength(3);
    expect(summary.querySelector('[data-figure]')).toHaveClass('md:text-[30px]');
  });

  it('keeps the tablet holdings table to six columns with figures that never wrap', async () => {
    viewportWidth = 768;
    getSnapshot.mockImplementation(async ({ accountId }: { accountId?: number } = {}) => makeSnapshot({
      accountId,
      positions: [makePosition({ symbol: '600001', marketValueBase: 12345.6, unrealizedPnlBase: 1234.5, unrealizedPnlPct: 6.67 })],
    }));
    render(<PortfolioPage />);
    await waitForInitialLoad();

    const table = await screen.findByTestId('portfolio-position-table');
    expect(table).toHaveAttribute('data-layout', 'tablet');
    const headers = within(table).getAllByRole('columnheader').map((header) => header.textContent);
    expect(headers).toEqual(['代码', '数量', '现价', '市值（CNY）', '未实现盈亏（CNY）', '操作']);
    const row = within(table).getByText('600001').closest('tr') as HTMLElement;
    expect(row).toHaveTextContent('12,345.60');
    expect(row).toHaveTextContent('+6.67%');
    expect(within(row).getByRole('button', { name: '分析' })).toHaveClass('whitespace-nowrap');
    within(row).getAllByRole('cell').slice(1, 5).forEach((cell) => expect(cell).toHaveClass('whitespace-nowrap'));
  });

  it('renders holdings as two-line rows below 768px', async () => {
    const original = window.matchMedia;
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: /max-width:\s*767px/.test(query),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
    try {
      getSnapshot.mockImplementation(async ({ accountId }: { accountId?: number } = {}) => makeSnapshot({
        accountId,
        positions: [1, 2, 3, 4, 5].map((index) => makePosition({ symbol: `60000${index}` })),
      }));
      render(<PortfolioPage />);
      await waitForInitialLoad();

      const list = await screen.findByTestId('portfolio-position-list');
      expect(screen.queryByTestId('portfolio-position-table')).not.toBeInTheDocument();
      const items = within(list).getAllByRole('listitem');
      expect(items).toHaveLength(5);
      expect(items[0]).toHaveTextContent('600001');
      expect(items[0]).toHaveTextContent('CNY');
      expect(within(items[0]).getByRole('button', { name: '分析' })).toHaveClass('h-11');
    } finally {
      Object.defineProperty(window, 'matchMedia', { writable: true, configurable: true, value: original });
    }
  });

  it('renders stale FX status with a manual refresh button', async () => {
    render(<PortfolioPage />);

    await waitForInitialLoad();

    expect(await screen.findByText('过期')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '刷新汇率' })).toBeInTheDocument();
  });

  it('renders portfolio risk flags and exposure dashboard from snapshot and risk data', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({
      fxStale: false,
      positions: [
        makePosition({
          symbol: '600519',
          market: 'cn',
          currency: 'CNY',
          valuationCurrency: 'CNY',
          marketValueBase: 6000,
        }),
        makePosition({
          symbol: 'HK00700',
          market: 'hk',
          currency: 'HKD',
          valuationCurrency: 'CNY',
          marketValueBase: 4000,
          priceStale: true,
        }),
      ],
    }));
    getRisk.mockResolvedValueOnce(makeRisk({
      concentration: {
        totalMarketValue: 10000,
        topWeightPct: 60,
        alert: true,
        topPositions: [{ symbol: '600519', marketValueBase: 6000, weightPct: 60, isAlert: true }],
      },
      sectorConcentration: {
        totalMarketValue: 10000,
        topWeightPct: 70,
        alert: true,
        topSectors: [{ sector: '白酒', marketValueBase: 7000, weightPct: 70, symbolCount: 2, isAlert: true }],
        coverage: { classifiedCount: 2, unclassifiedCount: 0, failedCount: 0 },
        errors: [],
      },
      drawdown: {
        seriesPoints: 10,
        maxDrawdownPct: 18.5,
        currentDrawdownPct: 12.5,
        alert: true,
        fxStale: false,
      },
      stopLoss: {
        nearAlert: true,
        triggeredCount: 1,
        nearCount: 2,
        items: [],
      },
      decisionSignalRisk: {
        available: true,
        total: 1,
        actions: { sell: 0, reduce: 1, alert: 0 },
        items: [],
      },
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();

    const dashboard = screen.getByText('风险与暴露看板').closest('section');
    expect(dashboard).not.toBeNull();
    const dashboardScope = within(dashboard as HTMLElement);

    expect(dashboardScope.getByText('风险旗标')).toBeInTheDocument();
    expect((dashboard as HTMLElement).querySelectorAll('[data-risk-flag-status]').length).toBeGreaterThanOrEqual(5);
    expect(dashboardScope.getByText('个股集中')).toBeInTheDocument();
    expect(dashboardScope.getByText('Top1: 600519')).toBeInTheDocument();
    expect(dashboardScope.getByText('行业集中')).toBeInTheDocument();
    expect(dashboardScope.getByText('Top1: 白酒')).toBeInTheDocument();
    // The API reports drawdown as a non-negative loss; the flag shows it in the loss direction.
    expect(dashboardScope.getByText('最大回撤: \u221218.50%')).toBeInTheDocument();
    expect(dashboardScope.getByText('触发: 1 · 接近: 2')).toBeInTheDocument();
    expect(dashboardScope.getByText('缺价: 0 · 过期价: 1')).toBeInTheDocument();
    expect(dashboardScope.getAllByText('市场暴露').length).toBeGreaterThan(0);
    expect(dashboardScope.getAllByText('币种暴露').length).toBeGreaterThan(0);
    expect(dashboardScope.getByText('CN')).toBeInTheDocument();
    expect(dashboardScope.getByText('HK')).toBeInTheDocument();
    expect(dashboardScope.getByText('CNY')).toBeInTheDocument();
    expect(dashboardScope.getByText('HKD')).toBeInTheDocument();
  });

  it('converts single-account foreign-currency exposure values into the snapshot currency', async () => {
    getSnapshot.mockResolvedValueOnce({
      asOf: '2026-03-19',
      costMethod: 'fifo' as const,
      currency: 'CNY',
      accountCount: 1,
      totalCash: 0,
      totalMarketValue: 700,
      totalEquity: 700,
      realizedPnl: 0,
      unrealizedPnl: 0,
      feeTotal: 0,
      taxTotal: 0,
      fxStale: false,
      dataQuality: 'ok',
      limitations: [],
      accounts: [
        {
          accountId: 1,
          accountName: 'USD Account',
          ownerId: null,
          broker: 'Demo',
          market: 'us',
          baseCurrency: 'USD',
          asOf: '2026-03-19',
          costMethod: 'fifo' as const,
          totalCash: 0,
          totalMarketValue: 100,
          totalEquity: 100,
          realizedPnl: 0,
          unrealizedPnl: 0,
          feeTotal: 0,
          taxTotal: 0,
          fxStale: false,
          dataQuality: 'ok',
          limitations: [],
          positions: [
            makePosition({
              symbol: 'AAPL',
              market: 'us',
              currency: 'USD',
              valuationCurrency: 'USD',
              marketValueBase: 100,
            }),
          ],
        },
      ],
    });

    render(<PortfolioPage />);

    await waitForInitialLoad();

    const dashboard = screen.getByText('风险与暴露看板').closest('section');
    expect(dashboard).not.toBeNull();
    const dashboardScope = within(dashboard as HTMLElement);
    expect(dashboardScope.getByText('US')).toBeInTheDocument();
    expect(dashboardScope.getAllByText('CNY 700.00').length).toBeGreaterThan(0);
    expect(dashboardScope.queryByText('CNY 100.00')).not.toBeInTheDocument();
    expect(dashboardScope.getAllByText('100.00%').length).toBeGreaterThan(0);
  });

  it('converts mixed CNY and USD accounts using per-account aggregate market values', async () => {
    getSnapshot.mockResolvedValueOnce({
      asOf: '2026-03-19',
      costMethod: 'fifo' as const,
      currency: 'CNY',
      accountCount: 2,
      totalCash: 0,
      totalMarketValue: 770,
      totalEquity: 770,
      realizedPnl: 0,
      unrealizedPnl: 0,
      feeTotal: 0,
      taxTotal: 0,
      fxStale: false,
      dataQuality: 'ok',
      limitations: [],
      accounts: [
        {
          accountId: 1,
          accountName: 'CNY Account',
          ownerId: null,
          broker: 'Demo',
          market: 'cn',
          baseCurrency: 'CNY',
          asOf: '2026-03-19',
          costMethod: 'fifo' as const,
          totalCash: 0,
          totalMarketValue: 70,
          totalEquity: 70,
          realizedPnl: 0,
          unrealizedPnl: 0,
          feeTotal: 0,
          taxTotal: 0,
          fxStale: false,
          dataQuality: 'ok',
          limitations: [],
          positions: [
            makePosition({
              symbol: '600519',
              market: 'cn',
              currency: 'CNY',
              valuationCurrency: 'CNY',
              marketValueBase: 70,
            }),
          ],
        },
        {
          accountId: 2,
          accountName: 'USD Account',
          ownerId: null,
          broker: 'Demo',
          market: 'us',
          baseCurrency: 'USD',
          asOf: '2026-03-19',
          costMethod: 'fifo' as const,
          totalCash: 0,
          totalMarketValue: 100,
          totalMarketValueAggregate: 700,
          totalEquity: 100,
          realizedPnl: 0,
          unrealizedPnl: 0,
          feeTotal: 0,
          taxTotal: 0,
          fxStale: false,
          dataQuality: 'ok',
          limitations: [],
          positions: [
            makePosition({
              symbol: 'AAPL',
              market: 'us',
              currency: 'USD',
              valuationCurrency: 'USD',
              marketValueBase: 100,
            }),
          ],
        },
      ],
    });

    render(<PortfolioPage />);

    await waitForInitialLoad();

    const dashboard = screen.getByText('风险与暴露看板').closest('section');
    expect(dashboard).not.toBeNull();
    const dashboardScope = within(dashboard as HTMLElement);
    for (const label of ['市场暴露', '币种暴露']) {
      const exposure = dashboardScope.getByText(label).closest('[data-risk-flag], [data-exposure-list]');
      const scope = within(exposure as HTMLElement);
      expect(scope.getByText('CNY 70.00')).toBeInTheDocument();
      expect(scope.getByText('CNY 700.00')).toBeInTheDocument();
      expect(scope.getByText('9.09%')).toBeInTheDocument();
      expect(scope.getByText('90.91%')).toBeInTheDocument();
      expect(scope.queryByText('CNY 100.00')).not.toBeInTheDocument();
    }
    expect(dashboardScope.queryByText('暴露不可用')).not.toBeInTheDocument();
  });

  it.each(['fresh', 'stale', 'missing', 'zero-value-account'] as const)('handles three account valuation currencies with %s conversion evidence', async (evidence) => {
    const snapshot = makeSnapshot({ fxStale: false });
    const specs = [
      { currency: 'CNY', market: 'cn', symbol: '600519', raw: 70, converted: 70 },
      { currency: 'USD', market: 'us', symbol: 'AAPL', raw: 100, converted: 700 },
      { currency: 'HKD', market: 'hk', symbol: 'HK00700', raw: 200, converted: 180 },
    ];
    const accounts = specs.map((item, index) => ({
      ...snapshot.accounts[0],
      accountId: index + 1,
      baseCurrency: item.currency,
      totalMarketValue: item.raw,
      totalMarketValueAggregate: evidence === 'missing' && index === 1 ? undefined : item.converted,
      fxStale: evidence === 'stale' && index === 1,
      positions: [makePosition({
        symbol: item.symbol, market: item.market, currency: item.currency,
        valuationCurrency: item.currency, marketValueBase: item.raw,
      })],
    }));
    if (evidence === 'zero-value-account') {
      accounts.push({
        ...accounts[2], accountId: 4, totalMarketValue: 0, totalMarketValueAggregate: 0,
        positions: [makePosition({
          symbol: 'HK09988', market: 'hk', currency: 'HKD', valuationCurrency: 'HKD', marketValueBase: 0,
        })],
      });
    }
    getSnapshot.mockResolvedValueOnce({ ...snapshot, accounts, accountCount: accounts.length, totalMarketValue: 950 });

    render(<PortfolioPage />);
    await waitForInitialLoad();
    const dashboard = within(screen.getByText('风险与暴露看板').closest('section') as HTMLElement);
    if (evidence === 'stale' || evidence === 'missing') {
      expect(dashboard.getAllByText('暴露不可用')).toHaveLength(2);
      expect(dashboard.queryByText('73.68%')).not.toBeInTheDocument();
      return;
    }
    for (const label of ['市场暴露', '币种暴露']) {
      const exposure = within(dashboard.getByText(label).closest('[data-risk-flag], [data-exposure-list]') as HTMLElement);
      for (const value of ['CNY 700.00', 'CNY 180.00', 'CNY 70.00', '73.68%', '18.95%', '7.37%']) {
        expect(exposure.getByText(value)).toBeInTheDocument();
      }
      if (evidence === 'zero-value-account') {
        expect(exposure.getByText(byTextContent('持仓 2'))).toBeInTheDocument();
      }
    }
  });

  it.each([NaN, Infinity, -1, undefined])('does not hide invalid position valuation %s in otherwise complete exposure', async (marketValueBase) => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({
      fxStale: false,
      positions: [makePosition(), makePosition({ symbol: 'AAPL', market: 'us', marketValueBase })],
    }));

    render(<PortfolioPage />);
    await waitForInitialLoad();
    const dashboard = within(screen.getByText('风险与暴露看板').closest('section') as HTMLElement);
    expect(dashboard.getAllByText('暴露不可用')).toHaveLength(2);
  });

  it('distinguishes an empty portfolio from unavailable exposure', async () => {
    const snapshot = makeSnapshot({ fxStale: false });
    getSnapshot.mockResolvedValueOnce({
      ...snapshot, totalMarketValue: 0, totalEquity: 1000,
      accounts: [{ ...snapshot.accounts[0], totalMarketValue: 0, totalEquity: 1000 }],
    });

    render(<PortfolioPage />);
    await waitForInitialLoad();
    const dashboard = within(screen.getByText('风险与暴露看板').closest('section') as HTMLElement);
    expect(dashboard.getAllByText('暂无暴露数据')).toHaveLength(2);
    expect(dashboard.getByText(byTextContent('总市值: CNY 0.00'))).toBeInTheDocument();
    expect(dashboard.getByText(byTextContent('持仓: 0'))).toBeInTheDocument();
    expect(screen.getByText((_, el) => el?.tagName === 'SPAN' && el.textContent === '共 0 项' && el.children.length > 0)).toBeInTheDocument();
    expect(screen.getByText('当前无持仓数据')).toBeInTheDocument();
    expect(screen.getByText('最新')).toBeInTheDocument();
    expect(dashboard.queryByText('暴露不可用')).not.toBeInTheDocument();
  });

  it('labels unavailable exposure in English when FX evidence is stale', async () => {
    renderEnglishPage();
    await waitForInitialLoad();
    const dashboard = within(screen.getByText('Risk and exposure dashboard').closest('section') as HTMLElement);
    expect(dashboard.getAllByText('Exposure unavailable')).toHaveLength(2);
    expect(dashboard.queryByText('No exposure data')).not.toBeInTheDocument();
  });

  it('hides exposure breakdowns when positions mix valuation currencies under one aggregate snapshot', async () => {
    getSnapshot.mockResolvedValueOnce({
      asOf: '2026-03-19',
      costMethod: 'fifo' as const,
      currency: 'CNY',
      accountCount: 1,
      totalCash: 0,
      totalMarketValue: 1040,
      totalEquity: 1040,
      realizedPnl: 0,
      unrealizedPnl: 0,
      feeTotal: 0,
      taxTotal: 0,
      fxStale: false,
      dataQuality: 'ok',
      limitations: [],
      accounts: [
        {
          accountId: 1,
          accountName: 'Mixed FX Account',
          ownerId: null,
          broker: 'Demo',
          market: 'us',
          baseCurrency: 'USD',
          asOf: '2026-03-19',
          costMethod: 'fifo' as const,
          totalCash: 0,
          totalMarketValue: 300,
          totalEquity: 300,
          realizedPnl: 0,
          unrealizedPnl: 0,
          feeTotal: 0,
          taxTotal: 0,
          fxStale: false,
          dataQuality: 'ok',
          limitations: [],
          positions: [
            makePosition({
              symbol: 'AAPL',
              market: 'us',
              currency: 'USD',
              valuationCurrency: 'USD',
              marketValueBase: 100,
            }),
            makePosition({
              symbol: 'HK00700',
              market: 'hk',
              currency: 'HKD',
              valuationCurrency: 'HKD',
              marketValueBase: 200,
            }),
          ],
        },
      ],
    });

    render(<PortfolioPage />);

    await waitForInitialLoad();

    const dashboard = screen.getByText('风险与暴露看板').closest('section');
    expect(dashboard).not.toBeNull();
    const dashboardScope = within(dashboard as HTMLElement);
    expect(dashboardScope.getAllByText('暴露不可用')).toHaveLength(2);
  });

  it('renders every market exposure group instead of silently dropping the remainder', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({
      fxStale: false,
      positions: [
        makePosition({ symbol: '600519', market: 'cn', marketValueBase: 100 }),
        makePosition({ symbol: 'HK00700', market: 'hk', marketValueBase: 100 }),
        makePosition({ symbol: 'AAPL', market: 'us', marketValueBase: 100 }),
        makePosition({ symbol: '7203.T', market: 'jp', marketValueBase: 100 }),
        makePosition({ symbol: '005930.KS', market: 'kr', marketValueBase: 100 }),
        makePosition({ symbol: '2330.TW', market: 'tw', marketValueBase: 100 }),
      ],
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();
    const marketExposure = screen.getByText('市场暴露').closest('[data-risk-flag], [data-exposure-list]');
    expect(marketExposure).not.toBeNull();
    const exposureScope = within(marketExposure as HTMLElement);
    for (const market of ['CN', 'HK', 'US', 'JP', 'KR', 'TW']) {
      expect(exposureScope.getByText(market)).toBeInTheDocument();
    }
  });

  it('hides exposure amounts and weights when aggregate FX uses stale fallback values', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({
      fxStale: true,
      positions: [
        makePosition({
          symbol: 'AAPL',
          market: 'us',
          currency: 'USD',
          valuationCurrency: 'USD',
          marketValueBase: 100,
        }),
      ],
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();
    const dashboard = screen.getByText('风险与暴露看板').closest('section');
    expect(dashboard).not.toBeNull();
    const dashboardScope = within(dashboard as HTMLElement);
    expect(dashboardScope.getAllByText('暴露不可用')).toHaveLength(2);
    expect(dashboardScope.queryByText('CNY 100.00')).not.toBeInTheDocument();
    expect(dashboardScope.queryByText('100.00%')).not.toBeInTheDocument();
  });

  it('marks server-derived risk flags unavailable when risk loading fails', async () => {
    getRisk.mockRejectedValueOnce(
      createApiError(
        createParsedApiError({
          title: '风险失败',
          message: '风险接口暂不可用',
        }),
      ),
    );

    render(<PortfolioPage />);

    await waitForInitialLoad();

    expect(await screen.findByText('风险模块降级')).toBeInTheDocument();
    const dashboard = screen.getByText('风险与暴露看板').closest('section');
    expect(dashboard).not.toBeNull();
    const dashboardScope = within(dashboard as HTMLElement);
    expect(dashboardScope.getAllByText('不可用').length).toBeGreaterThanOrEqual(5);

    const concentrationCard = screen.getByText('行业数据暂不可用，当前展示个股集中度').closest('[data-surface="card"]');
    expect(concentrationCard).not.toBeNull();
    const concentrationScope = within(concentrationCard as HTMLElement);
    expect(concentrationScope.getByText('板块集中度告警: 不可用')).toBeInTheDocument();
    expect(concentrationScope.getByText(byTextContent('Top1 权重: —'))).toBeInTheDocument();

    const drawdownGroup = riskDetailGroup('回撤监控');
    expect(riskDetailValue(drawdownGroup, '最大回撤')).toHaveTextContent(/^—$/);
    expect(riskDetailValue(drawdownGroup, '当前回撤')).toHaveTextContent(/^—$/);
    expect(riskDetailValue(drawdownGroup, '告警')).toHaveTextContent(/^不可用$/);

    const stopLossGroup = riskDetailGroup('止损接近预警');
    expect(riskDetailValue(stopLossGroup, '触发数')).toHaveTextContent(/^—$/);
    expect(riskDetailValue(stopLossGroup, '接近数')).toHaveTextContent(/^—$/);
    expect(riskDetailValue(stopLossGroup, '告警')).toHaveTextContent(/^不可用$/);

    expect(within(riskDetailGroup('AI 风险信号')).getByText('信号风险暂不可用')).toHaveClass('text-warning');
  });

  it('treats empty server risk blocks as unavailable instead of normal', async () => {
    getRisk.mockResolvedValueOnce({
      ...makeRisk(),
      concentration: {},
      sectorConcentration: {},
      drawdown: {},
      stopLoss: {},
      decisionSignalRisk: {} as never,
    });

    render(<PortfolioPage />);

    await waitForInitialLoad();

    const dashboard = screen.getByText('风险与暴露看板').closest('section');
    expect(dashboard).not.toBeNull();
    const dashboardScope = within(dashboard as HTMLElement);
    expect(dashboardScope.getAllByText('不可用').length).toBeGreaterThanOrEqual(5);
    expect(dashboardScope.getAllByText('—').length).toBeGreaterThanOrEqual(5);
  });

  it('treats zero-point drawdown as unavailable even when numeric fields are zero', async () => {
    getRisk.mockResolvedValueOnce(makeRisk({
      drawdown: {
        seriesPoints: 0,
        maxDrawdownPct: 0,
        currentDrawdownPct: 0,
        alert: false,
        fxStale: false,
      },
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();
    const drawdownFlag = screen.getByText('回撤').closest('[data-risk-flag], [data-exposure-list]');
    expect(drawdownFlag).not.toBeNull();
    expect(within(drawdownFlag as HTMLElement).getByText('—')).toBeInTheDocument();
    expect(within(drawdownFlag as HTMLElement).getAllByText('不可用')).toHaveLength(1);
  });

  it('treats one-point drawdown as unavailable because no decline can be measured', async () => {
    getRisk.mockResolvedValueOnce(makeRisk({
      drawdown: {
        seriesPoints: 1,
        maxDrawdownPct: 0,
        currentDrawdownPct: 0,
        alert: false,
        fxStale: false,
      },
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();
    const drawdownFlag = screen.getByText('回撤').closest('[data-risk-flag], [data-exposure-list]');
    expect(drawdownFlag).not.toBeNull();
    expect(within(drawdownFlag as HTMLElement).getByText('—')).toBeInTheDocument();
    expect(within(drawdownFlag as HTMLElement).getAllByText('不可用')).toHaveLength(1);
  });

  it('treats stale-FX drawdown as unavailable instead of normal', async () => {
    getRisk.mockResolvedValueOnce(makeRisk({
      drawdown: {
        seriesPoints: 10,
        maxDrawdownPct: 0,
        currentDrawdownPct: 0,
        alert: false,
        fxStale: true,
      },
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();
    const drawdownFlag = screen.getByText('回撤').closest('[data-risk-flag], [data-exposure-list]');
    expect(drawdownFlag).not.toBeNull();
    expect(within(drawdownFlag as HTMLElement).getByText('—')).toBeInTheDocument();
    expect(within(drawdownFlag as HTMLElement).getAllByText('不可用')).toHaveLength(1);
  });

  it('treats stale-FX concentration summaries as unavailable instead of authoritative', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ fxStale: true }));
    getRisk.mockResolvedValueOnce(makeRisk({
      concentration: {
        totalMarketValue: 10000,
        topWeightPct: 60,
        alert: true,
        topPositions: [{ symbol: '600519', marketValueBase: 6000, weightPct: 60, isAlert: true }],
      },
      sectorConcentration: {
        totalMarketValue: 10000,
        topWeightPct: 70,
        alert: true,
        topSectors: [{ sector: '白酒', marketValueBase: 7000, weightPct: 70, symbolCount: 2, isAlert: true }],
        coverage: { classifiedCount: 2, unclassifiedCount: 0, failedCount: 0 },
        errors: [],
      },
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();
    for (const label of ['个股集中', '行业集中']) {
      const flag = screen.getByText(label).closest('[data-risk-flag], [data-exposure-list]');
      expect(flag).not.toBeNull();
      expect(within(flag as HTMLElement).getByText('—')).toBeInTheDocument();
      expect(within(flag as HTMLElement).getAllByText('不可用')).toHaveLength(1);
    }
    expect(screen.queryByText('Top1: 白酒')).not.toBeInTheDocument();
    expect(screen.queryByText('60.00%')).not.toBeInTheDocument();
  });

  it.each<{
    priceAvailable?: boolean;
    priceSource: string;
    lastPrice: number;
    separateAccount?: boolean;
  }>([
    { priceAvailable: false, priceSource: 'missing', lastPrice: 0 },
    { priceAvailable: undefined, priceSource: 'missing', lastPrice: 0 },
    { priceAvailable: undefined, priceSource: 'history_close', lastPrice: 1600 },
    { priceAvailable: false, priceSource: 'history_close', lastPrice: 1600 },
    { priceAvailable: true, priceSource: 'missing', lastPrice: 1600 },
    { priceAvailable: true, priceSource: 'history_close', lastPrice: 0 },
    { priceAvailable: true, priceSource: 'history_close', lastPrice: -1 },
    { priceAvailable: true, priceSource: 'history_close', lastPrice: NaN },
    { priceAvailable: true, priceSource: 'history_close', lastPrice: Infinity },
    { priceAvailable: false, priceSource: 'missing', lastPrice: 0, separateAccount: true },
  ])('hides concentration and exposure conclusions for an unusable quote: %j', async ({ separateAccount = false, ...quote }) => {
    const snapshot = makeSnapshot({
      fxStale: false,
      positions: [
        makePosition({
          symbol: '600519',
          market: 'cn',
          currency: 'CNY',
          valuationCurrency: 'CNY',
          marketValueBase: 6000,
          priceAvailable: true,
        }),
        makePosition({
          symbol: 'AAPL',
          market: 'us',
          currency: 'USD',
          valuationCurrency: 'CNY',
          marketValueBase: 0,
          priceDate: null,
          priceStale: true,
          ...quote,
        }),
      ],
    });
    snapshot.totalMarketValue = 6000;
    snapshot.accounts[0].totalMarketValue = 6000;
    if (separateAccount) {
      const unpricedPosition = snapshot.accounts[0].positions.pop()!;
      snapshot.accounts.push({
        ...snapshot.accounts[0],
        accountId: 2,
        accountName: 'Account 2',
        totalMarketValue: 0,
        positions: [unpricedPosition],
      });
      snapshot.accountCount = 2;
    }
    getSnapshot.mockResolvedValueOnce(snapshot);
    getRisk.mockResolvedValueOnce(makeRisk({
      concentration: {
        totalMarketValue: 6000,
        topWeightPct: 100,
        alert: true,
        topPositions: [{ symbol: '600519', marketValueBase: 6000, weightPct: 100, isAlert: true }],
      },
      sectorConcentration: {
        totalMarketValue: 6000,
        topWeightPct: 100,
        alert: true,
        topSectors: [{ sector: '白酒', marketValueBase: 6000, weightPct: 100, symbolCount: 1, isAlert: true }],
        coverage: { classifiedCount: 2, unclassifiedCount: 0, failedCount: 0 },
        errors: [],
      },
      stopLoss: {
        nearAlert: true,
        triggeredCount: 1,
        nearCount: 1,
        items: [],
      },
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();
    for (const label of ['个股集中', '行业集中']) {
      const flag = screen.getByText(label).closest('[data-risk-flag], [data-exposure-list]');
      expect(flag).not.toBeNull();
      expect(within(flag as HTMLElement).getByText('—')).toBeInTheDocument();
      expect(within(flag as HTMLElement).getAllByText('不可用')).toHaveLength(1);
    }
    expect(screen.getAllByText('暴露不可用')).toHaveLength(2);
    expect(screen.queryByText('US')).not.toBeInTheDocument();
    expect(screen.queryByText('100.00%')).not.toBeInTheDocument();
    const concentrationCard = screen.getByText('行业数据暂不可用，当前展示个股集中度').closest('[data-surface="card"]');
    expect(concentrationCard).not.toBeNull();
    const concentrationScope = within(concentrationCard as HTMLElement);
    expect(concentrationScope.getByText('暂无集中度数据')).toBeInTheDocument();
    expect(concentrationScope.getByText('板块集中度告警: 不可用')).toBeInTheDocument();
    expect(concentrationScope.getByText(byTextContent('Top1 权重: —'))).toBeInTheDocument();
    const priceFlag = screen.getByText('价格质量').closest('[data-risk-flag], [data-exposure-list]');
    expect(priceFlag).not.toBeNull();
    expect(within(priceFlag as HTMLElement).getByText('缺价: 1 · 过期价: 0')).toBeInTheDocument();
    expect(within(priceFlag as HTMLElement).getByText('警示')).toBeInTheDocument();
    const stopLossFlag = screen.getByText('止损', { exact: true }).closest('[data-risk-flag], [data-exposure-list]');
    expect(stopLossFlag).not.toBeNull();
    expect(within(stopLossFlag as HTMLElement).getAllByText('不可用')).toHaveLength(1);
    const stopLossGroup = riskDetailGroup('止损接近预警');
    expect(riskDetailValue(stopLossGroup, '触发数')).toHaveTextContent(/^—$/);
    expect(riskDetailValue(stopLossGroup, '接近数')).toHaveTextContent(/^—$/);
    expect(riskDetailValue(stopLossGroup, '告警')).toHaveTextContent(/^不可用$/);
  });

  it.each([false, true])('keeps genuine 100%% concentration available with a usable quote (stale: %s)', async (priceStale) => {
    const snapshot = makeSnapshot({
      fxStale: false,
      positions: [makePosition({ priceStale })],
    });
    snapshot.totalMarketValue = 1600;
    snapshot.accounts[0].totalMarketValue = 1600;
    getSnapshot.mockResolvedValueOnce(snapshot);
    getRisk.mockResolvedValueOnce(makeRisk({
      concentration: {
        totalMarketValue: 1600,
        topWeightPct: 100,
        alert: true,
        topPositions: [{ symbol: '600519', marketValueBase: 1600, weightPct: 100, isAlert: true }],
      },
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();
    const flag = screen.getByText('个股集中').closest('[data-risk-flag], [data-exposure-list]');
    expect(flag).not.toBeNull();
    const flagScope = within(flag as HTMLElement);
    expect(flagScope.getByText('100.00%')).toBeInTheDocument();
    expect(flagScope.getByText('Top1: 600519')).toBeInTheDocument();
    expect(flagScope.getByText('警示')).toBeInTheDocument();
    expect(screen.getByText(byTextContent('Top1 权重: 100.00%'))).toBeInTheDocument();
    expect(screen.queryByText('暂无集中度数据')).not.toBeInTheDocument();
  });

  it('uses nested account FX quality when the aggregate flag is incorrectly fresh', async () => {
    const snapshot = makeSnapshot({
      fxStale: false,
      positions: [makePosition({ marketValueBase: 6000 })],
    });
    snapshot.accounts[0].fxStale = true;
    getSnapshot.mockResolvedValueOnce(snapshot);
    getRisk.mockResolvedValueOnce(makeRisk({
      concentration: {
        totalMarketValue: 6000,
        topWeightPct: 100,
        alert: true,
        topPositions: [{ symbol: '600519', marketValueBase: 6000, weightPct: 100, isAlert: true }],
      },
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();
    const concentrationFlag = screen.getByText('个股集中').closest('[data-risk-flag], [data-exposure-list]');
    expect(concentrationFlag).not.toBeNull();
    expect(within(concentrationFlag as HTMLElement).getByText('—')).toBeInTheDocument();
    expect(within(concentrationFlag as HTMLElement).getAllByText('不可用')).toHaveLength(1);
    expect(screen.getAllByText('暴露不可用')).toHaveLength(2);
  });

  it('marks price quality unavailable when the portfolio snapshot fails', async () => {
    getSnapshot.mockRejectedValueOnce(new Error('snapshot unavailable'));

    render(<PortfolioPage />);

    await screen.findByText('snapshot unavailable');
    const priceFlag = (await screen.findByText('价格质量')).closest('[data-risk-flag], [data-exposure-list]');
    expect(priceFlag).not.toBeNull();
    expect(within(priceFlag as HTMLElement).getByText('—')).toBeInTheDocument();
    expect(within(priceFlag as HTMLElement).getAllByText('不可用')).toHaveLength(1);
    const dashboard = screen.getByText('风险与暴露看板').closest('section');
    expect(within(dashboard as HTMLElement).getByText(byTextContent('总市值: —'))).toBeInTheDocument();
    expect(within(dashboard as HTMLElement).queryByText(/总市值: CNY 0/)).not.toBeInTheDocument();
    expect(within(dashboard as HTMLElement).getByText(byTextContent('持仓: —'))).toBeInTheDocument();
    expect(screen.getByText((_, el) => el?.tagName === 'SPAN' && el.textContent === '共 — 项' && el.children.length > 0)).toBeInTheDocument();
    const scopeGroup = riskDetailGroup('口径');
    expect(riskDetailValue(scopeGroup, '账户数')).toHaveTextContent(/^—$/);
    expect(riskDetailValue(scopeGroup, '计价币种')).toHaveTextContent(/^—$/);
    expect(screen.getByText('持仓快照不可用')).toBeInTheDocument();
    expect(screen.queryByText('当前无持仓数据')).not.toBeInTheDocument();
    expect(screen.queryByText('最新')).not.toBeInTheDocument();
    expect(screen.getByText('暂无集中度数据')).toBeInTheDocument();
  });

  it('treats partial server risk blocks as unavailable instead of normal', async () => {
    getRisk.mockResolvedValueOnce({
      ...makeRisk(),
      concentration: {
        totalMarketValue: 10000,
        topWeightPct: 60,
        topPositions: [{ symbol: '600519', marketValueBase: 6000, weightPct: 60, isAlert: true }],
      } as never,
      sectorConcentration: {
        totalMarketValue: 10000,
        topWeightPct: 70,
        topSectors: [{ sector: '白酒', marketValueBase: 7000, weightPct: 70, symbolCount: 2, isAlert: true }],
        coverage: { classifiedCount: 2, unclassifiedCount: 0, failedCount: 0 },
        errors: [],
      } as never,
      drawdown: {
        seriesPoints: 10,
        maxDrawdownPct: 18.5,
        currentDrawdownPct: 12.5,
        fxStale: false,
      } as never,
      stopLoss: {
        triggeredCount: 1,
        nearCount: 2,
        items: [],
      } as never,
      decisionSignalRisk: {
        total: 1,
        actions: { sell: 0, reduce: 1, alert: 0 },
        items: [],
      } as never,
    });

    render(<PortfolioPage />);

    await waitForInitialLoad();

    for (const label of ['个股集中', '行业集中', '回撤', '止损', 'AI 信号']) {
      const card = screen.getByText(label).closest('[data-risk-flag], [data-exposure-list]');
      expect(card).not.toBeNull();
      const cardScope = within(card as HTMLElement);
      expect(cardScope.getAllByText('不可用').length).toBeGreaterThanOrEqual(1);
      expect(cardScope.getByText('—')).toBeInTheDocument();
    }

    const concentrationCard = screen.getByText('行业数据暂不可用，当前展示个股集中度').closest('[data-surface="card"]');
    expect(concentrationCard).not.toBeNull();
    const concentrationScope = within(concentrationCard as HTMLElement);
    expect(concentrationScope.getByText('板块集中度告警: 不可用')).toBeInTheDocument();
    expect(concentrationScope.getByText(byTextContent('Top1 权重: —'))).toBeInTheDocument();
    expect(concentrationScope.queryByText('600519')).not.toBeInTheDocument();

    const drawdownGroup = riskDetailGroup('回撤监控');
    expect(riskDetailValue(drawdownGroup, '最大回撤')).toHaveTextContent(/^—$/);
    expect(riskDetailValue(drawdownGroup, '当前回撤')).toHaveTextContent(/^—$/);
    expect(riskDetailValue(drawdownGroup, '告警')).toHaveTextContent(/^不可用$/);

    const stopLossGroup = riskDetailGroup('止损接近预警');
    expect(riskDetailValue(stopLossGroup, '触发数')).toHaveTextContent(/^—$/);
    expect(riskDetailValue(stopLossGroup, '接近数')).toHaveTextContent(/^—$/);
    expect(riskDetailValue(stopLossGroup, '告警')).toHaveTextContent(/^不可用$/);

    expect(within(riskDetailGroup('AI 风险信号')).getByText('信号风险暂不可用')).toHaveClass('text-warning');
  });

  it('draws sector concentration as ranked bars with 其他 and only the largest bar in the selection hue', async () => {
    const weights = [20, 20, 15, 15, 10, 10, 6, 4];
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ fxStale: false }));
    getRisk.mockResolvedValueOnce(makeRisk({
      sectorConcentration: {
        totalMarketValue: 10000,
        topWeightPct: 20,
        alert: false,
        topSectors: weights.map((weightPct, index) => ({
          sector: `行业${String.fromCharCode(65 + index)}`,
          marketValueBase: weightPct * 100,
          weightPct,
          symbolCount: 1,
          isAlert: false,
        })),
        coverage: { classifiedCount: 8, unclassifiedCount: 0, failedCount: 0 },
        errors: [],
      },
    }));

    const { container } = render(<PortfolioPage />);
    await waitForInitialLoad();

    const panel = await screen.findByTestId('portfolio-concentration');
    await waitFor(() => expect(panel.querySelectorAll('[data-allocation-row]')).toHaveLength(7));
    const rows = panel.querySelectorAll('[data-allocation-row]');
    expect(rows[6]).toHaveTextContent('其他');
    expect(rows[6]).toHaveTextContent('10.0%');
    expect(rows[0].querySelector('[data-bar]')).toHaveClass('bg-primary');
    expect(panel.querySelectorAll('.bg-primary')).toHaveLength(1);
    expect(container.querySelector('.recharts-pie')).toBeNull();
    container.querySelectorAll('[data-exposure-list]').forEach((list) => {
      expect(list.querySelector('.bg-primary')).toBeNull();
      list.querySelectorAll('[data-bar]').forEach((bar) => expect(bar).toHaveClass('bg-muted-text'));
    });
  });

  it('treats an all-UNCLASSIFIED sector result as unavailable and falls back to positions', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ fxStale: false }));
    getRisk.mockResolvedValueOnce(makeRisk({
      concentration: {
        totalMarketValue: 10000,
        topWeightPct: 60,
        alert: true,
        topPositions: [{ symbol: 'AAPL', marketValueBase: 6000, weightPct: 60, isAlert: true }],
      },
      sectorConcentration: {
        totalMarketValue: 10000,
        topWeightPct: 100,
        alert: true,
        topSectors: [{
          sector: 'UNCLASSIFIED',
          marketValueBase: 10000,
          weightPct: 100,
          symbolCount: 2,
          isAlert: true,
        }],
        coverage: { classifiedCount: 0, unclassifiedCount: 2, failedCount: 0 },
        errors: [],
      },
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();

    const sectorFlag = screen.getByText('行业集中').closest('[data-risk-flag], [data-exposure-list]');
    expect(sectorFlag).not.toBeNull();
    expect(within(sectorFlag as HTMLElement).getAllByText('不可用')).toHaveLength(1);
    expect(within(sectorFlag as HTMLElement).getByText('—')).toBeInTheDocument();

    const concentrationCard = screen.getByText('行业数据暂不可用，当前展示个股集中度').closest('[data-surface="card"]');
    expect(concentrationCard).not.toBeNull();
    const concentrationScope = within(concentrationCard as HTMLElement);
    expect(concentrationScope.getByText('板块集中度告警: 不可用')).toBeInTheDocument();
    expect(concentrationScope.getByText(byTextContent('Top1 权重: 60.00%'))).toBeInTheDocument();
    expect(screen.queryByText('UNCLASSIFIED')).not.toBeInTheDocument();
  });

  it('treats partially covered sector risk as unavailable instead of presenting a subset as complete', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ fxStale: false }));
    getRisk.mockResolvedValueOnce(makeRisk({
      sectorConcentration: {
        totalMarketValue: 10000,
        topWeightPct: 60,
        alert: true,
        topSectors: [
          {
            sector: 'UNCLASSIFIED',
            marketValueBase: 6000,
            weightPct: 60,
            symbolCount: 2,
            isAlert: true,
          },
          {
            sector: 'Technology',
            marketValueBase: 4000,
            weightPct: 40,
            symbolCount: 1,
            isAlert: false,
          },
        ],
        coverage: { classifiedCount: 1, unclassifiedCount: 2, failedCount: 0 },
        errors: [],
      },
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();

    expect(screen.queryByText('Top1: Technology')).not.toBeInTheDocument();
    expect(screen.queryByText('40.00%')).not.toBeInTheDocument();
    const concentrationCard = screen.getByText('行业数据暂不可用，当前展示个股集中度').closest('[data-surface="card"]');
    expect(concentrationCard).not.toBeNull();
    const concentrationScope = within(concentrationCard as HTMLElement);
    expect(concentrationScope.getByText('板块集中度告警: 不可用')).toBeInTheDocument();
    expect(concentrationScope.getByText(byTextContent('Top1 权重: —'))).toBeInTheDocument();
    expect(screen.queryByText('UNCLASSIFIED')).not.toBeInTheDocument();
  });

  it.each([
    { classifiedCount: 0, unclassifiedCount: 0, failedCount: 0, errors: [] },
    { classifiedCount: undefined, unclassifiedCount: 0, failedCount: 0, errors: [] },
    { classifiedCount: 1, unclassifiedCount: 1, failedCount: 0, errors: [] },
    { classifiedCount: 1, unclassifiedCount: 0, failedCount: 1, errors: [] },
    { classifiedCount: 1, unclassifiedCount: 0, failedCount: 0, errors: ['classification failed'] },
  ])('marks sector risk unavailable for incomplete classification evidence: %j', async ({ errors, ...coverage }) => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ fxStale: false }));
    getRisk.mockResolvedValueOnce(makeRisk({
      sectorConcentration: {
        totalMarketValue: 10000,
        topWeightPct: 100,
        alert: true,
        topSectors: [{ sector: 'Technology', marketValueBase: 10000, weightPct: 100, symbolCount: 1, isAlert: true }],
        coverage,
        errors,
      },
    }));

    render(<PortfolioPage />);
    await waitForInitialLoad();
    const flag = screen.getByText('行业集中').closest('[data-risk-flag], [data-exposure-list]');
    expect(within(flag as HTMLElement).getByText('—')).toBeInTheDocument();
    expect(within(flag as HTMLElement).getAllByText('不可用')).toHaveLength(1);
    expect(screen.getByText('板块集中度告警: 不可用')).toBeInTheDocument();
    expect(screen.queryByText('Top1: Technology')).not.toBeInTheDocument();
  });

  it('requires explicit sector coverage counters before declaring sector risk available', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ fxStale: false }));
    getRisk.mockResolvedValueOnce(makeRisk({
      sectorConcentration: {
        totalMarketValue: 10000,
        topWeightPct: 70,
        alert: false,
        topSectors: [{ sector: '白酒', marketValueBase: 7000, weightPct: 70, symbolCount: 2, isAlert: false }],
        coverage: {},
        errors: [],
      },
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();
    const sectorFlag = screen.getByText('行业集中').closest('[data-risk-flag], [data-exposure-list]');
    expect(sectorFlag).not.toBeNull();
    expect(within(sectorFlag as HTMLElement).getByText('—')).toBeInTheDocument();
    expect(within(sectorFlag as HTMLElement).getAllByText('不可用')).toHaveLength(1);
    expect(screen.queryByText('Top1: 白酒')).not.toBeInTheDocument();
  });

  it('requires an explicit sector error array before declaring sector risk available', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ fxStale: false }));
    getRisk.mockResolvedValueOnce(makeRisk({
      sectorConcentration: {
        totalMarketValue: 10000,
        topWeightPct: 70,
        alert: false,
        topSectors: [{ sector: '白酒', marketValueBase: 7000, weightPct: 70, symbolCount: 2, isAlert: false }],
        coverage: { classifiedCount: 2, unclassifiedCount: 0, failedCount: 0 },
      } as never,
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();
    const sectorFlag = screen.getByText('行业集中').closest('[data-risk-flag], [data-exposure-list]');
    expect(sectorFlag).not.toBeNull();
    expect(within(sectorFlag as HTMLElement).getByText('—')).toBeInTheDocument();
    expect(screen.queryByText('Top1: 白酒')).not.toBeInTheDocument();
  });

  it('rejects numeric-string sector weights without crashing the page', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ fxStale: false }));
    getRisk.mockResolvedValueOnce(makeRisk({
      sectorConcentration: {
        totalMarketValue: 10000,
        topWeightPct: 70,
        alert: false,
        topSectors: [{
          sector: '白酒',
          marketValueBase: 7000,
          weightPct: '70',
          symbolCount: 2,
          isAlert: false,
        } as never],
        coverage: { classifiedCount: 2, unclassifiedCount: 0, failedCount: 0 },
        errors: [],
      },
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();
    const sectorFlag = screen.getByText('行业集中').closest('[data-risk-flag], [data-exposure-list]');
    expect(sectorFlag).not.toBeNull();
    expect(within(sectorFlag as HTMLElement).getByText('—')).toBeInTheDocument();
    expect(screen.getByText('行业数据暂不可用，当前展示个股集中度')).toBeInTheDocument();
  });

  it('treats malformed sector rows as unavailable instead of crashing the page', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ fxStale: false }));
    getRisk.mockResolvedValueOnce(makeRisk({
      sectorConcentration: {
        totalMarketValue: 10000,
        topWeightPct: 70,
        alert: true,
        topSectors: [{
          sector: null,
          marketValueBase: 7000,
          weightPct: 70,
          symbolCount: 2,
          isAlert: true,
        } as never],
        coverage: { classifiedCount: 2, unclassifiedCount: 0, failedCount: 0 },
        errors: [],
      },
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();
    const sectorFlag = screen.getByText('行业集中').closest('[data-risk-flag], [data-exposure-list]');
    expect(sectorFlag).not.toBeNull();
    expect(within(sectorFlag as HTMLElement).getByText('—')).toBeInTheDocument();
    expect(screen.getByText('行业数据暂不可用，当前展示个股集中度')).toBeInTheDocument();
  });

  it('treats a malformed sector row collection as unavailable', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ fxStale: false }));
    getRisk.mockResolvedValueOnce(makeRisk({
      sectorConcentration: {
        totalMarketValue: 10000,
        topWeightPct: 70,
        alert: true,
        topSectors: { sector: 'Technology', weightPct: 70 } as never,
        coverage: { classifiedCount: 2, unclassifiedCount: 0, failedCount: 0 },
        errors: [],
      },
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();
    const sectorFlag = screen.getByText('行业集中').closest('[data-risk-flag], [data-exposure-list]');
    expect(sectorFlag).not.toBeNull();
    expect(within(sectorFlag as HTMLElement).getByText('—')).toBeInTheDocument();
    expect(screen.getByText('行业数据暂不可用，当前展示个股集中度')).toBeInTheDocument();
  });

  it('requires a valid top-position row before showing concentration status', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ fxStale: false }));
    getRisk.mockResolvedValueOnce(makeRisk({
      concentration: {
        totalMarketValue: 10000,
        topWeightPct: 60,
        alert: true,
        topPositions: { symbol: '600519', weightPct: 60 } as never,
      },
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();
    const concentrationFlag = screen.getByText('个股集中').closest('[data-risk-flag], [data-exposure-list]');
    expect(concentrationFlag).not.toBeNull();
    expect(within(concentrationFlag as HTMLElement).getByText('—')).toBeInTheDocument();
    expect(within(concentrationFlag as HTMLElement).getAllByText('不可用')).toHaveLength(1);
  });

  it.each([
    [{ symbol: '', weightPct: 60 }, { symbol: 'AAPL', weightPct: 40 }],
    [{ symbol: '600519', weightPct: 40 }, { symbol: 'AAPL', weightPct: 60 }],
    [{ symbol: '600519', weightPct: 60 }, { symbol: '', weightPct: 40 }],
    [{ symbol: '600519', weightPct: '60' }],
    [{ symbol: '600519', weightPct: 60 }, { symbol: 'AAPL', weightPct: 70 }],
  ])('rejects inconsistent concentration rows instead of relabeling Top1: %j', async (...topPositions) => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ fxStale: false }));
    getRisk.mockResolvedValueOnce(makeRisk({
      concentration: {
        totalMarketValue: 10000,
        topWeightPct: 60,
        alert: true,
        topPositions: topPositions as never,
      },
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();
    const concentrationFlag = screen.getByText('个股集中').closest('[data-risk-flag], [data-exposure-list]');
    expect(within(concentrationFlag as HTMLElement).getByText('—')).toBeInTheDocument();
    expect(within(concentrationFlag as HTMLElement).getAllByText('不可用')).toHaveLength(1);
    expect(screen.queryByText('Top1: AAPL')).not.toBeInTheDocument();
    expect(screen.getByText('暂无集中度数据')).toBeInTheDocument();
  });

  it.each([
    { summary: 80, weights: [20, 80] },
    { summary: 80, weights: [70, 30] },
    { summary: 70, weights: [70, 80] },
    { summary: 120, weights: [120] },
  ])('rejects inconsistent sector Top1 evidence: %j', async ({ summary, weights }) => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ fxStale: false }));
    getRisk.mockResolvedValueOnce(makeRisk({
      concentration: {
        totalMarketValue: 10000, topWeightPct: 60, alert: true,
        topPositions: [{ symbol: '600519', marketValueBase: 6000, weightPct: 60, isAlert: true }],
      },
      sectorConcentration: {
        totalMarketValue: 10000, topWeightPct: summary, alert: true,
        topSectors: weights.map((weightPct, index) => ({
          sector: index === 0 ? '白酒' : '科技', marketValueBase: weightPct * 100,
          weightPct, symbolCount: 1, isAlert: true,
        })),
        coverage: { classifiedCount: 2, unclassifiedCount: 0, failedCount: 0 }, errors: [],
      },
    }));
    render(<PortfolioPage />);
    await waitForInitialLoad();
    const sectorFlag = screen.getByText('行业集中').closest('[data-risk-flag], [data-exposure-list]');
    expect(within(sectorFlag as HTMLElement).getByText('—')).toBeInTheDocument();
    expect(within(sectorFlag as HTMLElement).getAllByText('不可用')).toHaveLength(1);
    expect(screen.queryByText('Top1: 白酒')).not.toBeInTheDocument();
    expect(screen.getByText('行业数据暂不可用，当前展示个股集中度')).toBeInTheDocument();
    expect(screen.getByText('Top1: 600519')).toBeInTheDocument();
  });

  it.each(['position', 'sector'])('keeps valid %s concentration with rounded-zero tail weights', async (kind) => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ fxStale: false, positions: [
      makePosition({ symbol: '600519', marketValueBase: 10000000 }),
      makePosition({ symbol: '000001', lastPrice: 1, marketValueBase: 1 }),
    ] }));
    const topPositions = [
      { symbol: '600519', marketValueBase: 10000000, weightPct: 100, isAlert: true },
      { symbol: '000001', marketValueBase: 1, weightPct: 0, isAlert: false },
    ];
    getRisk.mockResolvedValueOnce(makeRisk({
      concentration: { totalMarketValue: 10000001, topWeightPct: 100, alert: true, topPositions },
      ...(kind === 'sector' ? { sectorConcentration: {
        totalMarketValue: 10000001, topWeightPct: 100, alert: true,
        topSectors: topPositions.map((row, index) => ({ ...row, sector: index ? '银行' : '白酒', symbolCount: 1 })),
        coverage: { classifiedCount: 2, unclassifiedCount: 0, failedCount: 0 }, errors: [],
      } } : {}),
    }));
    render(<PortfolioPage />);
    await waitForInitialLoad();
    const flag = screen.getByText(kind === 'sector' ? '行业集中' : '个股集中').closest('[data-risk-flag], [data-exposure-list]');
    expect(within(flag as HTMLElement).getByText('100.00%')).toBeInTheDocument();
    expect(within(flag as HTMLElement).getByText('警示')).toBeInTheDocument();
    expect(within(flag as HTMLElement).getByText(kind === 'sector' ? 'Top1: 白酒' : 'Top1: 600519')).toBeInTheDocument();
    expect(screen.queryByText('暂无集中度数据')).not.toBeInTheDocument();
    expect(screen.getByText(kind === 'sector' ? '行业集中度分布' : '行业数据暂不可用，当前展示个股集中度')).toBeInTheDocument();
  });

  it('marks stop-loss risk unavailable when any holding lacks a usable quote', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({
      fxStale: false,
      positions: [makePosition({
        lastPrice: 0,
        priceAvailable: false,
        priceStale: true,
      })],
    }));
    getRisk.mockResolvedValueOnce(makeRisk({
      stopLoss: {
        nearAlert: true,
        triggeredCount: 1,
        nearCount: 0,
        items: [{ symbol: '600519' }],
      },
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();
    const stopLossFlag = screen.getByText('止损').closest('[data-risk-flag], [data-exposure-list]');
    expect(stopLossFlag).not.toBeNull();
    expect(within(stopLossFlag as HTMLElement).getByText('—')).toBeInTheDocument();
    expect(within(stopLossFlag as HTMLElement).getAllByText('不可用')).toHaveLength(1);
    expect(riskDetailValue(riskDetailGroup('止损接近预警'), '告警')).toHaveTextContent(/^不可用$/);
  });

  it('uses the validated sector block alert when a top row disagrees', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ fxStale: false }));
    getRisk.mockResolvedValueOnce(makeRisk({
      sectorConcentration: {
        totalMarketValue: 10000,
        topWeightPct: 70,
        alert: true,
        topSectors: [{ sector: '白酒', marketValueBase: 7000, weightPct: 70, symbolCount: 2, isAlert: false }],
        coverage: { classifiedCount: 2, unclassifiedCount: 0, failedCount: 0 },
        errors: [],
      },
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();
    const sectorFlag = screen.getByText('行业集中').closest('[data-risk-flag], [data-exposure-list]');
    expect(sectorFlag).not.toBeNull();
    expect(within(sectorFlag as HTMLElement).getByText('警示')).toBeInTheDocument();
    expect(within(sectorFlag as HTMLElement).getByText('70.00%')).toBeInTheDocument();
    expect(screen.getByText('板块集中度告警: 是')).toBeInTheDocument();
  });

  it('orders risk flags danger, warning, success, neutral with status words only on active risk', async () => {
    getRisk.mockResolvedValueOnce(makeRisk({
      drawdown: { seriesPoints: 10, maxDrawdownPct: 3, currentDrawdownPct: 1, alert: false, fxStale: false },
      stopLoss: { nearAlert: true, triggeredCount: 1, nearCount: 1, items: [] },
      decisionSignalRisk: { available: true, total: 1, actions: { sell: 0, reduce: 1, alert: 0 }, items: [] },
    }));

    render(<PortfolioPage />);
    await waitForInitialLoad();

    const rows = Array.from(document.querySelectorAll<HTMLElement>('[data-risk-flag]'));
    // Original order: concentration (neutral), sector (neutral), drawdown (success), stop-loss (danger),
    // ai-signal (warning), price-quality (success); ties keep that order.
    expect(rows.map((row) => row.dataset.riskFlag)).toEqual([
      'stop-loss', 'ai-signal', 'drawdown', 'price-quality', 'concentration', 'sector',
    ]);
    expect(rows.map((row) => row.dataset.tone)).toEqual(['danger', 'warning', 'success', 'success', 'neutral', 'neutral']);
    const statusWords = rows.map((row) => row.querySelector('[data-risk-flag-status]')?.textContent ?? null);
    expect(statusWords).toEqual(['警示', '注意', null, null, null, null]);
    expect(rows[0].querySelector('[data-risk-flag-status]')).toHaveClass('text-destructive');
    expect(rows[1].querySelector('[data-risk-flag-status]')).toHaveClass('text-warning');
    for (const row of rows) {
      expect(row.querySelector('span.rounded-full.border')).toBeNull();
      expect(within(row).queryByText('正常')).not.toBeInTheDocument();
    }
    expect(within(rows[4]).getByText('—')).toHaveClass('text-muted-text');
    expect(within(rows[5]).getByText('—')).toBeInTheDocument();
  });

  it('counts missing and stale price-quality positions without double counting missing quotes', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({
      positions: [
        makePosition({
          symbol: 'HK00700',
          market: 'hk',
          currency: 'HKD',
          valuationCurrency: 'CNY',
          marketValueBase: 4200,
          priceStale: true,
          priceAvailable: true,
        }),
        makePosition({
          symbol: 'AAPL',
          market: 'us',
          currency: 'USD',
          valuationCurrency: 'CNY',
          marketValueBase: 0,
          lastPrice: 0,
          priceSource: 'missing',
          priceDate: null,
          priceStale: true,
          priceAvailable: false,
        }),
      ],
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();

    const card = screen.getByText('价格质量').closest('[data-risk-flag], [data-exposure-list]');
    expect(card).not.toBeNull();
    const cardScope = within(card as HTMLElement);
    expect(cardScope.getByText('2')).toBeInTheDocument();
    expect(cardScope.getByText('缺价: 1 · 过期价: 1')).toBeInTheDocument();
  });

  it('counts a missing quote once when it is also marked stale', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({
      positions: [
        makePosition({
          symbol: 'AAPL',
          market: 'us',
          currency: 'USD',
          valuationCurrency: 'USD',
          marketValueBase: 0,
          lastPrice: 0,
          priceSource: 'missing',
          priceDate: null,
          priceStale: true,
          priceAvailable: false,
        }),
      ],
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();

    const card = screen.getByText('价格质量').closest('[data-risk-flag], [data-exposure-list]');
    expect(card).not.toBeNull();
    const cardScope = within(card as HTMLElement);
    expect(cardScope.getByText('1')).toBeInTheDocument();
    expect(cardScope.getByText('缺价: 1 · 过期价: 0')).toBeInTheDocument();
  });

  it('shows aggregate partial valuation limitations near summary totals', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({
      dataQuality: 'partial',
      limitations: ['realtime_quote_best_effort', 'fx_and_cost_basis_partial'],
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();

    expect(await screen.findByText('组合估值限制')).toBeInTheDocument();
    expect(screen.getByText(/实时行情为尽力获取/)).toBeInTheDocument();
    expect(screen.getByText(/汇率与成本基础为部分口径/)).toBeInTheDocument();
  });

  // Realistic backend values: drawdown is reported as a non-negative loss ((peak − equity) / peak × 100).
  const signedDrawdownRisk = () => makeRisk({
    drawdown: { seriesPoints: 10, maxDrawdownPct: 3.2, currentDrawdownPct: 0.4, alert: false, fxStale: false },
  });

  it('Four groups in one panel: shows the risk details as one 風險明細 panel in zh-TW', async () => {
    getRisk.mockResolvedValueOnce(signedDrawdownRisk());
    window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh-TW');
    render(
      <UiLanguageProvider>
        <PortfolioPage />
      </UiLanguageProvider>,
    );

    await waitForInitialLoad();

    const panels = screen.getAllByRole('heading', { level: 2, name: '風險明細' });
    expect(panels).toHaveLength(1);
    const panel = screen.getByTestId('portfolio-risk-details');
    expect(panel).toHaveAttribute('aria-labelledby', panels[0].id);
    const groups = panel.querySelectorAll('[data-risk-detail-group]');
    expect(Array.from(groups, (group) => group.querySelector('h3')?.textContent)).toEqual(['回撤監控', '停損接近警示', '口徑', 'AI 風險訊號']);
    for (const group of groups) {
      expect(group.querySelector('h3')).toHaveClass('text-xs', 'text-secondary-text');
      expect(group.querySelector('dl')).not.toBeNull();
    }
    // Four columns from 1180px; the old per-topic panels are gone.
    expect(groups[0].parentElement).toHaveClass('grid-cols-4');
    for (const title of ['回撤監控', '停損接近警示', '口徑', 'AI 風險訊號']) {
      expect(screen.queryByRole('heading', { level: 2, name: title })).not.toBeInTheDocument();
    }
    window.localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
  });

  it.each([
    [1024, 'grid-cols-2'],
    [390, 'grid-cols-1'],
  ])('lays the risk detail groups out in columns by width (%ipx → %s)', async (width, columns) => {
    viewportWidth = width;
    render(<PortfolioPage />);

    await waitForInitialLoad();

    const group = riskDetailGroup('回撤监控');
    expect(group.parentElement).toHaveClass(columns);
  });

  it('Drawdown values are signed: max and current drawdown use U+2212 and --market-down', async () => {
    getRisk.mockResolvedValueOnce(signedDrawdownRisk());
    render(<PortfolioPage />);

    await waitForInitialLoad();

    const group = riskDetailGroup('回撤监控');
    for (const [label, text] of [['最大回撤', '\u22123.20%'], ['当前回撤', '\u22120.40%']]) {
      const figure = riskDetailValue(group, label).querySelector('[data-figure]');
      expect(figure).toHaveTextContent(new RegExp(`^${text}$`));
      expect(figure).toHaveClass('text-market-down');
    }
    // 是／否 stays plain text with no status color.
    const alertValue = riskDetailValue(group, '告警');
    expect(alertValue).toHaveTextContent(/^否$/);
    expect(alertValue.querySelector('[data-figure]')).toBeNull();
    expect(alertValue.innerHTML).not.toMatch(/text-(market|destructive|success|warning)/);
  });

  it('Portfolio drawdown is signed and colored: the current drawdown figure reads −0.40% in --market-down', async () => {
    getRisk.mockResolvedValueOnce(signedDrawdownRisk());
    render(<PortfolioPage />);

    await waitForInitialLoad();

    const figure = riskDetailValue(riskDetailGroup('回撤监控'), '当前回撤').querySelector('[data-figure]');
    expect(figure).not.toBeNull();
    expect(figure?.textContent).toBe('\u22120.40%');
    expect(figure).toHaveClass('text-market-down');
    expect(figure).toHaveAttribute('data-figure');

    const drawdownFlag = document.querySelector('[data-risk-flag="drawdown"] [data-figure]');
    expect(drawdownFlag?.textContent).toBe('\u22120.40%');
    expect(drawdownFlag).toHaveClass('text-market-down');
  });

  it('shows a zero drawdown as a neutral 0.00% in --muted-text', async () => {
    getRisk.mockResolvedValueOnce(makeRisk({
      drawdown: { seriesPoints: 10, maxDrawdownPct: 0, currentDrawdownPct: 0, alert: false, fxStale: false },
    }));
    render(<PortfolioPage />);

    await waitForInitialLoad();

    const group = riskDetailGroup('回撤监控');
    for (const label of ['最大回撤', '当前回撤']) {
      const figure = riskDetailValue(group, label).querySelector('[data-figure]');
      expect(figure?.textContent).toBe('0.00%');
      expect(figure).toHaveClass('text-muted-text');
      expect(figure).not.toHaveClass('text-market-down');
      expect(figure).not.toHaveClass('text-market-up');
    }
    const drawdownFlag = document.querySelector('[data-risk-flag="drawdown"] [data-figure]');
    expect(drawdownFlag?.textContent).toBe('0.00%');
    expect(drawdownFlag).toHaveClass('text-muted-text');
  });

  it('Missing weight shows an em dash: Top1 weight reads — in --muted-text without concentration data', async () => {
    getRisk.mockRejectedValueOnce(createApiError(createParsedApiError({ title: '风险失败', message: '风险接口暂不可用' })));
    render(<PortfolioPage />);

    await waitForInitialLoad();

    const line = screen.getByText(byTextContent('Top1 权重: —'));
    const dash = within(line).getByText('—');
    expect(dash).toHaveClass('text-muted-text');
    expect(line.textContent).not.toContain('--');
  });

  it('renders portfolio risk drawdown labels in English UI mode', async () => {
    renderEnglishPage();

    await waitForInitialLoad();

    expect(await screen.findByRole('heading', { level: 1, name: 'Portfolio' })).toHaveClass('sr-only');
    expect(screen.getByText('Drawdown monitor')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Risk details' })).toBeInTheDocument();
    const drawdownGroup = riskDetailGroup('Drawdown monitor');
    expect(riskDetailValue(drawdownGroup, 'Max drawdown')).toBeInTheDocument();
    expect(riskDetailValue(drawdownGroup, 'Current drawdown')).toBeInTheDocument();
    expect(screen.getByText('Stop-loss proximity warning')).toBeInTheDocument();
    expect(screen.getByText('Scope')).toBeInTheDocument();
    expect(screen.getByText('AI risk signals')).toBeInTheDocument();
    expect(screen.getByText('No defensive signals')).toBeInTheDocument();
    expect(screen.queryByText('回撤监控')).not.toBeInTheDocument();
  });

  it('renders portfolio decision signal risk summary', async () => {
    getRisk.mockResolvedValueOnce(makeRisk({
      decisionSignalRisk: {
        available: true,
        total: 2,
        actions: { sell: 1, reduce: 0, alert: 1 },
        items: [
          {
            accountId: 1,
            symbol: '600519',
            market: 'cn',
            signal: makeDecisionSignal({ id: 201, action: 'sell', actionLabel: null }),
          },
          {
            accountId: 1,
            symbol: '300750',
            market: 'cn',
            signal: makeDecisionSignal({ id: 202, stockCode: '300750', action: 'alert', actionLabel: null }),
          },
        ],
      },
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();

    const aiGroup = riskDetailGroup('AI 风险信号');
    expect(riskDetailValue(aiGroup, '风险信号')).toHaveTextContent(/^2$/);
    expect(riskDetailValue(aiGroup, '卖出')).toHaveTextContent(/^1$/);
    expect(riskDetailValue(aiGroup, '减仓')).toHaveTextContent(/^0$/);
    expect(riskDetailValue(aiGroup, '预警')).toHaveTextContent(/^1$/);
    expect(riskDetailValue(aiGroup, '600519')).toHaveTextContent(/^卖出$/);
    expect(riskDetailValue(aiGroup, '300750')).toHaveTextContent(/^预警$/);
    expect(within(aiGroup).queryByText('sell')).not.toBeInTheDocument();
    expect(within(aiGroup).queryByText('alert')).not.toBeInTheDocument();
  });

  it('uses the current UI language for portfolio decision signal risk action labels', async () => {
    getRisk.mockResolvedValueOnce(makeRisk({
      decisionSignalRisk: {
        available: true,
        total: 1,
        actions: { sell: 1, reduce: 0, alert: 0 },
        items: [
          {
            accountId: 1,
            symbol: '600519',
            market: 'cn',
            signal: makeDecisionSignal({ id: 203, action: 'sell', actionLabel: '卖出' }),
          },
        ],
      },
    }));

    renderEnglishPage();

    await waitForInitialLoad();

    expect(screen.getByText('AI risk signals')).toBeInTheDocument();
    expect(riskDetailValue(riskDetailGroup('AI risk signals'), '600519')).toHaveTextContent(/^Sell$/);
  });

  it('renders portfolio decision signal risk fail-open state', async () => {
    getRisk.mockResolvedValueOnce(makeRisk({
      decisionSignalRisk: {
        available: false,
        total: 0,
        actions: { sell: 0, reduce: 0, alert: 0 },
        items: [],
      },
    }));

    render(<PortfolioPage />);

    await waitForInitialLoad();

    expect(screen.getByText('信号风险暂不可用')).toBeInTheDocument();
  });

  it('explains why the write buttons are disabled in the all-accounts view', async () => {
    render(<PortfolioPage />);
    await waitForInitialLoad();

    for (const name of ['提交交易', '提交资金流水', '提交企业行为', '提交导入']) {
      const button = screen.getByRole('button', { name });
      expect(button).toBeDisabled();
      expect(button.className).not.toMatch(/pointer-events-none/);
      expect(button.getAttribute('aria-describedby')).toBeTruthy();
      expect(document.getElementById(button.getAttribute('aria-describedby') as string)?.textContent).toBeTruthy();
    }
    expect(screen.getByRole('button', { name: '提交交易' })).toHaveAccessibleDescription('请先在上方选择一个账户。');
    expect(screen.getByRole('button', { name: '解析文件' })).toHaveAccessibleDescription('请先选择 CSV 文件。');
  });

  it('labels a stored cn account as retired and disables adding trades to it', async () => {
    getAccounts.mockResolvedValue(makeAccounts([
      { id: 1, name: 'Legacy A', market: 'cn', baseCurrency: 'CNY' },
      { id: 2, name: 'US Main', market: 'us', baseCurrency: 'USD' },
    ]));
    render(<PortfolioPage />);
    await waitForInitialLoad();

    const accountSelect = screen.getAllByRole('combobox')[0];
    expect(within(accountSelect).getByRole('option', { name: 'Legacy A (#1) · 陆股（已停用）' })).toBeInTheDocument();
    expect(within(accountSelect).getByRole('option', { name: 'US Main (#2)' })).toBeInTheDocument();

    fireEvent.change(accountSelect, { target: { value: '1' } });
    const submit = await screen.findByRole('button', { name: '提交交易' });
    await waitFor(() => expect(submit).toBeDisabled());
    expect(submit).toHaveAccessibleDescription('陆股（已停用）账户只能查看与删除，不能新增交易');
    // Deleting the legacy account stays available.
    expect(screen.getByRole('button', { name: /删除账户/ })).toBeEnabled();
    fireEvent.submit(submit.closest('form') as HTMLFormElement);
    expect(createTrade).not.toHaveBeenCalled();

    fireEvent.change(accountSelect, { target: { value: '2' } });
    await waitFor(() => expect(screen.getByRole('button', { name: '提交交易' })).toBeEnabled());
  });

  it('does not offer the retired cn market when creating an account', async () => {
    render(<PortfolioPage />);
    await waitForInitialLoad();
    fireEvent.click(screen.getByRole('button', { name: '新建账户' }));

    expect(screen.queryByRole('option', { name: /A 股（cn）|陆股/ })).not.toBeInTheDocument();
    expect(screen.getByRole('option', { name: '市场：美股（us）' })).toBeInTheDocument();
  });

  it('asks to create an account (not to choose one) when no account exists', async () => {
    getAccounts.mockResolvedValue(makeAccounts([]));
    render(<PortfolioPage />);

    // The standing no-account notice is a polite status, not an alert.
    const notice = (await screen.findByText('还没有可用账户，请先创建账户后再录入交易或导入 CSV。')).closest('[role]');
    expect(notice).toHaveAttribute('role', 'status');
    const refreshFx = screen.getByRole('button', { name: '刷新汇率' });
    expect(refreshFx).toBeDisabled();
    expect(refreshFx).toHaveAccessibleDescription('请先创建账户。');

    const submit = await screen.findByRole('button', { name: '提交交易' });
    await waitFor(() => expect(submit).toHaveAccessibleDescription('请先创建账户。'));
    expect(submit).toBeDisabled();
  });

  it('shows a failed trade submit inside the trade block with a retry, and announces success', async () => {
    for (const toast of useToastStore.getState().toasts) dismissToast(toast.id);
    createTrade.mockRejectedValueOnce({
      parsedError: { title: '提交失败', message: '持仓账本正忙', rawMessage: 'busy', category: 'portfolio_busy' },
    });
    render(<PortfolioPage />);
    await waitForInitialLoad();
    fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: '1' } });

    const submit = await screen.findByRole('button', { name: '提交交易' });
    await waitFor(() => expect(submit).toBeEnabled());
    const form = submit.closest('form') as HTMLFormElement;
    fireEvent.submit(form);

    const alert = await screen.findByText('提交失败');
    const alertBox = alert.closest('[role="alert"]') as HTMLElement;
    expect(form.parentElement).toContainElement(alertBox);
    expect(alertBox).toHaveTextContent('等几秒后按「重试」。');

    fireEvent.click(within(alertBox).getByRole('button', { name: '重试' }));
    await waitFor(() => expect(createTrade).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByText('提交失败')).not.toBeInTheDocument());
    await waitFor(() => {
      expect(useToastStore.getState().toasts.some((toast) => toast.message.startsWith('已记录交易'))).toBe(true);
    });
  });

  it('refreshes FX for a single selected account and only reloads snapshot/risk', async () => {
    getSnapshot
      .mockResolvedValueOnce(makeSnapshot({ fxStale: true }))
      .mockResolvedValueOnce(makeSnapshot({ accountId: 1, fxStale: true }))
      .mockResolvedValueOnce(makeSnapshot({ accountId: 1, fxStale: false }));

    render(<PortfolioPage />);

    await waitForInitialLoad();

    const accountSelect = screen.getAllByRole('combobox')[0];
    fireEvent.change(accountSelect, { target: { value: '1' } });

    await waitFor(() => {
      expect(getSnapshot).toHaveBeenLastCalledWith({ accountId: 1, costMethod: 'fifo', includeRealtime: false });
    });

    const snapshotCallsBeforeRefresh = getSnapshot.mock.calls.length;
    const riskCallsBeforeRefresh = getRisk.mock.calls.length;
    const tradeCallsBeforeRefresh = listTrades.mock.calls.length;

    fireEvent.click(screen.getByRole('button', { name: '刷新汇率' }));

    await waitFor(() => expect(refreshFx).toHaveBeenCalledWith({ accountId: 1 }));
    expect(await screen.findByText('汇率已刷新，共更新 1 对。')).toBeInTheDocument();
    await waitFor(() => expect(getSnapshot).toHaveBeenCalledTimes(snapshotCallsBeforeRefresh + 1));
    await waitFor(() => expect(getRisk).toHaveBeenCalledTimes(riskCallsBeforeRefresh + 1));
    expect(listTrades).toHaveBeenCalledTimes(tradeCallsBeforeRefresh);
    expect(listCashLedger).not.toHaveBeenCalled();
    expect(listCorporateActions).not.toHaveBeenCalled();
    expect(screen.getByText('最新')).toBeInTheDocument();
  });

  it('refreshes FX for the full portfolio without sending accountId and shows neutral feedback when no pair exists', async () => {
    refreshFx.mockResolvedValueOnce({
      asOf: '2026-03-19',
      accountCount: 1,
      refreshEnabled: true,
      disabledReason: null,
      pairCount: 0,
      updatedCount: 0,
      staleCount: 0,
      errorCount: 0,
    });

    render(<PortfolioPage />);

    await waitForInitialLoad();

    fireEvent.click(screen.getByRole('button', { name: '刷新汇率' }));

    await waitFor(() => expect(refreshFx).toHaveBeenCalledWith({ accountId: undefined }));
    expect(await screen.findByText('当前范围无可刷新的汇率对。')).toBeInTheDocument();
  });

  it('shows disabled feedback when FX online refresh is disabled even without a disabled reason', async () => {
    refreshFx.mockResolvedValueOnce({
      asOf: '2026-03-19',
      accountCount: 1,
      refreshEnabled: false,
      pairCount: 1,
      updatedCount: 0,
      staleCount: 0,
      errorCount: 0,
    });

    render(<PortfolioPage />);

    await waitForInitialLoad();

    fireEvent.click(screen.getByRole('button', { name: '刷新汇率' }));

    expect(await screen.findByText('汇率在线刷新已被禁用。')).toBeInTheDocument();
  });

  it('renders backend-provided position valuation fields and stale missing-price hint', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ fxStale: true, positions: [
      { symbol: 'HK00700', market: 'hk', currency: 'HKD', quantity: 10, avgCost: 400, totalCost: 4000, lastPrice: 420, marketValueBase: 4200, unrealizedPnlBase: 200, unrealizedPnlPct: 5, valuationCurrency: 'HKD', priceSource: 'history_close', priceDate: '2026-03-18', priceStale: true, priceAvailable: true },
      { symbol: 'AAPL', market: 'us', currency: 'USD', quantity: 5, avgCost: 100, totalCost: 500, lastPrice: 0, marketValueBase: 0, unrealizedPnlBase: 0, unrealizedPnlPct: null, valuationCurrency: 'USD', priceSource: 'missing', priceDate: null, priceStale: true, priceAvailable: false },
    ] }));

    render(<PortfolioPage />);

    await waitForInitialLoad();

    expect(await screen.findByText('HK00700')).toBeInTheDocument();
    expect(screen.getByText('420.0000')).toBeInTheDocument();
    expect(screen.getByText('HKD 4,200.00')).toBeInTheDocument();
    expect(screen.getByText('+5.00%')).toBeInTheDocument();
    expect(screen.getByText('收盘价 · 2026-03-18')).toBeInTheDocument();
    expect(screen.getByText('缺价')).toBeInTheDocument();
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(2);

    const hkRow = screen.getByText('HK00700').closest('tr');
    const aaplRow = screen.getByText('AAPL').closest('tr');
    expect(hkRow).not.toBeNull();
    expect(aaplRow).not.toBeNull();

    const hkRowCells = within(hkRow as HTMLTableRowElement).getAllByRole('cell');
    const aaplRowCells = within(aaplRow as HTMLTableRowElement).getAllByRole('cell');
    expect(hkRowCells.at(-3)).toHaveClass('text-market-up');
    expect(aaplRowCells.at(-3)).toHaveClass('text-muted-text');
  });

  it('loads latest active signals for holdings without scanning paginated signal lists', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ positions: [
      { symbol: '600519', market: 'cn', currency: 'CNY', quantity: 1, avgCost: 1500, totalCost: 1500, lastPrice: 1600, marketValueBase: 1600, unrealizedPnlBase: 100, unrealizedPnlPct: 6.67, valuationCurrency: 'CNY', priceSource: 'history_close', priceDate: '2026-06-17', priceStale: false, priceAvailable: true },
    ] }));
    const latestSignal = makeDecisionSignal({
      id: 101,
      stockCode: '600519',
      riskSummary: '分页后的风险摘要',
      watchConditions: '分页后的观察条件',
    });
    getLatestDecisionSignals.mockResolvedValueOnce({ items: [latestSignal], total: 1, page: 1, pageSize: 1 });

    render(<PortfolioPage />);

    expect(await screen.findByText('600519')).toBeInTheDocument();
    expect(await screen.findByText('分页后的风险摘要')).toBeInTheDocument();
    expect(decisionSignalsApi.getLatest).toHaveBeenCalledWith('600519', {
      market: 'cn',
      limit: 1,
    });
    expect(decisionSignalsApi.list).not.toHaveBeenCalled();
  });

  it('refreshes holding signals when manually refreshing unchanged portfolio data', async () => {
    const position = { symbol: '600519', market: 'cn', currency: 'CNY', quantity: 1, avgCost: 1500, totalCost: 1500, lastPrice: 1600, marketValueBase: 1600, unrealizedPnlBase: 100, unrealizedPnlPct: 6.67, valuationCurrency: 'CNY', priceSource: 'history_close', priceDate: '2026-06-17', priceStale: false, priceAvailable: true };
    getSnapshot.mockResolvedValue(makeSnapshot({ positions: [position] }));
    getLatestDecisionSignals
      .mockResolvedValueOnce({
        items: [makeDecisionSignal({ stockCode: '600519', riskSummary: '旧 AI 风险' })],
        total: 1,
        page: 1,
        pageSize: 1,
      })
      .mockResolvedValueOnce({
        items: [makeDecisionSignal({ stockCode: '600519', riskSummary: '新 AI 风险' })],
        total: 1,
        page: 1,
        pageSize: 1,
      });

    render(<PortfolioPage />);

    expect(await screen.findByText('旧 AI 风险')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '刷新数据' }));

    expect(await screen.findByText('新 AI 风险')).toBeInTheDocument();
    await waitFor(() => expect(getLatestDecisionSignals).toHaveBeenCalledTimes(2));
    expect(screen.queryByText('旧 AI 风险')).not.toBeInTheDocument();
  });

  it('waits for the selected-account snapshot before loading account-scoped holding signals', async () => {
    getAccounts.mockResolvedValueOnce(makeAccounts([
      { id: 1, name: 'Main' },
      { id: 2, name: 'Alt' },
    ]));
    const accountTwoSnapshot = deferredPromise<ReturnType<typeof makeSnapshot>>();
    getSnapshot
      .mockResolvedValueOnce(makeSnapshot({
        accountCount: 2,
        positions: [
          { symbol: '600519', market: 'cn', currency: 'CNY', quantity: 1, avgCost: 1500, totalCost: 1500, lastPrice: 1600, marketValueBase: 1600, unrealizedPnlBase: 100, unrealizedPnlPct: 6.67, valuationCurrency: 'CNY', priceSource: 'history_close', priceDate: '2026-06-17', priceStale: false, priceAvailable: true },
        ],
      }))
      .mockReturnValueOnce(accountTwoSnapshot.promise);
    getLatestDecisionSignals.mockResolvedValue({
      items: [makeDecisionSignal({ stockCode: '600519', riskSummary: '账号信号' })],
      total: 1,
      page: 1,
      pageSize: 1,
    });

    render(<PortfolioPage />);

    expect(await screen.findByText('账号信号')).toBeInTheDocument();
    const signalCallsBeforeSwitch = getLatestDecisionSignals.mock.calls.length;

    const accountSelect = screen.getAllByRole('combobox')[0];
    fireEvent.change(accountSelect, { target: { value: '2' } });

    await waitFor(() => {
      expect(getSnapshot).toHaveBeenLastCalledWith({ accountId: 2, costMethod: 'fifo', includeRealtime: false });
    });
    expect(screen.queryByText('账号信号')).not.toBeInTheDocument();
    expect(getLatestDecisionSignals).toHaveBeenCalledTimes(signalCallsBeforeSwitch);

    await act(async () => {
      accountTwoSnapshot.resolve(makeSnapshot({
        accountId: 2,
        positions: [
          { symbol: '600519', market: 'cn', currency: 'CNY', quantity: 1, avgCost: 1500, totalCost: 1500, lastPrice: 1600, marketValueBase: 1600, unrealizedPnlBase: 100, unrealizedPnlPct: 6.67, valuationCurrency: 'CNY', priceSource: 'history_close', priceDate: '2026-06-17', priceStale: false, priceAvailable: true },
        ],
      }));
      await accountTwoSnapshot.promise;
    });

    await waitFor(() => {
      expect(getLatestDecisionSignals).toHaveBeenLastCalledWith('600519', {
        market: 'cn',
        limit: 1,
      });
    });
  });

  it('drops late holding-signal responses after switching account scope', async () => {
    getAccounts.mockResolvedValueOnce(makeAccounts([
      { id: 1, name: 'Main' },
      { id: 2, name: 'Alt' },
    ]));
    getSnapshot
      .mockResolvedValueOnce(makeSnapshot({
        accountCount: 2,
        positions: [
          { symbol: '600519', market: 'cn', currency: 'CNY', quantity: 1, avgCost: 1500, totalCost: 1500, lastPrice: 1600, marketValueBase: 1600, unrealizedPnlBase: 100, unrealizedPnlPct: 6.67, valuationCurrency: 'CNY', priceSource: 'history_close', priceDate: '2026-06-17', priceStale: false, priceAvailable: true },
        ],
      }))
      .mockResolvedValueOnce(makeSnapshot({
        accountId: 2,
        positions: [
          { symbol: '600519', market: 'cn', currency: 'CNY', quantity: 1, avgCost: 1500, totalCost: 1500, lastPrice: 1600, marketValueBase: 1600, unrealizedPnlBase: 100, unrealizedPnlPct: 6.67, valuationCurrency: 'CNY', priceSource: 'history_close', priceDate: '2026-06-17', priceStale: false, priceAvailable: true },
        ],
      }));
    const oldSignals = deferredPromise<{
      items: DecisionSignalItem[];
      total: number;
      page: number;
      pageSize: number;
    }>();
    getLatestDecisionSignals
      .mockReturnValueOnce(oldSignals.promise)
      .mockResolvedValueOnce({
        items: [makeDecisionSignal({ stockCode: '600519', riskSummary: '新账号信号' })],
        total: 1,
        page: 1,
        pageSize: 1,
      });

    render(<PortfolioPage />);

    expect(await screen.findByText('600519')).toBeInTheDocument();

    const accountSelect = screen.getAllByRole('combobox')[0];
    fireEvent.change(accountSelect, { target: { value: '2' } });

    expect(await screen.findByText('新账号信号')).toBeInTheDocument();

    await act(async () => {
      oldSignals.resolve({
        items: [makeDecisionSignal({ stockCode: '600519', riskSummary: '旧账号晚返回信号' })],
        total: 1,
        page: 1,
        pageSize: 1,
      });
      await oldSignals.promise;
    });

    expect(screen.getByText('新账号信号')).toBeInTheDocument();
    expect(screen.queryByText('旧账号晚返回信号')).not.toBeInTheDocument();
  });

  it('matches holding signals by stock-code equivalence and leaves unmatched rows empty', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ positions: [
      { symbol: '01810', market: 'hk', currency: 'HKD', quantity: 1, avgCost: 1500, totalCost: 1500, lastPrice: 1600, marketValueBase: 1600, unrealizedPnlBase: 100, unrealizedPnlPct: 6.67, valuationCurrency: 'HKD', priceSource: 'history_close', priceDate: '2026-06-17', priceStale: false, priceAvailable: true },
      { symbol: '1810.HK', market: 'hk', currency: 'HKD', quantity: 1, avgCost: 1500, totalCost: 1500, lastPrice: 1600, marketValueBase: 1600, unrealizedPnlBase: 100, unrealizedPnlPct: 6.67, valuationCurrency: 'HKD', priceSource: 'history_close', priceDate: '2026-06-17', priceStale: false, priceAvailable: true },
      { symbol: '00700.HK', market: 'hk', currency: 'HKD', quantity: 10, avgCost: 400, totalCost: 4000, lastPrice: 420, marketValueBase: 4200, unrealizedPnlBase: 200, unrealizedPnlPct: 5, valuationCurrency: 'HKD', priceSource: 'history_close', priceDate: '2026-06-17', priceStale: false, priceAvailable: true },
      { symbol: 'AAPL', market: 'us', currency: 'USD', quantity: 2, avgCost: 180, totalCost: 360, lastPrice: 190, marketValueBase: 380, unrealizedPnlBase: 20, unrealizedPnlPct: 5.56, valuationCurrency: 'USD', priceSource: 'history_close', priceDate: '2026-06-17', priceStale: false, priceAvailable: true },
    ] }));
    getLatestDecisionSignals.mockImplementation(async (stockCode: string) => {
      if (stockCode.includes('1810')) {
        return {
          items: [makeDecisionSignal({ id: 1, stockCode: 'HK01810', market: 'hk', riskSummary: '小米风险' })],
          total: 1,
          page: 1,
          pageSize: 1,
        };
      }
      if (stockCode.includes('00700')) {
        return {
          items: [makeDecisionSignal({ id: 2, stockCode: 'HK00700', market: 'hk', riskSummary: '港股风险', watchConditions: '观察回购' })],
          total: 1,
          page: 1,
          pageSize: 1,
        };
      }
      return { items: [], total: 0, page: 1, pageSize: 1 };
    });

    render(<PortfolioPage />);

    expect(await screen.findAllByText('小米风险')).toHaveLength(2);
    expect(screen.getByText('港股风险')).toBeInTheDocument();
    const latestLookupSymbols = getLatestDecisionSignals.mock.calls.map(([stockCode]) => String(stockCode));
    expect(latestLookupSymbols.filter((stockCode) => stockCode.includes('1810'))).toEqual(['01810']);
    expect(getLatestDecisionSignals).toHaveBeenCalledTimes(3);
    expect(getLatestDecisionSignals).toHaveBeenCalledWith('00700.HK', {
      market: 'hk',
      limit: 1,
    });
    const aaplRow = screen.getByText('AAPL').closest('tr');
    expect(aaplRow).not.toBeNull();
    expect(within(aaplRow as HTMLTableRowElement).getByText('—')).toBeInTheDocument();
  });

  it('shows a visible partial warning when one latest holding signal lookup fails', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ positions: [
      { symbol: '600519', market: 'cn', currency: 'CNY', quantity: 1, avgCost: 1500, totalCost: 1500, lastPrice: 1600, marketValueBase: 1600, unrealizedPnlBase: 100, unrealizedPnlPct: 6.67, valuationCurrency: 'CNY', priceSource: 'history_close', priceDate: '2026-06-17', priceStale: false, priceAvailable: true },
      { symbol: 'AAPL', market: 'us', currency: 'USD', quantity: 2, avgCost: 180, totalCost: 360, lastPrice: 190, marketValueBase: 380, unrealizedPnlBase: 20, unrealizedPnlPct: 5.56, valuationCurrency: 'USD', priceSource: 'history_close', priceDate: '2026-06-17', priceStale: false, priceAvailable: true },
    ] }));
    getLatestDecisionSignals
      .mockResolvedValueOnce({
        items: [makeDecisionSignal({ stockCode: '600519', riskSummary: '已加载风险' })],
        total: 1,
        page: 1,
        pageSize: 1,
      })
      .mockRejectedValueOnce(new Error('latest AAPL failed'));

    render(<PortfolioPage />);

    expect(await screen.findByText('已加载风险')).toBeInTheDocument();
    expect(await screen.findByText('决策信号降级')).toBeInTheDocument();
    expect(screen.getByText(/latest AAPL failed/)).toBeInTheDocument();
  });

  it('loads each unique holding through the latest endpoint once', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ positions: [
      { symbol: '600519', market: 'cn', currency: 'CNY', quantity: 1, avgCost: 1500, totalCost: 1500, lastPrice: 1600, marketValueBase: 1600, unrealizedPnlBase: 100, unrealizedPnlPct: 6.67, valuationCurrency: 'CNY', priceSource: 'history_close', priceDate: '2026-06-17', priceStale: false, priceAvailable: true },
      { symbol: '600519', market: 'cn', currency: 'CNY', quantity: 2, avgCost: 1500, totalCost: 3000, lastPrice: 1600, marketValueBase: 3200, unrealizedPnlBase: 200, unrealizedPnlPct: 6.67, valuationCurrency: 'CNY', priceSource: 'history_close', priceDate: '2026-06-17', priceStale: false, priceAvailable: true },
    ] }));
    getLatestDecisionSignals.mockResolvedValueOnce({
      items: [makeDecisionSignal({ stockCode: '600519', riskSummary: '唯一 latest 风险' })],
      total: 1,
      page: 1,
      pageSize: 1,
    });

    render(<PortfolioPage />);

    expect(await screen.findAllByText('唯一 latest 风险')).toHaveLength(2);
    expect(getLatestDecisionSignals).toHaveBeenCalledTimes(1);
    expect(decisionSignalsApi.list).not.toHaveBeenCalled();
  });

  it('limits concurrent latest lookups for large portfolios', async () => {
    const positions = Array.from({ length: 10 }, (_, index) => makePosition({
      symbol: `AAPL${index}`,
      market: 'us',
      currency: 'USD',
      totalCost: 100 + index,
      marketValueBase: 120 + index,
    }));
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ positions }));
    let inFlight = 0;
    let maxInFlight = 0;
    getLatestDecisionSignals.mockImplementation(async () => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 5));
      inFlight -= 1;
      return { items: [], total: 0, page: 1, pageSize: 1 };
    });

    render(<PortfolioPage />);

    expect(await screen.findByText('AAPL0')).toBeInTheDocument();
    await waitFor(() => expect(getLatestDecisionSignals).toHaveBeenCalledTimes(10));
    await waitFor(() => expect(inFlight).toBe(0));
    expect(maxInFlight).toBeLessThanOrEqual(6);
  });

  it('submits manual analysis for a held position without exposing portfolio details in the UI call', async () => {
    getSnapshot.mockResolvedValueOnce(makeSnapshot({ fxStale: true, positions: [
      { symbol: 'HK00700', market: 'hk', currency: 'HKD', quantity: 10, avgCost: 400, totalCost: 4000, lastPrice: 420, marketValueBase: 4200, unrealizedPnlBase: 200, unrealizedPnlPct: 5, valuationCurrency: 'HKD', priceSource: 'history_close', priceDate: '2026-03-18', priceStale: true, priceAvailable: true },
    ] }));

    render(<PortfolioPage />);

    await waitForInitialLoad();

    const row = screen.getByText('HK00700').closest('tr');
    expect(row).not.toBeNull();
    fireEvent.click(within(row as HTMLTableRowElement).getByRole('button', { name: '分析' }));

    await waitFor(() => {
      expect(analyzePosition).toHaveBeenCalledWith('HK00700', {
        accountId: 1,
        analysisPhase: 'auto',
        force: false,
      });
    });
    expect(await screen.findByText('已提交 HK00700 分析任务：task-portfolio-1')).toBeInTheDocument();
  });

  it('prefers disabled feedback over empty-pair feedback when refresh is disabled', async () => {
    refreshFx.mockResolvedValueOnce({
      asOf: '2026-03-19',
      accountCount: 1,
      refreshEnabled: false,
      disabledReason: 'portfolio_fx_update_disabled',
      pairCount: 0,
      updatedCount: 0,
      staleCount: 0,
      errorCount: 0,
    });

    render(<PortfolioPage />);

    await waitForInitialLoad();

    fireEvent.click(screen.getByRole('button', { name: '刷新汇率' }));

    expect(await screen.findByText('汇率在线刷新已被禁用。')).toBeInTheDocument();
    expect(screen.queryByText('当前范围无可刷新的汇率对。')).not.toBeInTheDocument();
  });

  it('shows warning feedback when FX refresh still falls back to stale rates', async () => {
    refreshFx.mockResolvedValueOnce({
      asOf: '2026-03-19',
      accountCount: 1,
      pairCount: 2,
      updatedCount: 1,
      staleCount: 1,
      errorCount: 0,
    });

    render(<PortfolioPage />);

    await waitForInitialLoad();

    fireEvent.click(screen.getByRole('button', { name: '刷新汇率' }));

    expect(await screen.findByText(/stale\/fallback 汇率/)).toBeInTheDocument();
  });

  it('shows warning feedback when FX refresh returns online errors without stale pairs', async () => {
    refreshFx.mockResolvedValueOnce({
      asOf: '2026-03-19',
      accountCount: 1,
      pairCount: 1,
      updatedCount: 0,
      staleCount: 0,
      errorCount: 1,
    });

    render(<PortfolioPage />);

    await waitForInitialLoad();

    const snapshotCallsBeforeRefresh = getSnapshot.mock.calls.length;
    const riskCallsBeforeRefresh = getRisk.mock.calls.length;
    const tradeCallsBeforeRefresh = listTrades.mock.calls.length;

    fireEvent.click(screen.getByRole('button', { name: '刷新汇率' }));

    expect(await screen.findByText(/在线刷新未完全成功/)).toBeInTheDocument();
    await waitFor(() => expect(getSnapshot).toHaveBeenCalledTimes(snapshotCallsBeforeRefresh + 1));
    await waitFor(() => expect(getRisk).toHaveBeenCalledTimes(riskCallsBeforeRefresh + 1));
    expect(listTrades).toHaveBeenCalledTimes(tradeCallsBeforeRefresh);
    expect(listCashLedger).not.toHaveBeenCalled();
    expect(listCorporateActions).not.toHaveBeenCalled();
  });

  it('restores the button state and shows the existing error alert when FX refresh fails', async () => {
    refreshFx.mockRejectedValueOnce(
      createApiError(
        createParsedApiError({
          title: '刷新失败',
          message: '汇率服务暂时不可用',
        }),
      ),
    );

    render(<PortfolioPage />);

    await waitForInitialLoad();

    const refreshButton = screen.getByRole('button', { name: '刷新汇率' });
    fireEvent.click(refreshButton);

    const fxAlertTitle = await screen.findByText('刷新失败');
    expect(fxAlertTitle.closest('[role="alert"]')).toHaveTextContent('汇率服务暂时不可用');
    await waitFor(() => expect(screen.getByRole('button', { name: '刷新汇率' })).not.toBeDisabled());
  });

  it('does not keep success feedback when snapshot reload fails after FX refresh succeeds', async () => {
    getSnapshot
      .mockResolvedValueOnce(makeSnapshot({ fxStale: true }))
      .mockRejectedValueOnce(
        createApiError(
          createParsedApiError({
            title: '快照刷新失败',
            message: '无法加载最新持仓快照',
          }),
        ),
      );

    render(<PortfolioPage />);

    await waitForInitialLoad();

    fireEvent.click(screen.getByRole('button', { name: '刷新汇率' }));

    const fxAlertTitle = await screen.findByText('快照刷新失败');
    expect(fxAlertTitle.closest('[role="alert"]')).toHaveTextContent('无法加载最新持仓快照');
    await waitFor(() => expect(screen.queryByText('汇率已刷新，共更新 1 对。')).not.toBeInTheDocument());
    await waitFor(() => expect(screen.getByRole('button', { name: '刷新汇率' })).not.toBeDisabled());
  });

  it('drops late FX refresh results after switching to another account scope', async () => {
    getAccounts.mockResolvedValueOnce(makeAccounts([{ id: 1, name: 'Main' }, { id: 2, name: 'Alt' }]));
    getSnapshot.mockImplementation(async ({ accountId }: { accountId?: number } = {}) => {
      if (accountId === 2) {
        return makeSnapshot({ accountId: 2, fxStale: false });
      }
      return makeSnapshot({ accountId: accountId ?? 1, fxStale: true, accountCount: accountId ? 1 : 2 });
    });

    const pendingRefresh = deferredPromise<{
      asOf: string;
      accountCount: number;
      pairCount: number;
      updatedCount: number;
      staleCount: number;
      errorCount: number;
    }>();
    refreshFx.mockImplementationOnce(() => pendingRefresh.promise);

    render(<PortfolioPage />);

    await waitForInitialLoad();

    const accountSelect = screen.getAllByRole('combobox')[0];
    fireEvent.change(accountSelect, { target: { value: '1' } });
    await waitFor(() => expect(getSnapshot).toHaveBeenLastCalledWith({ accountId: 1, costMethod: 'fifo', includeRealtime: false }));

    fireEvent.click(screen.getByRole('button', { name: '刷新汇率' }));
    expect(await screen.findByRole('button', { name: '刷新中…' })).toBeDisabled();

    fireEvent.change(accountSelect, { target: { value: '2' } });
    await waitFor(() => expect(getSnapshot).toHaveBeenLastCalledWith({ accountId: 2, costMethod: 'fifo', includeRealtime: false }));
    await waitFor(() => expect(screen.getByRole('button', { name: '刷新汇率' })).not.toBeDisabled());

    const snapshotCallsAfterSwitch = getSnapshot.mock.calls.length;
    const riskCallsAfterSwitch = getRisk.mock.calls.length;

    await act(async () => {
      pendingRefresh.resolve({
        asOf: '2026-03-19',
        accountCount: 1,
        pairCount: 1,
        updatedCount: 1,
        staleCount: 0,
        errorCount: 0,
      });
      await pendingRefresh.promise;
    });

    expect(getSnapshot).toHaveBeenCalledTimes(snapshotCallsAfterSwitch);
    expect(getRisk).toHaveBeenCalledTimes(riskCallsAfterSwitch);
    expect(screen.queryByText('汇率已刷新，共更新 1 对。')).not.toBeInTheDocument();
  });

  it('drops late FX refresh results after switching cost method', async () => {
    const pendingRefresh = deferredPromise<{
      asOf: string;
      accountCount: number;
      pairCount: number;
      updatedCount: number;
      staleCount: number;
      errorCount: number;
    }>();
    refreshFx.mockImplementationOnce(() => pendingRefresh.promise);

    render(<PortfolioPage />);

    await waitForInitialLoad();

    const costMethodSelect = screen.getAllByRole('combobox')[1];

    fireEvent.click(screen.getByRole('button', { name: '刷新汇率' }));
    expect(await screen.findByRole('button', { name: '刷新中…' })).toBeDisabled();

    fireEvent.change(costMethodSelect, { target: { value: 'avg' } });
    await waitFor(() => expect(getSnapshot).toHaveBeenLastCalledWith({ accountId: undefined, costMethod: 'avg', includeRealtime: false }));
    await waitFor(() => expect(screen.getByRole('button', { name: '刷新汇率' })).not.toBeDisabled());

    const snapshotCallsAfterSwitch = getSnapshot.mock.calls.length;
    const riskCallsAfterSwitch = getRisk.mock.calls.length;

    await act(async () => {
      pendingRefresh.resolve({
        asOf: '2026-03-19',
        accountCount: 1,
        pairCount: 1,
        updatedCount: 1,
        staleCount: 0,
        errorCount: 0,
      });
      await pendingRefresh.promise;
    });

    expect(getSnapshot).toHaveBeenCalledTimes(snapshotCallsAfterSwitch);
    expect(getRisk).toHaveBeenCalledTimes(riskCallsAfterSwitch);
    expect(screen.queryByText('汇率已刷新，共更新 1 对。')).not.toBeInTheDocument();
  });

  it('deactivates the selected account from the account toolbar and reloads accounts', async () => {
    getAccounts
      .mockResolvedValueOnce(makeAccounts([{ id: 1, name: 'Main' }, { id: 2, name: 'Alt' }]))
      .mockResolvedValueOnce(makeAccounts([{ id: 2, name: 'Alt' }]));

    render(<PortfolioPage />);

    await waitForInitialLoad();

    const accountSelect = screen.getAllByRole('combobox')[0];
    fireEvent.change(accountSelect, { target: { value: '1' } });

    await waitFor(() => expect(getSnapshot).toHaveBeenLastCalledWith({ accountId: 1, costMethod: 'fifo', includeRealtime: false }));
    fireEvent.click(screen.getByRole('button', { name: '删除账户' }));

    const dialog = await screen.findByText('删除持仓账户');
    expect(dialog.closest('[role="dialog"]') ?? document.body).toHaveTextContent(
      '删除后该账户会从默认列表、快照、风险和录入入口隐藏',
    );
    fireEvent.click(screen.getByRole('button', { name: '确认删除' }));

    await waitFor(() => expect(deleteAccount).toHaveBeenCalledWith(1));
    await waitFor(() => expect(getAccounts).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByText('Main (#1)')).not.toBeInTheDocument());
    expect(screen.getByRole('option', { name: 'Alt (#2)' })).toBeInTheDocument();
  });

  it('renders the create-account form and close price label in zh-TW', async () => {
    getAccounts.mockResolvedValue(makeAccounts([]));
    getSnapshot.mockImplementation(async () => makeSnapshot({ fxStale: true, positions: [
      { symbol: 'HK00700', market: 'hk', currency: 'HKD', quantity: 10, avgCost: 400, totalCost: 4000, lastPrice: 420, marketValueBase: 4200, unrealizedPnlBase: 200, unrealizedPnlPct: 5, valuationCurrency: 'HKD', priceSource: 'history_close', priceDate: '2026-03-18', priceStale: false, priceAvailable: true },
    ] }));
    window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh-TW');
    render(
      <UiLanguageProvider>
        <PortfolioPage />
      </UiLanguageProvider>,
    );

    expect(await screen.findByRole('heading', { name: '新增帳戶' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('帳戶名稱（必填）')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '建立帳戶' })).toBeInTheDocument();
    expect(screen.getByText('手動輸入：交易')).toBeInTheDocument();
    expect(await screen.findByText('收盤價')).toBeInTheDocument();
    expect(screen.getByText('上一頁')).toBeInTheDocument();
    window.localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
  });

  it('renders the create-account and entry forms without Han characters in en', async () => {
    getAccounts.mockResolvedValue(makeAccounts([]));
    renderEnglishPage();

    const heading = await screen.findByRole('heading', { name: 'New account' });
    const createSection = heading.closest('section');
    expect(createSection).not.toBeNull();
    expect(createSection?.textContent).not.toMatch(/[\u3400-\u9fff]/);
    const placeholders = Array.from(createSection?.querySelectorAll('input') ?? []).map((input) => input.placeholder);
    expect(placeholders.join(' ')).not.toMatch(/[\u3400-\u9fff]/);
    expect(screen.getByPlaceholderText('Account name (required)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create account' })).toBeInTheDocument();

    const tradeForm = screen.getByPlaceholderText('Stock code (e.g. AAPL, HK00700, 2330.TW)').closest('form');
    expect(tradeForm?.textContent).not.toMatch(/[\u3400-\u9fff]/);
    expect(screen.getByText('Broker CSV import')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'huatai (Huatai)' })).toBeInTheDocument();
    window.localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
  });

  it('shows the FX missing badge with its pairs and marks the three totals as unconverted', async () => {
    getSnapshot.mockImplementation(async ({ accountId }: { accountId?: number } = {}) => ({
      ...makeSnapshot({ accountId, fxStale: true }),
      currency: 'USD',
      fxStatus: 'missing',
      fxMissingPairs: ['HKD/USD'],
    }));
    render(<PortfolioPage />);

    const summary = await screen.findByTestId('portfolio-summary');
    expect(await within(summary).findByText('汇率缺失')).toBeInTheDocument();
    expect(within(summary).getByTestId('fx-missing-pairs')).toHaveTextContent('HKD/USD');
    expect(within(summary).getAllByRole('img', { name: '含未换算金额（汇率缺失）' })).toHaveLength(3);
    expect(within(summary).getByText(/USD 3,000\.00/)).toBeInTheDocument();
  });

  it('preselects the snapshot currency in the new-account base currency select', async () => {
    getAccounts.mockResolvedValue(makeAccounts([]));
    getSnapshot.mockImplementation(async ({ accountId }: { accountId?: number } = {}) => ({
      ...makeSnapshot({ accountId, fxStale: false }),
      currency: 'USD',
      fxStatus: 'fresh',
      fxMissingPairs: [],
    }));
    render(<PortfolioPage />);

    const select = await screen.findByRole('combobox', { name: '基准币' });
    await waitFor(() => expect(select).toHaveValue('USD'));
    const options = Array.from(select.querySelectorAll('option')).map((option) => option.value);
    expect(options).toEqual(['USD', 'CNY', 'HKD', 'TWD', 'JPY', 'KRW']);
  });

  it('marks an empty account name in place with a field message', async () => {
    getAccounts.mockResolvedValue(makeAccounts([]));
    render(<PortfolioPage />);

    const name = await screen.findByPlaceholderText('账户名称（必填）');
    fireEvent.click(screen.getByRole('button', { name: '创建账户' }));

    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(name).toHaveAccessibleDescription('账户名称不能为空。');
    expect(createAccount).not.toHaveBeenCalled();
  });

  it('shows a failed account create as ApiErrorAlert with 重试 that resubmits current values, and toasts success', async () => {
    getAccounts.mockResolvedValue(makeAccounts([]));
    for (const toast of useToastStore.getState().toasts) dismissToast(toast.id);
    let release!: () => void;
    createAccount
      .mockReset()
      .mockRejectedValueOnce({ response: { status: 422, data: { detail: [
        { loc: ['body', 'base_currency'], msg: 'Value error, unsupported currency', type: 'value_error' },
      ] } } })
      .mockImplementationOnce(() => new Promise((resolve) => { release = () => resolve({ id: 5 }); }));
    render(<PortfolioPage />);

    const name = await screen.findByPlaceholderText('账户名称（必填）');
    fireEvent.change(name, { target: { value: 'Main' } });
    fireEvent.change(screen.getByRole('combobox', { name: '基准币' }), { target: { value: 'HKD' } });
    fireEvent.click(screen.getByRole('button', { name: '创建账户' }));

    const alert = (await screen.findByText('提交内容需要修正')).closest('[role="alert"]') as HTMLElement;
    // Validation category: our own wording first, the fix-the-fields next step, and the field marked invalid.
    expect(alert).toHaveTextContent('提交内容需要修正');
    expect(alert).toHaveTextContent('修正字段后再送出。');
    const currency = screen.getByRole('combobox', { name: '基准币' });
    expect(currency).toHaveAttribute('aria-invalid', 'true');
    // The rejected field shows our own 12px destructive message, linked through aria-describedby;
    // the backend wording stays in 详情.
    expect(currency).toHaveAccessibleDescription('请检查此字段的内容。');
    const fieldMessage = document.getElementById(currency.getAttribute('aria-describedby') as string);
    expect(fieldMessage).toHaveClass('text-xs', 'text-danger');
    expect(name).not.toHaveAttribute('aria-invalid');
    expect(name).not.toHaveAttribute('aria-describedby');
    expect(alert.querySelector('p')?.textContent).not.toContain('unsupported currency');
    expect(alert.querySelector('details')).toHaveTextContent('unsupported currency');

    fireEvent.change(screen.getByRole('combobox', { name: '基准币' }), { target: { value: 'USD' } });
    fireEvent.click(within(alert).getByRole('button', { name: '重试' }));
    await waitFor(() => expect(createAccount).toHaveBeenCalledTimes(2));
    expect(createAccount.mock.calls[1][0]).toEqual(expect.objectContaining({ name: 'Main', baseCurrency: 'USD' }));
    const submit = screen.getByRole('button', { name: /创建中/ });
    expect(submit).toHaveAttribute('aria-busy', 'true');

    await act(async () => release());
    await waitFor(() => expect(useToastStore.getState().toasts.map((toast) => toast.message)).toContain('账户创建成功，已自动切换到该账户。'));
    expect(screen.queryByText('提交内容需要修正')).not.toBeInTheDocument();
  });
});
