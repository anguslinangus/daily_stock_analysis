import type React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import { EntryChecklistPanel } from '../EntryChecklistPanel';
import { KeyLevelsPanel } from '../KeyLevelsPanel';
import { RiskCatalystPanel } from '../RiskCatalystPanel';
import { ScoreSegmentBar } from '../ScoreSegmentBar';

const renderZhTw = (node: React.ReactElement) => {
  window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh-TW');
  return render(<UiLanguageProvider>{node}</UiLanguageProvider>);
};

afterEach(() => {
  window.localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
});

describe('ScoreSegmentBar', () => {
  it.each([[0, 0], [4, 0], [42, 8], [99, 19], [100, 20], [130, 20]])('score %s fills %s of 20 segments', (score, filled) => {
    const { container } = renderZhTw(<ScoreSegmentBar score={score} />);
    const segments = container.querySelectorAll('[data-segment]');
    expect(segments).toHaveLength(20);
    expect(container.querySelectorAll('[data-segment="filled"]')).toHaveLength(filled);
    container.querySelectorAll('[data-segment="filled"]').forEach((node) => expect(node).toHaveClass('bg-foreground'));
    container.querySelectorAll('[data-segment="empty"]').forEach((node) => expect(node).toHaveClass('bg-hover'));
  });

  it('shows the score as a mono figure with the labels and no primary colour', () => {
    const { container } = renderZhTw(<ScoreSegmentBar score={42} actionLabel="觀望" sentimentLabel="中性" />);
    expect(screen.getByTestId('score-value')).toHaveClass('font-mono');
    expect(screen.getByTestId('score-value')).toHaveTextContent('42');
    expect(screen.getByText('觀望・中性')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '情緒評分' })).toBeInTheDocument();
    expect(container.innerHTML).not.toMatch(/primary/);
  });
});

describe('KeyLevelsPanel', () => {
  const hkdContext = { nativeCurrency: 'HKD', baseCurrency: 'USD', rate: 0.1282, fxStatus: 'fresh' as const, rateDate: '2026-11-19' };

  it('shows the USD equivalent under each priced HK level', () => {
    renderZhTw(<KeyLevelsPanel strategy={{ idealBuy: '320.40', stopLoss: '305.00' }} currentPrice={321.6} currencyContext={hkdContext} />);
    const idealBuy = screen.getAllByRole('row').find((row) => row.getAttribute('data-level') === 'idealBuy') as HTMLElement;
    expect(within(idealBuy).getByText('320.40')).toBeInTheDocument();
    expect(within(idealBuy).getByText('≈ $41.08')).toBeInTheDocument();
    expect(document.querySelectorAll('[data-equivalent]')).toHaveLength(3);
  });

  it('shows no equivalent line for a US stock', () => {
    renderZhTw(
      <KeyLevelsPanel
        strategy={{ idealBuy: '185.20' }}
        currentPrice={186}
        currencyContext={{ nativeCurrency: 'USD', baseCurrency: 'USD', rate: 1, fxStatus: 'fresh' }}
      />,
    );
    expect(document.querySelectorAll('[data-equivalent]')).toHaveLength(0);
    expect(screen.queryByText(/≈/)).not.toBeInTheDocument();
  });

  it('shows the FX missing marker without a dollar value when the rate is missing', () => {
    renderZhTw(
      <KeyLevelsPanel
        strategy={{ idealBuy: '320.40', stopLoss: '305.00' }}
        currencyContext={{ ...hkdContext, rate: null, fxStatus: 'missing' }}
      />,
    );
    const markers = Array.from(document.querySelectorAll('[data-equivalent]')).map((node) => node.textContent);
    expect(markers).toEqual(['無匯率', '無匯率']);
    expect(screen.queryByText(/\$/)).not.toBeInTheDocument();
  });

  it('marks a stale rate next to the equivalent', () => {
    renderZhTw(<KeyLevelsPanel strategy={{ idealBuy: '320.40' }} currencyContext={{ ...hkdContext, fxStatus: 'stale' }} />);
    expect(screen.getByText('≈ $41.08 · 匯率過期')).toBeInTheDocument();
  });

  it('lists the levels high to low with distances and marks the current price', () => {
    renderZhTw(
      <KeyLevelsPanel
        strategy={{
          takeProfit: '181.05（突破看 195–200）',
          idealBuy: '168.00 MA10 縮量確認',
          secondaryBuy: '161.00',
          stopLoss: '159.50',
        }}
        currentPrice={167.99}
        suggestedPosition="2 成"
      />,
    );
    const rows = screen.getAllByRole('row');
    expect(rows.map((row) => row.getAttribute('data-level'))).toEqual(['takeProfit', 'idealBuy', 'current', 'secondaryBuy', 'stopLoss']);
    expect(rows.map((row) => within(row).getAllByText(/%|—/).pop()?.textContent)).toEqual(['+7.77%', '+0.01%', '—', '−4.16%', '−5.05%']);
    expect(within(rows[2]).getByText('目前價')).toBeInTheDocument();
    expect(rows[2].querySelector('td')?.className).toContain('inset_1px_0_0_hsl(var(--primary))');
    expect(within(rows[0]).getByText('181.05').className).toContain('--market-up');
    expect(within(rows[4]).getByText('159.50').className).toContain('--market-down');
    expect(within(rows[0]).getByText('181.05')).toHaveAttribute('data-figure');
    expect(screen.getByText('2 成')).toBeInTheDocument();
  });

  it('keeps its title and explains when the report has no levels', () => {
    renderZhTw(<KeyLevelsPanel currentPrice={10} />);
    expect(screen.getByRole('heading', { name: '關鍵價位' })).toBeInTheDocument();
    expect(screen.getByText('此報告沒有策略價位')).toBeInTheDocument();
  });
});

