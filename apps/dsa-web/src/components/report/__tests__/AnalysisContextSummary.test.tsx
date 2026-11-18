import type React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { historyApi } from '../../../api/history';
import type {
  AnalysisContextPackOverview,
  AnalysisReport,
  AnalysisResult,
  MarketStructureContext,
} from '../../../types/analysis';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import type { UiLanguage } from '../../../i18n/uiText';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import {
  AnalysisContextSummary,
  getDataStatusTier,
  summarizeDataStatus,
} from '../AnalysisContextSummary';
import { HomeReportCenter } from '../../home/HomeReportCenter';

vi.mock('../../../api/stocks', () => ({
  stocksApi: { getHistory: vi.fn().mockResolvedValue([]) },
}));

vi.mock('../../../api/history', () => ({
  historyApi: {
    getDiagnostics: vi.fn(),
    getNews: vi.fn(),
  },
}));

const renderWithUi = (language: UiLanguage, node: React.ReactElement) => {
  window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, language);
  return render(<UiLanguageProvider>{node}</UiLanguageProvider>);
};

afterEach(() => {
  window.localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
});

const emptyCounts = {
  available: 0,
  missing: 0,
  notSupported: 0,
  fallback: 0,
  stale: 0,
  estimated: 0,
  partial: 0,
  fetchFailed: 0,
};

/** PLTR 報告（history id 7）的實際區塊組合。 */
const pltrOverview: AnalysisContextPackOverview = {
  packVersion: '1.0',
  createdAt: '2026-11-17T08:30:00+00:00',
  subject: { code: 'PLTR', stockName: 'Palantir', market: 'us' },
  blocks: [
    { key: 'quote', label: 'quote', status: 'fallback', source: 'yfinance', warnings: ['realtime_provider_fallback'], missingReasons: [] },
    { key: 'daily_bars', label: 'daily_bars', status: 'available', source: 'storage.get_analysis_context', warnings: [], missingReasons: [] },
    { key: 'technical', label: 'technical', status: 'partial', source: 'trend_analyzer', warnings: ['intraday_realtime_overlay'], missingReasons: [] },
    { key: 'chip', label: 'chip', status: 'missing', source: null, warnings: [], missingReasons: ['chip_distribution_missing'] },
    { key: 'fundamentals', label: 'fundamentals', status: 'available', source: 'fundamental_pipeline', warnings: [], missingReasons: [] },
    { key: 'news', label: 'news', status: 'available', source: 'search', warnings: [], missingReasons: [] },
  ],
  // counts 故意與 blocks 不一致：摘要必須以 blocks 為準。
  counts: { ...emptyCounts, available: 99 },
  dataQuality: {
    overallScore: 82,
    level: 'usable',
    blockScores: { quote: 70, daily_bars: 100, technical: 80, chip: 0, fundamentals: 100, news: 100 },
    limitations: ['chip: missing'],
  },
  warnings: [],
  metadata: { triggerSource: 'api', newsResultCount: 8 },
};

const withBlocks = (
  blocks: AnalysisContextPackOverview['blocks'],
  dataQuality: AnalysisContextPackOverview['dataQuality'] = null,
): AnalysisContextPackOverview => ({ ...pltrOverview, blocks, dataQuality });

const block = (key: string, status: string): AnalysisContextPackOverview['blocks'][number] => ({
  key,
  label: key,
  status: status as AnalysisContextPackOverview['blocks'][number]['status'],
  source: null,
  warnings: [],
  missingReasons: [],
});

const allAvailableKeys = ['quote', 'daily_bars', 'technical', 'chip', 'fundamentals', 'news'];

const overview: AnalysisContextPackOverview = {
  packVersion: '1.0',
  createdAt: '2026-04-10T08:30:00+00:00',
  subject: {
    code: '600519',
    stockName: '贵州茅台',
    market: 'cn',
  },
  blocks: [
    {
      key: 'quote',
      label: '行情',
      status: 'available',
      source: 'mock_quote',
      warnings: [],
      missingReasons: [],
    },
    {
      key: 'news',
      label: '新闻',
      status: 'missing',
      source: null,
      warnings: ['news_provider_timeout'],
      missingReasons: ['news_context_missing'],
    },
    {
      key: 'fundamentals',
      label: '基本面',
      status: 'fetch_failed',
      source: 'fundamental_pipeline',
      warnings: [],
      missingReasons: ['fundamental_pipeline_failed'],
    },
  ],
  counts: {
    available: 1,
    missing: 1,
    notSupported: 0,
    fallback: 0,
    stale: 0,
    estimated: 0,
    partial: 0,
    fetchFailed: 1,
  },
  dataQuality: {
    overallScore: 82,
    level: 'usable',
    blockScores: {
      quote: 100,
      daily_bars: 100,
      technical: 100,
      news: 35,
      fundamentals: 25,
      chip: 100,
    },
    limitations: ['fundamentals: fetch_failed'],
  },
  warnings: ['intraday_realtime_overlay'],
  metadata: {
    triggerSource: 'api',
    newsResultCount: 3,
  },
};

