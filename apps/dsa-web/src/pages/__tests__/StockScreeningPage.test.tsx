import type React from 'react';
import { act, fireEvent, render as rtlRender, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ScreeningHotspotDetail } from '../../api/screening';
import { UiLanguageProvider } from '../../contexts/UiLanguageContext';
import { UiLanguageToggle } from '../../components/i18n/UiLanguageToggle';
import { ShellSlotProvider, useShellSlotContent } from '../../components/layout/ShellSlotContext';
import StockScreeningPage from '../StockScreeningPage';
import { screeningExplanationQualityLabel, screeningExplanationSourceLabel } from '../../locales/featureText';

// The screening status lives in the shell top bar slot; render the slot next to the page.
const ShellSlotOutlet = () => {
  const slot = useShellSlotContent();
  return slot ? <div data-testid="shell-top-bar-slot">{slot}</div> : null;
};
const SlotWrapper = ({ children }: { children: React.ReactNode }) => (
  <ShellSlotProvider>
    <ShellSlotOutlet />
    {children}
  </ShellSlotProvider>
);
const render = (ui: React.ReactElement) => rtlRender(ui, { wrapper: SlotWrapper });

const {
  enableScreening,
  getHistory,
  getRun,
  getScreeningStatus,
  getHotspotDetail,
  getHotspots,
  getStrategies,
  getScreenTask,
  navigate,
  resetLastScreenResult,
  screenStocks,
  startScreenTask,
} = vi.hoisted(() => {
  let lastScreenResult: unknown = null;
  const screenStocks = vi.fn();
  const startScreenTask = vi.fn(async (payload: unknown) => {
    lastScreenResult = await screenStocks(payload);
    return {
      taskId: 'screen-task-1',
      traceId: 'screen-task-1',
      status: 'pending',
      message: 'Screening 选股任务已提交',
      strategy: 'dual_low',
      market: 'cn',
      maxResults: 3,
    };
  });
  const getScreenTask = vi.fn(async (taskId: string) => {
    void taskId;
    return {
      taskId: 'screen-task-1',
      traceId: 'screen-task-1',
      status: 'completed',
      progress: 100,
      message: '任务执行完成',
      result: lastScreenResult,
    };
  });
  return {
    enableScreening: vi.fn(),
    getHistory: vi.fn(),
    getRun: vi.fn(),
    getScreeningStatus: vi.fn(),
    getHotspotDetail: vi.fn(),
    getHotspots: vi.fn(),
    getStrategies: vi.fn(),
    getScreenTask,
    navigate: vi.fn(),
    resetLastScreenResult: () => {
      lastScreenResult = null;
    },
    screenStocks,
    startScreenTask,
  };
});

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => navigate,
  };
});

vi.mock('../../api/screening', () => ({
  screeningApi: {
    enable: () => enableScreening(),
    getStatus: () => getScreeningStatus(),
    getHotspotDetail: (payload: unknown) => getHotspotDetail(payload),
    getHotspots: (payload: unknown) => getHotspots(payload),
    getHistory: (payload: unknown) => getHistory(payload),
    getRun: (runId: string) => getRun(runId),
    getStrategies: () => getStrategies(),
    getScreenTask: (taskId: string) => getScreenTask(taskId),
    screen: (payload: unknown) => screenStocks(payload),
    startScreen: (payload: unknown) => startScreenTask(payload),
  },
}));

const mockStrategiesResponse = {
  enabled: true,
  strategies: [
    {
      id: 'dual_low',
      name: 'Dual Low',
      title: 'Dual Low',
      description: 'Low valuation strategy',
      category: 'value',
      tag: 'value',
      tags: ['value'],
      marketScope: ['cn'],
    },
  ],
  strategyCount: 1,
};