describe('EntryChecklistPanel', () => {
  it('maps ✅／⚠️／❌ to 通過／待查／不符 and counts passes in the title', () => {
    renderZhTw(
      <EntryChecklistPanel
        items={['⚠️ 检查项1：多头排列', '✅ 检查项2：乖离率合理', '❌ 检查项4：无重大利空']}
        nextCheckTime="2026-11-16 09:45 EST"
      />,
    );
    expect(screen.getByRole('heading')).toHaveTextContent('進場檢查 1 / 3 通過');
    const items = screen.getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['待查多头排列', '通過乖离率合理', '不符无重大利空']);
    const marks = items.map((item) => item.querySelector('[data-status]') as HTMLElement);
    expect(marks.map((mark) => mark.getAttribute('data-status'))).toEqual(['check', 'pass', 'fail']);
    expect(marks[1]).toHaveClass('text-success');
    expect(marks[2]).toHaveClass('text-danger');
    items.forEach((item) => {
      expect(item.innerHTML).not.toMatch(/market-up|market-down/);
      expect(item.textContent).not.toMatch(/\p{Extended_Pictographic}/u);
    });
    expect(screen.getByText('2026-11-16 09:45 EST')).toHaveAttribute('data-figure');
  });

  it('keeps its title and explains when there is no checklist', () => {
    renderZhTw(<EntryChecklistPanel items={[]} />);
    expect(screen.getByRole('heading', { name: '進場檢查' })).toBeInTheDocument();
    expect(screen.getByText('此報告沒有進場檢查清單')).toBeInTheDocument();
  });
});

describe('RiskCatalystPanel', () => {
  it('titles the counts and lists risks first', () => {
    renderZhTw(
      <RiskCatalystPanel risks={['⚠️ r1', 'r2', 'r3', 'r4']} catalysts={['✅ c1', 'c2', 'c3', 'c4']} />,
    );
    expect(screen.getByRole('heading')).toHaveTextContent('風險 4・利多 4');
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(8);
    expect(items[0]).toHaveTextContent('−風險r1');
    expect(items[4]).toHaveTextContent('+利多c1');
    expect(within(items[0]).getByText('風險')).toHaveClass('sr-only');
    expect(screen.queryByRole('button', { name: '顯示全部' })).not.toBeInTheDocument();
  });

  it('folds more than 8 lines behind 顯示全部', () => {
    renderZhTw(<RiskCatalystPanel risks={['a', 'b', 'c', 'd', 'e']} catalysts={['f', 'g', 'h', 'i', 'j']} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(8);
    fireEvent.click(screen.getByRole('button', { name: '顯示全部' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(10);
  });

  it('keeps its title when the report lists nothing', () => {
    renderZhTw(<RiskCatalystPanel risks={[]} catalysts={[]} />);
    expect(screen.getByRole('heading')).toHaveTextContent('風險 0・利多 0');
    expect(screen.getByText('此報告沒有列出風險或利多')).toBeInTheDocument();
  });
});
