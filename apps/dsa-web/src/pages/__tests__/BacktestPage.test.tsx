import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UiLanguageProvider } from '../../contexts/UiLanguageContext';
import { UI_LANGUAGE_STORAGE_KEY } from '../../utils/uiLanguage';
import BacktestPage from '../BacktestPage';

const {
  mockGetResults,
  mockGetOverallPerformance,
  mockGetStockPerformance,
  mockRun,
} = vi.hoisted(() => ({
  mockGetResults: vi.fn(),
  mockGetOverallPerformance: vi.fn(),
  mockGetStockPerformance: vi.fn(),
  mockRun: vi.fn(),
}));

vi.mock('../../api/backtest', () => ({
  backtestApi: {
    getResults: mockGetResults,
    getOverallPerformance: mockGetOverallPerformance,
    getStockPerformance: mockGetStockPerformance,
    run: mockRun,
  },
}));

const basePerformance = {
  scope: 'overall',
  evalWindowDays: 10,
  engineVersion: 'test-engine',
  totalEvaluations: 3,
  completedCount: 2,
  insufficientCount: 1,
  longCount: 2,
  cashCount: 1,
  winCount: 1,
  lossCount: 1,
  neutralCount: 0,
  directionAccuracyPct: 66.7,
  winRatePct: 50,
  neutralRatePct: 0,
  avgStockReturnPct: 2.4,
  avgSimulatedReturnPct: 1.2,
  stopLossTriggerRate: 10,
  takeProfitTriggerRate: 20,
  ambiguousRate: 0,
  avgDaysToFirstHit: 3.5,
  adviceBreakdown: {},
  diagnostics: {},
};

const baseResultItem = {
  analysisHistoryId: 101,
  code: '600519',
  stockName: '贵州茅台',
  analysisDate: '2026-03-20',
  evalWindowDays: 10,
  engineVersion: 'test-engine',
  evalStatus: 'completed',
  operationAdvice: '继续持有',
  action: 'watch',
  actionLabel: '观望',
  trendPrediction: '震荡偏多',
  actualMovement: 'up',
  actualReturnPct: 3.8,
  directionExpected: 'long',
  directionCorrect: true,
  outcome: 'win',
  simulatedReturnPct: 3.8,
};

const originalMatchMedia = window.matchMedia;

function mockViewport(width: number) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => {
      const max = /max-width:\s*(\d+)px/.exec(query);
      const min = /min-width:\s*(\d+)px/.exec(query);
      const matches = max ? width <= Number(max[1]) : min ? width >= Number(min[1]) : false;
      return {
        matches,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      };
    }),
  });
}

afterEach(() => {
  Object.defineProperty(window, 'matchMedia', { writable: true, configurable: true, value: originalMatchMedia });
});

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  mockGetOverallPerformance.mockResolvedValue(basePerformance);
  mockGetStockPerformance.mockResolvedValue(null);
  mockGetResults.mockResolvedValue({
    total: 1,
    page: 1,
    limit: 20,
    items: [baseResultItem],
  });
  mockRun.mockResolvedValue({
    processed: 1,
    saved: 1,
    completed: 1,
    insufficient: 0,
    errors: 0,
  });
});

