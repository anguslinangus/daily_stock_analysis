import type React from 'react';
import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import { ReportQuoteHeader } from '../ReportQuoteHeader';
import { ReportTabs, type ReportTabKey } from '../ReportTabs';

const renderZhTw = (node: React.ReactElement) => {
  window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh-TW');
  return render(<UiLanguageProvider>{node}</UiLanguageProvider>);
};

afterEach(() => window.localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY));

const Harness: React.FC = () => {
  const [value, setValue] = useState<ReportTabKey>('kline');
  return (
    <ReportTabs
      value={value}
      onChange={setValue}
      panels={{ kline: 'K 線內容', report: '報告內容', news: '消息內容', plan: '計畫內容', raw: '原始內容' }}
    />
  );
};

describe('ReportTabs', () => {
  it('selects K 線 by default with five tabs in order', () => {
    renderZhTw(<Harness />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((tab) => tab.textContent)).toEqual(['K 線', '報告', '消息', '作戰計畫', '原始資料']);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(tabs[0]).toHaveAttribute('tabindex', '0');
    expect(tabs[1]).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('K 線內容');
    expect(screen.getByRole('tabpanel')).toHaveAttribute('tabindex', '0');
    expect(tabs[0]).toHaveAttribute('aria-controls', screen.getByRole('tabpanel').id);
    expect(tabs[1]).not.toHaveAttribute('aria-controls');
    expect(tabs[0]).toHaveClass('min-h-11', 'md:min-h-10');
  });

  it('moves to 消息 after ArrowRight twice', () => {
    renderZhTw(<Harness />);
    fireEvent.keyDown(screen.getByRole('tab', { name: 'K 線' }), { key: 'ArrowRight' });
    fireEvent.keyDown(screen.getByRole('tab', { name: '報告' }), { key: 'ArrowRight' });
    const news = screen.getByRole('tab', { name: '消息' });
    expect(news).toHaveAttribute('aria-selected', 'true');
    expect(news).toHaveFocus();
    expect(screen.getByRole('tabpanel')).toHaveTextContent('消息內容');
  });

  it.each([
    ['K 線', 'ArrowRight', '報告'],
    ['K 線', 'ArrowLeft', '原始資料'],
    ['原始資料', 'ArrowRight', 'K 線'],
    ['消息', 'Home', 'K 線'],
    ['報告', 'End', '原始資料'],
  ])('from %s, %s selects %s', (start, key, expected) => {
    renderZhTw(<Harness />);
    fireEvent.click(screen.getByRole('tab', { name: start }));
    fireEvent.keyDown(screen.getByRole('tab', { name: start }), { key });
    expect(screen.getByRole('tab', { name: expected })).toHaveAttribute('aria-selected', 'true');
  });

  it('marks selection with a ::after line, never a fill', () => {
    renderZhTw(<Harness />);
    const selected = screen.getByRole('tab', { name: 'K 線' });
    expect(selected.className).toContain('after:bg-primary');
    expect(selected.className).toContain('after:h-px');
    for (const tab of screen.getAllByRole('tab')) {
      expect(tab.className.split(/\s+/).some((name) => /^bg-/.test(name))).toBe(false);
    }
  });
});

describe('ReportQuoteHeader', () => {
  it('wraps a 40-character name inside the header and marks figures', () => {
    const longName = 'Palantir Technologies Incorporated Class A';
    expect(longName.length).toBeGreaterThanOrEqual(40);
    renderZhTw(
      <ReportQuoteHeader
        code="PLTR"
        name={longName}
        price={167.99}
        changePct={-2.09}
        ohlc={{ open: 171.74, high: 172.28, low: 164.75, prevClose: 171.58, volume: 15169600 }}
      />,
    );
    const header = screen.getByTestId('report-quote-header');
    expect(header).toHaveClass('min-w-0', 'overflow-hidden');
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveClass('min-w-0', 'break-words');
    expect(screen.getByText(longName)).toHaveClass('break-words');
    expect(screen.getByTestId('report-quote-price')).toHaveTextContent('167.99');
    expect(screen.getByTestId('report-quote-price')).toHaveAttribute('data-figure');
    expect(screen.getByTestId('report-quote-change')).toHaveTextContent('−3.59−2.09%');
    expect(screen.getByText('171.74')).toHaveAttribute('data-figure');
    expect(screen.getByText('4.39%')).toBeInTheDocument();
    expect(screen.getByText('1516.96 萬')).toBeInTheDocument();
  });

  it.each([
    [-2.09, '--market-down'],
    [1.5, '--market-up'],
  ])('colours a %s change with %s (green up / red down)', (changePct, token) => {
    renderZhTw(<ReportQuoteHeader code="PLTR" price={151.23} changePct={changePct} />);
    expect(screen.getByTestId('report-quote-change').className).toContain(token);
  });

  it('leaves a zero change in the neutral muted colour', () => {
    renderZhTw(<ReportQuoteHeader code="PLTR" price={151.23} changePct={0} />);
    const change = screen.getByTestId('report-quote-change');
    expect(change).toHaveClass('text-muted-text');
    expect(change).toHaveTextContent('0.00%');
  });
});