const marketStructure: MarketStructureContext = {
  schemaVersion: 'market-structure-v1',
  status: 'ok',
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
    themeBreadth: {
      activeCount: 1,
      leadingConceptCount: 0,
      leadingIndustryCount: 0,
      laggingCount: 0,
    },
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
    stockRole: 'follower',
    themePhase: 'accelerating',
    riskTags: [],
    missingFields: [],
  },
};

describe('data status tiers', () => {
  it.each([
    ['available', 'ok'],
    ['fallback', 'limited'],
    ['stale', 'limited'],
    ['estimated', 'limited'],
    ['partial', 'limited'],
    ['missing', 'unavailable'],
    ['fetch_failed', 'unavailable'],
    ['not_supported', 'notApplicable'],
    ['brand_new_status', 'unavailable'],
    ['constructor', 'unavailable'],
  ])('maps %s to %s', (status, tier) => {
    expect(getDataStatusTier(status)).toBe(tier);
  });

  it.each([
    {
      name: 'PLTR: fallback/partial/missing with usable level',
      overview: pltrOverview,
      expected: { ok: 3, limited: 2, unavailable: 1, notApplicable: 0, total: 6, tone: 'neutral' },
    },
    {
      name: 'all available with good level',
      overview: withBlocks(allAvailableKeys.map((key) => block(key, 'available')), {
        overallScore: 100, level: 'good', blockScores: {}, limitations: [],
      }),
      expected: { ok: 6, limited: 0, unavailable: 0, notApplicable: 0, total: 6, tone: 'success' },
    },
    {
      name: 'chip not_supported, rest available, no level',
      overview: withBlocks(allAvailableKeys.map((key) => block(key, key === 'chip' ? 'not_supported' : 'available'))),
      expected: { ok: 5, limited: 0, unavailable: 0, notApplicable: 1, total: 6, tone: 'neutral' },
    },
    {
      name: 'level absent with a missing block',
      overview: withBlocks([block('quote', 'available'), block('chip', 'missing')]),
      expected: { ok: 1, limited: 0, unavailable: 1, notApplicable: 0, total: 2, tone: 'warning' },
    },
    {
      name: 'unknown status string counts as unavailable',
      overview: withBlocks([block('quote', 'available'), block('chip', 'weird_status')]),
      expected: { ok: 1, limited: 0, unavailable: 1, notApplicable: 0, total: 2, tone: 'warning' },
    },
    {
      name: 'limited level',
      overview: withBlocks([block('quote', 'fallback')], { overallScore: 50, level: 'limited', blockScores: {}, limitations: [] }),
      expected: { ok: 0, limited: 1, unavailable: 0, notApplicable: 0, total: 1, tone: 'warning' },
    },
    {
      name: 'poor level',
      overview: withBlocks([block('quote', 'missing')], { overallScore: 10, level: 'poor', blockScores: {}, limitations: [] }),
      expected: { ok: 0, limited: 0, unavailable: 1, notApplicable: 0, total: 1, tone: 'danger' },
    },
  ])('summarizes $name', ({ overview: input, expected }) => {
    const summary = summarizeDataStatus(input);
    expect(summary).toEqual(expected);
    expect(summary.ok + summary.limited + summary.unavailable + summary.notApplicable).toBe(input.blocks.length);
  });

  it('never gives not_supported a warning or danger tone', () => {
    const summary = summarizeDataStatus(
      withBlocks(allAvailableKeys.map((key) => block(key, key === 'chip' ? 'not_supported' : 'available'))),
    );
    expect(['warning', 'danger']).not.toContain(summary.tone);
  });
});

