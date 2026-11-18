import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StockBarItemComponent } from '../StockBarItem';
import type { StockBarItem } from '../../../types/analysis';

// Line 1, right column: the score (its own tabular mono figure) followed by its action word, e.g. `42 觀望`.
const scoreText = (text: string) => (_content: string, element: Element | null) => (
  element?.textContent === text
  && element.querySelector('[data-figure]') !== null
  && ![...element.children].some((child) => child.textContent === text)
);


const issue1600Item: StockBarItem = {
  id: 1,
  stockCode: '600519',
  stockName: '贵州茅台股票股份有限公司',
  sentimentScore: 62,
  operationAdvice: '观望',
  analysisCount: 2,
  lastAnalysisTime: '2026-05-31T04:52:00Z',
  marketPhaseSummary: {
    market: 'CN',
    phase: 'non_trading',
    warnings: [],
  },
};

// jsdom has no layout: make every element report overflow (or not) for the CSS truncation check.
const mockTextOverflow = (overflowing: boolean) => {
  vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(overflowing ? 240 : 120);
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(120);
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('StockBarItemComponent', () => {
  it('keeps market phase and the analysis count on the facts line instead of the action row', () => {
    render(
      <StockBarItemComponent
        item={issue1600Item}
        isViewing={false}
        onClick={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    const actions = screen.getByTestId('history-card-actions');
    const meta = screen.getByTestId('history-card-meta');
    const facts = screen.getByTestId('history-card-facts');

    expect(within(actions).getByText(scoreText('62 观望'))).toBeInTheDocument();
    // The delete button is a sibling of the row button (no nested interactive elements).
    const rowButton = screen.getByRole('button', { name: /^贵州茅台股票股份有限公司/ });
    const deleteButton = screen.getByRole('button', { name: '删除 贵州茅台股票股份有限公司 历史记录' });
    expect(rowButton).not.toContainElement(deleteButton);
    expect(rowButton).not.toHaveAttribute('aria-label');
    expect(rowButton.querySelector('button')).toBeNull();
    expect(deleteButton).toHaveClass('opacity-0', 'group-hover:opacity-100', 'focus-visible:opacity-100');
    expect(deleteButton.parentElement).toHaveClass('home-history-item', 'group');
    expect(within(actions).queryByRole('button')).toBeNull();
    expect(within(actions).queryByText('CN · 非交易日')).not.toBeInTheDocument();
    expect(within(meta).queryByText('CN · 非交易日')).not.toBeInTheDocument();
    expect(within(facts).getByText('CN · 非交易日')).toBeVisible();

    // Full name; CSS truncates it.
    const name = screen.getByText('贵州茅台股票股份有限公司');
    // Not cut off here, yet the Tooltip wrapper is still rendered (no wrap/unwrap flip on resize).
    const wrapper = rowButton.parentElement as HTMLElement;
    expect(wrapper.tagName).toBe('SPAN');
    expect(wrapper).toHaveClass('inline-flex', 'w-full', 'min-w-0', 'flex-1');
    fireEvent.mouseEnter(wrapper);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(name).toBeVisible();
    expect(name).toHaveClass('min-w-0', 'truncate');
    expect(screen.queryByText('贵州茅台股票股份.')).not.toBeInTheDocument();
    // Count and phase are plain 12px --secondary-text text joined by 「・」, not badges or dots.
    expect(facts).toHaveTextContent(/^2次・CN · 非交易日$/);
    expect(facts).toHaveClass('text-xs', 'text-secondary-text');
    expect(facts.querySelector('.rounded-full, [data-variant]')).toBeNull();
    // Night desk: the score and analysis time are tabular mono figures.
    for (const figure of [within(actions).getByText('62'), within(meta).getByText(/2026/)]) {
      expect(figure).toHaveAttribute('data-figure');
      expect(figure.closest('.font-mono')).not.toBeNull();
    }
    // Named by its visible text: the name, score, code and time.
    expect(rowButton).toHaveAccessibleName(/^贵州茅台股票股份有限公司\s*62 观望\s*600519/);
  });

  it('uses structured action before legacy operation advice', () => {
    render(
      <StockBarItemComponent
        item={{
          ...issue1600Item,
          action: 'avoid',
          actionLabel: '回避',
          operationAdvice: '买入',
          sentimentScore: 35,
        }}
        isViewing={false}
        onClick={vi.fn()}
      />,
    );

    const actions = screen.getByTestId('history-card-actions');
    expect(within(actions).getByText(scoreText('35 回避'))).toBeInTheDocument();
    expect(within(actions).queryByText(scoreText('35 买入'))).not.toBeInTheDocument();
  });

  it('uses the unified legacy fallback for negated buy advice without structured action', () => {
    render(
      <StockBarItemComponent
        item={{
          ...issue1600Item,
          action: null,
          actionLabel: null,
          operationAdvice: '不建议买入，等待确认',
          sentimentScore: 28,
        }}
        isViewing={false}
        onClick={vi.fn()}
      />,
    );

    const actions = screen.getByTestId('history-card-actions');
    expect(within(actions).getByText(scoreText('28 回避'))).toBeInTheDocument();
    expect(within(actions).queryByText(scoreText('28 买入'))).not.toBeInTheDocument();
  });

  it('uses the unified legacy fallback for backend-aligned hold advice without structured action', () => {
    render(
      <StockBarItemComponent
        item={{
          ...issue1600Item,
          action: null,
          actionLabel: null,
          operationAdvice: '洗盘观察',
          sentimentScore: 48,
        }}
        isViewing={false}
        onClick={vi.fn()}
      />,
    );

    const actions = screen.getByTestId('history-card-actions');
    expect(within(actions).getByText(scoreText('48 持有'))).toBeInTheDocument();
  });

  it('does not render ambiguous English legacy advice as a buy action', () => {
    render(
      <StockBarItemComponent
        item={{
          ...issue1600Item,
          action: null,
          actionLabel: null,
          operationAdvice: 'buy or sell',
          sentimentScore: 28,
        }}
        isViewing={false}
        onClick={vi.fn()}
      />,
    );

    const actions = screen.getByTestId('history-card-actions');
    expect(within(actions).queryByText(scoreText('28 buy'))).not.toBeInTheDocument();
    expect(within(actions).getByText(/28/)).toBeInTheDocument();
  });

  it('does not render financial compound English advice as an action badge', () => {
    const { rerender } = render(
      <StockBarItemComponent
        item={{
          ...issue1600Item,
          action: null,
          actionLabel: null,
          operationAdvice: 'no selloff risk',
          sentimentScore: 28,
        }}
        isViewing={false}
        onClick={vi.fn()}
      />,
    );

    let actions = screen.getByTestId('history-card-actions');
    expect(within(actions).queryByText(scoreText('28 持有'))).not.toBeInTheDocument();
    expect(within(actions).getByText(/28/)).toBeInTheDocument();

    rerender(
      <StockBarItemComponent
        item={{
          ...issue1600Item,
          action: null,
          actionLabel: null,
          operationAdvice: 'sell-off risk remains low',
          sentimentScore: 31,
        }}
        isViewing={false}
        onClick={vi.fn()}
      />,
    );

    actions = screen.getByTestId('history-card-actions');
    expect(within(actions).queryByText(scoreText('31 卖出'))).not.toBeInTheDocument();
    expect(within(actions).getByText(/31/)).toBeInTheDocument();
  });

  it('does not render Chinese financial context legacy advice as an action badge', () => {
    const { rerender } = render(
      <StockBarItemComponent
        item={{
          ...issue1600Item,
          action: null,
          actionLabel: null,
          operationAdvice: '买盘增强，继续观察',
          sentimentScore: 32,
        }}
        isViewing={false}
        onClick={vi.fn()}
      />,
    );

    let actions = screen.getByTestId('history-card-actions');
    expect(within(actions).queryByText(scoreText('32 买入'))).not.toBeInTheDocument();
    expect(within(actions).getByText(/32/)).toBeInTheDocument();

    rerender(
      <StockBarItemComponent
        item={{
          ...issue1600Item,
          action: null,
          actionLabel: null,
          operationAdvice: '卖压缓解，继续观察',
          sentimentScore: 34,
        }}
        isViewing={false}
        onClick={vi.fn()}
      />,
    );

    actions = screen.getByTestId('history-card-actions');
    expect(within(actions).queryByText(scoreText('34 卖出'))).not.toBeInTheDocument();
    expect(within(actions).getByText(/34/)).toBeInTheDocument();
  });

  it('does not render multi-guard legacy advice as an action badge', () => {
    render(
      <StockBarItemComponent
        item={{
          ...issue1600Item,
          action: null,
          actionLabel: null,
          operationAdvice: 'risk alert, avoid buying',
          sentimentScore: 28,
        }}
        isViewing={false}
        onClick={vi.fn()}
      />,
    );

    const actions = screen.getByTestId('history-card-actions');
    expect(within(actions).queryByText(scoreText('28 回避'))).not.toBeInTheDocument();
    expect(within(actions).queryByText(scoreText('28 预警'))).not.toBeInTheDocument();
    expect(within(actions).getByText(/28/)).toBeInTheDocument();
  });

  it('shows a tooltip with the full name only when the name is cut off', () => {
    mockTextOverflow(true);
    render(<StockBarItemComponent item={issue1600Item} isViewing={false} onClick={vi.fn()} />);

    const button = screen.getByRole('button', { name: /^贵州茅台股票股份有限公司/ });
    expect(button).not.toHaveAttribute('title');
    fireEvent.mouseEnter(button.parentElement as HTMLElement);
    expect(screen.getByRole('tooltip')).toHaveTextContent('贵州茅台股票股份有限公司');
  });

  it('shows no tooltip when the full name fits', () => {
    mockTextOverflow(false);
    render(<StockBarItemComponent item={{ ...issue1600Item, stockName: '台積電' }} isViewing={false} onClick={vi.fn()} />);

    const name = screen.getByText('台積電');
    fireEvent.mouseEnter(name);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('falls back to the stock code when the name is empty', () => {
    render(<StockBarItemComponent item={{ ...issue1600Item, stockName: '' }} isViewing={false} onClick={vi.fn()} />);

    expect(screen.getByRole('button', { name: /^600519\s*62 观望\s*600519/ })).toBeInTheDocument();
    expect(screen.getAllByText('600519')).toHaveLength(2);
  });

  it('renders the market word as 12px plain text, not a badge', () => {
    render(<StockBarItemComponent item={issue1600Item} isViewing={false} onClick={vi.fn()} isMarketReview />);

    expect(screen.getByText('大盘')).toHaveClass('text-xs', 'text-secondary-text');
    expect(screen.getByText('大盘').closest('[data-variant]')).toBeNull();
  });

  it('draws a market review row without a stripe or colored background, and marks it current when viewed', () => {
    const { container } = render(
      <StockBarItemComponent
        item={{
          id: 9,
          stockCode: 'MARKET',
          stockName: '大盘复盘',
          analysisCount: 1,
          lastAnalysisTime: '2026-11-16T17:57:00',
        }}
        isViewing
        onClick={vi.fn()}
        isMarketReview
      />,
    );

    expect(screen.getByRole('button', { name: /^大盘复盘/ })).toHaveAttribute('aria-current', 'true');
    const row = container.firstElementChild as HTMLElement;
    expect(row).toHaveClass('home-history-item', 'home-history-item-selected');
    const descendants = [...row.querySelectorAll('*')];
    expect(descendants.filter((node) => /(^|\s)bg-(?!card\b|hover\b|transparent\b)/.test(node.getAttribute('class') ?? ''))).toEqual([]);
    expect(descendants.filter((node) => /background/.test(node.getAttribute('style') ?? ''))).toEqual([]);
    expect(row.querySelector('.rounded-full, [data-variant="default"]')).toBeNull();
  });

  it.each([-2.09, 0, undefined])('omits the change figure (the /stock-bar payload has none), even for changePct %s', (changePct) => {
    render(<StockBarItemComponent item={{ ...issue1600Item, changePct }} isViewing={false} onClick={vi.fn()} />);

    expect(screen.queryByTestId('history-card-change')).toBeNull();
    expect(screen.queryByText('\u2014')).toBeNull();
    expect(screen.getByRole('button', { name: /^贵州茅台股票股份有限公司/ })).not.toHaveAttribute('aria-current');
  });
});