describe('BacktestPage', () => {
  function renderEnglishPage() {
    window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'en');
    render(
      <UiLanguageProvider>
        <BacktestPage />
      </UiLanguageProvider>,
    );
  }

  it('renders shared surface inputs and prediction tracking outputs', async () => {
    render(<BacktestPage />);

    const filterInput = await screen.findByPlaceholderText('按股票代码筛选（留空表示全部）');
    const windowInput = screen.getByPlaceholderText('10');

    expect(filterInput).toHaveClass('input-surface');
    expect(filterInput).toHaveClass('input-focus');
    expect(windowInput).toHaveClass('input-surface');
    expect(windowInput).toHaveClass('input-focus');

    expect(await screen.findByText('600519')).toBeInTheDocument();
    expect(screen.getByText('贵州茅台')).toBeInTheDocument();
    const resultRow = screen.getByText('600519').closest('tr');
    expect(resultRow).not.toBeNull();
    const rowScope = within(resultRow as HTMLElement);
    expect(rowScope.getByText('观望')).toBeInTheDocument();
    expect(rowScope.getByText('震荡偏多')).toBeInTheDocument();
    expect(rowScope.getByText('继续持有')).toBeInTheDocument();
    expect(rowScope.getByText('盈利')).toBeInTheDocument();
    expect(rowScope.getByText('已完成')).toBeInTheDocument();
    expect(rowScope.getByText('上涨')).toBeInTheDocument();
    expect(screen.getByText('窗口收益')).toBeInTheDocument();
    expect(rowScope.getByText('方向匹配')).toBeInTheDocument();
    expect(rowScope.getByText('做多')).toBeInTheDocument();
    expect(rowScope.getByText('是')).toBeInTheDocument();
    expect(screen.getByText('方向准确率')).toBeInTheDocument();
    expect(screen.getByText('平均模拟收益')).toBeInTheDocument();
  });

  it('falls back to the taxonomy label when backtest actionLabel is missing', async () => {
    mockGetResults.mockResolvedValueOnce({
      total: 1,
      page: 1,
      limit: 20,
      items: [
        {
          ...baseResultItem,
          action: 'watch',
          actionLabel: null,
        },
      ],
    });

    render(<BacktestPage />);

    const codeCell = await screen.findByText('600519');
    const resultRow = codeCell.closest('tr');
    expect(resultRow).not.toBeNull();
    const rowScope = within(resultRow as HTMLElement);
    expect(rowScope.getByText('观望')).toBeInTheDocument();
    expect(rowScope.getByText('继续持有')).toBeInTheDocument();
  });

  it('colours actual returns with market direction tokens (green up / red down)', async () => {
    mockGetResults.mockResolvedValueOnce({
      total: 3,
      page: 1,
      limit: 20,
      items: [
        { ...baseResultItem, analysisHistoryId: 201, code: '600001', actualReturnPct: 4.2, simulatedReturnPct: 0.5 },
        { ...baseResultItem, analysisHistoryId: 202, code: '600002', actualReturnPct: -2.4, simulatedReturnPct: 0.5, actualMovement: 'down', outcome: 'loss' },
        { ...baseResultItem, analysisHistoryId: 203, code: '600003', actualReturnPct: 0, simulatedReturnPct: 0.5, actualMovement: 'flat' },
      ],
    });

    render(<BacktestPage />);

    const upRow = (await screen.findByText('600001')).closest('tr') as HTMLElement;
    const downRow = screen.getByText('600002').closest('tr') as HTMLElement;
    expect(within(upRow).getByText('+4.2%')).toHaveClass('text-market-up');
    expect(within(downRow).getByText('\u22122.4%')).toHaveClass('text-market-down');
    const flatCell = within(screen.getByText('600003').closest('tr') as HTMLElement).getByText('0.0%');
    expect(flatCell).toHaveClass('text-muted-text');
    expect(flatCell).not.toHaveClass('text-market-up');
    expect(flatCell).not.toHaveClass('text-market-down');
  });

  it('shows the outcome as a colored word without a pill and the movement as a plain word', async () => {
    mockGetResults.mockResolvedValueOnce({
      total: 3,
      page: 1,
      limit: 20,
      items: [
        { ...baseResultItem, analysisHistoryId: 211, code: '600011' },
        { ...baseResultItem, analysisHistoryId: 212, code: '600012', actualReturnPct: -2.4, actualMovement: 'down', outcome: 'loss' },
        { ...baseResultItem, analysisHistoryId: 213, code: '600013', actualReturnPct: 0, actualMovement: 'flat', outcome: 'neutral' },
      ],
    });
    render(<BacktestPage />);

    await screen.findByText('600011');
    const rows = ['600011', '600012', '600013'].map((code) => screen.getByText(code).closest('tr') as HTMLElement);
    const expected: Array<[string, string, string]> = [
      ['盈利', 'text-success', '上涨'],
      ['亏损', 'text-danger', '下跌'],
      ['中性', 'text-warning', '持平'],
    ];
    rows.forEach((row, index) => {
      const [outcome, tone, movement] = expected[index];
      const outcomeWord = within(row).getByText(outcome);
      expect(outcomeWord).toHaveAttribute('data-outcome');
      expect(outcomeWord).toHaveClass(tone);
      expect(outcomeWord).not.toHaveClass('rounded-full');
      const movementWord = within(row).getByText(movement);
      expect(movementWord).toHaveClass('text-secondary-text');
      expect(movementWord).not.toHaveClass('rounded-full');
    });
    // Only the 6px status dots stay round; no pill badges remain in the rows.
    expect(document.querySelector('tbody .rounded-full:not([aria-hidden])')).toBeNull();
  });

  it('titles the document with the top bar page name', async () => {
    render(<BacktestPage />);
    await screen.findByText('600519');
    expect(document.title).toBe('回测 - DSA');
  });

  it('lays the eight-figure strip out as one row at 1180px and two rows of four at 768-1179px', async () => {
    mockViewport(1440);
    const { unmount } = render(<BacktestPage />);
    await waitFor(() => expect(document.querySelector('[data-figure-strip]')).not.toBeNull());
    const wide = document.querySelector('[data-figure-strip]') as HTMLElement;
    expect(wide).toHaveClass('md:grid-flow-col');
    expect(wide).not.toHaveClass('md:grid-cols-4');
    unmount();

    mockViewport(1024);
    render(<BacktestPage />);
    await waitFor(() => expect(document.querySelector('[data-figure-strip]')).not.toBeNull());
    expect(document.querySelector('[data-figure-strip]')).toHaveClass('md:grid-flow-row', 'md:grid-cols-4');
  });

  it('uses localized taxonomy labels before server labels in English UI mode', async () => {
    mockGetResults.mockResolvedValueOnce({
      total: 1,
      page: 1,
      limit: 20,
      items: [
        {
          ...baseResultItem,
          operationAdvice: 'continue holding',
          action: 'watch',
          actionLabel: '观望',
          trendPrediction: 'range-bound',
        },
      ],
    });

    renderEnglishPage();

    const codeCell = await screen.findByText('600519');
    const resultRow = codeCell.closest('tr');
    expect(resultRow).not.toBeNull();
    const rowScope = within(resultRow as HTMLElement);
    expect(rowScope.getByText('Watch')).toBeInTheDocument();
    expect(rowScope.getByText('continue holding')).toBeInTheDocument();
    expect(rowScope.queryByText('观望')).not.toBeInTheDocument();
  });

  it('keeps operation advice visible when backtest action fields are absent for multi-guard advice', async () => {
    mockGetResults.mockResolvedValueOnce({
      total: 1,
      page: 1,
      limit: 20,
      items: [
        {
          ...baseResultItem,
          operationAdvice: 'risk alert, avoid buying',
          action: null,
          actionLabel: null,
        },
      ],
    });

    render(<BacktestPage />);

    const codeCell = await screen.findByText('600519');
    const resultRow = codeCell.closest('tr');
    expect(resultRow).not.toBeNull();
    const rowScope = within(resultRow as HTMLElement);
    expect(rowScope.getByText('震荡偏多')).toBeInTheDocument();
    expect(rowScope.getByText('risk alert, avoid buying')).toBeInTheDocument();
    expect(rowScope.queryByText('回避')).not.toBeInTheDocument();
    expect(rowScope.queryByText('预警')).not.toBeInTheDocument();
  });

  it('renders backtest controls and result headings in English UI mode', async () => {
    renderEnglishPage();

    expect(await screen.findByRole('heading', { level: 1, name: 'Backtest' })).toHaveClass('sr-only');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);

    expect(await screen.findByPlaceholderText('Stock code (optional)')).toBeInTheDocument();
    expect(screen.getByText('Evaluation window')).toBeInTheDocument();
    expect(screen.getAllByText('Phase').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Run backtest' })).toBeInTheDocument();
    expect(screen.getByText('Window return')).toBeInTheDocument();
    expect(screen.getByText('Direction match')).toBeInTheDocument();
    expect(screen.getByText('Direction accuracy')).toBeInTheDocument();
    expect(screen.queryByText('运行回测')).not.toBeInTheDocument();
    expect(screen.queryByText('窗口收益')).not.toBeInTheDocument();
  });

  it('filters results with stock code, window, phase, and analysis date range when clicking Filter', async () => {
    render(<BacktestPage />);

    const filterInput = await screen.findByPlaceholderText('按股票代码筛选（留空表示全部）');
    const windowInput = screen.getByPlaceholderText('10');
    const phaseSelect = screen.getByDisplayValue('全部阶段');
    const fromInput = screen.getByLabelText('分析开始日期');
    const toInput = screen.getByLabelText('分析结束日期');

    fireEvent.change(filterInput, { target: { value: 'aapl' } });
    fireEvent.change(windowInput, { target: { value: '20' } });
    fireEvent.change(phaseSelect, { target: { value: 'intraday' } });
    fireEvent.change(fromInput, { target: { value: '2026-03-01' } });
    fireEvent.change(toInput, { target: { value: '2026-03-31' } });
    fireEvent.click(screen.getByRole('button', { name: '筛选' }));

    await waitFor(() => {
      expect(mockGetResults).toHaveBeenLastCalledWith({
        code: 'AAPL',
        evalWindowDays: 20,
        analysisDateFrom: '2026-03-01',
        analysisDateTo: '2026-03-31',
        analysisPhase: 'intraday',
        page: 1,
        limit: 20,
      });
      expect(mockGetStockPerformance).toHaveBeenLastCalledWith('AAPL', {
        evalWindowDays: 20,
        analysisDateFrom: '2026-03-01',
        analysisDateTo: '2026-03-31',
        analysisPhase: 'intraday',
      });
    });
  });

  it('runs a backtest and refreshes results using the shared filter values', async () => {
    mockRun.mockResolvedValueOnce({
      processed: 0,
      saved: 0,
      completed: 0,
      insufficient: 0,
      errors: 0,
      message: '未找到符合条件的历史分析记录',
      diagnostics: { emptyReason: 'no_matching_analysis' },
    });
    render(<BacktestPage />);

    const filterInput = await screen.findByPlaceholderText('按股票代码筛选（留空表示全部）');
    const windowInput = screen.getByPlaceholderText('10');
    const fromInput = screen.getByLabelText('分析开始日期');
    const toInput = screen.getByLabelText('分析结束日期');

    fireEvent.change(filterInput, { target: { value: '600519.SH' } });
    fireEvent.change(windowInput, { target: { value: '15' } });
    fireEvent.change(fromInput, { target: { value: '2026-03-01' } });
    fireEvent.change(toInput, { target: { value: '2026-03-31' } });
    fireEvent.click(screen.getByRole('button', { name: '运行回测' }));

    await waitFor(() => {
      expect(mockRun).toHaveBeenCalledWith({
        code: '600519.SH',
        force: undefined,
        minAgeDays: undefined,
        evalWindowDays: 15,
        analysisDateFrom: '2026-03-01',
        analysisDateTo: '2026-03-31',
      });
    });

    await waitFor(() => {
      expect(mockGetResults).toHaveBeenLastCalledWith({
        code: '600519.SH',
        evalWindowDays: 15,
        analysisDateFrom: '2026-03-01',
        analysisDateTo: '2026-03-31',
        analysisPhase: undefined,
        page: 1,
        limit: 20,
      });
      expect(mockGetStockPerformance).toHaveBeenLastCalledWith('600519.SH', {
        evalWindowDays: 15,
        analysisDateFrom: '2026-03-01',
        analysisDateTo: '2026-03-31',
        analysisPhase: undefined,
      });
    });

    expect(await screen.findByText('已处理:')).toBeInTheDocument();
    expect(screen.getByText('已保存:')).toBeInTheDocument();
    expect(screen.getByText('未找到符合条件的历史分析记录')).toBeInTheDocument();
  });

  it('uses backend-applied eval window when run input is empty', async () => {
    mockRun.mockResolvedValueOnce({
      processed: 0,
      saved: 0,
      completed: 0,
      insufficient: 0,
      errors: 0,
      appliedEvalWindowDays: 10,
      message: '未找到符合条件的历史分析记录',
      diagnostics: { emptyReason: 'no_matching_analysis' },
    });
    render(<BacktestPage />);

    const filterInput = await screen.findByPlaceholderText('按股票代码筛选（留空表示全部）');
    const windowInput = screen.getByPlaceholderText('10');
    const fromInput = screen.getByLabelText('分析开始日期');
    const toInput = screen.getByLabelText('分析结束日期');

    fireEvent.change(filterInput, { target: { value: '600519.SH' } });
    fireEvent.change(windowInput, { target: { value: '' } });
    fireEvent.change(fromInput, { target: { value: '2026-03-01' } });
    fireEvent.change(toInput, { target: { value: '2026-03-31' } });
    fireEvent.click(screen.getByRole('button', { name: '运行回测' }));

    await waitFor(() => {
      expect(mockRun).toHaveBeenCalledWith({
        code: '600519.SH',
        force: undefined,
        minAgeDays: undefined,
        evalWindowDays: undefined,
        analysisDateFrom: '2026-03-01',
        analysisDateTo: '2026-03-31',
      });
    });

    await waitFor(() => {
      expect(windowInput).toHaveValue(10);
      expect(mockGetResults).toHaveBeenLastCalledWith({
        code: '600519.SH',
        evalWindowDays: 10,
        analysisDateFrom: '2026-03-01',
        analysisDateTo: '2026-03-31',
        analysisPhase: undefined,
        page: 1,
        limit: 20,
      });
      expect(mockGetStockPerformance).toHaveBeenLastCalledWith('600519.SH', {
        evalWindowDays: 10,
        analysisDateFrom: '2026-03-01',
        analysisDateTo: '2026-03-31',
        analysisPhase: undefined,
      });
      expect(mockGetOverallPerformance).toHaveBeenLastCalledWith({
        evalWindowDays: 10,
        analysisDateFrom: '2026-03-01',
        analysisDateTo: '2026-03-31',
        analysisPhase: undefined,
      });
    });

    expect(await screen.findByText('未找到符合条件的历史分析记录')).toBeInTheDocument();
  });

  it('switches to next-day validation with the 1D shortcut', async () => {
    render(<BacktestPage />);

    await screen.findByPlaceholderText('按股票代码筛选（留空表示全部）');
    fireEvent.click(screen.getByRole('button', { name: '1 日验证' }));

    await waitFor(() => {
      expect(mockGetResults).toHaveBeenLastCalledWith({
        code: undefined,
        evalWindowDays: 1,
        analysisDateFrom: undefined,
        analysisDateTo: undefined,
        analysisPhase: undefined,
        page: 1,
        limit: 20,
      });
      expect(mockGetOverallPerformance).toHaveBeenLastCalledWith({
        evalWindowDays: 1,
        analysisDateFrom: undefined,
        analysisDateTo: undefined,
        analysisPhase: undefined,
      });
    });

    expect(screen.getByText('实际表现')).toBeInTheDocument();
    expect(screen.getByText('准确性')).toBeInTheDocument();
    expect(screen.getByText('1 日验证模式会用下一个交易日收盘表现校验 AI 预测。')).toBeInTheDocument();
  });
  it('shows overall and per-stock performance as figure strips led by the win rate', async () => {
    mockGetStockPerformance.mockResolvedValueOnce({ ...basePerformance, scope: 'stock', code: 'AAPL', winRatePct: 40, avgDaysToFirstHit: null });
    render(<BacktestPage />);

    const filterInput = await screen.findByPlaceholderText('按股票代码筛选（留空表示全部）');
    fireEvent.change(filterInput, { target: { value: 'aapl' } });
    fireEvent.click(screen.getByRole('button', { name: '筛选' }));

    await waitFor(() => {
      expect(document.querySelectorAll('[data-figure-strip]')).toHaveLength(2);
    });
    const strips = Array.from(document.querySelectorAll<HTMLElement>('[data-figure-strip]'));
    strips.forEach((strip) => {
      const lead = strip.querySelector<HTMLElement>('[data-figure-cell][data-lead="true"]');
      expect(lead).not.toBeNull();
      expect(within(lead as HTMLElement).getByText('胜率')).toBeInTheDocument();
      expect(strip.querySelectorAll('[data-lead="true"]')).toHaveLength(1);
      // 胜／败／平 keep a text label next to each status-colored count.
      expect(within(lead as HTMLElement).getByText('盈利')).toBeInTheDocument();
      expect(within(lead as HTMLElement).getByText('亏损')).toBeInTheDocument();
      expect(within(lead as HTMLElement).getByText('中性')).toBeInTheDocument();
    });
    expect(within(strips[0]).getByText('50.0%')).toBeInTheDocument();
    expect(within(strips[0]).getByText('+1.2%')).toHaveClass('text-market-up');
    expect(within(strips[1]).getByText('40.0%')).toBeInTheDocument();
    // A missing average is a grey em dash.
    const daysCell = within(strips[1]).getByText('平均命中天数').closest('[data-figure-cell]') as HTMLElement;
    expect(within(daysCell).getByText('—')).toHaveClass('text-muted-text');
  });

  it('exposes the 1D validation and force rerun toggles as pressed buttons', async () => {
    render(<BacktestPage />);

    await screen.findByPlaceholderText('按股票代码筛选（留空表示全部）');
    const oneDay = screen.getByRole('button', { name: '1 日验证' });
    const force = screen.getByRole('button', { name: '强制重跑' });
    expect(oneDay).toHaveAttribute('aria-pressed', 'false');
    expect(force).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(force);
    expect(force).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(force);
    expect(force).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(oneDay);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: '1 日验证' })).toHaveAttribute('aria-pressed', 'true');
    });
  });

  it('draws the toggles as selectable rows: hover never paints the pressed --hover fill', async () => {
    render(<BacktestPage />);

    await screen.findByPlaceholderText('按股票代码筛选（留空表示全部）');
    for (const name of ['1 日验证', '强制重跑']) {
      expect(screen.getByRole('button', { name })).toHaveClass('backtest-force-btn', 'selectable-row');
    }
    // The CSS side (no --hover fill on hover) is locked in tests/backtest-toggle-styles.test.ts.
  });

  it('shows a desk empty state with the next step when there are no results', async () => {
    mockGetResults.mockResolvedValue({ total: 0, page: 1, limit: 20, items: [] });
    render(<BacktestPage />);

    const nextStep = await screen.findByText('选择股票与日期后按「运行回测」。');
    expect(nextStep.closest('[data-variant]')).toHaveAttribute('data-variant', 'desk');
    expect(document.querySelector('[data-variant="default"]')).toBeNull();
  });

  it('renders two-line rows with every field at 360px', async () => {
    mockViewport(360);
    const items = Array.from({ length: 5 }, (_, index) => ({
      ...baseResultItem,
      analysisHistoryId: 300 + index,
      code: `60000${index}`,
      stockName: `股票${index}`,
      analysisDate: `2026-03-2${index}`,
      marketPhase: 'intraday',
      actualReturnPct: index === 1 ? -1.5 : 2.5,
      outcome: index === 1 ? 'loss' : 'win',
    }));
    mockGetResults.mockResolvedValue({ total: 5, page: 1, limit: 20, items });
    render(<BacktestPage />);

    await screen.findByText('600000');
    expect(document.querySelector('table')).toBeNull();
    const list = document.querySelector('ul[data-layout="list"]') as HTMLElement;
    const rows = within(list).getAllByRole('listitem');
    expect(rows).toHaveLength(5);
    rows.forEach((row, index) => {
      const lines = row.children;
      expect(lines).toHaveLength(2);
      const first = within(lines[0] as HTMLElement);
      const second = within(lines[1] as HTMLElement);
      expect(first.getByText(`60000${index}`)).toBeInTheDocument();
      expect(first.getByText(`股票${index}`)).toBeInTheDocument();
      expect(first.getByText(index === 1 ? '亏损' : '盈利')).toBeInTheDocument();
      expect(second.getByText(`2026-03-2${index}`)).toBeInTheDocument();
      expect(second.getByText('盘中')).toBeInTheDocument();
      expect(second.getByText('观望 / 震荡偏多 / 继续持有')).toBeInTheDocument();
      expect(second.getByText(index === 1 ? '−1.5%' : '+2.5%')).toBeInTheDocument();
      expect(second.getByText('上涨')).toBeInTheDocument();
      expect(second.getByText('做多')).toBeInTheDocument();
      expect(second.getByText('是')).toBeInTheDocument();
      expect(second.getByText('已完成')).toBeInTheDocument();
    });
  });

  it('labels the unable evaluation status in zh-TW', async () => {
    window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh-TW');
    mockGetResults.mockResolvedValue({ total: 1, page: 1, limit: 20, items: [{ ...baseResultItem, evalStatus: 'unable' }] });
    render(
      <UiLanguageProvider>
        <BacktestPage />
      </UiLanguageProvider>,
    );

    expect((await screen.findAllByText('無法評估')).length).toBeGreaterThan(0);
    expect(screen.queryByText('unable')).not.toBeInTheDocument();
  });
});
