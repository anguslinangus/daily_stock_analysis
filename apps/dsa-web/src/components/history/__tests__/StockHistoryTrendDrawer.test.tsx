import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

const drawerProps = {
  report,
  hasMore: false,
  isLoading: false,
  isLoadingMore: false,
  filters: { range: 'all', model: 'all', sort: 'desc' } as const,
  onClose: vi.fn(),
  onRangeChange: vi.fn(),
  onLoadMore: vi.fn(),
  onSelectRecord: vi.fn(),
  onRetry: vi.fn(),
};

// jsdom has no layout: make every element report overflow (or not) for the CSS truncation check.
const mockTextOverflow = (overflowing: boolean) => {
  vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(overflowing ? 240 : 120);
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(120);
};

const mockViewport = (width: number) => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => {
      const min = /min-width:\s*(\d+)px/.exec(query);
      const max = /max-width:\s*(\d+)px/.exec(query);
      return {
        matches: min ? width >= Number(min[1]) : max ? width <= Number(max[1]) : false,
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
};

describe('StockHistoryTrendDrawer', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete (window as { matchMedia?: unknown }).matchMedia;
  });

  it.each([390, 360])('renders the records as a two-line list instead of the table at %ipx', (width) => {
    mockViewport(width);
    const onSelectRecord = vi.fn();
    const onClose = vi.fn();
    const rows: HistoryItem[] = [
      { ...items[0], id: 1, queryId: 'q-1', currentPrice: 1600, changePct: -2.09, modelUsed: 'openai/gpt-4o' },
      { ...items[0], id: 2, queryId: 'q-2', currentPrice: undefined, changePct: undefined, sentimentScore: undefined },
    ];
    const { container } = render(
      <StockHistoryTrendDrawer {...drawerProps} onSelectRecord={onSelectRecord} onClose={onClose} items={rows} total={2} />,
    );

    expect(container.querySelector('table')).toBeNull();
    const list = screen.getByTestId('stock-history-list');
    expect(list.tagName).toBe('UL');
    const listRows = screen.getAllByTestId('stock-history-list-row');
    expect(listRows).toHaveLength(2);

    const [first, second] = listRows;
    // Plain rows: 1px --border top rule (.home-history-item), the current record marked by the line.
    expect(first).toHaveClass('home-history-item', 'home-history-item-selected', 'grid', 'grid-cols-[auto_minmax(0,1fr)]');
    expect(first).toHaveAttribute('aria-current', 'true');
    expect(second).toHaveClass('home-history-item');
    expect(second).not.toHaveClass('home-history-item-selected');
    expect(second).not.toHaveAttribute('aria-current');

    // Line 1: time, then score + action word right-aligned; line 2: price / signed change, then model.
    const [time, scoreAction, priceChange, model] = Array.from(first.children);
    expect(time).toHaveClass('whitespace-nowrap');
    expect(within(time as HTMLElement).getByText(/03\/20/)).toHaveAttribute('data-figure');
    expect(scoreAction).toHaveClass('justify-end');
    expect(scoreAction).toHaveTextContent(/^35\s*回避$/);
    expect(within(scoreAction as HTMLElement).getByText('35')).toHaveAttribute('data-figure');
    expect(within(priceChange as HTMLElement).getByText('1600.00')).toHaveAttribute('data-figure');
    expect(within(priceChange as HTMLElement).getByText('\u22122.09%')).toHaveClass('text-market-down', 'font-mono');
    expect(model).toHaveClass('text-xs', 'text-secondary-text');
    expect(model).toHaveTextContent('gpt-4o');

    // Missing figures are a grey `—`.
    const [, secondScore, secondPriceChange] = Array.from(second.children);
    expect(within(secondScore as HTMLElement).getByText('\u2014')).toHaveClass('text-muted-text');
    expect(within(secondPriceChange as HTMLElement).getAllByText('\u2014')).toHaveLength(2);

    fireEvent.click(second);
    expect(onSelectRecord).toHaveBeenCalledWith(2);
    expect(onClose).toHaveBeenCalled();
  });

  it('keeps the table from 768px with nowrap figure cells and truncating flexible columns', () => {
    mockViewport(1440);
    const { container } = render(
      <StockHistoryTrendDrawer
        {...drawerProps}
        items={[{ ...items[0], currentPrice: 1600, changePct: 1.2, volumeRatio: 1.1, turnoverRate: 0.5, modelUsed: 'gpt-4o' }]}
        total={1}
      />,
    );

    expect(screen.queryByTestId('stock-history-list')).toBeNull();
    const table = screen.getByTestId('stock-history-table');
    expect(table).toHaveClass('w-full', 'table-auto');
    expect(table).not.toHaveClass('table-fixed');
    expect(table.parentElement).toHaveClass('@container');

    const headers = Array.from(table.querySelectorAll('thead th'));
    expect(headers).toHaveLength(9);
    headers.forEach((th) => expect(th).toHaveClass('whitespace-nowrap'));
    // No fixed pixel widths: only the two flexible columns carry a width share.
    expect(headers.filter((th) => /\bw-\[/.test(th.className))).toEqual([]);
    expect(headers[1]).toHaveClass('w-full', '@min-[760px]:w-1/2');
    expect(headers[7]).toHaveClass('w-1/2', 'hidden', '@min-[760px]:table-cell');
    expect(headers[5]).toHaveClass('hidden', '@min-[600px]:table-cell');
    expect(headers[6]).toHaveClass('hidden', '@min-[600px]:table-cell');

    const cells = Array.from(container.querySelectorAll('tbody tr td'));
    const [timeCell, resultCell, scoreCell, priceCell, changeCell, volumeCell, turnoverCell, modelCell, actionCell] = cells;
    for (const cell of [timeCell, scoreCell, priceCell, changeCell, volumeCell, turnoverCell, actionCell]) {
      expect(cell).toHaveClass('whitespace-nowrap');
    }
    for (const cell of [resultCell, modelCell]) {
      expect(cell).toHaveClass('max-w-0');
      expect(cell.querySelector('.truncate')).not.toBeNull();
    }
  });

  it('shows missing figures as a grey `—`, never `--`', () => {
    const { container } = render(
      <StockHistoryTrendDrawer
        {...drawerProps}
        items={[{ ...items[0], sentimentScore: undefined, changePct: undefined }]}
        total={1}
      />,
    );

    const cells = container.querySelectorAll('tbody tr td');
    const [, , scoreCell, priceCell, changeCell] = Array.from(cells);
    for (const cell of [scoreCell, priceCell, changeCell]) {
      expect(cell).toHaveTextContent(/^\u2014$/);
      expect(cell.querySelector('span')).toHaveClass('text-muted-text');
      expect(cell.querySelector('[data-figure]')).toBeNull();
    }
    expect(container.textContent).not.toContain('--');
  });

  it('shows model names in a Tooltip only when cut off, without native title attributes', () => {
    mockTextOverflow(true);
    const { container } = render(
      <StockHistoryTrendDrawer
        {...drawerProps}
        items={[{ ...items[0], modelUsed: 'openai/gpt-4o-mini-long-model-name' }]}
        total={1}
      />,
    );

    expect(container.querySelector('[title]')).toBeNull();
    const rowModel = container.querySelector('tbody tr td:nth-child(8) span span') as HTMLElement;
    expect(rowModel).toHaveTextContent('gpt-4o-mini-long-model-name');
    fireEvent.mouseEnter(rowModel.parentElement as HTMLElement);
    expect(screen.getByRole('tooltip')).toHaveTextContent('openai/gpt-4o-mini-long-model-name');
    fireEvent.mouseLeave(rowModel.parentElement as HTMLElement);

    const summaryModel = screen.getByTestId('stock-history-summary').lastElementChild?.querySelector('span span') as HTMLElement;
    fireEvent.mouseEnter(summaryModel.parentElement as HTMLElement);
    expect(screen.getByRole('tooltip')).toHaveTextContent(/gpt-4o-mini-long-model-name/);
  });

  it('shows no model Tooltip when the name fits', () => {
    mockTextOverflow(false);
    const { container } = render(
      <StockHistoryTrendDrawer {...drawerProps} items={[{ ...items[0], modelUsed: 'gpt-4o' }]} total={1} />,
    );

    const rowModel = container.querySelector('tbody tr td:nth-child(8) span span') as HTMLElement;
    fireEvent.mouseEnter(rowModel.parentElement as HTMLElement);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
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