describe('AnalysisContextSummary collapsed line', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows one Traditional line for zh-TW interface with zh report', () => {
    renderWithUi('zh-TW', <AnalysisContextSummary overview={pltrOverview} language="zh" />);
    const toggle = screen.getByRole('button', { expanded: false });
    expect(toggle.textContent).toContain('分析資料：');
    expect(toggle.textContent).toContain('3 項正常・2 項有限制・1 項未取得');
    expect(toggle.textContent).toContain('品質 82/100');
    expect(toggle.querySelector('[class*="text-danger"], [class*="bg-danger/10"]')).toBeNull();
    expect(screen.getByTestId('analysis-context-summary-dot').className).toContain('bg-muted-text');
    expect(screen.getByRole('region', { name: '本次分析資料狀態' })).toBeInTheDocument();
  });

  it('keeps Simplified wording for zh interface', () => {
    renderWithUi('zh', <AnalysisContextSummary overview={pltrOverview} language="zh" />);
    expect(screen.getByRole('button').textContent).toContain('分析资料：3 项正常・2 项有限制・1 项未取得');
  });

  it('follows the report language for en reports under zh-TW interface', () => {
    renderWithUi('zh-TW', <AnalysisContextSummary overview={pltrOverview} language="en" />);
    expect(screen.getByRole('button').textContent).toContain('Data: 3 OK · 2 limited · 1 unavailable');
    expect(screen.getByText('3 OK · 2 limited · 1 unavailable')).toBeInTheDocument();
    expect(screen.getByText('Data:')).toBeInTheDocument();
  });

  it('follows the report language for ko reports under zh-TW interface', () => {
    renderWithUi('zh-TW', <AnalysisContextSummary overview={pltrOverview} language="ko" />);
    expect(screen.getByText('3개 정상 · 2개 제한 · 1개 미수집')).toBeInTheDocument();
  });

  it('reads all-normal when every block is available', () => {
    renderWithUi('zh-TW', (
      <AnalysisContextSummary
        overview={withBlocks(allAvailableKeys.map((key) => block(key, 'available')))}
        language="zh"
      />
    ));
    expect(screen.getByText('6 項全部正常')).toBeInTheDocument();
  });

  it('shows a not-applicable count for not_supported blocks', () => {
    renderWithUi('zh-TW', (
      <AnalysisContextSummary
        overview={withBlocks(allAvailableKeys.map((key) => block(key, key === 'chip' ? 'not_supported' : 'available')))}
        language="zh"
      />
    ));
    expect(screen.getByText('5 項正常・1 項不適用')).toBeInTheDocument();
  });

  it('renders nothing without an overview or blocks', () => {
    const { rerender } = render(<AnalysisContextSummary overview={null} />);
    expect(screen.queryByTestId('analysis-context-summary')).toBeNull();
    rerender(<AnalysisContextSummary overview={withBlocks([])} />);
    expect(screen.queryByTestId('analysis-context-summary')).toBeNull();
  });
});

