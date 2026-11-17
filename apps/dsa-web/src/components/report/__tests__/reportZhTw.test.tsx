import type React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import type { UiLanguage } from '../../../i18n/uiText';
import type {
  AnalysisContextPackOverview,
  AnalysisReport,
  MarketStructureContext,
  RunDiagnosticSummary,
} from '../../../types/analysis';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import { AnalysisContextSummary } from '../AnalysisContextSummary';
import { MarketReviewReportView } from '../MarketReviewReportView';
import { MarketStructureCard } from '../MarketStructureCard';
import { ReportDiagnostics } from '../ReportDiagnostics';
import { ReportOverview } from '../ReportOverview';
import { ReportStrategy } from '../ReportStrategy';

vi.mock('../../../api/history', () => ({
  historyApi: {
    getDiagnostics: vi.fn(),
    getMarkdown: vi.fn(),
    getNews: vi.fn().mockResolvedValue({ items: [] }),
  },
}));

const renderWithUi = (language: UiLanguage, node: React.ReactElement) => {
  window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, language);
  return render(<UiLanguageProvider>{node}</UiLanguageProvider>);
};

afterEach(() => {
  window.localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
});

const strategy = {
  idealBuy: '1680',
  secondaryBuy: '1650',
  stopLoss: '1600',
  takeProfit: '1800',
};

const meta = {
  queryId: 'q-zh-tw',
  stockCode: '600519',
  stockName: '贵州茅台',
  reportType: 'detailed' as const,
  reportLanguage: 'zh' as const,
  createdAt: '2026-03-21T08:00:00Z',
};

const summary = {
  analysisSummary: '趋势维持强势',
  operationAdvice: '继续观察买点',
  trendPrediction: '短线震荡偏强',
  sentimentScore: 78,
};

// 美股：筹码不支援、基本面降級
const usOverview: AnalysisContextPackOverview = {
  packVersion: '1.0',
  createdAt: '2026-04-10T08:30:00+00:00',
  subject: { code: 'AAPL', stockName: 'Apple', market: 'us' },
  blocks: [
    { key: 'quote', label: 'quote', status: 'available', source: 'mock_quote', warnings: [], missingReasons: [] },
    { key: 'fundamentals', label: 'fundamentals', status: 'fallback', source: 'cache', warnings: [], missingReasons: [] },
    { key: 'news', label: 'news', status: 'partial', source: 'search', warnings: [], missingReasons: [] },
    { key: 'chip', label: 'chip', status: 'not_supported', source: null, warnings: [], missingReasons: ['chip_not_supported'] },
    { key: 'daily_bars', label: 'daily_bars', status: 'missing', source: null, warnings: [], missingReasons: [] },
  ],
  counts: {
    available: 1,
    missing: 1,
    notSupported: 1,
    fallback: 1,
    stale: 0,
    estimated: 0,
    partial: 1,
    fetchFailed: 0,
  },
  dataQuality: {
    overallScore: 60,
    level: 'limited',
    blockScores: {},
    limitations: ['chip: not_supported'],
  },
  warnings: [],
  metadata: { triggerSource: 'api' },
};

const marketStructure: MarketStructureContext = {
  schemaVersion: 'market-structure-v1',
  status: 'partial',
  market: 'cn',
  tradeDate: '2026-07-12',
  marketThemeContext: {
    schemaVersion: 'market-theme-v1',
    status: 'ok',
    market: 'cn',
    activeThemes: [{ name: 'Robotics', rank: 1, source: 'concept' }],
    leadingConcepts: [],
    leadingIndustries: [],
    laggingThemes: [],
    themeBreadth: { activeCount: 1, leadingConceptCount: 0, leadingIndustryCount: 0, laggingCount: 0 },
    dataQuality: { status: 'ok', missingFields: [], sources: [], errors: [] },
  },
  stockMarketPosition: {
    schemaVersion: 'stock-market-position-v1',
    status: 'ok',
    stockCode: '600519',
    stockName: 'Kweichow Moutai',
    market: 'cn',
    primaryTheme: { name: 'Robotics', source: 'concept', rank: 1 },
    relatedBoards: [],
    stockRole: 'leader',
    themePhase: 'accelerating',
    riskTags: [],
    missingFields: [],
  },
};

const diagnosticSummary: RunDiagnosticSummary = {
  traceId: 'trace-1',
  taskId: 'task-1',
  queryId: 'query-1',
  stockCode: '600519',
  triggerSource: 'web',
  status: 'degraded',
  statusLabel: 'degraded',
  reason: '',
  copyText: 'trace_id: trace-1',
  components: {},
};

