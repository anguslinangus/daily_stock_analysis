import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastViewport } from '../../common/ToastViewport';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import { clearStockKlineCache } from '../../../hooks/useStockKline';
import { useWatchlist } from '../../../hooks/useWatchlist';
import { dismissToast, useToastStore } from '../../../stores/toastStore';
import type { AnalysisReport } from '../../../types/analysis';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import { HomeReportCenter } from '../HomeReportCenter';

const { mockGetHistory, mockGetWatchlist, mockAdd } = vi.hoisted(() => ({
  mockGetHistory: vi.fn(),
  mockGetWatchlist: vi.fn(),
  mockAdd: vi.fn(),
}));
vi.mock('../../../api/stocks', () => ({ stocksApi: { getHistory: mockGetHistory } }));
vi.mock('../../../api/history', () => ({
  historyApi: { getNews: vi.fn().mockResolvedValue({ items: [] }), getDiagnostics: vi.fn() },
}));
vi.mock('../../../api/systemConfig', () => ({
  systemConfigApi: { getWatchlist: mockGetWatchlist, addToWatchlist: mockAdd, removeFromWatchlist: vi.fn() },
}));

const report: AnalysisReport = {
  meta: {
    id: 7,
    queryId: 'q-7',
    stockCode: 'PLTR',
    stockName: 'Palantir',
    reportType: 'full',
    reportLanguage: 'zh',
    createdAt: '2026-11-16T17:57:21+08:00',
    currentPrice: 167.99,
    changePct: -2.09,
  },
  summary: { analysisSummary: 'x', operationAdvice: '觀望', trendPrediction: '震盪', sentimentScore: 42 },
};

function Harness() {
  const watchlist = useWatchlist();
  return (
    <>
      <HomeReportCenter
        data={report}
        tab="kline"
        onTabChange={vi.fn()}
        isAnalyzing={false}
        isHistoryTrendOpen={false}
        isHistoryTrendUnavailable={false}
        historyTrend={null}
        onReanalyze={vi.fn()}
        onAskFollowUp={vi.fn()}
        onToggleHistoryTrend={vi.fn()}
        onOpenFullReport={vi.fn()}
        watchlist={{
          isInWatchlist: watchlist.isInWatchlist,
          onToggle: watchlist.toggleWatchlist,
          isActioning: watchlist.isActioning,
          actionError: watchlist.actionError,
          actionErrorCode: watchlist.actionErrorCode,
          onRetry: () => void watchlist.retryLastAction(),
        }}
      />
      <ToastViewport />
    </>
  );
}

const renderHarness = () => {
  window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh-TW');
  return render(<UiLanguageProvider><Harness /></UiLanguageProvider>);
};

describe('HomeReportCenter action feedback', () => {
  beforeEach(() => {
    clearStockKlineCache();
    mockGetHistory.mockResolvedValue([]);
    mockGetWatchlist.mockResolvedValue([]);
    mockAdd.mockReset();
  });

  afterEach(() => {
    for (const toast of useToastStore.getState().toasts) dismissToast(toast.id);
    window.localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
  });

  it('keeps 加入自選 the same width while pending and announces success in the status viewport', async () => {
    let resolveAdd: (codes: string[]) => void = () => undefined;
    mockAdd.mockImplementation(() => new Promise((resolve) => {
      resolveAdd = resolve;
    }));
    renderHarness();

    const add = await screen.findByRole('button', { name: '加入自選' });
    const rest = within(add).getByText('加入自選');
    const pendingLabel = within(add).getByText('加入中…');
    // Both labels share one grid cell, so the wider one sets the width before and during the request.
    expect(rest.parentElement).toBe(pendingLabel.parentElement);
    expect(pendingLabel).toHaveClass('invisible');
    expect(add).toHaveClass('max-md:min-h-11', 'h-11');

    fireEvent.click(add);
    expect(add).toHaveAttribute('aria-busy', 'true');
    expect(add).toHaveAccessibleName('加入中…');
    expect(rest).toHaveClass('invisible');

    await act(async () => {
      resolveAdd(['PLTR']);
    });
    const status = screen.getByRole('status');
    expect(within(status).getByText('已加入自選：PLTR')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows a failure in place with 重試 and removes it once the retry succeeds', async () => {
    mockAdd.mockRejectedValueOnce(new Error('timeout of 30000ms exceeded')).mockResolvedValueOnce(['PLTR']);
    renderHarness();

    fireEvent.click(await screen.findByRole('button', { name: '加入自選' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('下一步：');
    fireEvent.click(within(alert).getByRole('button', { name: '重試' }));

    await waitFor(() => expect(mockAdd).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    expect(within(screen.getByRole('status')).getByText('已加入自選：PLTR')).toBeInTheDocument();
  });

  it('draws report tabs through the shared underline tabs with a 44px phone hit area', async () => {
    renderHarness();
    const tabs = await screen.findAllByRole('tab');
    expect(tabs).toHaveLength(5);
    for (const tab of tabs) {
      expect(tab).toHaveClass('min-h-11', 'min-w-11');
    }
    const news = tabs.find((tab) => tab.getAttribute('aria-selected') === 'false') as HTMLElement;
    expect(news).toHaveClass('hover:text-foreground', 'hover:after:bg-input', 'active:bg-pressed');
    const share = screen.getAllByRole('button').find((button) => button.className.includes('home-surface-button')) as HTMLElement;
    expect(share).toHaveClass('h-11', 'min-w-11');
  });
});
