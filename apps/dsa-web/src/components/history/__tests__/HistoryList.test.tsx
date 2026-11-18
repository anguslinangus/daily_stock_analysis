import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HistoryList } from '../HistoryList';
import type { HistoryItem } from '../../../types/analysis';

// The score inside an action badge is its own tabular mono figure, so match the badge by its full text.
const badgeText = (text: string) => (_content: string, element: Element | null) => (
  element?.textContent === text
  && element.querySelector('[data-figure]') !== null
  && ![...element.children].some((child) => child.textContent === text)
);


// jsdom has no layout: make every element report overflow (or not) for the CSS truncation check.
const mockTextOverflow = (overflowing: boolean) => {
  vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(overflowing ? 240 : 120);
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(120);
};

afterEach(() => {
  vi.restoreAllMocks();
});

const baseProps = {
  isLoading: false,
  isLoadingMore: false,
  hasMore: false,
  selectedIds: new Set<number>(),
  onItemClick: vi.fn(),
  onLoadMore: vi.fn(),
  onToggleItemSelection: vi.fn(),
  onToggleSelectAll: vi.fn(),
  onDeleteSelected: vi.fn(),
};

const items: HistoryItem[] = [
  {
    id: 1,
    queryId: 'q-1',
    stockCode: '600519',
    stockName: '贵州茅台',
    sentimentScore: 82,
    operationAdvice: '买入',
    createdAt: '2026-03-15T08:00:00Z',
  },
];

const longChineseNameItem: HistoryItem = {
  id: 2,
  queryId: 'q-2',
  stockCode: '600519',
  stockName: '贵州茅台股票股份有限公司',
  sentimentScore: 75,
  operationAdvice: '持有',
  createdAt: '2026-03-16T08:00:00Z',
  marketPhaseSummary: {
    market: 'CN',
    phase: 'non_trading',
    warnings: [],
  },
};

