import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import { HomeStockWorkspace } from '../HomeStockWorkspace';
import type { HomeWatchlistRow, HomeWorkspaceTab } from '../HomeStockWorkspace';
import type { StockBarRowItem } from '../../history/StockBarItem';

function renderWorkspace({
  watchlistRows,
  selectedRecordId,
  selectedStockCode,
  selectedAssetType,
  activeTab = 'watchlist',
  language = 'zh',
  todayItems = [],
}: {
  watchlistRows: HomeWatchlistRow[];
  selectedRecordId?: number;
  selectedStockCode?: string;
  selectedAssetType?: 'stock' | 'index' | null;
  activeTab?: HomeWorkspaceTab;
  language?: 'zh' | 'en' | 'zh-TW';
  todayItems?: StockBarRowItem[];
}) {
  const onHistoryItemClick = vi.fn();
  const onRemoveFromWatchlist = vi.fn().mockResolvedValue(undefined);
  window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, language);

  const renderView = (rows: HomeWatchlistRow[]) => (
    <UiLanguageProvider>
      <HomeStockWorkspace
        activeTab={activeTab}
        onTabChange={vi.fn()}
        watchlistRows={rows}
        watchlistLoading={false}
        watchlistActioning={false}
        watchlistMessage={null}
        onAddToWatchlist={vi.fn().mockResolvedValue(undefined)}
        onRemoveFromWatchlist={onRemoveFromWatchlist}
        onRefreshWatchlist={vi.fn().mockResolvedValue(undefined)}
        onAnalyzeWatchlist={vi.fn().mockResolvedValue(undefined)}
        isBatchAnalyzing={false}
        batchStatus={null}
        todayItems={todayItems}
        isLoadingTodayItems={false}
        todayLoadError={false}
        watchlistAnalyzedTodayCount={rows.filter((row) => row.analyzedToday).length}
        historyItems={[]}
        isLoadingHistory={false}
        selectedStockCode={selectedStockCode}
        selectedAssetType={selectedAssetType ?? null}
        selectedRecordId={selectedRecordId}
        onHistoryItemClick={onHistoryItemClick}
      />
    </UiLanguageProvider>
  );
  const view = render(renderView(watchlistRows));

  return {
    onHistoryItemClick,
    onRemoveFromWatchlist,
    rerenderWatchlistRows: (rows: HomeWatchlistRow[]) => view.rerender(renderView(rows)),
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('HomeStockWorkspace', () => {
  it('switches 历史／自选／今日 with underline tabs instead of filled pills', () => {
    renderWorkspace({ watchlistRows: [], activeTab: 'watchlist' });

    const tablist = screen.getByRole('tablist');
    const tabs = within(tablist).getAllByRole('tab');
    expect(tabs.map((tab) => tab.textContent)).toEqual(['历史', '自选', '今日']);
    const selected = within(tablist).getByRole('tab', { name: '自选' });
    expect(selected).toHaveAttribute('aria-selected', 'true');
    expect(selected.className).toContain('after:bg-primary');
    expect(selected.className).toContain('after:h-px');
    expect(tablist).toHaveClass('border-b', 'border-border');
    for (const tab of tabs) {
      expect(tab.className).not.toMatch(/(^|\s)bg-primary/);
    }
  });

  it('uses the mobile scroll-shell contract for watchlist and today content', () => {
    renderWorkspace({ watchlistRows: [] });

    const workspace = screen.getByTestId('home-stock-workspace');
    expect(workspace).toHaveClass('home-stock-scroll-shell', 'rounded-[var(--radius)]', 'border', 'border-border', 'bg-card');
    expect(workspace).not.toHaveClass('glass-card');
    expect(workspace).not.toHaveClass('overflow-hidden');
    expect(screen.getByTestId('home-stock-workspace-scroll')).toHaveClass('overscroll-y-contain', 'touch-pan-y');
  });

  it('uses the same mobile scroll-shell contract around history and StockBar', () => {
    renderWorkspace({ watchlistRows: [], activeTab: 'history' });

    const workspace = screen.getByTestId('home-stock-workspace');
    const stockBar = screen.getByTestId('home-stock-bar');
    expect(workspace).toHaveClass('home-stock-scroll-shell');
    expect(workspace).not.toHaveClass('overflow-hidden');
    expect(stockBar).toHaveClass('home-stock-scroll-shell', 'min-h-0', 'rounded-[var(--radius)]', 'border', 'border-border', 'bg-card');
    expect(stockBar).not.toHaveClass('glass-card');
    expect(stockBar).not.toHaveClass('overflow-hidden');
    expect(screen.getByTestId('home-stock-bar-scroll')).toHaveClass('touch-pan-y');
  });

  it('opens the latest watchlist detail from a native button and keeps the row selected', () => {
    const { onHistoryItemClick } = renderWorkspace({
      watchlistRows: [{
        code: '600519',
        analyzedToday: true,
        latestItem: {
          id: 21,
          stockCode: '600519',
          stockName: '贵州茅台',
          sentimentScore: 88,
          operationAdvice: '买入',
          analysisCount: 1,
          lastAnalysisTime: '2026-03-19T09:00:00+08:00',
        },
      }],
      selectedRecordId: 21,
    });

    const row = screen.getByRole('button', { name: '打开 600519 最新分析详情' });
    fireEvent.click(row);

    expect(onHistoryItemClick).toHaveBeenCalledWith(21);
    expect(row.tagName).toBe('BUTTON');
    expect(row).toHaveAttribute('aria-current', 'true');
    expect(row).not.toHaveAttribute('aria-pressed');
  });

  it('shows change state and next-action signals for watchlist rows', () => {
    renderWorkspace({
      watchlistRows: [
        {
          code: '600519',
          analyzedToday: true,
          latestItem: {
            id: 21,
            stockCode: '600519',
            stockName: '贵州茅台',
            sentimentScore: 88,
            operationAdvice: '买入',
            analysisCount: 1,
            lastAnalysisTime: '2026-03-19T09:00:00+08:00',
          },
        },
        {
          code: '00700',
          analyzedToday: false,
          latestItem: {
            id: 22,
            stockCode: '00700',
            stockName: '腾讯控股',
            sentimentScore: 68,
            operationAdvice: 'neutral',
            analysisCount: 1,
            lastAnalysisTime: '2026-03-18T09:00:00+08:00',
          },
        },
        {
          code: 'AAPL',
          analyzedToday: false,
          activeTask: {
            taskId: 'task-aapl',
            stockCode: 'AAPL',
            status: 'processing',
            progress: 25,
            reportType: 'simple',
            createdAt: '2026-03-19T09:20:00+08:00',
          },
        },
      ],
    });

    const analyzedRow = within(screen.getByTestId('watchlist-row-600519'));
    expect(analyzedRow.getByText('变化')).toBeInTheDocument();
    expect(analyzedRow.getByText('今日已更新')).toBeInTheDocument();
    expect(analyzedRow.getByText('已完成')).toBeInTheDocument();
    expect(analyzedRow.getByText('打开最新报告')).toBeInTheDocument();
    const analyzedButton = analyzedRow.getByRole('button', { name: '打开 600519 最新分析详情' });
    expect(analyzedButton).toHaveAccessibleDescription('变化：今日已更新；状态：已完成；下一步：打开最新报告');
    // Signals are one 12px --secondary-text line joined by 「・」, not bordered cells or status dots.
    const signalLine = analyzedRow.getByTestId('watchlist-row-signals-600519');
    expect(signalLine).toHaveTextContent('变化 今日已更新・状态 已完成・下一步 打开最新报告');
    expect(signalLine).toHaveClass('text-xs', 'text-secondary-text');
    expect(signalLine.querySelector('.rounded-full, [class*="border"]')).toBeNull();

    const staleRow = within(screen.getByTestId('watchlist-row-00700'));
    expect(staleRow.getByText('有历史报告')).toBeInTheDocument();
    expect(staleRow.getByText('待更新')).toBeInTheDocument();
    expect(staleRow.getByText('运行今日分析')).toBeInTheDocument();
    expect(staleRow.getByRole('button', { name: '打开 00700 最新分析详情' })).toHaveAccessibleDescription(
      '变化：有历史报告；状态：待更新；下一步：运行今日分析',
    );

    const taskRow = within(screen.getByTestId('watchlist-row-AAPL'));
    expect(taskRow.getByText('等待首次分析')).toBeInTheDocument();
    expect(taskRow.getAllByText('任务分析中')).toHaveLength(2);
    expect(taskRow.getByText('等待任务完成')).toBeInTheDocument();
    expect(taskRow.getByRole('button', { name: '暂无 AAPL 的分析详情，可先分析' })).toHaveAccessibleDescription(
      '变化：等待首次分析；状态：任务分析中；下一步：等待任务完成',
    );
  });

  it('keeps asset-aware selection while excluding a running index from the pending count', () => {
    renderWorkspace({
      selectedStockCode: '000016',
      selectedAssetType: 'stock',
      watchlistRows: [
        { code: '000016', assetType: 'stock', analyzedToday: false },
        { code: '000016.SH', assetType: 'index', identityKey: 'sh000016', analyzedToday: false,
          activeTask: { taskId: 'index-task', stockCode: 'sh000016', status: 'processing', progress: 25,
            reportType: 'simple', createdAt: '2026-10-01T09:20:00+08:00' } },
      ],
    });
    expect(screen.getByText('今日待分析 1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '暂无 000016 的分析详情，可先分析' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: '暂无 000016.SH 的分析详情，可先分析' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('button', { name: '暂无 000016.SH 的分析详情，可先分析' })).toHaveAccessibleDescription(
      '变化：等待首次分析；状态：任务分析中；下一步：等待任务完成',
    );
  });

  it('localizes watchlist signal descriptions for assistive technology', () => {
    renderWorkspace({
      language: 'en',
      watchlistRows: [{
        code: 'AAPL',
        analyzedToday: false,
        latestItem: {
          id: 22,
          stockCode: 'AAPL',
          stockName: 'Apple',
          sentimentScore: 68,
          operationAdvice: 'neutral',
          analysisCount: 1,
          lastAnalysisTime: '2026-03-18T09:00:00+08:00',
        },
      }],
    });

    expect(screen.getByRole('button', { name: 'Open the latest analysis details for AAPL' })).toHaveAccessibleDescription(
      'Change: Has prior report; State: Pending update; Next action: Run today analysis',
    );
  });

  it('shows an explicit notice when a watchlist row has no detail yet', async () => {
    const { onHistoryItemClick } = renderWorkspace({
      watchlistRows: [{
        code: 'AAPL',
        analyzedToday: false,
      }],
    });

    const row = screen.getByRole('button', { name: '暂无 AAPL 的分析详情，可先分析' });
    fireEvent.click(row);

    expect(await screen.findByRole('alert')).toHaveTextContent('暂无分析详情，可先分析。');
    expect(onHistoryItemClick).not.toHaveBeenCalled();
  });

  it('shows loading feedback instead of no-detail copy while latest detail lookup is still pending', async () => {
    const { onHistoryItemClick } = renderWorkspace({
      watchlistRows: [{
        code: 'AAPL',
        analyzedToday: false,
        isTodayStatusLoading: true,
      }],
    });

    const row = screen.getByRole('button', { name: '正在查找 AAPL 的最新分析详情' });
    fireEvent.click(row);

    expect(await screen.findByRole('alert')).toHaveTextContent('正在查找最新分析详情，请稍候。');
    expect(onHistoryItemClick).not.toHaveBeenCalled();
    expect(screen.getByText('正在查找详情...')).toBeInTheDocument();
  });

  it('shows retry feedback instead of no-detail copy when the latest detail lookup failed', async () => {
    const { onHistoryItemClick } = renderWorkspace({
      watchlistRows: [{
        code: 'AAPL',
        analyzedToday: false,
        isTodayStatusUnknown: true,
      }],
    });

    const row = screen.getByRole('button', { name: 'AAPL 的最新分析详情暂时无法确认，请稍后重试' });
    fireEvent.click(row);

    expect(await screen.findByRole('alert')).toHaveTextContent('最新分析详情暂时无法确认，请稍后重试。');
    expect(screen.queryByText('暂无分析详情，可先分析。')).not.toBeInTheDocument();
    expect(screen.getByText('详情暂不可用')).toBeInTheDocument();
    expect(onHistoryItemClick).not.toHaveBeenCalled();
  });

  it('does not expose a cached detail while the current row status is unsettled', async () => {
    const cachedItem = {
      id: 24,
      stockCode: 'AAPL',
      stockName: 'Apple',
      sentimentScore: 68,
      operationAdvice: 'neutral',
      analysisCount: 1,
      lastAnalysisTime: '2026-03-18T09:20:00+08:00',
    };
    const { onHistoryItemClick, rerenderWatchlistRows } = renderWorkspace({
      watchlistRows: [{
        code: 'AAPL',
        analyzedToday: false,
        latestItem: cachedItem,
        isTodayStatusLoading: true,
      }],
    });

    fireEvent.click(screen.getByRole('button', { name: '\u6b63\u5728\u67e5\u627e AAPL \u7684\u6700\u65b0\u5206\u6790\u8be6\u60c5' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('\u6b63\u5728\u67e5\u627e\u6700\u65b0\u5206\u6790\u8be6\u60c5\uff0c\u8bf7\u7a0d\u5019\u3002');
    expect(onHistoryItemClick).not.toHaveBeenCalled();

    rerenderWatchlistRows([{
      code: 'AAPL',
      analyzedToday: false,
      latestItem: cachedItem,
      isTodayStatusUnknown: true,
    }]);
    fireEvent.click(screen.getByRole('button', { name: 'AAPL \u7684\u6700\u65b0\u5206\u6790\u8be6\u60c5\u6682\u65f6\u65e0\u6cd5\u786e\u8ba4\uff0c\u8bf7\u7a0d\u540e\u91cd\u8bd5' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('\u6700\u65b0\u5206\u6790\u8be6\u60c5\u6682\u65f6\u65e0\u6cd5\u786e\u8ba4\uff0c\u8bf7\u7a0d\u540e\u91cd\u8bd5\u3002');
    });
    expect(onHistoryItemClick).not.toHaveBeenCalled();
  });

  it('clears a loading notice when the same row detail lookup settles', async () => {
    const { rerenderWatchlistRows } = renderWorkspace({
      watchlistRows: [{
        code: 'AAPL',
        analyzedToday: false,
        isTodayStatusLoading: true,
      }],
    });

    const row = screen.getByTestId('watchlist-row-AAPL');
    fireEvent.click(row.querySelector('button[aria-describedby]') as HTMLButtonElement);
    expect(await screen.findByRole('alert')).toBeInTheDocument();

    rerenderWatchlistRows([{
      code: 'AAPL',
      analyzedToday: false,
      latestItem: {
        id: 22,
        stockCode: 'AAPL',
        stockName: 'Apple',
        sentimentScore: 72,
        operationAdvice: 'neutral',
        analysisCount: 1,
        lastAnalysisTime: '2026-03-19T09:00:00+08:00',
      },
    }]);

    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    expect(row.querySelector('button[aria-describedby]')).toBeInTheDocument();
  });

  it('clears a no-detail notice when the matching row receives a detail', async () => {
    const { rerenderWatchlistRows } = renderWorkspace({
      watchlistRows: [{
        code: 'AAPL',
        analyzedToday: false,
      }],
    });

    fireEvent.click(screen.getByRole('button', { name: '暂无 AAPL 的分析详情，可先分析' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('暂无分析详情，可先分析。');

    rerenderWatchlistRows([{
      code: 'AAPL',
      analyzedToday: true,
      latestItem: {
        id: 23,
        stockCode: 'AAPL',
        stockName: 'Apple',
        sentimentScore: 80,
        operationAdvice: 'buy',
        analysisCount: 1,
        lastAnalysisTime: '2026-03-19T10:00:00+08:00',
      },
    }]);

    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: '打开 AAPL 最新分析详情' })).toBeInTheDocument();
  });

  it('derives an opened notice from the latest row state instead of retaining stale copy', async () => {
    const { rerenderWatchlistRows } = renderWorkspace({
      watchlistRows: [{
        code: 'AAPL',
        analyzedToday: false,
      }],
    });

    const row = screen.getByTestId('watchlist-row-AAPL');
    fireEvent.click(row.querySelector('button[aria-describedby]') as HTMLButtonElement);
    expect(await screen.findByRole('alert')).toHaveTextContent('\u6682\u65e0\u5206\u6790\u8be6\u60c5\uff0c\u53ef\u5148\u5206\u6790\u3002');

    rerenderWatchlistRows([{
      code: 'AAPL',
      analyzedToday: false,
      isTodayStatusLoading: true,
    }]);
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('\u6b63\u5728\u67e5\u627e\u6700\u65b0\u5206\u6790\u8be6\u60c5\uff0c\u8bf7\u7a0d\u5019\u3002');
    });

    rerenderWatchlistRows([{
      code: 'AAPL',
      analyzedToday: false,
      isTodayStatusUnknown: true,
    }]);
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('\u6700\u65b0\u5206\u6790\u8be6\u60c5\u6682\u65f6\u65e0\u6cd5\u786e\u8ba4\uff0c\u8bf7\u7a0d\u540e\u91cd\u8bd5\u3002');
    });
  });

  it('does not bubble delete clicks into detail opening', async () => {
    const { onHistoryItemClick, onRemoveFromWatchlist } = renderWorkspace({
      watchlistRows: [{
        code: '600519',
        analyzedToday: true,
        latestItem: {
          id: 21,
          stockCode: '600519',
          stockName: '贵州茅台',
          sentimentScore: 88,
          operationAdvice: '买入',
          analysisCount: 1,
          lastAnalysisTime: '2026-03-19T09:00:00+08:00',
        },
      }],
    });

    fireEvent.click(screen.getByRole('button', { name: '从自选股移除 600519' }));

    expect(onRemoveFromWatchlist).toHaveBeenCalledWith('600519');
    expect(onHistoryItemClick).not.toHaveBeenCalled();
  });

  it('keeps the watchlist row selected for equivalent stock-code formats', () => {
    renderWorkspace({
      watchlistRows: [{
        code: 'HK700',
        analyzedToday: true,
        latestItem: {
          id: 88,
          stockCode: '00700',
          stockName: '腾讯控股',
          sentimentScore: 91,
          operationAdvice: '买入',
          analysisCount: 1,
          lastAnalysisTime: '2026-03-19T09:00:00+08:00',
        },
      }],
      selectedStockCode: '00700.HK',
    });

    expect(screen.getByRole('button', { name: '打开 HK700 最新分析详情' })).toHaveAttribute('aria-current', 'true');
  });

  it('keeps a same-code stock row selected without selecting the index row', () => {
    renderWorkspace({
      watchlistRows: [
        {
          code: 'sh000016',
          assetType: 'index',
          analyzedToday: true,
          latestItem: {
            id: 31,
            stockCode: 'sh000016',
            stockName: '上证50',
            sentimentScore: 66,
            operationAdvice: '观望',
            analysisCount: 1,
            lastAnalysisTime: '2026-03-19T09:00:00+08:00',
            assetType: 'index',
          },
        },
        {
          code: '000016',
          assetType: 'stock',
          analyzedToday: true,
          latestItem: {
            id: 32,
            stockCode: '000016',
            stockName: '深康佳A',
            sentimentScore: 71,
            operationAdvice: '买入',
            analysisCount: 1,
            lastAnalysisTime: '2026-03-19T09:00:00+08:00',
            assetType: 'stock',
          },
        },
      ],
      selectedStockCode: '000016',
      selectedAssetType: 'stock',
      selectedRecordId: 32,
    });

    const stockRowButton = screen.getByTestId('watchlist-row-000016').querySelector('button[aria-describedby]');
    const indexRowButton = screen.getByTestId('watchlist-row-sh000016').querySelector('button[aria-describedby]');
    expect(stockRowButton).toHaveAttribute('aria-current', 'true');
    expect(indexRowButton).not.toHaveAttribute('aria-current');
  });

  it('selects the index row when the index report is active', () => {
    renderWorkspace({
      watchlistRows: [
        {
          code: 'sh000016',
          assetType: 'index',
          analyzedToday: true,
          latestItem: {
            id: 41,
            stockCode: 'SH000016',
            stockName: '上证50',
            sentimentScore: 66,
            operationAdvice: '观望',
            analysisCount: 2,
            lastAnalysisTime: '2026-03-19T09:00:00+08:00',
            assetType: 'index',
          },
        },
        {
          code: '000016',
          assetType: 'stock',
          analyzedToday: true,
          latestItem: {
            id: 42,
            stockCode: '000016',
            stockName: '深康佳A',
            sentimentScore: 71,
            operationAdvice: '买入',
            analysisCount: 1,
            lastAnalysisTime: '2026-03-19T09:00:00+08:00',
            assetType: 'stock',
          },
        },
      ],
      selectedStockCode: 'sh000016',
      selectedAssetType: 'index',
      selectedRecordId: 41,
    });

    const indexRowButton = screen.getByTestId('watchlist-row-sh000016').querySelector('button[aria-describedby]');
    const stockRowButton = screen.getByTestId('watchlist-row-000016').querySelector('button[aria-describedby]');
    expect(indexRowButton).toHaveAttribute('aria-current', 'true');
    expect(stockRowButton).not.toHaveAttribute('aria-current');
  });

  it('selects an alias-form index row via its registry identity even without a latest detail (PR #2312)', () => {
    renderWorkspace({
      watchlistRows: [
        {
          code: '000016.SH',
          assetType: 'index',
          identityKey: 'sh000016',
          analyzedToday: true,
        },
        {
          code: '000016',
          assetType: 'stock',
          analyzedToday: true,
        },
      ],
      selectedStockCode: 'sh000016',
      selectedAssetType: 'index',
    });

    // No `selectedRecordId` and no latest detail on either row, so selection
    // must come from the identity comparison: the canonical report pairs with
    // the alias row through `identityKey` (HomePage's registry resolution) and
    // never with the bare `000016` stock row.
    const aliasRowButton = screen.getByTestId('watchlist-row-000016.SH').querySelector('button[aria-describedby]');
    const stockRowButton = screen.getByTestId('watchlist-row-000016').querySelector('button[aria-describedby]');
    expect(aliasRowButton).toHaveAttribute('aria-current', 'true');
    expect(stockRowButton).not.toHaveAttribute('aria-current');
  });

  it('keeps the no-detail notice on the triggering index row instead of reusing the same-code stock row detail (PR #2312)', async () => {
    const { onHistoryItemClick } = renderWorkspace({
      watchlistRows: [
        {
          code: '000016',
          assetType: 'stock',
          analyzedToday: true,
          latestItem: {
            id: 99,
            stockCode: '000016',
            stockName: '深康佳A',
            sentimentScore: 70,
            operationAdvice: '买入',
            analysisCount: 1,
            lastAnalysisTime: '2026-03-19T09:00:00+08:00',
            assetType: 'stock',
          },
        },
        {
          code: '000016.SH',
          assetType: 'index',
          analyzedToday: false,
        },
      ],
    });

    fireEvent.click(screen.getByTestId('watchlist-row-000016.SH').querySelector('button[aria-describedby]') as HTMLButtonElement);

    // The index row has no detail yet. The notice carries the triggering row's
    // own code+assetType (000016.SH / index); without that, the shared stock
    // normalization would fold 000016.SH to 000016 and the notice would be
    // swallowed by the stock row (which HAS a detail).
    expect(await screen.findByRole('alert')).toHaveTextContent('暂无分析详情，可先分析。');
    expect(onHistoryItemClick).not.toHaveBeenCalled();
  });

  it('left-aligns the empty watchlist without an icon circle', () => {
    renderWorkspace({ watchlistRows: [] });

    const block = screen.getByText('暂无自选股').closest('div.flex-col');
    expect(block).toHaveClass('text-left', 'items-start');
    expect(block).not.toHaveClass('text-center');
    expect(document.querySelector('.home-state-icon-muted')).toBeNull();
  });

  it('left-aligns the empty today list', () => {
    renderWorkspace({ watchlistRows: [], activeTab: 'today' });

    expect(screen.getByText('今天还没有分析结果').closest('div.flex-col')).toHaveClass('text-left', 'items-start');
  });

  it('renders full watchlist names, falls back to the code, and shows a tooltip only when cut off', () => {
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(240);
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(120);
    renderWorkspace({
      watchlistRows: [
        {
          code: '2317',
          analyzedToday: false,
          latestItem: {
            id: 31,
            stockCode: '2317',
            stockName: '鴻海精密工業股份有限公司',
            analysisCount: 1,
          },
        },
        { code: '600000', analyzedToday: false },
      ],
    });

    const name = screen.getByText('鴻海精密工業股份有限公司');
    expect(name).toHaveClass('min-w-0', 'truncate');
    // Empty name: the code is the name.
    expect(within(screen.getByTestId('watchlist-row-600000')).getAllByText('600000').length).toBeGreaterThanOrEqual(2);

    const rowButton = screen.getByRole('button', { name: '打开 2317 最新分析详情' });
    expect(rowButton).not.toHaveAttribute('title');
    fireEvent.mouseEnter(rowButton.parentElement as HTMLElement);
    expect(screen.getByRole('tooltip')).toHaveTextContent('鴻海精密工業股份有限公司');
  });

  it('keeps the name Tooltip wrapper when the watchlist name fits, without showing a tooltip', () => {
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(100);
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(120);
    renderWorkspace({
      watchlistRows: [
        {
          code: '2317',
          analyzedToday: false,
          latestItem: { id: 31, stockCode: '2317', stockName: '鴻海', analysisCount: 1 },
        },
      ],
    });

    const rowButton = screen.getByRole('button', { name: '打开 2317 最新分析详情' });
    const wrapper = rowButton.parentElement as HTMLElement;
    expect(wrapper.tagName).toBe('SPAN');
    expect(wrapper).toHaveClass('inline-flex', 'min-w-0');
    fireEvent.mouseEnter(wrapper);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('sets watchlist secondary lines at 12px with nothing below 11px', () => {
    renderWorkspace({
      watchlistRows: [{ code: '600519', analyzedToday: false }],
    });

    const row = screen.getByTestId('watchlist-row-600519');
    expect(row.querySelectorAll('.text-\\[10px\\], .text-\\[9px\\]')).toHaveLength(0);
    expect(screen.getByTestId('watchlist-row-signals-600519')).toHaveClass('text-xs');
    // Name falls back to the code; the second match is line 2's code.
    expect(within(row).getAllByText('600519')[1].parentElement).toHaveClass('text-xs', 'font-mono', 'text-muted-text');
  });

  it('reads a watchlist row as name then `42 觀望`, with code, time and the signed change on line 2', () => {
    renderWorkspace({
      language: 'zh-TW',
      selectedRecordId: 31,
      watchlistRows: [{
        code: 'PLTR',
        analyzedToday: true,
        latestItem: {
          id: 31,
          stockCode: 'PLTR',
          stockName: 'PLTR',
          sentimentScore: 42,
          action: 'watch',
          analysisCount: 1,
          lastAnalysisTime: '2026-11-16T17:57:00',
          changePct: -2.09,
        },
      }],
    });

    const row = screen.getByTestId('watchlist-row-PLTR');
    expect(row).toHaveClass('home-history-item', 'home-history-item-selected');
    const grid = row.querySelector('.grid-cols-\\[minmax\\(0\\,1fr\\)_auto\\].items-baseline') as HTMLElement;
    const [name, score, meta, change] = Array.from(grid.children);
    expect(name.textContent).toMatch(/^PLTR/);
    expect(score).toHaveTextContent(/^42 觀望$/);
    expect(meta.textContent).toMatch(/^PLTR.*2026\/11\/16 17:57$/);
    expect(grid.textContent?.endsWith('\u22122.09%')).toBe(true);
    expect(within(change as HTMLElement).getByText('\u22122.09%')).toHaveClass('text-market-down');

    // No Badge, no pill, no colored fill anywhere in the row.
    expect(row.querySelector('[data-variant="default"], .rounded-full')).toBeNull();
    expect([...row.querySelectorAll('*')].filter((node) => (
      /(^|\s)bg-(?!card\b|hover\b|transparent\b)/.test(node.getAttribute('class') ?? '')
    ))).toEqual([]);
  });

  it('shows the signed change, or `—` when missing, on today rows', () => {
    renderWorkspace({
      activeTab: 'today',
      watchlistRows: [],
      todayItems: [
        { id: 41, stockCode: 'NVDA', stockName: 'NVDA', sentimentScore: 70, analysisCount: 1, changePct: 0.5 },
        { id: 42, stockCode: 'TSLA', stockName: 'TSLA', sentimentScore: 30, analysisCount: 1 },
      ],
    });

    const up = within(screen.getByTestId('today-row-NVDA')).getByTestId('history-card-change');
    expect(up).toHaveTextContent('+0.50%');
    expect(up).toHaveClass('text-market-up');
    const missing = within(screen.getByTestId('today-row-TSLA')).getByTestId('history-card-change');
    expect(missing).toHaveTextContent(/^\u2014$/);
    expect(missing).toHaveClass('text-muted-text');
    expect(screen.getByTestId('today-row-NVDA')).toHaveClass('home-history-item');
  });
});