describe('AnalysisContextSummary details disclosure', () => {
  it('is a native button wired to the details region and toggles aria-expanded', () => {
    renderWithUi('zh-TW', <AnalysisContextSummary overview={pltrOverview} language="zh" />);
    const toggle = screen.getByRole('button');
    // 原生 <button type="button">：瀏覽器原生以 Enter / Space 觸發 click，元件不另寫鍵盤處理。
    expect(toggle.tagName).toBe('BUTTON');
    expect(toggle).toHaveAttribute('type', 'button');
    toggle.focus();
    expect(toggle).toHaveFocus();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const controlsId = toggle.getAttribute('aria-controls');
    expect(controlsId).toBeTruthy();
    expect(document.getElementById(controlsId as string)).not.toBeNull();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(document.getElementById(controlsId as string)).toBeNull();
  });

  it('lists problem items first and keeps block order within a tier', () => {
    renderWithUi('zh-TW', <AnalysisContextSummary overview={pltrOverview} language="zh" />);
    fireEvent.click(screen.getByRole('button'));
    const rows = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(rows.map((row) => row.firstElementChild?.textContent)).toEqual([
      '籌碼', '行情', '技術', '日線', '基本面', '新聞',
    ]);
    expect(within(rows[0]).getByText('未取得')).toBeInTheDocument();
    expect(within(rows[1]).getByText('使用備用來源')).toBeInTheDocument();
    expect(within(rows[2]).getByText('部分取得')).toBeInTheDocument();
    expect(within(rows[3]).getByText('正常')).toBeInTheDocument();
    expect(within(rows[0]).getByText(/籌碼資料未進入本次分析/)).toBeInTheDocument();
    expect(rows[3].children).toHaveLength(2);
    expect(screen.getByText('僅列出進入本次 AI 分析的資料，不代表資料源執行狀態')).toBeInTheDocument();
  });

  it('hides diagnostic codes until the advanced disclosure is opened', () => {
    renderWithUi('zh-TW', <AnalysisContextSummary overview={pltrOverview} language="zh" />);
    fireEvent.click(screen.getByRole('button'));
    const advanced = screen.getByText('進階：來源與診斷碼').closest('details') as HTMLDetailsElement;
    expect(advanced).not.toHaveAttribute('open');
    expect(screen.getByText(/chip_distribution_missing/)).not.toBeVisible();
    expect(screen.getByText(/realtime_provider_fallback/)).not.toBeVisible();
    expect(screen.getByText('storage.get_analysis_context')).not.toBeVisible();

    fireEvent.click(screen.getByText('進階：來源與診斷碼'));
    expect(advanced).toHaveAttribute('open');
    expect(screen.getByText(/chip_distribution_missing/)).toBeVisible();
    expect(screen.getByText(/realtime_provider_fallback/)).toBeVisible();
    expect(screen.getByText('storage.get_analysis_context')).toBeVisible();
    expect(screen.getByText('品質分：82/100 可用')).toBeVisible();
    expect(screen.getByTestId('analysis-context-advanced-chip').textContent).toBe(
      '籌碼 — 來源：未記錄輸入來源；原因代碼：chip_distribution_missing；分數：0',
    );
    expect(screen.getByText(/資料限制：籌碼：未取得/)).toBeVisible();
  });

  it('collapses when a different report is shown', () => {
    const { rerender } = renderWithUi('zh-TW', (
      <AnalysisContextSummary overview={pltrOverview} language="zh" recordId={7} />
    ));
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'true');
    rerender(
      <UiLanguageProvider>
        <AnalysisContextSummary overview={pltrOverview} language="zh" recordId={8} />
      </UiLanguageProvider>,
    );
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false');
    // 回到先前展開過的報告也要是收合（A → B → A）
    rerender(
      <UiLanguageProvider>
        <AnalysisContextSummary overview={pltrOverview} language="zh" recordId={7} />
      </UiLanguageProvider>,
    );
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false');
  });

  it('explains blocks in plain language without diagnostic codes', () => {
    render(<AnalysisContextSummary overview={overview} />);
    fireEvent.click(screen.getByRole('button'));
    const list = screen.getByRole('list');
    expect(within(list).getByText(/新闻未进入本次 LLM 分析，结论未使用新闻上下文/)).toBeInTheDocument();
    expect(within(list).getByText(/基本面抓取失败，本次分析未使用基本面数据/)).toBeInTheDocument();
    expect(within(list).getByText('取得失败')).toBeInTheDocument();
    expect(within(list).queryByText(/诊断码|news_context_missing|fundamental_pipeline_failed/)).toBeNull();
  });

  it('uses status guidance for unknown reason codes and keeps the code in advanced', () => {
    render(<AnalysisContextSummary overview={withBlocks([{
      ...block('fundamentals', 'fetch_failed'),
      missingReasons: ['brand_new_internal_code'],
    }])} />);
    fireEvent.click(screen.getByRole('button'));
    expect(within(screen.getByRole('list')).getByText('数据抓取失败，本次分析未使用该数据；请检查数据源、网络或限流后重新分析')).toBeInTheDocument();
    expect(screen.getByText('brand_new_internal_code')).not.toBeVisible();
  });

  it('labels unrecognized statuses as unknown and shows the raw value only in advanced', () => {
    render(<AnalysisContextSummary overview={withBlocks([block('chip', 'weird_status')])} />);
    fireEvent.click(screen.getByRole('button'));
    expect(within(screen.getByRole('list')).getByText('状态不明')).toBeInTheDocument();
    expect(screen.getByText('weird_status')).not.toBeVisible();
  });

  it('does not render raw values or unexpected sensitive fields', () => {
    const unsafeOverview = {
      ...overview,
      value: 'raw trend payload',
      content: '完整新闻正文不应出现',
      apiKey: 'secret-key',
      blocks: [
        {
          ...overview.blocks[0],
          items: {
            price: {
              value: 1880,
              apiKey: 'secret-key',
            },
          },
        },
      ],
    } as unknown as AnalysisContextPackOverview;

    render(<AnalysisContextSummary overview={unsafeOverview} />);
    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(screen.getByText('进阶：来源与诊断码'));

    expect(screen.queryByText(/raw trend payload/)).not.toBeInTheDocument();
    expect(screen.queryByText(/完整新闻正文不应出现/)).not.toBeInTheDocument();
    expect(screen.queryByText(/secret-key/)).not.toBeInTheDocument();
  });
});

