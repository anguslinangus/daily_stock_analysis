import type React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AnalysisReport, MarketReviewPayload } from '../../../types/analysis';
import { MarketReviewReportView } from '../MarketReviewReportView';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';

vi.mock('../../../api/history', () => ({
  historyApi: {
    getMarkdown: vi.fn(),
  },
}));

const englishMarketReviewReport: AnalysisReport = {
  meta: {
    queryId: 'market-review-q-1',
    stockCode: 'MARKET',
    stockName: 'Market Review',
    reportType: 'market_review',
    reportLanguage: 'en',
    createdAt: '2026-03-18T08:00:00Z',
  },
  summary: {
    analysisSummary: '',
    operationAdvice: '',
    trendPrediction: '',
    sentimentScore: undefined as unknown as number,
  },
};

const combinedMarketReviewPayload: MarketReviewPayload = {
  version: 1,
  kind: 'market_review',
  region: 'cn,hk',
  language: 'zh',
  rootTitle: '大盘复盘',
  markets: {
    cn: {
      title: 'A股市场',
      breadth: {
        upCount: 3120,
        downCount: 1420,
        limitUpCount: 72,
        limitDownCount: 4,
        totalAmount: 9600,
        turnoverUnit: '亿元',
      },
      indices: [{
        code: '000300',
        name: '沪深300',
        current: 3920.2,
        changePct: 1.2,
        high: 3940.5,
        low: 3860.1,
      }],
      sectors: {
        top: [{ name: '半导体', changePct: 2.35 }],
        bottom: [{ name: '煤炭', changePct: -1.1 }],
      },
      concepts: {
        top: [{ name: '机器人概念', changePct: 4.2 }],
        bottom: [{ name: '转基因', changePct: -2.05 }],
      },
    },
    hk: {
      title: '港股市场',
      breadth: {
        upCount: 680,
        downCount: 410,
        limitUpCount: 0,
        limitDownCount: 0,
        totalAmount: 1180,
        turnoverUnit: '亿港元',
      },
      indices: [{
        code: 'HSI',
        name: '恒生指数',
        current: 18920.4,
        changePct: -0.5,
        high: 19050.2,
        low: 18780.3,
      }],
    },
  },
};

const noBreadthMarketReviewPayload: MarketReviewPayload = {
  version: 1,
  kind: 'market_review',
  region: 'us',
  language: 'en',
  title: 'Market Review',
  rootTitle: 'Market Review',
  indices: [{
    code: 'SPX',
    name: 'S&P 500',
    current: 5200,
    changePct: 0.68,
    high: 5235.2,
    low: 5170.4,
  }],
  sectors: {
    top: [{ name: 'Technology', changePct: 1.9 }],
    bottom: [{ name: 'Energy', changePct: -0.8 }],
  },
  news: [],
  sections: [],
};

const chineseBackendMarketReviewReport: AnalysisReport = {
  meta: { ...englishMarketReviewReport.meta, stockName: '大盘复盘', reportLanguage: 'zh' },
  summary: {
    analysisSummary: '指数分化',
    operationAdvice: '查看复盘',
    trendPrediction: '大盘复盘',
    sentimentScore: 50,
  },
};

const renderInLanguage = (language: 'en' | 'zh-TW', ui: React.ReactElement) => {
  window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, language);
  return render(<UiLanguageProvider>{ui}</UiLanguageProvider>);
};