function createDeferred<T>() {
  let resolve: (value: T) => void = () => {};
  let reject: (reason?: unknown) => void = () => {};
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

describe('StockScreeningPage', () => {
  beforeEach(() => {
    enableScreening.mockReset();
    getHistory.mockReset();
    getRun.mockReset();
    getScreeningStatus.mockReset();
    getHotspotDetail.mockReset();
    getHotspots.mockReset();
    getStrategies.mockReset();
    getScreenTask.mockClear();
    navigate.mockReset();
    resetLastScreenResult();
    screenStocks.mockReset();
    startScreenTask.mockClear();
    getStrategies.mockResolvedValue(mockStrategiesResponse);
    getHotspotDetail.mockResolvedValue({
      enabled: true,
      provider: 'akshare',
      topic: 'AI算力',
      name: 'AI算力',
      canonicalTopic: '算力',
      summary: 'AI算力 盘中发酵。',
      qualityStatus: 'stale',
      missingFields: ['live_stocks'],
      fallbackUsed: true,
      stale: true,
      staleAgeHours: 2.5,
      sourceErrors: ['akshare timeout'],
      route: [{ title: '盘中发酵', description: '出现大笔买入。', source: 'eastmoney_board_change' }],
      stocks: [{
        code: '300000',
        name: '中际旭创',
        role: '核心龙头',
        hotStockScore: 88,
        source: 'last_good_cache.leader_stocks',
        sourceConfidence: 0.65,
        fallbackUsed: true,
      }],
      stockCount: 1,
    });
    getHotspots.mockResolvedValue({ enabled: true, provider: 'akshare', hotspots: [], hotspotCount: 0 });
    getHistory.mockResolvedValue({ runs: [] });
    getRun.mockRejectedValue(Object.assign(new Error('run not found'), {
      parsedError: {
        title: '选股任务不可恢复',
        code: 'screening_screen_task_not_found',
        message: '服务端没有找到这次选股任务，可能后端已重启或任务记录已清理，请重新运行选股。',
        rawMessage: 'screening_screen_task_not_found',
        category: 'http_error',
      },
    }));
    window.sessionStorage.clear();
  });

  it('updates disabled controls when the UI language changes', async () => {
    localStorage.setItem('dsa.uiLanguage', 'en');
    getScreeningStatus.mockResolvedValueOnce({ enabled: false, available: true });
    render(<UiLanguageProvider><UiLanguageToggle /><StockScreeningPage /></UiLanguageProvider>);
    expect(await screen.findByRole('button', { name: 'Enable screening' })).toBeEnabled();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Stock Screening');
    expect(screen.getByRole('button', { name: 'Run screening' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Switch UI language' }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: '简体' }));
    expect(screen.getByRole('button', { name: '开启选股' })).toBeEnabled();
    expect(getScreeningStatus).toHaveBeenCalledTimes(1);
    localStorage.removeItem('dsa.uiLanguage');
  });

  it('keeps implementation attribution and repeated guidance off the operation page', async () => {
    getScreeningStatus.mockResolvedValueOnce({ enabled: true, available: true });

    render(<StockScreeningPage />);

    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    expect(screen.queryByText(/AlphaSift/)).not.toBeInTheDocument();
    expect(screen.queryByText(/theme_heat/)).not.toBeInTheDocument();
    expect(screen.queryByText('实验功能与风险提示')).not.toBeInTheDocument();
    expect(screen.queryByText('选股结果')).not.toBeInTheDocument();
  });

  it('re-syncs enabled state when Screening availability check fails after config is enabled', async () => {
    getScreeningStatus
      .mockResolvedValueOnce({
        enabled: false,
        available: false,
      })
      .mockResolvedValueOnce({
        enabled: true,
        available: false,
      });
    enableScreening.mockRejectedValueOnce(new Error('选股功能不可用，请检查后端日志'));

    render(<StockScreeningPage />);

    expect((await screen.findAllByText('选股未开启')).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /运行选股/ })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: '开启选股' }));

    await waitFor(() => expect(getScreeningStatus).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByText('选股未开启')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: /运行选股/ })).toBeDisabled();
    expect(screen.getAllByText('选股功能不可用').length).toBeGreaterThan(0);
    expect(screen.getByText('选股功能不可用，请检查后端日志')).toBeInTheDocument();
  });

  it('does not offer activation before the configuration is known', async () => {
    const status = createDeferred<{ enabled: boolean; available: boolean }>();
    getScreeningStatus.mockReturnValueOnce(status.promise);
    render(<StockScreeningPage />);

    expect(screen.getByText('正在检查选股状态')).toBeInTheDocument();
    expect(screen.queryByText('选股未开启')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '开启选股' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /运行选股/ })).toBeDisabled();
    expect(getStrategies).not.toHaveBeenCalled();
    expect(getHotspots).not.toHaveBeenCalled();

    await act(async () => status.resolve({ enabled: false, available: true }));
    expect(screen.getByRole('button', { name: '开启选股' })).toBeEnabled();
    expect(enableScreening).not.toHaveBeenCalled();
  });

  it.each([false, true])('retries unknown status without changing configuration (enabled=%s)', async (enabled) => {
    const retry = createDeferred<{ enabled: boolean; available: boolean }>();
    getScreeningStatus.mockRejectedValueOnce(new Error('status unavailable')).mockReturnValueOnce(retry.promise);
    render(<StockScreeningPage />);

    expect(await screen.findByText('选股状态加载失败')).toBeInTheDocument();
    // The status text lives in the top bar slot, which updates one commit after the page.
    expect(await screen.findByText('选股状态未知')).toBeInTheDocument();
    expect(screen.queryByText('选股未开启')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '开启选股' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /运行选股/ })).toBeDisabled();
    expect(getHistory).not.toHaveBeenCalled();
    expect(getStrategies).not.toHaveBeenCalled();
    expect(getHotspots).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '重试' }));
    expect(screen.getByText('正在检查选股状态')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '重试' })).not.toBeInTheDocument();
    await act(async () => retry.resolve({ enabled, available: true }));
    expect(screen.queryByText('选股状态加载失败')).not.toBeInTheDocument();
    if (enabled) {
      expect(screen.getByText('选股已开启')).toBeInTheDocument();
      await waitFor(() => expect(getStrategies).toHaveBeenCalledTimes(1));
      expect(getHistory).toHaveBeenCalledTimes(1);
    } else {
      expect(screen.getByRole('button', { name: '开启选股' })).toBeEnabled();
      expect(getStrategies).not.toHaveBeenCalled();
    }
    expect(enableScreening).not.toHaveBeenCalled();
    expect(startScreenTask).not.toHaveBeenCalled();
  });

  it('keeps status unknown when enabling fails and configuration cannot be re-read', async () => {
    getScreeningStatus.mockResolvedValueOnce({ enabled: false, available: true })
      .mockRejectedValueOnce(new Error('status offline'));
    enableScreening.mockRejectedValueOnce(new Error('enable failed'));
    render(<StockScreeningPage />);
    fireEvent.click(await screen.findByRole('button', { name: '开启选股' }));
    expect(await screen.findByText('选股状态加载失败')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '开启选股' })).not.toBeInTheDocument();
    // The top bar slot status updates one commit after the page.
    await waitFor(() => expect(screen.queryByText('选股未开启')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: /运行选股/ })).toBeDisabled();
  });

  it('loads Screening hotspot themes on demand', async () => {
    getScreeningStatus.mockResolvedValueOnce({
      enabled: true,
      available: true,
    });
    getHotspots
      .mockResolvedValueOnce({
        enabled: true,
        provider: 'akshare',
        providerUsed: 'akshare',
        hotspots: [],
        hotspotCount: 0,
        cacheUsed: true,
        cachedAt: '2026-06-07T08:00:00Z',
      })
      .mockResolvedValueOnce({
        enabled: true,
        provider: 'akshare',
        providerUsed: 'akshare',
        hotspots: [
          {
            topic: 'AI算力',
            name: 'AI算力',
            heatScore: 88,
            trendScore: 12,
            persistenceScore: 66,
            changePct: 4.2,
            stage: '加速主升',
            sampleStockCount: 8,
            leaders: ['中际旭创', '工业富联'],
          },
        ],
        hotspotCount: 1,
      });

    render(<StockScreeningPage />);

    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    await waitFor(() => expect(getHotspots).toHaveBeenCalledWith({ provider: 'akshare', top: 12, refresh: false }));
    expect(getHotspotDetail).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /展开热点题材/ }));
    fireEvent.click(screen.getByRole('button', { name: /刷新热点题材/ }));

    await waitFor(() => expect(getHotspots).toHaveBeenCalledWith({ provider: 'akshare', top: 12, refresh: true }));
    fireEvent.click(await screen.findByRole('button', { name: /AI算力/ }));
    await waitFor(() => expect(getHotspotDetail).toHaveBeenCalledWith({ topic: 'AI算力', provider: 'akshare', refresh: false }));
    await waitFor(() => expect(screen.getAllByText('AI算力').length).toBeGreaterThan(0));
    expect(screen.getByText('强势领先')).toBeInTheDocument();
    // The strength label is a neutral badge: no market color.
    expect(screen.getByText('强势领先').className).not.toMatch(/market-(up|down)/);
    expect(screen.getAllByText(/中际旭创、工业富联/).length).toBeGreaterThan(0);
    expect(screen.getByText(/覆盖 8 股/)).toBeInTheDocument();
    expect(await screen.findByText('发酵时间线')).toBeInTheDocument();
    expect(screen.getByText('标准题材：算力')).toBeInTheDocument();
    expect(screen.getByText('质量 缓存')).toBeInTheDocument();
    expect(screen.getByText('缓存回退 2.5h')).toBeInTheDocument();
    expect(screen.getByText('详情数据已降级，展开查看原因')).toBeInTheDocument();
    expect(screen.getByText(/暂缺：实时概念股行情/)).toBeInTheDocument();
    expect(screen.getByText('热点明细请求超时')).toBeInTheDocument();
    expect(screen.getByText('盘中发酵')).toBeInTheDocument();
    expect(screen.getByText('概念股')).toBeInTheDocument();
    expect(screen.getByText('中际旭创')).toBeInTheDocument();
    expect(screen.queryByText(/last_good_cache|置信 65%/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '分析 中际旭创' }));
    expect(navigate).toHaveBeenCalledWith('/', {
      state: {
        stockCode: '300000',
        stockName: '中际旭创',
        autoAnalyze: true,
        selectionSource: 'screening_hotspot',
        skills: ['hot_theme'],
      },
    });
  });

  it('searches recent hotspot news only when requested and links the result', async () => {
    getScreeningStatus.mockResolvedValueOnce({ enabled: true, available: true });
    getHotspots.mockResolvedValueOnce({
      enabled: true,
      provider: 'akshare',
      hotspots: [{ topic: 'AI算力', name: 'AI算力', heatScore: 88 }],
      hotspotCount: 1,
    });
    getHotspotDetail
      .mockResolvedValueOnce({
        enabled: true,
        provider: 'akshare',
        topic: 'AI算力',
        route: [{ title: '盘中发酵', description: '概念股活跃。' }],
        stocks: [],
        stockCount: 0,
      })
      .mockResolvedValueOnce({
        enabled: true,
        provider: 'akshare',
        topic: 'AI算力',
        newsSearchRequested: true,
        newsSearchStatus: 'available',
        route: [{
          title: '算力产业链出现新催化',
          description: '近期订单与政策预期升温。',
          url: 'https://example.com/ai-news',
          searchResult: true,
        }],
        stocks: [],
        stockCount: 0,
      });

    render(<StockScreeningPage />);

    await screen.findByText('选股已开启');
    fireEvent.click(screen.getByRole('button', { name: /展开热点题材/ }));
    fireEvent.click(await screen.findByRole('button', { name: /AI算力/ }));
    await waitFor(() => expect(getHotspotDetail).toHaveBeenCalledTimes(1));

    fireEvent.click(await screen.findByRole('button', { name: '搜索最新消息' }));

    await waitFor(() => expect(getHotspotDetail).toHaveBeenLastCalledWith({
      topic: 'AI算力',
      provider: 'akshare',
      refresh: false,
      includeSearch: true,
    }));
    const link = await screen.findByRole('link', { name: '查看消息' });
    expect(link).toHaveAttribute('href', 'https://example.com/ai-news');

    getHotspotDetail.mockResolvedValueOnce({
      enabled: true,
      provider: 'akshare',
      topic: 'AI算力',
      newsSearchRequested: true,
      newsSearchStatus: 'unavailable',
      route: [{ title: '盘中发酵', description: '概念股活跃。' }],
      stocks: [],
      stockCount: 0,
    });
    fireEvent.click(screen.getByRole('button', { name: '搜索最新消息' }));

    expect(await screen.findByText('消息搜索失败，请稍后重试。')).toBeInTheDocument();
    expect(screen.getByText('盘中发酵')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: '查看消息' })).not.toBeInTheDocument();

    getHotspotDetail.mockResolvedValueOnce({
      enabled: true,
      provider: 'akshare',
      topic: 'AI算力',
      newsSearchRequested: true,
      newsSearchStatus: 'no_results',
      route: [{ title: '盘中发酵', description: '概念股活跃。' }],
      stocks: [],
      stockCount: 0,
    });
    fireEvent.click(screen.getByRole('button', { name: '搜索最新消息' }));

    expect(await screen.findByText('暂未搜到该题材近期的有效消息。')).toBeInTheDocument();
    expect(screen.queryByText('消息搜索失败，请稍后重试。')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /收起热点题材/ }));
    fireEvent.click(screen.getByRole('button', { name: /展开热点题材/ }));
    fireEvent.click(await screen.findByRole('button', { name: /AI算力/ }));

    await waitFor(() => expect(screen.queryByRole('link', { name: '查看消息' })).not.toBeInTheDocument());
    expect(screen.getByText('盘中发酵')).toBeInTheDocument();
    expect(getHotspotDetail).toHaveBeenCalledTimes(4);
  });

  it('renders hotspot details as user-facing Chinese without provider internals', async () => {
    getScreeningStatus.mockResolvedValueOnce({ enabled: true, available: true });
    getHotspots.mockResolvedValueOnce({
      enabled: true,
      provider: 'akshare',
      providerUsed: 'DsaEastMoneyHotspotProvider',
      hotspots: [{
        topic: '文字媒体',
        name: '文字媒体',
        heatScore: 100,
        stage: '初次异动',
        leaders: ['中文在线'],
      }],
      hotspotCount: 1,
    });
    getHotspotDetail.mockResolvedValueOnce({
      enabled: true,
      provider: 'akshare',
      topic: '文字媒体',
      name: '文字媒体',
      summary: '文字媒体 当前热点详情，热度 100.0，阶段 初次异动，核心股 中文在线，质量状态 available。',
      qualityStatus: 'available',
      fallbackUsed: true,
      cacheUsed: false,
      stale: false,
      sourceErrors: [
        'DsaEastMoneyHotspotProvider.stock_board_concept_cons_em: hotspot source DsaEastMoneyHotspotProvider.stock_board_concept_cons_em timed out after 20s',
      ],
      route: [{
        date: '2026-08-01',
        title: 'Current fermentation',
        description: '文字媒体 heat 100.0; stage 初次异动; leaders 中文在线',
        source: 'DsaEastMoneyHotspotProvider',
      }],
      stocks: [{
        code: '300364',
        name: '中文在线',
        role: 'laggard',
        hotStockScore: 35,
        source: 'DsaEastMoneyHotspotProvider.concept_constituents',
        sourceConfidence: 1,
      }],
      stockCount: 1,
    });

    render(<StockScreeningPage />);

    expect(await screen.findByRole('heading', { name: '选股' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /展开热点题材/ }));
    fireEvent.click(await screen.findByRole('button', { name: /文字媒体/ }));

    expect(await screen.findByText('文字媒体：热度 100.0，阶段 初次异动，核心股 中文在线。')).toBeInTheDocument();
    expect(screen.getByText('质量 可用')).toBeInTheDocument();
    expect(screen.getByText('备用数据源')).toBeInTheDocument();
    expect(screen.queryByText(/^缓存回退/)).not.toBeInTheDocument();
    expect(screen.getByText('当前发酵')).toBeInTheDocument();
    expect(screen.getByText('文字媒体热度 100.0，阶段 初次异动，核心股 中文在线。')).toBeInTheDocument();
    expect(screen.queryByText('详情数据已降级，展开查看原因')).not.toBeInTheDocument();
    expect(screen.queryByText('热点明细请求超时（20 秒）')).not.toBeInTheDocument();
    expect(screen.getByText('掉队')).toBeInTheDocument();
    expect(screen.getByText(/暂无行情/)).toBeInTheDocument();
    expect(screen.queryByText(/Current fermentation|quality status|available|DsaEastMoneyHotspotProvider|concept_constituents/)).not.toBeInTheDocument();
  });

  it('shows cached hotspot preview while full details are still loading', async () => {
    const detailRequest = createDeferred<ScreeningHotspotDetail>();
    getScreeningStatus.mockResolvedValueOnce({ enabled: true, available: true });
    getHotspots.mockResolvedValueOnce({
      enabled: true,
      provider: 'akshare',
      hotspots: [{
        topic: '机器人',
        name: '机器人',
        heatScore: 92,
        stage: '加速主升',
        leaders: ['拓斯达'],
        leaderStocks: [{ code: '300607', name: '拓斯达', role: '核心龙头', hotStockScore: 86 }],
        sampleStockCount: 1,
        qualityStatus: 'available',
      }],
      hotspotCount: 1,
    });
    getHotspotDetail.mockReturnValueOnce(detailRequest.promise);

    render(<StockScreeningPage />);

    await waitFor(() => expect(getHotspots).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: /展开热点题材/ }));
    fireEvent.click(await screen.findByRole('button', { name: /机器人/ }));

    expect(await screen.findByText('机器人：热度 92.0，阶段 加速主升，核心股 拓斯达。')).toBeInTheDocument();
    expect(screen.getByText('正在补充详情')).toBeInTheDocument();
    expect(screen.getAllByText('拓斯达').length).toBeGreaterThan(0);

    act(() => {
      detailRequest.resolve({
        enabled: true,
        provider: 'akshare',
        topic: '机器人',
        name: '机器人',
        summary: '机器人详情已更新。',
        route: [{ title: '盘中发酵', description: '概念股活跃度提升。' }],
        stocks: [{ code: '300607', name: '拓斯达', role: '核心龙头', hotStockScore: 86 }],
        stockCount: 1,
      });
    });
    await waitFor(() => expect(screen.queryByText('正在补充详情')).not.toBeInTheDocument());
    expect(screen.getByText('盘中发酵')).toBeInTheDocument();
  });

  it('localizes backend hotspot no-cache hint on initial load', async () => {
    getScreeningStatus.mockResolvedValueOnce({
      enabled: true,
      available: true,
    });
    getHotspots.mockResolvedValueOnce({
      enabled: true,
      provider: 'akshare',
      providerUsed: 'akshare',
      hotspots: [],
      hotspotCount: 0,
      message: 'No cached Screening hotspot snapshot. Click refresh to fetch live hotspots.',
    });

    render(<StockScreeningPage />);

    await waitFor(() => expect(getHotspots).toHaveBeenCalledTimes(1));
    expect(screen.queryByText('暂无热点缓存')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /展开热点题材/ }));
    expect(await screen.findByText('暂无热点缓存')).toBeInTheDocument();
    expect(screen.queryByText(/No cached Screening hotspot snapshot/)).not.toBeInTheDocument();
  });

  it('shows backend hotspot empty message before raw source diagnostics', async () => {
    getScreeningStatus.mockResolvedValueOnce({
      enabled: true,
      available: true,
    });
    getHotspots.mockResolvedValueOnce({
      enabled: true,
      provider: 'akshare',
      providerUsed: 'DsaEastMoneyHotspotProvider',
      hotspots: [],
      hotspotCount: 0,
      sourceErrors: ['eastmoney_hotspot_unavailable', "RemoteDisconnected('Remote end closed connection without response')"],
      message: '热点源连接中断，暂无可用缓存。',
    });

    render(<StockScreeningPage />);

    await waitFor(() => expect(getHotspots).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: /展开热点题材/ }));
    expect(await screen.findByText('热点源连接中断，暂无可用缓存。')).toBeInTheDocument();
    expect(screen.queryByText(/RemoteDisconnected/)).not.toBeInTheDocument();
  });

  it('prefers merged hotspot route summaries over raw timeline items', async () => {
    getScreeningStatus.mockResolvedValueOnce({
      enabled: true,
      available: true,
    });
    getHotspots.mockResolvedValueOnce({
      enabled: true,
      provider: 'akshare',
      providerUsed: 'akshare',
      hotspots: [{ topic: 'AI算力', name: 'AI算力', heatScore: 88, stage: '加速主升' }],
      hotspotCount: 1,
    });
    getHotspotDetail.mockResolvedValueOnce({
      enabled: true,
      provider: 'akshare',
      topic: 'AI算力',
      name: 'AI算力',
      summary: 'AI算力 当前热点详情。',
      route: [{ title: 'route-summary', description: 'compact route summary', source: 'news_search' }],
      timeline: [{ title: 'raw-timeline', description: 'full raw timeline text should stay hidden', source: 'raw_news' }],
      stocks: [],
      stockCount: 0,
    });

    render(<StockScreeningPage />);

    await waitFor(() => expect(getHotspots).toHaveBeenCalledWith({ provider: 'akshare', top: 12, refresh: false }));
    fireEvent.click(screen.getByRole('button', { name: /展开热点题材/ }));
    fireEvent.click(await screen.findByRole('button', { name: /AI算力/ }));

    expect(await screen.findByText('route-summary')).toBeInTheDocument();
    expect(screen.getByText('compact route summary')).toBeInTheDocument();
    expect(screen.queryByText('raw-timeline')).not.toBeInTheDocument();
    expect(screen.queryByText('full raw timeline text should stay hidden')).not.toBeInTheDocument();
  });

  it('uses prefetched hotspot details from the hotspot list response', async () => {
    getScreeningStatus.mockResolvedValueOnce({
      enabled: true,
      available: true,
    });
    getHotspots.mockResolvedValueOnce({
      enabled: true,
      provider: 'akshare',
      providerUsed: 'akshare',
      hotspots: [{ topic: 'Moly', name: 'Moly', heatScore: 96, stage: 'warming' }],
      hotspotCount: 1,
      details: {
        Moly: {
          enabled: true,
          provider: 'akshare',
          topic: 'Moly',
          name: 'Moly',
          summary: 'Moly event summary',
          route: [{ title: 'prefetched catalyst', description: 'substitution drove the theme', source: 'news_search' }],
          stocks: [{ code: '603799', name: 'Moly Leader', role: 'leader', hotStockScore: 90 }],
          stockCount: 1,
        },
      },
    });

    render(<StockScreeningPage />);

    await waitFor(() => expect(getHotspots).toHaveBeenCalledWith({ provider: 'akshare', top: 12, refresh: false }));
    fireEvent.click(screen.getByRole('button', { name: /展开热点题材/ }));
    fireEvent.click(await screen.findByRole('button', { name: /Moly/ }));

    expect(await screen.findByText('prefetched catalyst')).toBeInTheDocument();
    expect(screen.getByText('substitution drove the theme')).toBeInTheDocument();
    expect(screen.getByText('Moly Leader')).toBeInTheDocument();
    expect(getHotspotDetail).not.toHaveBeenCalled();
  });

  it('loads selected hotspot detail once when switching themes', async () => {
    getScreeningStatus.mockResolvedValueOnce({
      enabled: true,
      available: true,
    });
    getHotspots.mockResolvedValueOnce({
      enabled: true,
      provider: 'akshare',
      providerUsed: 'akshare',
      hotspots: [
        {
          topic: 'AI算力',
          name: 'AI算力',
          heatScore: 88,
          stage: '加速主升',
        },
        {
          topic: '机器人执行器',
          name: '机器人执行器',
          heatScore: 80,
          stage: '轮动扩散',
        },
      ],
      hotspotCount: 2,
    });

    render(<StockScreeningPage />);

    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    await waitFor(() => expect(getHotspots).toHaveBeenCalledWith({ provider: 'akshare', top: 12, refresh: false }));
    expect(getHotspotDetail).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /展开热点题材/ }));
    fireEvent.click(screen.getByRole('button', { name: /AI算力/ }));
    await waitFor(() => expect(getHotspotDetail).toHaveBeenCalledWith({ topic: 'AI算力', provider: 'akshare', refresh: false }));
    expect(getHotspotDetail).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /机器人执行器/ }));

    await waitFor(() =>
      expect(getHotspotDetail).toHaveBeenLastCalledWith({ topic: '机器人执行器', provider: 'akshare', refresh: false }),
    );
    await new Promise((resolve) => window.setTimeout(resolve, 0));
    expect(getHotspotDetail).toHaveBeenCalledTimes(2);
  });

  it('clears loaded hotspot detail while loading a different theme', async () => {
    getScreeningStatus.mockResolvedValueOnce({
      enabled: true,
      available: true,
    });
    getHotspots.mockResolvedValueOnce({
      enabled: true,
      provider: 'akshare',
      providerUsed: 'akshare',
      hotspots: [
        {
          topic: 'AI算力',
          name: 'AI算力',
          heatScore: 88,
          stage: '加速主升',
        },
        {
          topic: '机器人执行器',
          name: '机器人执行器',
          heatScore: 80,
          stage: '轮动扩散',
        },
      ],
      hotspotCount: 2,
    });

    const robotDetail = createDeferred<unknown>();
    getHotspotDetail
      .mockResolvedValueOnce({
        enabled: true,
        provider: 'akshare',
        topic: 'AI算力',
        name: 'AI算力',
        summary: 'AI算力 盘中发酵。',
        route: [{ title: '盘中发酵', description: '出现大笔买入。', source: 'eastmoney_board_change' }],
        stocks: [{ code: '300000', name: '中际旭创', role: '核心龙头', hotStockScore: 88 }],
        stockCount: 1,
      })
      .mockImplementationOnce(({ topic }: { topic: string }) => {
        if (topic === '机器人执行器') {
          return robotDetail.promise;
        }
        return Promise.reject(new Error(`unexpected topic: ${topic}`));
      });

    render(<StockScreeningPage />);

    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /展开热点题材/ }));
    fireEvent.click(await screen.findByRole('button', { name: /AI算力/ }));
    expect(await screen.findByText('盘中发酵')).toBeInTheDocument();
    expect(screen.getByText('中际旭创')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /机器人执行器/ }));

    await waitFor(() =>
      expect(getHotspotDetail).toHaveBeenLastCalledWith({ topic: '机器人执行器', provider: 'akshare', refresh: false }),
    );
    expect(screen.getAllByText('机器人执行器').length).toBeGreaterThan(0);
    expect(screen.getByText('正在补充详情')).toBeInTheDocument();
    expect(screen.getByText('当前发酵')).toBeInTheDocument();
    expect(screen.queryByText('盘中发酵')).not.toBeInTheDocument();
    expect(screen.queryByText('中际旭创')).not.toBeInTheDocument();

    await act(async () => {
      robotDetail.resolve({
        enabled: true,
        provider: 'akshare',
        topic: '机器人执行器',
        name: '机器人执行器',
        summary: '机器人执行器 继续发酵。',
        route: [{ title: '机器人发酵', description: '执行器链条扩散。', source: 'eastmoney_board_change' }],
        stocks: [{ code: '300111', name: '机器人龙头', role: '核心龙头', hotStockScore: 86 }],
        stockCount: 1,
      });
    });

    expect(await screen.findByText('机器人发酵')).toBeInTheDocument();
    expect(screen.getByText('机器人龙头')).toBeInTheDocument();
  });

  it('ignores stale hotspot detail responses when switching themes', async () => {
    getScreeningStatus.mockResolvedValueOnce({
      enabled: true,
      available: true,
    });
    getHotspots.mockResolvedValueOnce({
      enabled: true,
      provider: 'akshare',
      providerUsed: 'akshare',
      hotspots: [
        {
          topic: 'AI算力',
          name: 'AI算力',
          heatScore: 88,
          stage: '加速主升',
        },
        {
          topic: '机器人执行器',
          name: '机器人执行器',
          heatScore: 80,
          stage: '轮动扩散',
        },
      ],
      hotspotCount: 2,
    });

    const aiDetail = createDeferred<unknown>();
    const robotDetail = createDeferred<unknown>();
    getHotspotDetail.mockImplementation(({ topic }: { topic: string }) => {
      if (topic === 'AI算力') {
        return aiDetail.promise;
      }
      if (topic === '机器人执行器') {
        return robotDetail.promise;
      }
      return Promise.reject(new Error(`unexpected topic: ${topic}`));
    });

    render(<StockScreeningPage />);

    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /展开热点题材/ }));
    fireEvent.click(await screen.findByRole('button', { name: /AI算力/ }));
    await waitFor(() => expect(getHotspotDetail).toHaveBeenCalledWith({ topic: 'AI算力', provider: 'akshare', refresh: false }));

    fireEvent.click(screen.getByRole('button', { name: /机器人执行器/ }));

    await waitFor(() =>
      expect(getHotspotDetail).toHaveBeenLastCalledWith({ topic: '机器人执行器', provider: 'akshare', refresh: false }),
    );
    await act(async () => {
      robotDetail.resolve({
        enabled: true,
        provider: 'akshare',
        topic: '机器人执行器',
        name: '机器人执行器',
        summary: '机器人执行器 继续发酵。',
        route: [{ title: '机器人发酵', description: '执行器链条扩散。', source: 'eastmoney_board_change' }],
        stocks: [{ code: '300111', name: '机器人龙头', role: '核心龙头', hotStockScore: 86 }],
        stockCount: 1,
      });
    });

    expect(await screen.findByText('机器人发酵')).toBeInTheDocument();

    await act(async () => {
      aiDetail.resolve({
        enabled: true,
        provider: 'akshare',
        topic: 'AI算力',
        name: 'AI算力',
        summary: 'AI算力 旧响应。',
        route: [{ title: 'AI旧发酵', description: '旧请求晚到。', source: 'eastmoney_board_change' }],
        stocks: [{ code: '300000', name: '中际旭创', role: '核心龙头', hotStockScore: 88 }],
        stockCount: 1,
      });
    });

    expect(screen.getByText('机器人发酵')).toBeInTheDocument();
    expect(screen.getByText('机器人龙头')).toBeInTheDocument();
    expect(screen.queryByText('AI旧发酵')).not.toBeInTheDocument();
    expect(screen.queryByText('中际旭创')).not.toBeInTheDocument();
  });

  it('refreshes selected hotspot detail when refreshing the list retains the same topic', async () => {
    getScreeningStatus.mockResolvedValueOnce({
      enabled: true,
      available: true,
    });
    getHotspots
      .mockResolvedValueOnce({
        enabled: true,
        provider: 'akshare',
        providerUsed: 'akshare',
        hotspots: [
          {
            topic: 'AI算力',
            name: 'AI算力',
            heatScore: 88,
            stage: '加速主升',
          },
          {
            topic: '机器人执行器',
            name: '机器人执行器',
            heatScore: 80,
            stage: '轮动扩散',
          },
        ],
        hotspotCount: 2,
      })
      .mockResolvedValueOnce({
        enabled: true,
        provider: 'akshare',
        providerUsed: 'akshare',
        hotspots: [
          {
            topic: 'AI算力',
            name: 'AI算力',
            heatScore: 91,
            stage: '高位发酵',
          },
        ],
        hotspotCount: 1,
      });
    getHotspotDetail
      .mockResolvedValueOnce({
        enabled: true,
        provider: 'akshare',
        topic: 'AI算力',
        name: 'AI算力',
        summary: 'AI算力 盘中发酵。',
        route: [{ title: '盘中发酵', description: '出现大笔买入。', source: 'eastmoney_board_change' }],
        stocks: [{ code: '300000', name: '中际旭创', role: '核心龙头', hotStockScore: 88 }],
        stockCount: 1,
      })
      .mockResolvedValueOnce({
        enabled: true,
        provider: 'akshare',
        topic: 'AI算力',
        name: 'AI算力',
        summary: 'AI算力 刷新后发酵。',
        route: [{ title: '刷新后发酵', description: '榜单与详情来自同次刷新。', source: 'eastmoney_board_change' }],
        stocks: [{ code: '601138', name: '工业富联', role: '核心龙头', hotStockScore: 92 }],
        stockCount: 1,
      });

    render(<StockScreeningPage />);

    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /展开热点题材/ }));
    fireEvent.click(await screen.findByRole('button', { name: /AI算力/ }));
    await waitFor(() => expect(getHotspotDetail).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('button', { name: /刷新热点题材/ }));

    await waitFor(() => expect(getHotspots).toHaveBeenCalledWith({ provider: 'akshare', top: 12, refresh: true }));
    await waitFor(() => expect(getHotspotDetail).toHaveBeenLastCalledWith({
      topic: 'AI算力',
      provider: 'akshare',
      refresh: true,
    }));
    expect(await screen.findByText('刷新后发酵')).toBeInTheDocument();
    expect(screen.getByText('工业富联')).toBeInTheDocument();
    expect(screen.queryByText('盘中发酵')).not.toBeInTheDocument();
    expect(screen.queryByText('中际旭创')).not.toBeInTheDocument();
  });

  it('keeps existing hotspot cards when manual refresh fails', async () => {
    getScreeningStatus.mockResolvedValueOnce({
      enabled: true,
      available: true,
    });
    getHotspots
      .mockResolvedValueOnce({
        enabled: true,
        provider: 'akshare',
        providerUsed: 'akshare',
        hotspots: [
          {
            topic: 'AI算力',
            name: 'AI算力',
            heatScore: 88,
            trendScore: 12,
            persistenceScore: 66,
            changePct: 4.2,
            stage: '加速主升',
            sampleStockCount: 8,
            leaders: ['中际旭创', '工业富联'],
          },
        ],
        hotspotCount: 1,
      })
      .mockRejectedValueOnce(new Error('manual refresh failed'));

    render(<StockScreeningPage />);

    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /展开热点题材/ }));
    expect(await screen.findByText('强势领先')).toBeInTheDocument();
    expect(screen.getByText(/中际旭创、工业富联/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /刷新热点题材/ }));

    await waitFor(() => expect(getHotspots).toHaveBeenCalledWith({ provider: 'akshare', top: 12, refresh: true }));
    expect(await screen.findByText(/manual refresh failed/)).toBeInTheDocument();
    expect(screen.getByText('强势领先')).toBeInTheDocument();
    expect(screen.getByText(/中际旭创、工业富联/)).toBeInTheDocument();
    expect(screen.queryByText(/点击刷新后会拉取热点概念/)).not.toBeInTheDocument();
  });

  it('shows input strategy when strategy is not in preset list', async () => {
    getScreeningStatus.mockResolvedValueOnce({
      enabled: true,
      available: true,
    });
    screenStocks.mockResolvedValue({
      enabled: true,
      candidates: [],
      candidateCount: 0,
    });

    render(<StockScreeningPage />);

    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('策略'), {
      target: { value: '__custom_strategy__' },
    });
    fireEvent.change(screen.getByLabelText('自定义策略 ID'), {
      target: { value: 'custom_strategy_alpha' },
    });

    expect(screen.getByDisplayValue('custom_strategy_alpha')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /运行选股/ }));
    await waitFor(() => expect(screenStocks).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByText(/自定义策略 \(custom_strategy_alpha\)/)).toBeInTheDocument());
  });

  it('labels built-in strategies by id in Traditional Chinese and keeps backend text for unknown ids', async () => {
    localStorage.setItem('dsa.uiLanguage', 'zh-TW');
    getScreeningStatus.mockResolvedValueOnce({ enabled: true, available: true });
    getStrategies.mockResolvedValueOnce({
      enabled: true,
      strategies: [
        { id: 'dual_low', name: '双低选股', description: '偏稳健的低估值筛选策略', category: 'value' },
        { id: 'my_custom_screen', name: '我的选股', description: '自订说明', category: 'value' },
      ],
      strategyCount: 2,
    });

    render(<UiLanguageProvider><StockScreeningPage /></UiLanguageProvider>);

    expect(await screen.findByRole('option', { name: '雙低選股' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: '双低选股' })).not.toBeInTheDocument();
    expect(screen.getByRole('option', { name: '我的选股' })).toBeInTheDocument();
    expect(screen.getByText(/^偏穩健的低估值篩選策略，疊加當日活躍度與形態確認/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('策略'), { target: { value: 'my_custom_screen' } });
    expect(await screen.findByText('自订说明')).toBeInTheDocument();
    localStorage.removeItem('dsa.uiLanguage');
  });

  it('uses supported Screening strategy ids and cn market', async () => {
    getStrategies.mockResolvedValueOnce({
      enabled: true,
      strategies: [
        { id: 'balanced_alpha', name: '平衡选股', description: 'desc', category: '框架' },
        { id: 'capital_heat', name: '资金热度', description: 'desc', category: '动量' },
        { id: 'dual_low', name: '双低', description: 'desc', category: '价值' },
        { id: 'oversold_reversal', name: '超跌', description: 'desc', category: '反转' },
        { id: 'shrink_pullback', name: '缩量回踩', description: 'desc', category: '趋势' },
      ],
      strategyCount: 5,
    });
    getScreeningStatus.mockResolvedValueOnce({
      enabled: true,
      available: true,
    });
    screenStocks.mockResolvedValue({
      enabled: true,
      candidates: [],
      candidateCount: 0,
    });

    render(<StockScreeningPage />);

    expect(await screen.findByText('选股已开启')).toBeInTheDocument();

    const marketSelect = screen.getByLabelText('市场') as HTMLSelectElement;
    expect(Array.from(marketSelect.options).map((option) => option.value)).toEqual(['cn']);

    const strategySelect = screen.getByLabelText('策略') as HTMLSelectElement;
    expect(Array.from(strategySelect.options).map((option) => option.textContent)).toEqual([
      '平衡选股',
      '资金热度',
      '双低',
      '超跌',
      '缩量回踩',
      '自定义策略…',
    ]);

    ['balanced_alpha', 'capital_heat', 'oversold_reversal', 'shrink_pullback'].forEach((id) => {
      fireEvent.change(strategySelect, { target: { value: id } });
      expect(strategySelect.value).toBe(id);
    });

    fireEvent.click(screen.getByRole('button', { name: /运行选股/ }));
    await waitFor(() => expect(screenStocks).toHaveBeenCalledTimes(1));
    expect(screenStocks).toHaveBeenCalledWith({
      market: 'cn',
      strategy: 'shrink_pullback',
      maxResults: 3,
    });
  });

  it('clears previous screening candidates when strategy changes', async () => {
    getStrategies.mockResolvedValueOnce({
      enabled: true,
      strategies: [
        { id: 'dual_low', name: '双低选股', description: 'desc', category: '价值' },
        { id: 'capital_heat', name: '资金热度', description: 'desc', category: '动量' },
      ],
      strategyCount: 2,
    });
    getScreeningStatus.mockResolvedValueOnce({
      enabled: true,
      available: true,
    });
    screenStocks.mockResolvedValueOnce({
      enabled: true,
      candidates: [
        {
          rank: 1,
          code: '000001',
          name: '旧策略股票',
          score: 88.5,
          reason: 'old result',
          raw: {},
        },
      ],
      candidateCount: 1,
    });
    render(<StockScreeningPage />);

    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /运行选股/ }));

    expect(await screen.findByText('旧策略股票')).toBeInTheDocument();
    expect(screen.getByText('选股完成')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('策略'), { target: { value: 'capital_heat' } });

    expect(screen.queryByText('旧策略股票')).not.toBeInTheDocument();
    expect(screen.queryByText('选股完成')).not.toBeInTheDocument();
    expect(screen.getByLabelText('策略')).toHaveValue('capital_heat');
  });

  it('hands a screening candidate to DSA analysis with mapped skills', async () => {
    getStrategies.mockResolvedValueOnce({
      enabled: true,
      strategies: [
        {
          id: 'dual_low',
          name: '双低选股',
          description: 'desc',
          category: '价值',
          analysisSkills: ['growth_quality'],
        },
      ],
      strategyCount: 1,
    });
    getScreeningStatus.mockResolvedValueOnce({
      enabled: true,
      available: true,
    });
    screenStocks.mockResolvedValueOnce({
      enabled: true,
      candidates: [
        {
          rank: 1,
          code: '600519',
          name: '贵州茅台',
          score: 88.5,
          reason: '候选摘要',
          raw: {},
        },
      ],
      candidateCount: 1,
    });

    render(<StockScreeningPage />);

    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /运行选股/ }));
    expect(await screen.findByText('贵州茅台')).toBeInTheDocument();
    const expandButton = screen.queryByRole('button', { name: '展开查看' });
    if (expandButton) {
      fireEvent.click(expandButton);
    }
    fireEvent.click(screen.getByRole('button', { name: '进一步深度分析' }));

    expect(navigate).toHaveBeenCalledWith('/', {
      state: {
        stockCode: '600519',
        stockName: '贵州茅台',
        autoAnalyze: true,
        selectionSource: 'screening_result',
        skills: ['growth_quality'],
      },
    });
  });

  it('restores an in-flight screening task after remounting the page', async () => {
    getScreeningStatus.mockResolvedValue({
      enabled: true,
      available: true,
    });
    screenStocks.mockResolvedValueOnce({
      enabled: true,
      candidates: [
        {
          rank: 1,
          code: '000001',
          name: '恢复后的候选',
          score: 88.5,
          reason: 'restored result',
          raw: {},
        },
      ],
      candidateCount: 1,
    });
    getScreenTask
      .mockResolvedValueOnce({
        taskId: 'screen-task-1',
        traceId: 'screen-task-1',
        status: 'processing',
        progress: 35,
        message: '正在执行 Screening 选股',
        result: null,
      })
      .mockResolvedValueOnce({
        taskId: 'screen-task-1',
        traceId: 'screen-task-1',
        status: 'completed',
        progress: 100,
        message: '任务执行完成',
        result: {
          enabled: true,
          candidates: [
            {
              rank: 1,
              code: '000001',
              name: '恢复后的候选',
              score: 88.5,
              reason: 'restored result',
              raw: {},
            },
          ],
          candidateCount: 1,
        },
      });

    const firstRender = render(<StockScreeningPage />);

    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /运行选股/ }));

    expect(await screen.findByText('选股运行中')).toBeInTheDocument();
    expect(window.sessionStorage.getItem('dsa.screening.activeScreenTask.v1')).toContain('screen-task-1');

    firstRender.unmount();
    render(<StockScreeningPage />);

    expect(await screen.findByText('恢复后的候选')).toBeInTheDocument();
    expect(screen.getByText('选股完成')).toBeInTheDocument();
    // 方案A：任务完成后保留 runId（而非清空），刷新后可从 history API 恢复
    expect(window.sessionStorage.getItem('dsa.screening.activeScreenTask.v1')).toContain('screen-task-1');
  });

  it('keeps a restored screening task recoverable when status polling times out', async () => {
    getScreeningStatus.mockResolvedValue({
      enabled: true,
      available: true,
    });
    window.sessionStorage.setItem('dsa.screening.activeScreenTask.v1', JSON.stringify({
      taskId: 'screen-task-1',
      market: 'cn',
      strategy: 'dual_low',
      maxResults: 3,
    }));
    getScreenTask.mockRejectedValueOnce(Object.assign(new Error('timeout of 30000ms exceeded'), {
      code: 'ECONNABORTED',
    }));

    render(<StockScreeningPage />);

    await waitFor(() => expect(getScreenTask).toHaveBeenCalledTimes(1));
    expect(screen.getByText('选股运行中')).toBeInTheDocument();
    expect(screen.getByText('选股任务仍在后台运行，状态轮询暂时超时，将自动重试。')).toBeInTheDocument();
    expect(screen.queryByText(/连接上游服务超时/)).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem('dsa.screening.activeScreenTask.v1')).toContain('screen-task-1');
  });

  it.each(['zh', 'en'])('clears an expired task and explains how to recover in %s', async (language) => {
    localStorage.setItem('dsa.uiLanguage', language);
    getScreeningStatus.mockResolvedValue({
      enabled: true,
      available: true,
    });
    window.sessionStorage.setItem('dsa.screening.activeScreenTask.v1', JSON.stringify({
      taskId: 'screen-task-1',
      market: 'cn',
      strategy: 'dual_low',
      maxResults: 3,
    }));
    getScreenTask.mockRejectedValueOnce({
      response: { status: 404, data: { detail: { error: 'screening_screen_task_not_found', message: 'Task expired' } } },
    });

    render(<UiLanguageProvider><StockScreeningPage /></UiLanguageProvider>);

    await waitFor(() => expect(getScreenTask).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(language === 'zh' ? /选股任务不可恢复/ : /server could not find this task/)).toBeInTheDocument();
    expect(screen.queryByText(language === 'zh' ? '选股运行中' : 'Screening in progress')).not.toBeInTheDocument();
    // 不可恢复分支必须清理持久化恢复状态，避免刷新后反复恢复同一条失效任务
    expect(window.sessionStorage.getItem('dsa.screening.activeScreenTask.v1')).toBeNull();
    localStorage.removeItem('dsa.uiLanguage');
  });

  it('keeps the persisted recovery state and history visible after filters change', async () => {
    getScreeningStatus.mockResolvedValue({
      enabled: true,
      available: true,
    });
    screenStocks.mockResolvedValueOnce({
      enabled: true,
      candidates: [
        {
          rank: 1,
          code: '000001',
          name: '旧筛选条件下的候选',
          score: 88.5,
          reason: 'old filter result',
          raw: {},
        },
      ],
      candidateCount: 1,
      runId: 'run-1',
    });

    render(<StockScreeningPage />);

    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /运行选股/ }));

    expect(await screen.findByText('旧筛选条件下的候选')).toBeInTheDocument();
    expect(window.sessionStorage.getItem('dsa.screening.activeScreenTask.v1')).toContain('run-1');

    // 修改筛选条件（返回数量 3 -> 5）：当前结果视图清空，但持久化恢复状态必须保留
    fireEvent.change(screen.getByRole('spinbutton', { name: /返回数量/ }), { target: { value: '5' } });
    expect(screen.queryByText('旧筛选条件下的候选')).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem('dsa.screening.activeScreenTask.v1')).toContain('run-1');

    // 历史记录区块仍然可见（筛选条件切换不影响历史可获取性）
    expect(screen.getByText('历史记录')).toBeInTheDocument();
  });

  it('shows the screening conditions on each history entry', async () => {
    getScreeningStatus.mockResolvedValue({
      enabled: true,
      available: true,
    });
    getHistory.mockResolvedValue({
      enabled: true,
      runs: [
        {
          runId: 'run-1',
          strategy: 'dual_low',
          market: 'cn',
          candidateCount: 3,
          snapshotCount: 50,
          llmRanked: true,
          createdAt: '2026-08-05T10:00:00Z',
        },
      ],
      runCount: 1,
    });

    render(<StockScreeningPage />);

    // 历史条目展示筛选条件：策略中文名 + 市场标签 + 返回数量（该次 run 实际候选数）
    expect(await screen.findByText(/返回 3 只/)).toBeInTheDocument();
    expect(screen.getAllByText('Dual Low').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('A 股').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/快照 50/)).toBeInTheDocument();
    expect(screen.getByText(/智能重排/)).toBeInTheDocument();
  });

  it('syncs strategy and market context when opening a history run', async () => {
    getScreeningStatus.mockResolvedValue({
      enabled: true,
      available: true,
    });
    getHistory.mockResolvedValue({
      enabled: true,
      runs: [
        {
          runId: 'run-1',
          strategy: 'capital_heat',
          market: 'cn',
          candidateCount: 3,
          snapshotCount: 50,
          llmRanked: true,
          createdAt: '2026-08-05T10:00:00Z',
        },
      ],
      runCount: 1,
    });
    getRun.mockResolvedValue({
      runId: 'run-1',
      strategy: 'capital_heat',
      market: 'cn',
      candidateCount: 3,
      enabled: true,
      result: {
        enabled: true,
        candidates: [
          {
            rank: 1,
            code: '00700',
            name: '腾讯控股',
            score: 88.5,
            reason: '热度因子领先',
            amount: 1042000000,
            factorScores: { heat: 92 },
            raw: {},
          },
        ],
        candidateCount: 1,
        snapshotCount: 50,
        afterFilterCount: 10,
        llmRanked: true,
      },
    });

    render(<StockScreeningPage />);

    // 点击历史记录中的 run 条目（策略 capital_heat，与当前表单默认 dual_low 不同）
    fireEvent.click(await screen.findByText('capital_heat'));

    // 结果区上下文同步为该历史 run 的策略与市场
    expect(await screen.findByText(/自定义策略 \(capital_heat\) · A 股/)).toBeInTheDocument();
    expect(getRun).toHaveBeenCalledWith('run-1');
  });

  it('ignores stale history-detail responses when switching runs quickly', async () => {
    getScreeningStatus.mockResolvedValue({
      enabled: true,
      available: true,
    });
    getHistory.mockResolvedValue({
      enabled: true,
      runs: [
        {
          runId: 'run-a',
          strategy: 'capital_heat',
          market: 'cn',
          candidateCount: 1,
          createdAt: '2026-08-05T10:00:00Z',
        },
        {
          runId: 'run-b',
          strategy: 'dual_low',
          market: 'cn',
          candidateCount: 1,
          createdAt: '2026-08-06T10:00:00Z',
        },
      ],
      runCount: 2,
    });
    const runADetail = createDeferred<unknown>();
    const runBDetail = createDeferred<unknown>();
    getRun.mockImplementation((runId: string) => {
      if (runId === 'run-a') {
        return runADetail.promise;
      }
      if (runId === 'run-b') {
        return runBDetail.promise;
      }
      return Promise.reject(new Error(`unexpected runId: ${runId}`));
    });

    render(<StockScreeningPage />);

    // 先点 run-a（capital_heat，请求挂起），再点 run-b（dual_low）
    fireEvent.click(await screen.findByText('capital_heat'));
    fireEvent.click(screen.getByRole('button', { name: /Dual Low/ }));
    await waitFor(() => expect(getRun).toHaveBeenLastCalledWith('run-b'));

    // run-b 先返回：结果区展示 dual_low 上下文
    await act(async () => {
      runBDetail.resolve({
        runId: 'run-b',
        strategy: 'dual_low',
        market: 'cn',
        candidateCount: 1,
        enabled: true,
        result: {
          enabled: true,
          candidates: [
            {
              rank: 1,
              code: '000001',
              name: '平安银行',
              score: 88.5,
              reason: '双低策略',
              amount: 1042000000,
              factorScores: { value: 92 },
              raw: {},
            },
          ],
          candidateCount: 1,
          snapshotCount: 50,
          afterFilterCount: 10,
          llmRanked: true,
        },
      });
    });
    expect(await screen.findByText(/Dual Low · A 股/)).toBeInTheDocument();

    // run-a 迟到返回：不得覆盖 run-b 的结果与上下文
    await act(async () => {
      runADetail.resolve({
        runId: 'run-a',
        strategy: 'capital_heat',
        market: 'cn',
        candidateCount: 1,
        enabled: true,
        result: {
          enabled: true,
          candidates: [
            {
              rank: 1,
              code: '00700',
              name: '腾讯控股',
              score: 90,
              reason: '热度因子领先',
              amount: 1042000000,
              factorScores: { heat: 92 },
              raw: {},
            },
          ],
          candidateCount: 1,
          snapshotCount: 50,
          afterFilterCount: 10,
          llmRanked: true,
        },
      });
    });
    expect(screen.getByText(/Dual Low · A 股/)).toBeInTheDocument();
    expect(screen.queryByText(/自定义策略 \(capital_heat\)/)).not.toBeInTheDocument();
    expect(screen.queryByText('腾讯控股')).not.toBeInTheDocument();
  });

  it('ignores late auto-restore responses after the user manually picks a history run', async () => {
    getScreeningStatus.mockResolvedValue({
      enabled: true,
      available: true,
    });
    // 持久化 run-a：挂载时会触发自动恢复的 getRun('run-a')
    window.sessionStorage.setItem('dsa.screening.activeScreenTask.v1', JSON.stringify({
      taskId: 'task-a',
      runId: 'run-a',
      strategy: 'capital_heat',
      market: 'cn',
      maxResults: 3,
    }));
    getHistory.mockResolvedValue({
      enabled: true,
      runs: [
        {
          runId: 'run-b',
          strategy: 'dual_low',
          market: 'cn',
          candidateCount: 1,
          createdAt: '2026-08-05T10:00:00Z',
        },
      ],
      runCount: 1,
    });

    const runA = createDeferred();
    getRun.mockImplementation((runId: string) => {
      if (runId === 'run-a') {
        return runA.promise;
      }
      return Promise.resolve({
        runId: 'run-b',
        strategy: 'dual_low',
        market: 'cn',
        candidateCount: 1,
        enabled: true,
        result: {
          enabled: true,
          candidates: [
            {
              rank: 1,
              code: '600000',
              name: '浦发银行',
              score: 88,
              reason: '低估值',
              amount: 1042000000,
              factorScores: { value: 87 },
              raw: {},
            },
          ],
          candidateCount: 1,
          snapshotCount: 50,
          afterFilterCount: 10,
          llmRanked: true,
        },
      });
    });

    render(<StockScreeningPage />);

    // 自动恢复 run-a 还在挂起时，用户手动点开历史里的 run-b（策略 dual_low → 显示 Dual Low）
    fireEvent.click(await screen.findByText(/返回 1 只/));
    expect(await screen.findByText(/Dual Low · A 股/)).toBeInTheDocument();
    expect(screen.getByText('浦发银行')).toBeInTheDocument();

    // run-a 较晚返回：不得覆盖用户手动选择的 run-b
    await act(async () => {
      runA.resolve({
        runId: 'run-a',
        strategy: 'capital_heat',
        market: 'cn',
        candidateCount: 1,
        enabled: true,
        result: {
          enabled: true,
          candidates: [
            {
              rank: 1,
              code: '00700',
              name: '腾讯控股',
              score: 90,
              reason: '热度因子领先',
              amount: 1042000000,
              factorScores: { heat: 92 },
              raw: {},
            },
          ],
          candidateCount: 1,
          snapshotCount: 50,
          afterFilterCount: 10,
          llmRanked: true,
        },
      });
    });
    expect(screen.getByText(/Dual Low · A 股/)).toBeInTheDocument();
    expect(screen.getByText('浦发银行')).toBeInTheDocument();
    expect(screen.queryByText(/自定义策略 \(capital_heat\)/)).not.toBeInTheDocument();
    expect(screen.queryByText('腾讯控股')).not.toBeInTheDocument();
  });

  it('cancels an in-flight screening task when a history run is selected', async () => {
    getScreeningStatus.mockResolvedValue({
      enabled: true,
      available: true,
    });
    getHistory.mockResolvedValue({
      enabled: true,
      runs: [
        {
          runId: 'run-hist',
          strategy: 'capital_heat',
          market: 'cn',
          candidateCount: 1,
          createdAt: '2026-08-05T10:00:00Z',
        },
      ],
      runCount: 1,
    });
    // 提交一个未完成的任务（pending）：进入后台轮询
    getScreenTask.mockResolvedValueOnce({
      taskId: 'screen-task-1',
      traceId: 'screen-task-1',
      status: 'running',
      progress: 40,
      message: 'Screening 正在分析...',
      result: null,
    });
    screenStocks.mockResolvedValueOnce({
      enabled: true,
      candidates: [
        {
          rank: 1,
          code: '600000',
          name: '任务候选',
          score: 80,
          reason: '任务原因',
          amount: 100,
          factorScores: { value: 80 },
          raw: {},
        },
      ],
      candidateCount: 1,
      snapshotCount: 50,
      afterFilterCount: 10,
      llmRanked: true,
    });
    getRun.mockResolvedValueOnce({
      runId: 'run-hist',
      strategy: 'capital_heat',
      market: 'cn',
      candidateCount: 1,
      enabled: true,
      result: {
        enabled: true,
        candidates: [
          {
            rank: 1,
            code: '00700',
            name: '历史候选',
            score: 90,
            reason: '历史原因',
            amount: 1042000000,
            factorScores: { heat: 92 },
            raw: {},
          },
        ],
        candidateCount: 1,
        snapshotCount: 50,
        afterFilterCount: 10,
        llmRanked: true,
      },
    });

    render(<StockScreeningPage />);

    // 等待选股开启后，提交选股任务进入轮询
    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /运行选股/ }));
    await waitFor(() => expect(startScreenTask).toHaveBeenCalled());
    await waitFor(() => expect(getScreenTask).toHaveBeenCalled());

    // 任务仍在轮询时，点击历史记录 run（策略 capital_heat）
    fireEvent.click(await screen.findByText('capital_heat'));
    expect(await screen.findByText(/自定义策略 \(capital_heat\)/)).toBeInTheDocument();
    expect(screen.getByText('历史候选')).toBeInTheDocument();

    // 后台任务随后完成，也不得把任务候选回写到历史上下文中
    expect(screen.queryByText('任务候选')).not.toBeInTheDocument();
    expect(screen.getByText(/自定义策略 \(capital_heat\)/)).toBeInTheDocument();
  });

  it('reports a failed run in place with the next step and a 重试 that re-runs it, then clears the alert', async () => {
    getScreeningStatus.mockResolvedValue({ enabled: true, available: true });
    screenStocks.mockResolvedValue({ enabled: true, candidates: [], candidateCount: 0, snapshotCount: 0, afterFilterCount: 0 });
    startScreenTask.mockImplementationOnce(async () => {
      throw Object.assign(new Error('timeout'), {
        parsedError: {
          title: '连接上游服务超时',
          message: '服务端访问外部依赖时超时，请稍后重试，或检查当前网络与代理设置。',
          rawMessage: 'timeout',
          category: 'upstream_timeout',
        },
      });
    });

    render(<StockScreeningPage />);
    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /运行选股/ }));

    let failure: HTMLElement | undefined;
    await waitFor(() => {
      failure = screen.queryAllByRole('alert').find((node) => node.textContent?.includes('下一步'));
      expect(failure).toBeTruthy();
    });
    expect(failure).toHaveTextContent('稍等片刻后按「重试」');
    // The failure sits inside the 执行选股 card, not at the page header.
    expect(screen.getByTestId('screening-run-card')).toContainElement(failure as HTMLElement);
    expect(startScreenTask).toHaveBeenCalledTimes(1);

    fireEvent.click(within(failure as HTMLElement).getByRole('button', { name: '重试' }));
    await waitFor(() => expect(startScreenTask).toHaveBeenCalledTimes(2));
    await waitFor(() => {
      expect(screen.queryAllByRole('alert').some((node) => node.textContent?.includes('下一步'))).toBe(false);
    });
  });

  it('underlines the history 刷新 link on hover and keeps its color', async () => {
    getScreeningStatus.mockResolvedValue({ enabled: true, available: true });
    render(<StockScreeningPage />);
    const refresh = await screen.findByRole('button', { name: '刷新' });
    expect(refresh).toHaveClass('text-primary-text', 'hover:underline');
    expect(refresh.className).not.toMatch(/hover:text-/);
  });

  it('surfaces Screening LLM fallback instead of showing empty LLM fields as normal', async () => {
    getScreeningStatus.mockResolvedValueOnce({
      enabled: true,
      available: true,
    });
    screenStocks.mockResolvedValueOnce({
      enabled: true,
      candidates: [
        {
          rank: 1,
          code: '000001',
          name: '平安银行',
          score: 88.5,
          reason: '本地后置评分: value_quality',
          amount: 1042000000,
          factorScores: {
            value: 87.44,
            liquidity: 93.33,
          },
          raw: {},
        },
      ],
      candidateCount: 1,
      snapshotCount: 5193,
      afterFilterCount: 20,
      llmRanked: false,
      rankingMode: 'factor',
      llmFailureReason: 'invalid_response',
      llmParseErrors: ['no_json_found'],
      warnings: ['LLM ranking failed, falling back to screen_score: Missing gemini_api_key'],
    });

    render(<StockScreeningPage />);

    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /运行选股/ }));

    expect(await screen.findByText('当前使用因子排序')).toBeInTheDocument();
    expect(screen.getByText(/缺少可用 LLM API Key/)).toBeInTheDocument();
    expect(screen.queryByText(/Missing gemini_api_key/)).not.toBeInTheDocument();
    expect(screen.getByText(/排序：确定性因子/)).toBeInTheDocument();
    expect(screen.getByText('因子排序')).toBeInTheDocument();
    expect(screen.getByText('本地后置评分: value_quality', { exact: true })).toBeInTheDocument();
    expect(screen.queryByText(/主要优势：流动性 93、估值 87/)).not.toBeInTheDocument();
    expect(screen.queryByText(/LLM 已降级/)).not.toBeInTheDocument();
  });

  it('formats traded value with the Traditional Chinese 億 unit in zh-TW', async () => {
    localStorage.setItem('dsa.uiLanguage', 'zh-TW');
    getScreeningStatus.mockResolvedValueOnce({ enabled: true, available: true });
    screenStocks.mockResolvedValueOnce({
      enabled: true,
      candidates: [
        {
          rank: 1,
          code: '000001',
          name: '平安银行',
          score: 88.5,
          reason: '本地后置评分: value_quality',
          amount: 1042000000,
          factorScores: { value: 87.44 },
          raw: {},
        },
      ],
      candidateCount: 1,
      snapshotCount: 5193,
      afterFilterCount: 20,
      llmRanked: false,
    });

    try {
      render(<UiLanguageProvider><StockScreeningPage /></UiLanguageProvider>);

      expect(await screen.findByText('選股已開啟')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /執行選股/ }));

      expect(await screen.findByText('10.42 億')).toBeInTheDocument();
      expect(screen.queryByText('10.42 亿')).not.toBeInTheDocument();
    } finally {
      localStorage.removeItem('dsa.uiLanguage');
    }
  });

  const runZhTwWithContext = async (currencyContext: Record<string, unknown>) => {
    localStorage.setItem('dsa.uiLanguage', 'zh-TW');
    getScreeningStatus.mockResolvedValueOnce({ enabled: true, available: true });
    screenStocks.mockResolvedValueOnce({
      enabled: true,
      candidates: [
        { rank: 1, code: '000001', name: '平安银行', score: 88.5, reason: '本地后置评分: value_quality', amount: 1235000000, factorScores: { value: 87.44 }, raw: {} },
      ],
      candidateCount: 1,
      snapshotCount: 5193,
      afterFilterCount: 20,
      llmRanked: false,
      currencyContext,
    });
    render(<UiLanguageProvider><StockScreeningPage /></UiLanguageProvider>);
    expect(await screen.findByText('選股已開啟')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /執行選股/ }));
  };

  it('shows a CNY candidate amount with its USD equivalent', async () => {
    try {
      await runZhTwWithContext({ nativeCurrency: 'CNY', baseCurrency: 'USD', rate: 0.1389, fxStatus: 'fresh', rateDate: '2026-11-19' });
      expect(await screen.findByText('¥12.35 億')).toBeInTheDocument();
      expect(screen.getByText('≈ $171.5M')).toBeInTheDocument();
    } finally {
      localStorage.removeItem('dsa.uiLanguage');
    }
  });

  it('shows the FX missing marker and no equivalent number when the context rate is missing', async () => {
    try {
      await runZhTwWithContext({ nativeCurrency: 'CNY', baseCurrency: 'USD', rate: null, fxStatus: 'missing', rateDate: null });
      expect(await screen.findByText('¥12.35 億')).toBeInTheDocument();
      expect(screen.getByText('無匯率')).toBeInTheDocument();
      expect(screen.queryByText(/≈ \$/)).not.toBeInTheDocument();
    } finally {
      localStorage.removeItem('dsa.uiLanguage');
    }
  });

  it('shows built-in CNY thresholds in USD first with the native amount second', async () => {
    localStorage.setItem('dsa.uiLanguage', 'zh-TW');
    getScreeningStatus.mockResolvedValueOnce({ enabled: true, available: true });
    getStrategies.mockReset();
    getStrategies.mockResolvedValue({
      ...mockStrategiesResponse,
      strategies: [{
        ...mockStrategiesResponse.strategies[0],
        thresholdCurrency: 'CNY',
        currencyThresholds: [
          { key: 'amount_min', value: 10000000, currency: 'CNY', baseValue: 1389000, baseCurrency: 'USD', fxStatus: 'fresh', rateDate: '2026-11-19' },
        ],
      }],
    });
    try {
      render(<UiLanguageProvider><StockScreeningPage /></UiLanguageProvider>);
      const thresholds = await screen.findByTestId('screening-thresholds');
      expect(within(thresholds).getByText('成交額 ≥ $1.4M')).toBeInTheDocument();
      expect(within(thresholds).getByText('¥1,000 萬')).toBeInTheDocument();
    } finally {
      localStorage.removeItem('dsa.uiLanguage');
    }
  });

  it('shows only the native threshold with the FX missing marker when the threshold rate is missing', async () => {
    localStorage.setItem('dsa.uiLanguage', 'zh-TW');
    getScreeningStatus.mockResolvedValueOnce({ enabled: true, available: true });
    getStrategies.mockReset();
    getStrategies.mockResolvedValue({
      ...mockStrategiesResponse,
      strategies: [{
        ...mockStrategiesResponse.strategies[0],
        thresholdCurrency: 'CNY',
        currencyThresholds: [
          { key: 'amount_min', value: 10000000, currency: 'CNY', baseValue: null, baseCurrency: 'USD', fxStatus: 'missing', rateDate: null },
        ],
      }],
    });
    try {
      render(<UiLanguageProvider><StockScreeningPage /></UiLanguageProvider>);
      const thresholds = await screen.findByTestId('screening-thresholds');
      expect(within(thresholds).getByText('成交額 ≥ ¥1,000 萬')).toBeInTheDocument();
      expect(within(thresholds).getByText('無匯率')).toBeInTheDocument();
      expect(within(thresholds).queryByText(/\$/)).not.toBeInTheDocument();
    } finally {
      localStorage.removeItem('dsa.uiLanguage');
    }
  });

  it('renders an LLM risk summary separately when no LLM reason or thesis is available', async () => {
    getScreeningStatus.mockResolvedValueOnce({ enabled: true, available: true });
    screenStocks.mockResolvedValueOnce({
      enabled: true,
      candidates: [
        {
          rank: 1,
          code: '000001',
          name: '平安银行',
          score: 88.5,
          reason: '主要优势：估值 88',
          riskSummary: '资产质量仍需持续观察',
          riskFlags: [],
          llmRisks: [],
          raw: {},
        },
      ],
      candidateCount: 1,
      llmRanked: true,
    });

    render(<StockScreeningPage />);

    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /运行选股/ }));
    expect(await screen.findByText('平安银行')).toBeInTheDocument();
    const expandButton = screen.queryByRole('button', { name: '展开查看' });
    if (expandButton) fireEvent.click(expandButton);

    expect(screen.getByText('风险摘要')).toBeInTheDocument();
    expect(screen.getByText('资产质量仍需持续观察')).toBeInTheDocument();
    expect(screen.getByText('主要优势：估值 88')).toBeInTheDocument();
  });

  it('deduplicates Screening snapshot fallback warnings and source errors', async () => {
    getScreeningStatus.mockResolvedValueOnce({
      enabled: true,
      available: true,
    });
    screenStocks.mockResolvedValueOnce({
      enabled: true,
      candidates: [
        {
          rank: 1,
          code: '601919',
          name: '中远海控',
          score: 82.88,
          llmScore: 82,
          riskLevel: 'low',
          raw: {},
        },
      ],
      candidateCount: 1,
      llmRanked: true,
      warnings: ['Snapshot source fallback: tushare: tushare trade_cal returned no open trading days'],
      sourceErrors: ['tushare: tushare trade_cal returned no open trading days'],
    });

    render(<StockScreeningPage />);

    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /运行选股/ }));

    expect(await screen.findByText('选股提示')).toBeInTheDocument();
    expect(screen.getAllByText('数据源降级：tushare（交易日历暂无可用开市日）')).toHaveLength(1);
    expect(screen.queryByText(/trade_cal returned no open trading days/)).not.toBeInTheDocument();
  });

  it('sanitizes long Screening source diagnostics and keeps the alert constrained', async () => {
    getScreeningStatus.mockResolvedValueOnce({
      enabled: true,
      available: true,
    });
    screenStocks.mockResolvedValueOnce({
      enabled: true,
      candidates: [
        {
          rank: 1,
          code: '600016',
          name: '民生银行',
          score: 80.12,
          raw: {},
        },
      ],
      candidateCount: 1,
      llmRanked: true,
      warnings: [
        "Snapshot source fallback: efinance: HTTPConnectionPool(host='push2.eastmoney.com', port=80): Max retries exceeded with url: /api/qt/clist/get?pn=1&pz=200&po=1&fields=f12%2Cf14%2Cf2%2Cf3 (Caused by ProtocolError('Connection aborted.', RemoteDisconnected('Remote end closed connection without response')))",
        "Snapshot source fallback: akshare_em: ('Connection aborted.', RemoteDisconnected('Remote end closed connection without response'))",
      ],
    });

    render(<StockScreeningPage />);

    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /运行选股/ }));

    const efinanceWarning = await screen.findByText('数据源降级：efinance（网络连接中断）');
    const alert = efinanceWarning.closest('[role="alert"]');
    expect(alert).toHaveClass('max-w-full');
    expect(efinanceWarning).toBeInTheDocument();
    expect(screen.getByText('数据源降级：akshare_em（网络连接中断）')).toBeInTheDocument();
    expect(screen.queryByText(/HTTPConnectionPool/)).not.toBeInTheDocument();
    expect(screen.queryByText(/\/api\/qt\/clist\/get/)).not.toBeInTheDocument();
    expect(screen.queryByText(/RemoteDisconnected/)).not.toBeInTheDocument();
  });

  it('shows DSA enrichment summary, news, and enrichment metadata', async () => {
    getScreeningStatus.mockResolvedValueOnce({
      enabled: true,
      available: true,
    });
    screenStocks.mockResolvedValueOnce({
      enabled: true,
      candidates: [
        {
          rank: 1,
          code: '600519',
          name: '贵州茅台',
          score: 91.2,
          reason: 'Screening pick',
          whySelected: [
            { code: 'selection_reason', text: 'Screening pick', source: 'screening', quality: 'observed' },
            { code: 'top_factors', text: '核心因子：liquidity 92.1、value 87.4', source: 'screening', quality: 'observed' },
          ],
          whyNow: [
            { code: 'news', text: '消息：贵州茅台最新公告', source: '测试源', quality: 'observed' },
            { code: 'quote_change_pct', text: '涨跌幅：+1.20%', source: 'realtime_quote', quality: 'observed', value: 1.2 },
          ],
          explanationQuality: { whySelected: 'ok', whyNow: 'ok' },
          dsaAnalysisSummary: 'DSA行情：现价 1688，涨跌幅 1.2%；DSA新闻：贵州茅台最新公告',
          dsaNews: [{ title: '贵州茅台最新公告', source: '测试源' }],
          dsaContext: {
            enriched: true,
            warnings: ['stock_news_unavailable'],
          },
          raw: {},
        },
      ],
      candidateCount: 1,
      dsaEnrichment: {
        enabled: true,
        requestedCount: 1,
        enrichedCount: 1,
      },
    });

    render(<StockScreeningPage />);

    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /运行选股/ }));

    expect(await screen.findByText('深度补充：1 / 1')).toBeInTheDocument();

    expect(screen.getByText('为什么入选')).toBeInTheDocument();
    expect(screen.getByText('核心因子：liquidity 92.1、value 87.4')).toBeInTheDocument();
    expect(within(screen.getByText('核心因子：liquidity 92.1、value 87.4').closest('li')!).getByText('来源：选股规则 · 质量：已观测')).toBeInTheDocument();
    expect(screen.getByText('为什么现在')).toBeInTheDocument();
    expect(screen.getByText('消息：贵州茅台最新公告')).toBeInTheDocument();
    expect(within(screen.getByText('消息：贵州茅台最新公告').closest('li')!).getByText('来源：测试源 · 质量：已观测')).toBeInTheDocument();
    expect(within(screen.getByText('涨跌幅：+1.20%').closest('li')!).getByText('来源：实时行情 · 质量：已观测')).toBeInTheDocument();
    expect(screen.getByText('增强摘要')).toBeInTheDocument();
    expect(screen.getByText(/行情：现价 1688/)).toBeInTheDocument();
    expect(screen.getByText('相关新闻')).toBeInTheDocument();
    expect(screen.getByText('贵州茅台最新公告')).toBeInTheDocument();
    expect(screen.getByText('数据补充提示')).toBeInTheDocument();
    expect(screen.getByText('stock_news_unavailable')).toBeInTheDocument();
  });
  it('keeps the shared loading held when a stale auto-restore finishes while a manual history request is in flight', async () => {
    // 回归 OR-COR-9b1f8c4e：过期的自动恢复请求不得在 finally 中无条件清掉共享 loading，
    // 否则手动历史详情仍在飞行时“运行选股”会被提前放开。
    getScreeningStatus.mockResolvedValue({
      enabled: true,
      available: true,
    });
    window.sessionStorage.setItem('dsa.screening.activeScreenTask.v1', JSON.stringify({
      taskId: 'task-a',
      runId: 'run-a',
      strategy: 'capital_heat',
      market: 'cn',
      maxResults: 3,
    }));
    let resolveRunA: (value: unknown) => void = () => {};
    let resolveRunB: (value: unknown) => void = () => {};
    getRun.mockImplementation((runId: string) => {
      if (runId === 'run-a') {
        return new Promise((resolve) => {
          resolveRunA = resolve;
        });
      }
      if (runId === 'run-b') {
        return new Promise((resolve) => {
          resolveRunB = resolve;
        });
      }
      return Promise.reject(new Error('run not found'));
    });
    getHistory.mockResolvedValue({
      enabled: true,
      runs: [
        {
          runId: 'run-b',
          strategy: 'dual_low',
          market: 'cn',
          candidateCount: 1,
          createdAt: '2026-08-05T10:00:00Z',
        },
      ],
      runCount: 1,
    });
    render(<StockScreeningPage />);
    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    // 自动恢复 run-a 仍在飞行时，用户点开历史里的 run-b
    fireEvent.click(await screen.findByRole('button', { name: /Dual Low/ }));
    // 先让过期的自动恢复 run-a 结束（其响应已被 request-id 判定为过期）
    resolveRunA({
      runId: 'run-a',
      strategy: 'capital_heat',
      market: 'cn',
      candidateCount: 1,
      enabled: true,
      result: {
        enabled: true,
        candidates: [
          {
            rank: 1,
            code: '600519',
            name: '贵州茅台',
            score: 90,
            reason: '热度',
            raw: {},
          },
        ],
        candidateCount: 1,
        snapshotCount: 50,
        afterFilterCount: 10,
        llmRanked: true,
      },
    });
    await act(async () => {});
    // 过期 finally 不清共享 loading：表单仍处于禁用态（按钮在 loading 时渲染为 spinner，
    // 故用市场下拉框断言），页面也未切到任何历史结果
    expect(screen.getByLabelText('市场')).toBeDisabled();
    expect(screen.queryByText(/Dual Low · A 股/)).not.toBeInTheDocument();
    expect(screen.queryByText(/自定义策略 \(capital_heat\)/)).not.toBeInTheDocument();
    // 随后 run-b 正常返回：结果恢复，loading 由本次请求自己收口
    resolveRunB({
      runId: 'run-b',
      strategy: 'dual_low',
      market: 'cn',
      candidateCount: 1,
      enabled: true,
      result: {
        enabled: true,
        candidates: [
          {
            rank: 1,
            code: '600000',
            name: '浦发银行',
            score: 88,
            reason: '低估值',
            raw: {},
          },
        ],
        candidateCount: 1,
        snapshotCount: 50,
        afterFilterCount: 10,
        llmRanked: true,
      },
    });
    expect(await screen.findByText(/Dual Low · A 股/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('市场')).toBeEnabled());
  });
  it('polls a newly submitted task immediately while a stale auto-restore request is still pending', async () => {
    // 回归 OR-COR-2c71d8af：handleSubmit 必须解除自动恢复门闩并作废飞行中的恢复请求，
    // 否则新任务的轮询会被阻塞到旧请求超时，页面假死在提交进度。
    getScreeningStatus.mockResolvedValue({
      enabled: true,
      available: true,
    });
    window.sessionStorage.setItem('dsa.screening.activeScreenTask.v1', JSON.stringify({
      taskId: 'task-a',
      runId: 'run-a',
      strategy: 'capital_heat',
      market: 'cn',
      maxResults: 3,
    }));
    // 自动恢复 run-a 永远挂起（模拟卡死的旧请求）
    getRun.mockImplementation((runId: string) => {
      if (runId === 'run-a') {
        return new Promise(() => {});
      }
      return Promise.resolve({
        runId: 'run-b',
        strategy: 'dual_low',
        market: 'cn',
        candidateCount: 1,
        enabled: true,
        result: {
          enabled: true,
          candidates: [
            {
              rank: 1,
              code: '600000',
              name: '历史候选',
              score: 80,
              reason: '历史',
              raw: {},
            },
          ],
          candidateCount: 1,
          snapshotCount: 50,
          afterFilterCount: 10,
          llmRanked: true,
        },
      });
    });
    getHistory.mockResolvedValue({
      enabled: true,
      runs: [
        {
          runId: 'run-b',
          strategy: 'dual_low',
          market: 'cn',
          candidateCount: 1,
          createdAt: '2026-08-05T10:00:00Z',
        },
      ],
      runCount: 1,
    });
    screenStocks.mockResolvedValue({
      enabled: true,
      candidates: [
        {
          rank: 1,
          code: '000001',
          name: '新任务候选',
          score: 88,
          reason: '新任务',
          raw: {},
        },
      ],
      candidateCount: 1,
    });
    render(<StockScreeningPage />);
    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    // 自动恢复挂起时，用户先打开历史 run-b（正常返回并由该请求自身收口 loading）
    fireEvent.click(await screen.findByRole('button', { name: /Dual Low/ }));
    expect(await screen.findByText(/Dual Low · A 股/)).toBeInTheDocument();
    // 随即发起新任务：轮询必须立即启动，不被仍挂起的自动恢复门闩阻塞
    fireEvent.click(screen.getByRole('button', { name: /运行选股/ }));
    await waitFor(() => expect(getScreenTask).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(/新任务候选/)).toBeInTheDocument();
  });
  it('does not rewrite a restored custom strategy when the strategy list arrives late', async () => {
    // 回归：迟到的 /strategies 响应不得把历史/恢复上下文中的自定义策略改写回默认策略。
    let resolveStrategies: (value: unknown) => void = () => {};
    getStrategies.mockImplementation(
      () => new Promise((resolve) => {
        resolveStrategies = resolve;
      }),
    );
    getScreeningStatus.mockResolvedValue({
      enabled: true,
      available: true,
    });
    window.sessionStorage.setItem('dsa.screening.activeScreenTask.v1', JSON.stringify({
      taskId: 'task-a',
      runId: 'run-a',
      strategy: 'capital_heat',
      market: 'cn',
      maxResults: 3,
    }));
    getRun.mockResolvedValue({
      runId: 'run-a',
      strategy: 'capital_heat',
      market: 'cn',
      candidateCount: 1,
      enabled: true,
      result: {
        enabled: true,
        candidates: [
          {
            rank: 1,
            code: '600519',
            name: '贵州茅台',
            score: 90,
            reason: '热度',
            raw: {},
          },
        ],
        candidateCount: 1,
        snapshotCount: 50,
        afterFilterCount: 10,
        llmRanked: true,
      },
    });
    getHistory.mockResolvedValue({ enabled: true, runs: [], runCount: 0 });
    render(<StockScreeningPage />);
    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    // 自动恢复先应用历史上下文（此时策略列表请求仍挂起）
    expect(await screen.findByText(/自定义策略 \(capital_heat\) · A 股/)).toBeInTheDocument();
    // 迟到的策略列表不包含该历史策略
    resolveStrategies({
      enabled: true,
      strategies: [
        { id: 'dual_low', name: '双低', description: 'desc', category: '价值' },
      ],
      strategyCount: 1,
    });
    await act(async () => {});
    // 归一化被跳过：表单下拉切到自定义项、输入框保留原始 ID、结果区标题不变
    expect(screen.getByLabelText('策略')).toHaveValue('__custom_strategy__');
    expect(screen.getByLabelText('自定义策略 ID')).toHaveValue('capital_heat');
    expect(screen.getByText(/自定义策略 \(capital_heat\) · A 股/)).toBeInTheDocument();
  });
  it('persists the selected history run so a refresh restores that run instead of the stale task', async () => {
    // 回归 OR-COR-4d1a7e90：手动打开历史记录后必须同步持久化恢复指针，
    // 刷新后应恢复用户刚选中的历史 run，而不是停留在更早的 task。
    getScreeningStatus.mockResolvedValue({
      enabled: true,
      available: true,
    });
    window.sessionStorage.setItem('dsa.screening.activeScreenTask.v1', JSON.stringify({
      taskId: 'task-a',
      strategy: 'dual_low',
      market: 'cn',
      maxResults: 3,
    }));
    getHistory.mockResolvedValue({
      enabled: true,
      runs: [
        {
          runId: 'run-b',
          strategy: 'capital_heat',
          market: 'cn',
          candidateCount: 1,
          createdAt: '2026-08-05T10:00:00Z',
        },
      ],
      runCount: 1,
    });
    getRun.mockResolvedValue({
      runId: 'run-b',
      strategy: 'capital_heat',
      market: 'cn',
      candidateCount: 1,
      enabled: true,
      result: {
        enabled: true,
        candidates: [
          {
            rank: 1,
            code: '600519',
            name: '贵州茅台',
            score: 90,
            reason: '热度',
            raw: {},
          },
        ],
        candidateCount: 1,
        snapshotCount: 50,
        afterFilterCount: 10,
        llmRanked: true,
      },
    });
    getScreenTask.mockResolvedValue({
      taskId: 'task-a',
      traceId: 'task-a',
      status: 'processing',
      progress: 10,
      message: '正在执行 Screening 选股',
      result: null,
    });
    const first = render(<StockScreeningPage />);
    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    // 手动选中历史记录 run-b（策略 capital_heat）
    fireEvent.click(await screen.findByText('capital_heat'));
    expect(await screen.findByText(/自定义策略 \(capital_heat\) · A 股/)).toBeInTheDocument();
    // 持久化指针已切换到刚选中的历史 run
    const stored = JSON.parse(
      window.sessionStorage.getItem('dsa.screening.activeScreenTask.v1') || '{}',
    );
    expect(stored.runId).toBe('run-b');
    expect(stored.taskId).toBe('run-b');
    // 刷新（重新挂载）后按新指针恢复 run-b，而不是旧 task-a
    first.unmount();
    render(<StockScreeningPage />);
    await waitFor(() => expect(getRun).toHaveBeenLastCalledWith('run-b'));
    expect(await screen.findByText(/自定义策略 \(capital_heat\) · A 股/)).toBeInTheDocument();
    // 正常恢复成功时不应对占位 taskId 触发轮询回退
    expect(getScreenTask).not.toHaveBeenCalledWith('run-b');
  });

  it('associates every mixed explanation with its own source and quality', async () => {
    getScreeningStatus.mockResolvedValue({ enabled: true, available: true });
    getHistory.mockResolvedValue({ runs: [{ runId: 'mixed', strategy: 'quality_value', market: 'cn', candidateCount: 1 }] });
    getRun.mockResolvedValue({ enabled: true, runId: 'mixed', strategy: 'quality_value', market: 'cn', result: {
      enabled: true, candidateCount: 1, candidates: [{ rank: 1, code: '600519', name: '混合证据', reason: '模型理由', raw: {},
        whySelected: [
          { code: 'selection_reason', text: '模型理由', source: 'llm', quality: 'inferred' },
          { code: 'top_factors', text: '加权因子', source: 'screening', quality: 'observed' },
          { code: 'post_analysis_summary', text: '同文案', source: 'post_analyzer:scorecard', quality: 'observed' },
          { code: 'post_analysis_summary', text: '同文案', source: 'post_analyzer:external_http', quality: 'inferred' },
        ], explanationQuality: { whySelected: 'partial' },
      }],
    } });
    render(<StockScreeningPage />);
    fireEvent.click(await screen.findByText('quality_value'));
    const selected = (await screen.findByText('为什么入选')).parentElement!;
    expect(within(selected).getAllByRole('listitem')).toHaveLength(4);
    const expected = [['模型理由', '模型', '推断'], ['加权因子', '选股规则', '已观测'],
      ['同文案', '后分析：scorecard', '已观测'], ['同文案', '后分析：external_http', '推断']];
    for (const [text, source, quality] of expected) {
      const row = within(selected).getByText(`来源：${source} · 质量：${quality}`).closest('li')!;
      expect(within(row).getByText(text, { exact: true })).toBeInTheDocument();
    }
    expect(within(selected).getByText('综合质量：部分')).toBeInTheDocument();
  });

  it.each(['history', 'restore', 'post-analysis'])('preserves legacy run summaries with unknown provenance on %s', async (entry) => {
    getScreeningStatus.mockResolvedValue({ enabled: true, available: true });
    const summary = { runId: 'legacy-run', strategy: 'quality_value', market: 'cn', candidateCount: 1 };
    const candidate = {
      rank: 1, code: '600519', name: '旧版候选', reason: entry === 'post-analysis' ? '' : '旧版保存的估值理由',
      postAnalysisSummaries: entry === 'post-analysis' ? { scorecard: '旧版保存的估值理由' } : {},
      factorScores: { topicAlignment: 99 }, changePct: 0, amount: 0,
      explanationQuality: { whySelected: 'ok' }, raw: {},
    };
    const detail = { ...summary, enabled: true, result: { enabled: true, candidates: [candidate], candidateCount: 1 } };
    getHistory.mockResolvedValue({ enabled: true, runs: [summary], runCount: 1 });
    getRun.mockResolvedValue(detail);
    if (entry === 'restore') {
      window.sessionStorage.setItem('dsa.screening.activeScreenTask.v1', JSON.stringify({
        taskId: 'legacy-task', runId: summary.runId, strategy: summary.strategy, market: 'cn', maxResults: 3,
      }));
    }
    render(<StockScreeningPage />);
    if (entry !== 'restore') fireEvent.click(await screen.findByText('quality_value'));
    expect(await screen.findByText('历史摘要（来源未记录）：旧版保存的估值理由')).toBeInTheDocument();
    expect(screen.getByText('来源：历史结果 · 质量：未知')).toBeInTheDocument();
    expect(screen.queryByText('暂无可验证的入选解释')).not.toBeInTheDocument();
    expect(screen.getByText('暂无带来源的价格、消息或事件证据')).toBeInTheDocument();
    expect(screen.queryByText('涨跌幅：+0.00%')).not.toBeInTheDocument();
    expect(screen.queryByText(/核心因子：/)).not.toBeInTheDocument();
    expect(candidate).not.toHaveProperty('whySelected');
  });

  it('shows an unknown why-now explanation instead of treating a placeholder zero as observed', async () => {
    getScreeningStatus.mockResolvedValueOnce({ enabled: true, available: true });
    screenStocks.mockResolvedValueOnce({
      enabled: true,
      candidates: [
        {
          rank: 1,
          code: '000001',
          name: '平安银行',
          score: 80,
          reason: '本地因子入选',
          changePct: 0,
          amount: 0,
          whySelected: [
            { code: 'selection_reason', text: '本地因子入选', source: 'screening', quality: 'observed' },
          ],
          whyNow: [
            { code: 'awaiting_evidence', text: '暂无带来源的价格、消息或事件证据', source: 'screening', quality: 'unknown' },
          ],
          explanationQuality: { whySelected: 'ok', whyNow: 'unknown' },
          raw: {},
        },
      ],
      candidateCount: 1,
    });
    getScreenTask.mockImplementationOnce(async () => ({
      taskId: 'screen-task-1',
      traceId: 'screen-task-1',
      status: 'completed',
      progress: 100,
      message: '任务执行完成',
      result: await screenStocks.mock.results[0]?.value,
    }));

    render(<StockScreeningPage />);
    expect(await screen.findByText('选股已开启')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /运行选股/ }));
    expect(await screen.findByText('平安银行')).toBeInTheDocument();
    const expandButton = screen.queryByRole('button', { name: '展开查看' });
    if (expandButton) fireEvent.click(expandButton);

    expect(await screen.findByText('暂无带来源的价格、消息或事件证据')).toBeInTheDocument();
    expect(screen.getByText(/来源：选股规则 · 质量：未知/)).toBeInTheDocument();
    expect(screen.queryByText('涨跌幅：+0.00%')).not.toBeInTheDocument();
  });

  describe('night desk layout', () => {
    const originalMatchMedia = window.matchMedia;
    const mockViewport = (width: number) => {
      window.matchMedia = vi.fn((query: string) => {
        const min = /min-width:\s*(\d+)px/.exec(query);
        const max = /max-width:\s*(\d+)px/.exec(query);
        const matches = min ? width >= Number(min[1]) : max ? width <= Number(max[1]) : false;
        return {
          matches,
          media: query,
          onchange: null,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
          addListener: () => undefined,
          removeListener: () => undefined,
          dispatchEvent: () => false,
        } as MediaQueryList;
      });
    };
    afterEach(() => {
      window.matchMedia = originalMatchMedia;
    });

    const hotspotFixtures = Array.from({ length: 8 }, (_, index) => ({
      topic: `题材${index + 1}`,
      name: `题材${index + 1}`,
      heatScore: 90 - index,
      trendScore: 70,
      persistenceScore: 60,
      changePct: index === 1 ? -1.5 : 2.25,
      sampleStockCount: 5,
      leaders: ['龙头甲'],
    }));

    const signedCandidates = [
      { rank: 1, code: '600001', name: '甲股份', industry: '白酒', price: 12.5, changePct: 1.234, score: 88.5, llmScore: 80, riskLevel: 'low', raw: {} },
      { rank: 2, code: '600002', name: '乙股份', industry: '银行', price: 8, changePct: -0.5, score: 77.25, llmScore: 70, riskLevel: 'medium', raw: {} },
      { rank: 3, code: '600003', name: '丙股份', industry: '电力', price: 5.1, changePct: 0.004, score: 66, llmScore: 60, riskLevel: 'high', raw: {} },
      { rank: 4, code: '600004', name: '丁股份', industry: null, price: null, changePct: null, score: null, llmScore: null, raw: {} },
    ];

    const runScreening = async () => {
      getScreeningStatus.mockResolvedValueOnce({ enabled: true, available: true });
      screenStocks.mockResolvedValueOnce({ enabled: true, candidates: signedCandidates, candidateCount: signedCandidates.length });
      // An earlier test leaves the task poller on a persistent "processing" mock; complete this run explicitly.
      getScreenTask.mockResolvedValueOnce({
        taskId: 'screen-task-1',
        traceId: 'screen-task-1',
        status: 'completed',
        progress: 100,
        message: '任务执行完成',
        result: { enabled: true, candidates: signedCandidates, candidateCount: signedCandidates.length },
      });
      render(<StockScreeningPage />);
      expect(await screen.findByText('选股已开启')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /运行选股/ }));
      expect(await screen.findByText('甲股份')).toBeInTheDocument();
    };

    it('keeps one hidden page heading and places the status in the top bar slot until unmount', async () => {
      getScreeningStatus.mockResolvedValueOnce({ enabled: true, available: true });
      const Harness = ({ show }: { show: boolean }) => (
        <ShellSlotProvider>
          <ShellSlotOutlet />
          {show ? <StockScreeningPage /> : null}
        </ShellSlotProvider>
      );
      const { rerender } = rtlRender(<Harness show />);
      const slot = await screen.findByTestId('shell-top-bar-slot');
      expect(await within(slot).findByText('选股已开启')).toBeInTheDocument();
      expect(within(slot).queryByRole('button')).not.toBeInTheDocument();
      expect(slot.querySelector('.rounded-full.h-1\\.5.w-1\\.5')).not.toBeNull();
      // 开始选股 stays in the filter panel, not in the slot.
      expect(screen.getByRole('button', { name: /运行选股/ }).closest('[data-testid="shell-top-bar-slot"]')).toBeNull();

      const headings = screen.getAllByRole('heading', { level: 1 });
      expect(headings).toHaveLength(1);
      expect(headings[0]).toHaveClass('sr-only');
      expect(headings[0]).toHaveTextContent('选股');

      rerender(<Harness show={false} />);
      expect(screen.queryByTestId('shell-top-bar-slot')).not.toBeInTheDocument();
    });

    it('lists hotspots as one ranked list of toggle rows without a trend line', async () => {
      getScreeningStatus.mockResolvedValueOnce({ enabled: true, available: true });
      getHotspots.mockResolvedValue({ enabled: true, provider: 'akshare', hotspots: hotspotFixtures, hotspotCount: 8 });
      render(<StockScreeningPage />);
      expect(await screen.findByText('选股已开启')).toBeInTheDocument();
      await waitFor(() => expect(getHotspots).toHaveBeenCalled());
      fireEvent.click(await screen.findByRole('button', { name: /展开热点题材/ }));

      const list = await screen.findByTestId('screening-hotspot-list');
      expect(list.tagName).toBe('OL');
      expect(list.querySelector('svg')).toBeNull();
      const rows = within(list).getAllByRole('button');
      expect(rows).toHaveLength(8);
      rows.forEach((row) => expect(row).toHaveAttribute('aria-pressed', 'false'));
      // The second row's subline: signed, colored change and the heat as a right-aligned figure.
      expect(within(rows[1]).getByText('−1.50%')).toHaveClass('text-market-down');
      expect(within(rows[0]).getByText('+2.25%')).toHaveClass('text-market-up');
      expect(within(rows[1]).getByText('89')).toHaveAttribute('data-figure');

      rows[1].focus();
      fireEvent.click(rows[1]);
      await waitFor(() => expect(getHotspotDetail).toHaveBeenCalledWith({ topic: '题材2', provider: 'akshare', refresh: false }));
      const updatedRows = within(screen.getByTestId('screening-hotspot-list')).getAllByRole('button');
      updatedRows.forEach((row, index) => {
        expect(row).toHaveAttribute('aria-pressed', index === 1 ? 'true' : 'false');
      });
      // Selectable row: the pressed row takes --hover and a 1px --primary left edge from .selectable-row[aria-pressed="true"].
      expect(updatedRows[1]).toHaveClass('selectable-row', 'border-l');
      expect(updatedRows[1]).toHaveAttribute('aria-pressed', 'true');
      expect(updatedRows[1].className).not.toMatch(/hover:bg-hover/);
      expect(updatedRows[1].className).not.toMatch(/bg-primary/);

      // Single-select: pressing the selected row again keeps it selected.
      fireEvent.click(updatedRows[1]);
      within(screen.getByTestId('screening-hotspot-list')).getAllByRole('button').forEach((row, index) => {
        expect(row).toHaveAttribute('aria-pressed', index === 1 ? 'true' : 'false');
      });

      // Detail chips (quality, fallback) are neutral, not amber.
      await waitFor(() => expect(screen.getByText(/^质量 /)).toBeInTheDocument());
      expect(screen.getByText(/^质量 /)).toHaveClass('bg-hover', 'text-secondary-text');
      expect(Array.from(document.querySelectorAll('span.rounded-full')).filter((chip) => /bg-warning|text-warning/.test(chip.className))).toHaveLength(0);
    });

    it('shows a desk empty state when there are no hotspots', async () => {
      getScreeningStatus.mockResolvedValueOnce({ enabled: true, available: true });
      render(<StockScreeningPage />);
      expect(await screen.findByText('选股已开启')).toBeInTheDocument();
      fireEvent.click(await screen.findByRole('button', { name: /展开热点题材/ }));
      expect(await screen.findByTestId('screening-hotspots-empty')).toHaveAttribute('data-variant', 'desk');
    });

    it('formats signed change cells and marks numeric cells as figures', async () => {
      mockViewport(1440);
      await runScreening();
      const table = screen.getByRole('table');
      expect(table.className).not.toMatch(/min-w-/);
      expect(table.querySelector('thead')?.className ?? '').not.toMatch(/bg-surface/);
      expect(within(table).getAllByRole('columnheader')).toHaveLength(10);
      // Fixed layout with set widths: short headers and cells stay on one line, long text truncates.
      expect(table).toHaveClass('table-fixed');
      expect(table.querySelectorAll('colgroup > col')).toHaveLength(10);
      within(table).getAllByRole('columnheader').forEach((header) => expect(header).toHaveClass('whitespace-nowrap'));
      const wideRow = table.querySelectorAll('tr[data-candidate-row]')[0] as HTMLElement;
      const wideCells = Array.from(wideRow.querySelectorAll('td'));
      [0, 1, 4, 5, 6, 7, 8].forEach((index) => expect(wideCells[index]).toHaveClass('whitespace-nowrap'));
      expect(within(wideCells[3]).getByText('白酒')).toHaveClass('truncate');
      expect(within(wideCells[2]).getByText('甲股份')).toHaveClass('truncate');

      const changeCells = Array.from(table.querySelectorAll('td[data-change-cell]'));
      const expected: Array<[string, string]> = [
        ['+1.23%', 'text-market-up'],
        ['−0.50%', 'text-market-down'],
        ['0.00%', 'text-muted-text'],
        ['—', 'text-muted-text'],
      ];
      expect(changeCells).toHaveLength(4);
      changeCells.forEach((cell, index) => {
        const [text, tone] = expected[index];
        expect(cell).toHaveTextContent(text);
        expect(cell.firstElementChild).toHaveClass(tone);
        expect(cell).toHaveAttribute('data-figure');
        expect(cell).toHaveClass('text-right', 'font-mono', 'whitespace-nowrap');
      });
      const firstRow = table.querySelectorAll('tr[data-candidate-row]')[0];
      expect(within(firstRow as HTMLElement).getByText('12.50').closest('td')).toHaveAttribute('data-figure');
      expect(within(firstRow as HTMLElement).getByText('88.50').closest('td')).toHaveAttribute('data-figure');
      const lastRow = table.querySelectorAll('tr[data-candidate-row]')[3] as HTMLElement;
      expect(within(lastRow).getAllByText('—').length).toBeGreaterThanOrEqual(4);
    });

    it('keeps five data columns at tablet width and moves the rest to the identity subline', async () => {
      mockViewport(1024);
      await runScreening();
      const table = screen.getByRole('table');
      const headers = within(table).getAllByRole('columnheader').map((cell) => cell.textContent);
      expect(headers).toEqual(['名称', '价格', '涨跌幅', '评分', '风险']);
      const firstRow = table.querySelectorAll('tr[data-candidate-row]')[0] as HTMLElement;
      expect(firstRow.querySelectorAll('td')).toHaveLength(5);
      // The expand toggle sits in the identity cell with a ≥40px hit area.
      const toggle = within(firstRow).getByRole('button', { name: '收起' });
      expect(toggle.closest('td')).toBe(firstRow.querySelector('td'));
      expect(toggle).toHaveClass('min-h-10', 'min-w-10');
      expect(toggle).toHaveAttribute('aria-expanded', 'true');
      const detailsId = toggle.getAttribute('aria-controls');
      expect(detailsId).toBeTruthy();
      expect(document.getElementById(detailsId as string)).toHaveAttribute('colspan', '5');
      fireEvent.click(toggle);
      expect(toggle).toHaveAttribute('aria-expanded', 'false');
      expect(toggle).toHaveTextContent('展开查看');
      expect(firstRow).toHaveTextContent('600001');
      expect(firstRow).toHaveTextContent('#1');
      expect(firstRow).toHaveTextContent('白酒');
      expect(firstRow).toHaveTextContent('排序依据 80.00');
    });

    it('renders two-line rows that keep every field below 768px', async () => {
      mockViewport(390);
      await runScreening();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      const list = screen.getByRole('list', { name: '选股结果' });
      const items = within(list).getAllByRole('listitem').filter((item) => item.hasAttribute('data-candidate-row'));
      expect(items).toHaveLength(4);
      const first = items[0];
      for (const value of ['甲股份', '600001', '88.50', '#1', '白酒', '12.50', '+1.23%', '排序依据 80.00', '风险 低']) {
        expect(first).toHaveTextContent(value);
      }
      expect(within(first).getByText('+1.23%')).toHaveClass('text-market-up');
      expect(items[1]).toHaveTextContent('−0.50%');
      expect(items[3]).toHaveTextContent('丁股份');
      // Expanded by default: the first row carries the selection line.
      expect(first).toHaveClass('bg-hover');
      expect(first.className).toContain('inset_1px_0_0_hsl(var(--primary))');
    });

    it('titles the document with the top bar page name', async () => {
      mockViewport(1440);
      await runScreening();
      expect(document.title).toBe('选股 - DSA');
    });

    it('gives risk badges an opaque card fill so day-theme text stays readable on hovered rows', async () => {
      mockViewport(1440);
      await runScreening();
      const table = screen.getByRole('table');
      const low = within(table).getByText('低');
      expect(low).toHaveAttribute('data-risk-level', 'low');
      expect(low).toHaveClass('bg-card', 'text-success');
      expect(low.className).not.toMatch(/bg-success\/10/);
      expect(within(table).getByText('中')).toHaveClass('bg-card', 'text-warning');
      expect(within(table).getByText('高')).toHaveClass('bg-card', 'text-danger');
    });

    it('toggles the row details with the keyboard', async () => {
      mockViewport(1440);
      await runScreening();
      const firstToggle = screen.getByRole('button', { name: '收起' });
      expect(firstToggle).toHaveAttribute('aria-expanded', 'true');
      const firstRow = firstToggle.closest('tr')!;
      expect(firstRow).toHaveClass('bg-hover');
      expect(firstRow.querySelector('td')?.className).toContain('inset_1px_0_0_hsl(var(--primary))');

      firstToggle.focus();
      fireEvent.keyDown(firstToggle, { key: 'Enter' });
      fireEvent.click(firstToggle);
      expect(firstToggle).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByText('为什么入选')).not.toBeInTheDocument();

      fireEvent.keyDown(firstToggle, { key: 'Enter' });
      fireEvent.click(firstToggle);
      expect(firstToggle).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByText('为什么入选').closest('[data-surface="card"]')).not.toBeNull();
    });
  });

  describe('zh-TW UI language', () => {
    beforeEach(() => {
      localStorage.setItem('dsa.uiLanguage', 'zh-TW');
    });

    afterEach(() => {
      localStorage.removeItem('dsa.uiLanguage');
    });

    it('keeps the Chinese error path (raw backend message) instead of the English formatter', async () => {
      getScreeningStatus
        .mockResolvedValueOnce({ enabled: false, available: false })
        .mockResolvedValueOnce({ enabled: true, available: false });
      enableScreening.mockRejectedValueOnce(new Error('选股功能不可用，请检查后端日志'));

      render(<UiLanguageProvider><StockScreeningPage /></UiLanguageProvider>);

      fireEvent.click(await screen.findByRole('button', { name: '開啟選股' }));

      await waitFor(() => expect(getScreeningStatus).toHaveBeenCalledTimes(2));
      expect(await screen.findByText('选股功能不可用，请检查后端日志')).toBeInTheDocument();
      expect(screen.queryByText(/開啟選股失敗/)).not.toBeInTheDocument();
    });

    it('shows the known hotspot offline message in Traditional Chinese', async () => {
      getScreeningStatus.mockResolvedValueOnce({ enabled: true, available: true });
      getHotspots.mockResolvedValueOnce({
        enabled: true,
        provider: 'akshare',
        providerUsed: 'DsaEastMoneyHotspotProvider',
        hotspots: [],
        hotspotCount: 0,
        sourceErrors: ['eastmoney_hotspot_unavailable'],
        message: '热点源连接中断，暂无可用缓存。',
      });

      render(<UiLanguageProvider><StockScreeningPage /></UiLanguageProvider>);

      await waitFor(() => expect(getHotspots).toHaveBeenCalledTimes(1));
      fireEvent.click(screen.getByRole('button', { name: /展開熱點題材/ }));
      expect(await screen.findByText('熱點源連線中斷，暫無可用快取。')).toBeInTheDocument();
      expect(screen.queryByText('热点源连接中断，暂无可用缓存。')).not.toBeInTheDocument();
    });
  });
});

describe('screening explanation provenance labels', () => {
  it('maps source and quality codes in zh-TW and en, keeping unknown sources as is', () => {
    expect(screeningExplanationSourceLabel('zh-TW', 'legacy_result')).toBe('歷史結果');
    expect(screeningExplanationQualityLabel('zh-TW', 'unknown')).toBe('未知');
    expect(screeningExplanationSourceLabel('zh-TW', 'post_analyzer:scorecard')).toBe('後分析：scorecard');
    expect(screeningExplanationSourceLabel('en', 'legacy_result')).toBe('Historical result');
    expect(screeningExplanationSourceLabel('en', 'realtime_quote')).toBe('Realtime quote');
    expect(screeningExplanationQualityLabel('en', 'observed')).toBe('Observed');
    expect(screeningExplanationQualityLabel('en', 'partial')).toBe('Partial');
    expect(screeningExplanationSourceLabel('en', '测试源')).toBe('测试源');
    expect(screeningExplanationSourceLabel('en', undefined)).toBe('Unknown');
    expect(screeningExplanationQualityLabel('en', 'mystery')).toBe('mystery');
  });
});