describe('Report data status line placement (night desk core conclusion panel)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the data status line inside the core conclusion panel, after the conclusion sentence', () => {
    vi.mocked(historyApi.getNews).mockResolvedValue({
      total: 0,
      items: [],
    });

    const report: AnalysisReport = {
      meta: {
        id: 1,
        queryId: 'q1',
        stockCode: '600519',
        stockName: '贵州茅台',
        reportType: 'detailed',
        reportLanguage: 'zh',
        createdAt: '2026-04-10T12:00:00',
        marketPhaseSummary: {
          market: 'cn',
          phase: 'intraday',
          marketLocalTime: '2026-04-10T10:30:00+08:00',
          sessionDate: '2026-04-10',
          effectiveDailyBarDate: '2026-04-09',
          isTradingDay: true,
          isMarketOpenNow: true,
          isPartialBar: true,
          minutesToOpen: null,
          minutesToClose: 150,
          triggerSource: 'api',
          analysisIntent: 'auto',
          warnings: [],
        },
      },
      summary: {
        analysisSummary: 'summary',
        operationAdvice: '持有',
        trendPrediction: '震荡',
        sentimentScore: 70,
      },
      strategy: {
        idealBuy: '120',
      },
      details: {
        analysisContextPackOverview: overview,
        marketStructure,
      },
    };
    const result: AnalysisResult = {
      queryId: 'q1',
      stockCode: '600519',
      stockName: '贵州茅台',
      report,
      diagnosticSummary: {
        status: 'normal',
        statusLabel: '正常',
        reason: '运行正常',
        components: {},
        copyText: '',
      },
      createdAt: '2026-04-10T12:00:00',
    };

    render(
      <HomeReportCenter
        data={result}
        tab="raw"
        onTabChange={() => undefined}
        isAnalyzing={false}
        isHistoryTrendOpen={false}
        isHistoryTrendUnavailable={false}
        historyTrend={null}
        onReanalyze={() => undefined}
        onAskFollowUp={() => undefined}
        onToggleHistoryTrend={() => undefined}
        onOpenFullReport={() => undefined}
      />,
    );

    const panel = screen.getByTestId('report-conclusion-panel');
    const contextSummary = within(panel).getByTestId('analysis-context-summary');
    const conclusion = within(panel).getByText('summary');
    expect(conclusion.compareDocumentPosition(contextSummary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(contextSummary).getByRole('button')).toHaveAttribute('aria-expanded', 'false');
    expect(within(contextSummary).getByText('品质 82/100')).toBeInTheDocument();
    // Visible whichever tab is selected: here the 原始資料 tab shows the run diagnostics.
    expect(within(screen.getByRole('tabpanel')).getByTestId('run-diagnostics')).toBeInTheDocument();
    fireEvent.click(within(contextSummary).getByRole('button'));
    expect(within(contextSummary).getByText(/新闻未进入本次 LLM 分析，结论未使用新闻上下文/)).toBeInTheDocument();
    expect(within(contextSummary).getByText(/报告页相关资讯由独立接口补充，显示与否不代表已进入本次分析/)).toBeInTheDocument();
  });

  it('ends the conclusion text with the sentence when the report has no analysis context overview', () => {
    vi.mocked(historyApi.getNews).mockResolvedValue({ total: 0, items: [] });
    vi.mocked(historyApi.getDiagnostics).mockReturnValue(new Promise(() => {}));
    const report: AnalysisReport = {
      meta: {
        id: 2,
        queryId: 'q2',
        stockCode: '600519',
        stockName: '贵州茅台',
        reportType: 'detailed',
        reportLanguage: 'zh',
        createdAt: '2026-04-10T12:00:00',
      },
      summary: {
        analysisSummary: 'summary',
        operationAdvice: '持有',
        trendPrediction: '震荡',
        sentimentScore: 70,
      },
      details: {},
    };

    render(
      <HomeReportCenter
        data={report}
        tab="kline"
        onTabChange={() => undefined}
        isAnalyzing={false}
        isHistoryTrendOpen={false}
        isHistoryTrendUnavailable={false}
        historyTrend={null}
        onReanalyze={() => undefined}
        onAskFollowUp={() => undefined}
        onToggleHistoryTrend={() => undefined}
        onOpenFullReport={() => undefined}
      />,
    );

    const panel = screen.getByTestId('report-conclusion-panel');
    expect(within(panel).queryByTestId('analysis-context-summary')).toBeNull();
    // The conclusion sentence is followed only by the report actions row.
    const conclusion = within(panel).getByText('summary');
    expect(conclusion.nextElementSibling).toBe(within(panel).getByRole('group'));
  });
});