describe('HistoryList', () => {
  it('shows the empty state copy when no history exists', () => {
    const { container } = render(<HistoryList {...baseProps} items={[]} />);

    expect(screen.getByText('暂无历史分析记录')).toBeInTheDocument();
    expect(screen.getByText('完成首次分析后，这里会保留最近结果。')).toBeInTheDocument();
    expect(screen.getByText('历史分析')).toBeInTheDocument();
    expect(container.querySelector('.glass-card')).toBeTruthy();
    // Left-aligned, no icon circle.
    const emptyBlock = screen.getByText('暂无历史分析记录').closest('div.flex-col');
    expect(emptyBlock).toHaveClass('text-left', 'items-start');
    expect(container.querySelector('.home-state-icon-muted')).toBeNull();
  });

  it('renders selected count and forwards item interactions', () => {
    const onItemClick = vi.fn();
    const onToggleItemSelection = vi.fn();

    render(
      <HistoryList
        {...baseProps}
        items={items}
        selectedIds={new Set([1])}
        selectedId={1}
        onItemClick={onItemClick}
        onToggleItemSelection={onToggleItemSelection}
      />,
    );

    expect(screen.getByText('已选 1')).toBeInTheDocument();
    expect(screen.getByText(badgeText('买入 82'))).toBeInTheDocument();
    expect(screen.getByText('82')).toHaveAttribute('data-figure');
    expect(screen.getByText('82')).toHaveClass('font-mono');

    fireEvent.click(screen.getByRole('button', { name: /贵州茅台/i }));
    expect(onItemClick).toHaveBeenCalledWith(1);

    fireEvent.click(screen.getAllByRole('checkbox')[1]);
    expect(onToggleItemSelection).toHaveBeenCalledWith(1);
  });

  it('uses structured action before legacy operation advice', () => {
    render(
      <HistoryList
        {...baseProps}
        items={[
          {
            ...items[0],
            action: 'avoid',
            actionLabel: '回避',
            operationAdvice: '买入',
            sentimentScore: 35,
          },
        ]}
      />,
    );

    expect(screen.getByText(badgeText('回避 35'))).toBeInTheDocument();
    expect(screen.queryByText(badgeText('买入 35'))).not.toBeInTheDocument();
  });

  it('uses the unified legacy fallback for negated buy advice without structured action', () => {
    render(
      <HistoryList
        {...baseProps}
        items={[
          {
            ...items[0],
            action: null,
            actionLabel: null,
            operationAdvice: '不建议买入，等待确认',
            sentimentScore: 28,
          },
        ]}
      />,
    );

    expect(screen.getByText(badgeText('回避 28'))).toBeInTheDocument();
    expect(screen.queryByText(badgeText('买入 28'))).not.toBeInTheDocument();
  });

  it('uses the unified legacy fallback for backend-aligned hold advice without structured action', () => {
    render(
      <HistoryList
        {...baseProps}
        items={[
          {
            ...items[0],
            action: null,
            actionLabel: null,
            operationAdvice: '洗盘观察',
            sentimentScore: 48,
          },
        ]}
      />,
    );

    expect(screen.getByText(badgeText('持有 48'))).toBeInTheDocument();
    expect(screen.queryByText(badgeText('情绪 48'))).not.toBeInTheDocument();
  });

  it('does not render ambiguous English legacy advice as a buy action', () => {
    render(
      <HistoryList
        {...baseProps}
        items={[
          {
            ...items[0],
            action: null,
            actionLabel: null,
            operationAdvice: 'buy or sell',
            sentimentScore: 28,
          },
        ]}
      />,
    );

    expect(screen.getByText(badgeText('情绪 28'))).toBeInTheDocument();
    expect(screen.queryByText(badgeText('buy 28'))).not.toBeInTheDocument();
  });

  it('does not render financial compound English advice as an action badge', () => {
    render(
      <HistoryList
        {...baseProps}
        items={[
          {
            ...items[0],
            action: null,
            actionLabel: null,
            operationAdvice: 'no buyback announced',
            sentimentScore: 28,
          },
          {
            ...items[0],
            id: 2,
            queryId: 'q-2',
            action: null,
            actionLabel: null,
            operationAdvice: 'no selloff risk',
            sentimentScore: 31,
          },
          {
            ...items[0],
            id: 3,
            queryId: 'q-3',
            action: null,
            actionLabel: null,
            operationAdvice: 'sell-off risk remains low',
            sentimentScore: 33,
          },
        ]}
      />,
    );

    expect(screen.getByText(badgeText('情绪 28'))).toBeInTheDocument();
    expect(screen.getByText(badgeText('情绪 31'))).toBeInTheDocument();
    expect(screen.getByText(badgeText('情绪 33'))).toBeInTheDocument();
    expect(screen.queryByText(badgeText('回避 28'))).not.toBeInTheDocument();
    expect(screen.queryByText(badgeText('持有 31'))).not.toBeInTheDocument();
    expect(screen.queryByText(badgeText('卖出 33'))).not.toBeInTheDocument();
  });

  it('does not render Chinese financial context legacy advice as an action badge', () => {
    render(
      <HistoryList
        {...baseProps}
        items={[
          {
            ...items[0],
            action: null,
            actionLabel: null,
            operationAdvice: '买盘增强，继续观察',
            sentimentScore: 32,
          },
          {
            ...items[0],
            id: 2,
            queryId: 'q-2',
            action: null,
            actionLabel: null,
            operationAdvice: '卖压缓解，继续观察',
            sentimentScore: 34,
          },
        ]}
      />,
    );

    expect(screen.getByText(badgeText('情绪 32'))).toBeInTheDocument();
    expect(screen.getByText(badgeText('情绪 34'))).toBeInTheDocument();
    expect(screen.queryByText(badgeText('买入 32'))).not.toBeInTheDocument();
    expect(screen.queryByText(badgeText('卖出 34'))).not.toBeInTheDocument();
  });

  it('does not render multi-guard legacy advice as an avoid or alert action', () => {
    render(
      <HistoryList
        {...baseProps}
        items={[
          {
            ...items[0],
            action: null,
            actionLabel: null,
            operationAdvice: 'risk alert, avoid buying',
            sentimentScore: 28,
          },
        ]}
      />,
    );

    expect(screen.getByText(badgeText('情绪 28'))).toBeInTheDocument();
    expect(screen.queryByText(badgeText('回避 28'))).not.toBeInTheDocument();
    expect(screen.queryByText(badgeText('预警 28'))).not.toBeInTheDocument();
  });

  it('toggles select-all when clicking the label text', () => {
    const onToggleSelectAll = vi.fn();

    render(
      <HistoryList
        {...baseProps}
        items={items}
        onToggleSelectAll={onToggleSelectAll}
      />,
    );

    fireEvent.click(screen.getByText('全选当前'));

    expect(onToggleSelectAll).toHaveBeenCalledTimes(1);
  });

  it('disables delete when nothing is selected', () => {
    render(<HistoryList {...baseProps} items={items} />);

    expect(screen.getByRole('button', { name: '删除' })).toBeDisabled();
  });

  it('renders the full stock name and leaves truncation to CSS', () => {
    mockTextOverflow(false);
    render(
      <HistoryList
        {...baseProps}
        items={[longChineseNameItem]}
      />,
    );

    const name = screen.getByText('贵州茅台股票股份有限公司');
    expect(name).toHaveClass('min-w-0', 'truncate');
    expect(screen.queryByText('贵州茅台股票股份.')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: /^贵州茅台股票股份有限公司 600519 历史记录$/,
      }),
    ).toBeInTheDocument();

    // Fits: no tooltip on hover, but the Tooltip wrapper stays so a later truncation (resize)
    // does not re-parent the focused button.
    fireEvent.mouseEnter(name);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    const fitButton = screen.getByRole('button', { name: /^贵州茅台股票股份有限公司 600519 历史记录$/ });
    expect(fitButton.parentElement?.tagName).toBe('SPAN');
    expect(fitButton.parentElement).toHaveClass('inline-flex', 'min-w-0', 'flex-1');
    fireEvent.mouseEnter(fitButton.parentElement as HTMLElement);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    const actions = screen.getByTestId('history-card-actions');
    const meta = screen.getByTestId('history-card-meta');
    expect(within(actions).queryByText('CN · 非交易日')).not.toBeInTheDocument();
    expect(within(meta).getByText('CN · 非交易日')).toBeVisible();
    expect(within(meta).getByText('CN · 非交易日')).toHaveClass('text-[11px]');
  });

  it('shows the full name in a tooltip on hover and keyboard focus when the name is cut off', () => {
    mockTextOverflow(true);
    render(<HistoryList {...baseProps} items={[longChineseNameItem]} />);

    const button = screen.getByRole('button', { name: /^贵州茅台股票股份有限公司 600519 历史记录$/ });
    expect(button).not.toHaveAttribute('title');
    expect(button.parentElement).toHaveClass('inline-flex', 'min-w-0', 'flex-1');

    fireEvent.mouseEnter(button.parentElement as HTMLElement);
    expect(screen.getByRole('tooltip')).toHaveTextContent('贵州茅台股票股份有限公司');
    fireEvent.mouseLeave(button.parentElement as HTMLElement);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    // Keyboard focus (`:focus-visible`) on the row button opens it too.
    vi.spyOn(button, 'matches').mockReturnValue(true);
    fireEvent.focus(button);
    expect(screen.getByRole('tooltip')).toHaveTextContent('贵州茅台股票股份有限公司');
    fireEvent.blur(button);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('falls back to the stock code when the name is empty', () => {
    render(<HistoryList {...baseProps} items={[{ ...items[0], stockName: '' }]} />);

    const button = screen.getByRole('button', { name: /600519 600519 历史记录/ });
    expect(within(button).getAllByText('600519').length).toBeGreaterThanOrEqual(2);
  });

  it('shows the end-of-list note at 11px without uppercase letter spacing', () => {
    render(<HistoryList {...baseProps} items={items} hasMore={false} />);

    const note = screen.getByText('已到底部');
    expect(note).toHaveClass('text-label');
    expect(note).not.toHaveClass('uppercase');
    expect(note.className).not.toMatch(/tracking-/);
  });

  it('generates unique select-all ids across multiple instances', () => {
    const { container } = render(
      <>
        <HistoryList {...baseProps} items={items} />
        <HistoryList {...baseProps} items={items} />
      </>,
    );

    const labels = container.querySelectorAll('label[for]');
    const ids = Array.from(labels).map((label) => label.getAttribute('for'));

    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