const marketReviewReport: AnalysisReport = {
  meta: {
    queryId: 'market-review-q',
    stockCode: 'MARKET',
    stockName: 'Market Review',
    reportType: 'market_review',
    reportLanguage: 'zh',
    createdAt: '2026-03-18T08:00:00Z',
  },
  summary: {
    analysisSummary: '',
    operationAdvice: '',
    trendPrediction: '',
    sentimentScore: undefined as unknown as number,
  },
};

describe('report area labels follow Traditional Chinese interface', () => {
  it('shows Traditional strategy labels for zh-TW interface with zh report', () => {
    renderWithUi('zh-TW', <ReportStrategy strategy={strategy} language="zh" />);
    expect(screen.getByText('停損價位')).toBeInTheDocument();
    expect(screen.getByText('停利目標')).toBeInTheDocument();
    expect(screen.queryByText('止损价位')).not.toBeInTheDocument();
  });

  it('keeps Simplified labels for zh and en interfaces with zh report', () => {
    const { unmount } = renderWithUi('zh', <ReportStrategy strategy={strategy} language="zh" />);
    expect(screen.getByText('止损价位')).toBeInTheDocument();
    unmount();
    renderWithUi('en', <ReportStrategy strategy={strategy} language="zh" />);
    expect(screen.getByText('止损价位')).toBeInTheDocument();
  });

  it('follows the report language for en and ko reports under zh-TW interface', () => {
    const { unmount } = renderWithUi('zh-TW', <ReportStrategy strategy={strategy} language="en" />);
    expect(screen.getByText('Stop Loss')).toBeInTheDocument();
    unmount();
    renderWithUi('zh-TW', <ReportStrategy strategy={strategy} language="ko" />);
    expect(screen.getByText('손절가')).toBeInTheDocument();
  });

  it('shows Traditional overview labels (操作建議) for zh-TW interface', () => {
    renderWithUi('zh-TW', <ReportOverview meta={meta} summary={summary} />);
    expect(screen.getByText('操作建議')).toBeInTheDocument();
    expect(screen.queryByText('操作建议')).not.toBeInTheDocument();
    expect(screen.getByText('恐懼貪婪指數')).toBeInTheDocument();
    expect(screen.getByText('樂觀')).toBeInTheDocument();
  });

  it('shows Traditional analysis context title and status badges for a US stock', () => {
    renderWithUi('zh-TW', <AnalysisContextSummary overview={usOverview} language="zh" />);
    const panel = screen.getByTestId('analysis-context-summary');
    expect(within(panel).getAllByText('輸入資料塊')[0]).toBeVisible();
    expect(screen.getAllByText('可用 1')[0]).toBeVisible();
    expect(screen.getAllByText('缺失 1')[0]).toBeVisible();
    expect(screen.getAllByText('不支援 1')[0]).toBeVisible();
    expect(screen.getAllByText('降級 1')[0]).toBeVisible();
    expect(screen.getAllByText('部分可用 1')[0]).toBeVisible();
    expect(screen.getAllByText('品質分 60/100 受限')[0]).toBeVisible();

    fireEvent.click(within(panel).getAllByText('輸入資料塊')[0]);
    expect(screen.getByText(/籌碼：不支援/)).toBeInTheDocument();
    expect(screen.getByText(/目前市場或標的不支援籌碼資料/)).toBeInTheDocument();
    expect(screen.queryByText(/筹码/)).not.toBeInTheDocument();
  });

  it('keeps Simplified analysis context labels for zh interface', () => {
    renderWithUi('zh', <AnalysisContextSummary overview={usOverview} language="zh" />);
    expect(screen.getAllByText('输入数据块')[0]).toBeVisible();
    expect(screen.getAllByText('降级 1')[0]).toBeVisible();
  });

  it('shows Traditional market structure card labels', () => {
    renderWithUi('zh-TW', <MarketStructureCard context={marketStructure} language="zh" />);
    expect(screen.getByText('題材主線與個股位置')).toBeInTheDocument();
    expect(screen.getByText('龍頭')).toBeInTheDocument();
    expect(screen.getAllByText('部分可用').length).toBeGreaterThan(0);
  });

  it('shows Traditional report diagnostics labels', () => {
    renderWithUi('zh-TW', <ReportDiagnostics summary={diagnosticSummary} language="zh" />);
    expect(screen.getByText('執行狀態')).toBeInTheDocument();
    expect(screen.getByText('部分降級')).toBeInTheDocument();
  });

  it('shows Traditional market review labels', () => {
    renderWithUi('zh-TW', <MarketReviewReportView report={marketReviewReport} content="## 指数\n内容" reportLanguage="zh" />);
    expect(screen.getByText('復盤摘要')).toBeInTheDocument();
    expect(screen.getByText('暫無摘要')).toBeInTheDocument();
  });
});
