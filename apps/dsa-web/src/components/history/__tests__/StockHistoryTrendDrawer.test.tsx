import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import { StockHistoryTrendDrawer } from '../StockHistoryTrendDrawer';
import type { AnalysisReport, HistoryItem } from '../../../types/analysis';

const report: AnalysisReport = {
  meta: {
    id: 1,
    queryId: 'q-1',
    stockCode: '600519',
    stockName: '贵州茅台',
    reportType: 'detailed',
    createdAt: '2026-03-20T08:00:00Z',
  },
  summary: {
    analysisSummary: '等待确认',
    operationAdvice: '买入',
    action: 'avoid',
    actionLabel: '回避',
    trendPrediction: '震荡',
    sentimentScore: 35,
  },
};

const items: HistoryItem[] = [
  {
    id: 1,
    queryId: 'q-1',
    stockCode: '600519',
    stockName: '贵州茅台',
    sentimentScore: 35,
    operationAdvice: '买入',
    action: 'avoid',
    actionLabel: '回避',
    trendPrediction: '震荡',
    createdAt: '2026-03-20T08:00:00Z',
  },
];

describe('StockHistoryTrendDrawer', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('uses structured action in summary and rows', () => {
    render(
      <StockHistoryTrendDrawer
        report={report}
        items={items}
        total={1}
        hasMore={false}
        isLoading={false}
        isLoadingMore={false}
        filters={{ range: 'all', model: 'all', sort: 'desc' }}
        onClose={vi.fn()}
        onRangeChange={vi.fn()}
        onLoadMore={vi.fn()}
        onSelectRecord={vi.fn()}
        onRetry={vi.fn()}
      />,
    );

    expect(screen.getAllByText('回避').length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText('买入')).not.toBeInTheDocument();
  });

  it('keeps full legacy operation advice when structured action is absent', () => {
    render(
      <StockHistoryTrendDrawer
        report={{
          ...report,
          summary: {
            ...report.summary,
            operationAdvice: '继续持有，等待突破',
            action: null,
            actionLabel: null,
          },
        }}
        items={[
          {
            ...items[0],
            operationAdvice: '继续持有，等待突破',
            action: null,
            actionLabel: null,
          },
        ]}
        total={1}
        hasMore={false}
        isLoading={false}
        isLoadingMore={false}
        filters={{ range: 'all', model: 'all', sort: 'desc' }}
        onClose={vi.fn()}
        onRangeChange={vi.fn()}
        onLoadMore={vi.fn()}
        onSelectRecord={vi.fn()}
        onRetry={vi.fn()}
      />,
    );

    expect(screen.getAllByText('继续持有，等待突破').length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText('持有')).not.toBeInTheDocument();
  });

  it('keeps multi-guard legacy advice as full text when structured action is absent', () => {
    render(
      <StockHistoryTrendDrawer
        report={{
          ...report,
          summary: {
            ...report.summary,
            operationAdvice: 'risk alert, avoid buying',
            action: null,
            actionLabel: null,
          },
        }}
        items={[
          {
            ...items[0],
            operationAdvice: 'risk alert, avoid buying',
            action: null,
            actionLabel: null,
          },
        ]}
        total={1}
        hasMore={false}
        isLoading={false}
        isLoadingMore={false}
        filters={{ range: 'all', model: 'all', sort: 'desc' }}
        onClose={vi.fn()}
        onRangeChange={vi.fn()}
        onLoadMore={vi.fn()}
        onSelectRecord={vi.fn()}
        onRetry={vi.fn()}
      />,
    );

    expect(screen.getAllByText('risk alert, avoid buying').length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText('回避')).not.toBeInTheDocument();
    expect(screen.queryByText('预警')).not.toBeInTheDocument();
  });

  it('uses localized taxonomy labels before server labels in English UI mode', () => {
    window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'en');

    render(
      <UiLanguageProvider>
        <StockHistoryTrendDrawer
          report={{
            ...report,
            summary: {
              ...report.summary,
              action: 'sell',
              actionLabel: '买入',
            },
          }}
          items={[
            {
              ...items[0],
              action: 'sell',
              actionLabel: '买入',
            },
          ]}
          total={1}
          hasMore={false}
          isLoading={false}
          isLoadingMore={false}
          filters={{ range: 'all', model: 'all', sort: 'desc' }}
          onClose={vi.fn()}
          onRangeChange={vi.fn()}
          onLoadMore={vi.fn()}
          onSelectRecord={vi.fn()}
          onRetry={vi.fn()}
        />
      </UiLanguageProvider>,
    );

    expect(screen.getAllByText('Sell').length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText('买入')).not.toBeInTheDocument();
  });
  it('colours positive changes with --market-up and negative changes with --market-down', () => {
    const directionalItems: HistoryItem[] = [
      { ...items[0], id: 11, queryId: 'q-up', changePct: 1.5 },
      { ...items[0], id: 12, queryId: 'q-down', changePct: -2.09 },
      { ...items[0], id: 13, queryId: 'q-flat', changePct: 0 },
    ];
    render(
      <StockHistoryTrendDrawer
        report={report}
        items={directionalItems}
        total={3}
        hasMore={false}
        isLoading={false}
        isLoadingMore={false}
        filters={{ range: 'all', model: 'all', sort: 'desc' }}
        onClose={vi.fn()}
        onRangeChange={vi.fn()}
        onLoadMore={vi.fn()}
        onSelectRecord={vi.fn()}
        onRetry={vi.fn()}
      />,
    );

    expect(screen.getByText('+1.50%')).toHaveClass('text-market-up', 'font-mono');
    expect(screen.getByText('\u22122.09%')).toHaveClass('text-market-down');
    expect(screen.getByText('0.00%')).toHaveClass('text-muted-text');
    expect(screen.getByText('+1.50%')).toHaveAttribute('data-figure');
  });

  it('marks the selected record by a line, uses an underline range control and mono figures', () => {
    const rows: HistoryItem[] = [
      { ...items[0], id: 1, queryId: 'q-1', currentPrice: 1600, changePct: 1.2 },
      { ...items[0], id: 2, queryId: 'q-2', currentPrice: 1580, changePct: -0.4 },
    ];
    const { container } = render(
      <StockHistoryTrendDrawer
        report={report}
        items={rows}
        total={2}
        hasMore={false}
        isLoading={false}
        isLoadingMore={false}
        filters={{ range: '30d', model: 'all', sort: 'desc' }}
        onClose={vi.fn()}
        onRangeChange={vi.fn()}
        onLoadMore={vi.fn()}
        onSelectRecord={vi.fn()}
        onRetry={vi.fn()}
      />,
    );

    const bodyRows = container.querySelectorAll('tbody tr');
    expect(bodyRows[0]).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(bodyRows[1]);
    expect(bodyRows[1]).toHaveAttribute('aria-selected', 'true');
    expect(bodyRows[1]).toHaveClass('bg-hover');
    expect(bodyRows[1].querySelector('td')?.className).toContain('inset_1px_0_0_hsl(var(--primary))');
    expect(bodyRows[0]).toHaveAttribute('aria-selected', 'false');

    const range = screen.getByRole('button', { name: '近30天' });
    expect(range).toHaveAttribute('aria-pressed', 'true');
    expect(range).toHaveClass('text-foreground', 'after:bg-primary');
    expect(range.className).not.toMatch(/(?<!after:)bg-primary|border-primary/);

    expect(screen.getByText('1600.00')).toHaveAttribute('data-figure');
    expect(container.innerHTML).not.toMatch(/(?<!after:)bg-primary\/|ring-primary|border-primary\//);
    expect(screen.getAllByRole('button', { name: '查看报告' })[0]).toHaveAttribute('data-variant', 'secondary');
  });
});
