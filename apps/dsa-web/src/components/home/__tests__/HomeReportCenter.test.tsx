import { fireEvent, render, screen, within } from '@testing-library/react';
import { createParsedApiError } from '../../../api/error';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import { clearStockKlineCache } from '../../../hooks/useStockKline';
import type { AnalysisReport } from '../../../types/analysis';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import { HomeReportCenter, type HomeReportCenterProps } from '../HomeReportCenter';

const { mockGetHistory } = vi.hoisted(() => ({ mockGetHistory: vi.fn() }));
vi.mock('../../../api/stocks', () => ({ stocksApi: { getHistory: mockGetHistory } }));
vi.mock('../../../api/history', () => ({
  historyApi: { getNews: vi.fn().mockResolvedValue({ items: [] }), getDiagnostics: vi.fn() },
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
  summary: {
    analysisSummary: '均線結構尚未完整多頭排列',
    operationAdvice: '觀望',
    trendPrediction: '震盪',
    sentimentScore: 42,
  },
};

const watchlist = { isInWatchlist: () => false, onToggle: vi.fn(), isActioning: false };

const renderCenter = (overrides: Partial<HomeReportCenterProps> = {}) => {
  window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh-TW');
  const props: HomeReportCenterProps = {
    data: report,
    tab: 'kline',
    onTabChange: vi.fn(),
    isAnalyzing: false,
    isHistoryTrendOpen: false,
    isHistoryTrendUnavailable: false,
    historyTrend: null,
    onReanalyze: vi.fn(),
    onAskFollowUp: vi.fn(),
    onToggleHistoryTrend: vi.fn(),
    onOpenFullReport: vi.fn(),
    watchlist,
    ...overrides,
  };
  return render(<UiLanguageProvider><HomeReportCenter {...props} /></UiLanguageProvider>);
};

describe('HomeReportCenter', () => {
  beforeEach(() => {
    clearStockKlineCache();
    mockGetHistory.mockReset();
    mockGetHistory.mockResolvedValue([]);
  });
  afterEach(() => window.localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY));

  it('shows the conclusion, the empty-news disclosure and the report actions in the conclusion panel', () => {
    renderCenter({
      data: { ...report, details: { emptyNewsDisclosure: '⚠️ 未配置搜索渠道，本次分析未纳入新闻面证据。' } },
    });
    const panel = screen.getByTestId('report-conclusion-panel');
    expect(within(panel).getByText('均線結構尚未完整多頭排列')).toBeInTheDocument();
    const note = within(panel).getByRole('note');
    expect(note).toHaveTextContent('未配置搜索渠道');
    expect(note.firstElementChild).toHaveAttribute('data-status', 'check');
    expect(note.textContent?.startsWith('⚠')).toBe(false);
    expect(note.textContent).not.toMatch(/\p{Extended_Pictographic}/u);
    const actions = within(panel).getByRole('group', { name: '報告操作' });
    expect(within(actions).getAllByRole('button').map((button) => button.textContent)).toEqual([
      '重新分析', '追問 AI', '歷史趨勢', '完整分析報告',
    ]);
  });

  it('marks an open 歷史趨勢 with aria-pressed and a ::after line, and shows the trend in the quote panel', () => {
    renderCenter({ isHistoryTrendOpen: true, historyTrend: <div>trend view</div> });
    const toggle = screen.getByRole('button', { name: '歷史趨勢' });
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(toggle.className).toContain('after:bg-primary');
    expect(within(screen.getByTestId('report-quote-panel')).getByText('trend view')).toBeInTheDocument();
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
  });

  it('keeps the stock-only watchlist toggle for stock and legacy reports and hides it for indexes', () => {
    const { unmount } = renderCenter();
    expect(screen.getByRole('button', { name: '加入自選' })).toBeInTheDocument();
    unmount();
    mockGetHistory.mockClear();
    renderCenter({ data: { ...report, meta: { ...report.meta, stockCode: 'sh000016', assetType: 'index' } } });
    expect(screen.queryByRole('button', { name: '加入自選' })).not.toBeInTheDocument();
    // Indexes have no stock daily bars: the K-line tab says so without a request.
    expect(screen.getByText('沒有日線資料')).toBeInTheDocument();
    expect(mockGetHistory).not.toHaveBeenCalled();
  });

  it('shows a watchlist failure only on the report for the stock that failed, with retry', () => {
    const onRetry = vi.fn();
    const failure = createParsedApiError({ title: '加入自選失敗', message: 'boom', category: 'unknown' });
    const { unmount } = renderCenter({ watchlist: { ...watchlist, actionError: failure, actionErrorCode: 'PLTR', onRetry } });
    const panel = screen.getByTestId('report-quote-panel');
    const alert = within(panel).getByRole('alert');
    expect(alert).toHaveTextContent('加入自選失敗');
    fireEvent.click(within(alert).getByRole('button', { name: '重試' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    unmount();

    renderCenter({
      data: { ...report, meta: { ...report.meta, id: 2, stockCode: 'AAPL', stockName: 'Apple' } },
      watchlist: { ...watchlist, actionError: failure, actionErrorCode: 'PLTR', onRetry },
    });
    expect(screen.queryByText('加入自選失敗')).not.toBeInTheDocument();
  });

  it('keeps the partial daily bar caveat in the quote header', () => {
    renderCenter({
      data: { ...report, meta: { ...report.meta, marketPhaseSummary: { market: 'us', phase: 'intraday', isPartialBar: true, warnings: [] } } },
    });
    expect(screen.getByTestId('report-quote-caveat')).toHaveTextContent('日線未完成');
  });

  it('falls back to the report snapshot for the quote row when no daily bars load', async () => {
    renderCenter({
      data: {
        ...report,
        details: {
          rawResult: {
            marketSnapshot: { open: '171.74', high: '172.28', low: '164.75', prevClose: '171.58', volume: '1516.96 萬股', amount: 'N/A' },
          },
        },
      },
    });
    const header = screen.getByTestId('report-quote-header');
    expect(within(header).getByText('171.74')).toHaveAttribute('data-figure');
    expect(within(header).getByText('171.58')).toBeInTheDocument();
    expect(within(header).getByText('4.39%')).toBeInTheDocument();
    expect(within(header).getByText('1516.96 萬股')).toBeInTheDocument();
  });

  it('shows a backend confidence level in the interface language', () => {
    const withConfidence = { ...report, details: { rawResult: { confidence_level: '中' } } } as AnalysisReport;
    const { unmount } = renderCenter({ data: withConfidence });
    expect(screen.getByText(/信心中/)).toBeInTheDocument();
    unmount();
    window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'en');
    render(<UiLanguageProvider><HomeReportCenter {...{
      data: withConfidence, tab: 'kline', onTabChange: vi.fn(), isAnalyzing: false, isHistoryTrendOpen: false,
      isHistoryTrendUnavailable: false, historyTrend: null, onReanalyze: vi.fn(), onAskFollowUp: vi.fn(),
      onToggleHistoryTrend: vi.fn(), onOpenFullReport: vi.fn(), watchlist,
    }} /></UiLanguageProvider>);
    expect(screen.getByText(/Medium confidence/)).toBeInTheDocument();
    expect(screen.queryByText(/Confidence 中/)).not.toBeInTheDocument();
  });
});