describe('MarketReviewReportView', () => {
  it('shows the title and advice / trend rows from the frontend market review labels, not backend text', () => {
    try {
      const { unmount } = renderInLanguage('en', (
        <MarketReviewReportView report={chineseBackendMarketReviewReport} content="# 大盘复盘" reportLanguage="zh" />
      ));
      expect(screen.getAllByRole('heading', { level: 2 })[0]).toHaveTextContent('Market Review');
      const rows = screen.getByTestId('market-review-summary').querySelectorAll('[data-summary-row]');
      expect(rows[2]).toHaveTextContent('Action Advice');
      expect(rows[2]).toHaveTextContent('View review');
      expect(rows[3]).toHaveTextContent('Trend Outlook');
      expect(rows[3]).toHaveTextContent('Market review');
      expect(rows[2].textContent).not.toMatch(/[㐀-鿿]/);
      expect(rows[3].textContent).not.toMatch(/[㐀-鿿]/);
      unmount();

      renderInLanguage('zh-TW', (
        <MarketReviewReportView report={chineseBackendMarketReviewReport} content="# 大盘复盘" reportLanguage="zh" />
      ));
      expect(screen.getAllByRole('heading', { level: 2 })[0]).toHaveTextContent('大盤復盤');
      expect(screen.queryByText(/覆盤|复盘/)).not.toBeInTheDocument();
      expect(screen.getByText('查看復盤')).toBeInTheDocument();
    } finally {
      window.localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
    }
  });

  it('uses localized summary card labels and fallbacks for English reports', () => {
    render(
      <MarketReviewReportView
        report={englishMarketReviewReport}
        content="# Market Review"
        reportLanguage="en"
      />,
    );

    expect(screen.getByText('Review Summary')).toBeInTheDocument();
    expect(screen.getByText('Review conclusion')).toBeInTheDocument();
    expect(screen.getByText('Market Sentiment')).toBeInTheDocument();
    expect(screen.getByText('Action Advice')).toBeInTheDocument();
    expect(screen.getByText('Trend Outlook')).toBeInTheDocument();
    expect(screen.getAllByText('—')).toHaveLength(4);
    expect(screen.queryByText('No review summary yet')).not.toBeInTheDocument();
    expect(screen.queryByText('复盘摘要')).not.toBeInTheDocument();
    expect(screen.queryByText('暂无摘要')).not.toBeInTheDocument();
  });

  it('shows the summary as one panel with a dash for missing values and no uppercase labels', () => {
    const { container } = render(
      <MarketReviewReportView
        report={{
          ...englishMarketReviewReport,
          meta: { ...englishMarketReviewReport.meta, reportLanguage: 'zh' },
          summary: {
            analysisSummary: '指数分化，量能温和',
            operationAdvice: '',
            trendPrediction: '',
            sentimentScore: 58,
          },
        }}
        content="# 大盘复盘"
        reportLanguage="zh"
        payload={combinedMarketReviewPayload}
      />,
    );

    const panel = screen.getByTestId('market-review-summary');
    expect(within(panel).getByRole('heading', { name: '复盘摘要' })).toBeInTheDocument();
    const rows = panel.querySelectorAll('[data-summary-row]');
    expect(rows).toHaveLength(4);
    expect(rows[0]).toHaveTextContent('复盘结论');
    expect(rows[1]).toHaveTextContent('58 /100');
    expect(rows[1].querySelectorAll('[data-segment="filled"]')).toHaveLength(11);
    expect(rows[2].querySelector('dd span')).toHaveTextContent('—');
    expect(rows[2].querySelector('dd span')).toHaveClass('text-muted-text');
    expect(rows[3].querySelector('dd span')).toHaveTextContent('—');
    expect(container.querySelector('.label-uppercase')).toBeNull();
    const breadth = screen.getAllByTestId('market-review-breadth')[0];
    breadth.querySelectorAll('dd').forEach((value) => expect(value).toHaveAttribute('data-figure'));
  });

  it('renders structured data for every market in a combined market review payload', () => {
    render(
      <MarketReviewReportView
        payload={combinedMarketReviewPayload}
        content="# 大盘复盘"
        reportLanguage="zh"
      />,
    );

    expect(screen.getByText('A股市场')).toBeInTheDocument();
    expect(screen.getByText('港股市场')).toBeInTheDocument();
    expect(screen.getByText('沪深300')).toBeInTheDocument();
    expect(screen.getByText('恒生指数')).toBeInTheDocument();
    expect(screen.getByText('3120')).toBeInTheDocument();
    expect(screen.getByText('680')).toBeInTheDocument();
  });

  it('renders industry and concept rankings from structured market review payloads', () => {
    render(
      <MarketReviewReportView
        payload={combinedMarketReviewPayload}
        content="# 大盘复盘"
        reportLanguage="zh"
      />,
    );

    expect(screen.getAllByText('行业板块')).toHaveLength(2);
    expect(screen.getAllByText('概念板块')).toHaveLength(2);
    expect(screen.getByText('半导体')).toBeInTheDocument();
    expect(screen.getByText('机器人概念')).toBeInTheDocument();
    expect(screen.getByText('+4.20%')).toHaveClass('text-market-up');
    expect(screen.getByText('\u22122.05%')).toHaveClass('text-market-down');
    expect(screen.queryByText('-2.05%')).not.toBeInTheDocument();
  });

  it('localizes structured market data labels for Chinese reports', () => {
    render(
      <MarketReviewReportView
        payload={combinedMarketReviewPayload}
        content="# 大盘复盘"
        reportLanguage="zh"
      />,
    );

    expect(screen.getByText('结构化大盘数据')).toBeInTheDocument();
    expect(screen.getAllByText('上涨家数')).toHaveLength(2);
    expect(screen.getAllByText('下跌家数')).toHaveLength(2);
    expect(screen.getAllByText('涨停/跌停')).toHaveLength(2);
    expect(screen.getAllByText('成交额')).toHaveLength(2);
    expect(screen.getAllByText('指数')).toHaveLength(2);
    expect(screen.getAllByText('最新')).toHaveLength(2);
    expect(screen.getAllByText('涨跌幅')).toHaveLength(2);
    expect(screen.getAllByText('高/低')).toHaveLength(2);
    expect(screen.queryByText('Structured Market Data')).not.toBeInTheDocument();
    expect(screen.queryByText('Advancers')).not.toBeInTheDocument();
    expect(screen.queryByText('Index')).not.toBeInTheDocument();
  });

  const renderTurnover = (breadth: NonNullable<MarketReviewPayload['breadth']>) => render(
    <MarketReviewReportView
      report={{ ...englishMarketReviewReport, meta: { ...englishMarketReviewReport.meta, reportLanguage: 'zh' } }}
      content="# 大盘复盘"
      reportLanguage="zh"
      payload={{ version: 1, kind: 'market_review', region: 'cn', language: 'zh', title: '大盘复盘', breadth }}
    />,
  );
  const cnBreadth = { upCount: 3120, downCount: 1420, limitUpCount: 72, limitDownCount: 4, totalAmount: 12345, turnoverUnit: '亿' };

  it('shows the USD equivalent of the aggregate turnover under the native value', () => {
    renderTurnover({ ...cnBreadth, totalAmountBase: 171472050000, nativeCurrency: 'CNY', baseCurrency: 'USD', fxStatus: 'fresh' });
    const breadth = screen.getAllByTestId('market-review-breadth')[0];
    expect(within(breadth).getByText('≈ $171.5B')).toBeInTheDocument();
    expect(breadth.querySelector('[data-equivalent]')?.previousElementSibling?.textContent).toBe("12345.00 亿");
  });

  it('shows the FX missing marker instead of an equivalent when the rate is missing', () => {
    renderTurnover({ ...cnBreadth, totalAmountBase: null, nativeCurrency: 'CNY', baseCurrency: 'USD', fxStatus: 'missing' });
    const breadth = screen.getAllByTestId('market-review-breadth')[0];
    expect(within(breadth).getByText('无汇率')).toBeInTheDocument();
    expect(within(breadth).queryByText(/≈/)).not.toBeInTheDocument();
  });

  it('shows no equivalent when the native currency is the base currency', () => {
    renderTurnover({ ...cnBreadth, totalAmountBase: 1234500000000, nativeCurrency: 'CNY', baseCurrency: 'CNY', fxStatus: 'fresh' });
    const breadth = screen.getAllByTestId('market-review-breadth')[0];
    expect(breadth.querySelectorAll('[data-equivalent]')).toHaveLength(0);
  });

  it('omits the contradictory "No data" note when indices exist without breadth', () => {
    render(
      <MarketReviewReportView
        payload={noBreadthMarketReviewPayload}
        content="# Market Review"
        reportLanguage="en"
      />,
    );

    expect(screen.getByText('Structured Market Data')).toBeInTheDocument();
    expect(screen.queryByText('No data')).not.toBeInTheDocument();
    expect(screen.getByText('S&P 500')).toBeInTheDocument();
    // Index figures are tabular mono, right-aligned.
    const row = screen.getByText('S&P 500').closest('tr') as HTMLElement;
    const figures = row.querySelectorAll('td[data-figure]');
    expect(figures).toHaveLength(3);
    figures.forEach((cell) => expect(cell).toHaveClass('font-mono', 'text-right'));
    expect(screen.getAllByText('Industry Sectors').length).toBeGreaterThan(0);
    expect(screen.getByText('Technology')).toBeInTheDocument();
    expect(screen.getByText('Energy')).toBeInTheDocument();
    expect(screen.queryByText('Advancers')).not.toBeInTheDocument();
    expect(screen.queryByText('Decliners')).not.toBeInTheDocument();
  });

  it('formats structured market numbers to two decimal places', () => {
    const payload: MarketReviewPayload = {
      version: 1,
      kind: 'market_review',
      region: 'cn',
      language: 'en',
      title: 'Market Review',
      rootTitle: 'Market Review',
      breadth: {
        upCount: 4327,
        downCount: 1145,
        limitUpCount: 222,
        limitDownCount: 12,
        totalAmount: 36822.49698199988,
        turnoverUnit: 'bn',
      },
      indices: [{
        code: '000001',
        name: 'Shanghai Composite',
        current: 4112.446,
        changePct: 0.44079750937683315,
        high: 4143.314,
        low: 4087.536,
      }],
    };

    render(
      <MarketReviewReportView
        payload={payload}
        content="# Market Review"
        reportLanguage="en"
      />,
    );

    expect(screen.getByText('36822.50 bn')).toBeInTheDocument();
    expect(screen.getByText('4112.45')).toBeInTheDocument();
    expect(screen.getByText('+0.44%')).toBeInTheDocument();
    expect(screen.getByText('4143.31 / 4087.54')).toBeInTheDocument();
    expect(screen.queryByText(/36822\.496/)).not.toBeInTheDocument();
    expect(screen.queryByText(/0\.440797/)).not.toBeInTheDocument();
  });

  it('formats string-backed market numbers and hides missing high/low zeros', () => {
    const payload = {
      version: 1,
      kind: 'market_review',
      region: 'cn',
      language: 'en',
      title: 'Market Review',
      rootTitle: 'Market Review',
      breadth: {
        upCount: '4,327',
        downCount: '1,145',
        limitUpCount: '0',
        limitDownCount: '12',
        totalAmount: '36,822.49698199988',
        turnoverUnit: 'bn',
      },
      indices: [{
        code: '000001',
        name: 'Shanghai Composite',
        current: '4,112.446',
        changePct: '0.44079750937683315%',
        high: 0,
        low: '0',
      }],
    } as unknown as MarketReviewPayload;

    render(
      <MarketReviewReportView
        payload={payload}
        content="# Market Review"
        reportLanguage="en"
      />,
    );

    expect(screen.getByText('4327')).toBeInTheDocument();
    expect(screen.getByText('36822.50 bn')).toBeInTheDocument();
    expect(screen.getByText('4112.45')).toBeInTheDocument();
    expect(screen.getByText('+0.44%')).toBeInTheDocument();
    expect(screen.queryByText('0.00 / 0.00')).not.toBeInTheDocument();
    expect(screen.getByText('—')).toHaveClass('text-muted-text');
    expect(screen.queryByText(/0\.440797/)).not.toBeInTheDocument();
  });

  it('signs index changes with U+2212, colors them by direction and shows missing figures as an em dash', () => {
    const payload: MarketReviewPayload = {
      version: 1,
      kind: 'market_review',
      region: 'cn',
      language: 'en',
      title: 'Market Review',
      rootTitle: 'Market Review',
      breadth: {
        upCount: 1200,
        downCount: null,
        limitUpCount: 10,
        limitDownCount: 2,
        totalAmount: 9600,
        turnoverUnit: 'bn',
      },
      indices: [
        { code: '000001', name: 'Shanghai Composite', current: 3100, changePct: -0.4, high: 3120, low: 3090 },
        { code: '399001', name: 'Shenzhen Component', current: 9800, changePct: null, high: 9900, low: 9700 },
      ],
      sectors: {
        top: [{ name: 'Banks', changePct: 0.004 }],
        bottom: [{ name: 'Coal', changePct: 'n/a' }],
      },
    } as unknown as MarketReviewPayload;

    render(<MarketReviewReportView payload={payload} content="# Market Review" reportLanguage="en" />);

    const down = screen.getByText('\u22120.40%');
    expect(down).toHaveClass('text-market-down');
    expect(down).toHaveAttribute('data-figure');
    expect(screen.queryByText('-0.40%')).not.toBeInTheDocument();
    expect(screen.getByText('0.00%')).toHaveClass('text-muted-text');
    const dashes = screen.getAllByText('—');
    // Missing decliners, missing index change, unparsable ranking change.
    expect(dashes).toHaveLength(3);
    dashes.forEach((dash) => expect(dash).toHaveClass('text-muted-text'));
    expect(screen.queryByText('-')).not.toBeInTheDocument();
    expect(screen.queryByText('--')).not.toBeInTheDocument();
  });

  it('shows a missing, blank or non-finite ranking change as a muted em dash rather than 0.00%', () => {
    const payload = {
      version: 1,
      kind: 'market_review',
      region: 'cn',
      language: 'en',
      title: 'Market Review',
      rootTitle: 'Market Review',
      sectors: {
        top: [
          { name: 'Banks', changePct: undefined },
          { name: 'Media', changePct: '' },
          { name: 'Steel', changePct: '1.50%' },
        ],
        bottom: [
          { name: 'Coal', changePct: null },
          { name: 'Oil', changePct: Number.POSITIVE_INFINITY },
          { name: 'Gas', changePct: -2 },
        ],
      },
    } as unknown as MarketReviewPayload;

    render(<MarketReviewReportView payload={payload} content="# Market Review" reportLanguage="en" />);

    const dashes = screen.getAllByText('—');
    expect(dashes).toHaveLength(4);
    dashes.forEach((dash) => expect(dash).toHaveClass('text-muted-text'));
    expect(screen.queryByText('0.00%')).not.toBeInTheDocument();
    expect(screen.getByText('+1.50%')).toHaveClass('text-market-up');
    expect(screen.getByText('−2.00%')).toHaveClass('text-market-down');
  });

  it('opens run flow for historical market review records', () => {
    const onOpenRunFlow = vi.fn();

    render(
      <MarketReviewReportView
        payload={combinedMarketReviewPayload}
        content="# 大盘复盘"
        recordId={7}
        reportLanguage="zh"
        onOpenRunFlow={onOpenRunFlow}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '查看历史记录 7 运行流' }));

    expect(onOpenRunFlow).toHaveBeenCalledWith(7);
  });

  it('localizes the kicker and an English Overview heading, and drops title emoji', () => {
    render(
      <MarketReviewReportView
        payload={{
          ...noBreadthMarketReviewPayload,
          language: 'zh',
          title: '🎯 大盘复盘',
          rootTitle: '🎯 大盘复盘',
          sections: [{ title: 'Overview', markdown: '三大指数分化收盘' }],
        }}
        reportLanguage="zh"
      />,
    );
    expect(screen.queryByText('MARKET REVIEW')).not.toBeInTheDocument();
    expect(screen.getByText('大盘复盘报告')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toContain('大盘复盘');
    expect(screen.getByRole('heading', { name: '概览' })).toBeInTheDocument();
  });

  it('shows a Markdown load failure as a danger alert without an icon tile', async () => {
    const { historyApi } = await import('../../../api/history');
    vi.mocked(historyApi.getMarkdown).mockRejectedValueOnce(new Error('加载报告失败'));
    render(<MarketReviewReportView recordId={9} reportLanguage="zh" />);
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('加载报告失败');
    expect(alert.querySelector('svg')).toBeNull();
    expect(document.body.innerHTML).not.toContain('bg-danger/10');
  });

  it('renders market review Markdown without emoji', () => {
    render(
      <MarketReviewReportView
        payload={{ ...noBreadthMarketReviewPayload, language: 'zh', sections: [{ title: '一、盤面總覽 📊', markdown: '🔴 上證 -1.2% 📉\n\n✅ 量能回升' }] }}
        reportLanguage="zh"
      />,
    );
    const report = screen.getByTestId('market-review-report');
    expect(report.textContent).toContain('上證 -1.2%');
    expect(screen.getByRole('heading', { name: '一、盤面總覽' })).toBeInTheDocument();
    expect(report.querySelector('[data-status="pass"]')).not.toBeNull();
    expect(report.textContent).not.toMatch(/\p{Extended_Pictographic}/u);
  });
});
