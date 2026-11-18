import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StockBarItemComponent } from '../StockBarItem';
import type { StockBarItem } from '../../../types/analysis';

// The score inside an action badge is its own tabular mono figure, so match the badge by its full text.
const badgeText = (text: string) => (_content: string, element: Element | null) => (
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
  it('keeps market phase in the meta row instead of the action row', () => {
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

    expect(within(actions).getByText(badgeText('观望 62'))).toBeInTheDocument();
    expect(within(actions).getByRole('button', { name: /删除 贵州茅台股票股份有限公司 历史记录/ })).toBeInTheDocument();
    expect(within(actions).queryByText('CN · 非交易日')).not.toBeInTheDocument();
    expect(within(meta).getByText('CN · 非交易日')).toBeVisible();

    // Full name; CSS truncates it.
    const name = screen.getByText('贵州茅台股票股份有限公司');
    // Not cut off here, yet the Tooltip wrapper is still rendered (no wrap/unwrap flip on resize).
    const wrapper = screen.getByRole('button', { name: /^贵州茅台股票股份有限公司 600519 历史记录$/ }).parentElement as HTMLElement;
    expect(wrapper.tagName).toBe('SPAN');
    expect(wrapper).toHaveClass('inline-flex', 'w-full', 'min-w-0', 'flex-1');
    fireEvent.mouseEnter(wrapper);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(name).toBeVisible();
    expect(name).toHaveClass('min-w-0', 'truncate');
    expect(screen.queryByText('贵州茅台股票股份.')).not.toBeInTheDocument();
    // Count and phase badge are at least 11px.
    expect(within(meta).getByText('CN · 非交易日')).toHaveClass('text-[11px]');
    expect(within(meta).getByText('2次')).toHaveClass('text-label');
    // Night desk: the score and analysis time are tabular mono figures.
    for (const figure of [within(actions).getByText('62'), within(meta).getByText(/2026/)]) {
      expect(figure).toHaveAttribute('data-figure');
      expect(figure).toHaveClass('font-mono');
    }
    expect(
      screen.getByRole('button', {
        name: /^贵州茅台股票股份有限公司 600519 历史记录$/,
      }),
    ).toBeInTheDocument();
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
    expect(within(actions).getByText(badgeText('回避 35'))).toBeInTheDocument();
    expect(within(actions).queryByText(badgeText('买入 35'))).not.toBeInTheDocument();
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
    expect(within(actions).getByText(badgeText('回避 28'))).toBeInTheDocument();
    expect(within(actions).queryByText(badgeText('买入 28'))).not.toBeInTheDocument();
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
    expect(within(actions).getByText(badgeText('持有 48'))).toBeInTheDocument();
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
    expect(within(actions).queryByText(badgeText('buy 28'))).not.toBeInTheDocument();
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
    expect(within(actions).queryByText(badgeText('持有 28'))).not.toBeInTheDocument();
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
    expect(within(actions).queryByText(badgeText('卖出 31'))).not.toBeInTheDocument();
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
    expect(within(actions).queryByText(badgeText('买入 32'))).not.toBeInTheDocument();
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
    expect(within(actions).queryByText(badgeText('卖出 34'))).not.toBeInTheDocument();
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
    expect(within(actions).queryByText(badgeText('回避 28'))).not.toBeInTheDocument();
    expect(within(actions).queryByText(badgeText('预警 28'))).not.toBeInTheDocument();
    expect(within(actions).getByText(/28/)).toBeInTheDocument();
  });

  it('shows a tooltip with the full name only when the name is cut off', () => {
    mockTextOverflow(true);
    render(<StockBarItemComponent item={issue1600Item} isViewing={false} onClick={vi.fn()} />);

    const button = screen.getByRole('button', { name: /^贵州茅台股票股份有限公司 600519 历史记录$/ });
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

    expect(screen.getByRole('button', { name: /^600519 600519 历史记录$/ })).toBeInTheDocument();
    expect(screen.getAllByText('600519')).toHaveLength(2);
  });

  it('renders the market badge at 11px', () => {
    render(<StockBarItemComponent item={issue1600Item} isViewing={false} onClick={vi.fn()} isMarketReview />);

    expect(screen.getByText('大盘')).toHaveClass('text-[11px]');
  });
});
