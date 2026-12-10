import type React from 'react';
import { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { KLineBar } from '../../../api/stocks';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import { clearStockKlineCache, type KLineRange } from '../../../hooks/useStockKline';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import { KLineChart } from '../KLineChart';

const { mockGetHistory } = vi.hoisted(() => ({ mockGetHistory: vi.fn() }));
vi.mock('../../../api/stocks', () => ({ stocksApi: { getHistory: mockGetHistory } }));

const TOKENS: Record<string, string> = {
  '--card': '240 8% 7%',
  '--market-up': '153 48% 47%',
  '--market-down': '350 73% 66%',
  '--foreground': '240 5% 96%',
  '--muted-text': '225 4% 58%',
  '--primary': '213 63% 56%',
  '--border': '240 4% 14%',
};
const hsl = (token: string) => `hsl(${TOKENS[token]})`;

const bar = (date: string, open: number, close: number): KLineBar => ({
  date,
  open,
  close,
  high: Math.max(open, close) + 1,
  low: Math.min(open, close) - 1,
  volume: 1000,
  changePercent: 0.5,
});

const makeBars = (count: number): KLineBar[] => Array.from({ length: count }, (_, index) => {
  const day = new Date(Date.UTC(2026, 0, 1 + index)).toISOString().slice(0, 10);
  return bar(day, 100 + index, 101 + index);
});

const Harness: React.FC<{ initialRange?: KLineRange }> = ({ initialRange = '2M' }) => {
  const [range, setRange] = useState<KLineRange>(initialRange);
  return (
    <KLineChart code="PLTR" takeProfit={181.05} stopLoss={159.5} range={range} onRangeChange={setRange} />
  );
};

const renderChart = (node: React.ReactElement = <Harness />) => {
  window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh-TW');
  return render(<UiLanguageProvider>{node}</UiLanguageProvider>);
};

describe('KLineChart', () => {
  beforeEach(() => {
    clearStockKlineCache();
    mockGetHistory.mockReset();
    for (const [name, value] of Object.entries(TOKENS)) {
      document.documentElement.style.setProperty(name, value);
    }
  });

  afterEach(() => {
    window.localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
  });

  it('draws down candles filled and up candles hollow (spec: Direction per bar)', async () => {
    mockGetHistory.mockResolvedValue([
      bar('2026-11-10', 171.74, 167.99),
      bar('2026-11-11', 168.21, 168.82),
      bar('2026-11-12', 170, 170),
    ]);
    renderChart();
    const chart = await screen.findByRole('img');
    const bodies = chart.querySelectorAll('[data-candle-body]');
    expect(bodies).toHaveLength(3);
    expect(bodies[0]).toHaveAttribute('data-candle-body', 'down');
    expect(bodies[0]).toHaveAttribute('fill', hsl('--market-down'));
    expect(bodies[1]).toHaveAttribute('fill', hsl('--card'));
    expect(bodies[1]).toHaveAttribute('stroke', hsl('--market-up'));
    expect(bodies[2]).toHaveAttribute('fill', hsl('--card'));
  });

  it('strokes MA20 with the selection hue and nothing else in the plot', async () => {
    mockGetHistory.mockResolvedValue(makeBars(60));
    renderChart();
    const chart = await screen.findByRole('img');
    const primary = hsl('--primary');
    const primaryMarks = [...chart.querySelectorAll('svg *')].filter(
      (node) => node.getAttribute('stroke') === primary || node.getAttribute('fill') === primary,
    );
    // Exactly one mark uses the selection hue: the MA20 curve.
    expect(primaryMarks).toHaveLength(1);
    expect(primaryMarks[0].tagName.toLowerCase()).toBe('path');
    expect(primaryMarks[0].closest('.recharts-line')).not.toBeNull();
    const curves = [...chart.querySelectorAll('.recharts-line path')];
    expect(curves.map((curve) => curve.getAttribute('stroke'))).toEqual([
      hsl('--foreground'),
      hsl('--muted-text'),
      primary,
    ]);
    const volumeBars = chart.querySelectorAll('[data-volume-bar]');
    expect([...volumeBars].every((node) => node.getAttribute('fill') !== primary)).toBe(true);
  });

  it('names the chart with the code and latest close', async () => {
    mockGetHistory.mockResolvedValue(makeBars(60));
    renderChart();
    const chart = await screen.findByRole('img');
    expect(chart.getAttribute('aria-label')).toContain('PLTR');
    expect(chart.getAttribute('aria-label')).toContain('160.00');
    expect(chart).toHaveStyle({ height: '330px' });
  });

  it('shows at most 42 candles at 2M and at most 126 after switching to 6M', async () => {
    mockGetHistory.mockResolvedValue(makeBars(200));
    renderChart();
    const chart = await screen.findByRole('img');
    expect(chart.querySelectorAll('[data-candle-body]').length).toBeLessThanOrEqual(42);
    expect(screen.getByRole('button', { name: '2M' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: '6M' }));
    await waitFor(() => expect(screen.getByRole('img').querySelectorAll('[data-candle-body]').length).toBe(126));
    expect(screen.getByRole('button', { name: '6M' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '2M' })).toHaveAttribute('aria-pressed', 'false');
    expect(mockGetHistory).toHaveBeenLastCalledWith('PLTR', 156);
  });

  it('offers 3Y and 5Y and draws 1260 candles at 5Y', async () => {
    mockGetHistory.mockResolvedValue(makeBars(1400));
    renderChart();
    await screen.findByRole('img');
    expect(screen.getByRole('button', { name: '3Y' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '5Y' }));
    await waitFor(() => expect(screen.getByRole('img').querySelectorAll('[data-candle-body]').length).toBe(1260));
    expect(screen.getByRole('img').querySelectorAll('[data-volume-bar]').length).toBe(1260);
    expect(screen.getByRole('button', { name: '5Y' })).toHaveAttribute('aria-pressed', 'true');
    expect(mockGetHistory).toHaveBeenLastCalledWith('PLTR', 1290);
  });

  it('draws every bar of a short listing at 5Y without an error', async () => {
    mockGetHistory.mockResolvedValue(makeBars(125));
    renderChart(<Harness initialRange="5Y" />);
    const chart = await screen.findByRole('img');
    expect(chart.querySelectorAll('[data-candle-body]')).toHaveLength(125);
    expect(screen.queryByRole('button', { name: '重試' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '5Y' })).not.toBeDisabled();
  });

  it('shows an error sentence and retries the request', async () => {
    mockGetHistory.mockRejectedValueOnce(new Error('500'));
    renderChart();
    const retry = await screen.findByRole('button', { name: '重試' });
    expect(screen.getByText('無法載入 K 線資料')).toBeInTheDocument();
    mockGetHistory.mockResolvedValueOnce(makeBars(10));
    fireEvent.click(retry);
    await screen.findByRole('img');
    expect(mockGetHistory).toHaveBeenCalledTimes(2);
  });

  it('states that no daily bars exist for an empty response and offers a retry', async () => {
    mockGetHistory.mockResolvedValueOnce([]);
    renderChart();
    expect(await screen.findByText('沒有日線資料')).toBeInTheDocument();
    mockGetHistory.mockResolvedValueOnce(makeBars(10));
    fireEvent.click(screen.getByRole('button', { name: '重試' }));
    await screen.findByRole('img');
    expect(mockGetHistory).toHaveBeenCalledTimes(2);
  });

  it('ends at the report day and mentions the newer close below the chart', async () => {
    const bars = makeBars(30);
    mockGetHistory.mockResolvedValue(bars);
    window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh-TW');
    render(
      <UiLanguageProvider>
        <KLineChart code="PLTR" range="1M" onRangeChange={() => undefined} endDate={bars[24].date} />
      </UiLanguageProvider>,
    );
    const chart = await screen.findByRole('img');
    expect(chart.getAttribute('aria-label')).toContain('2026/01/25');
    expect(chart.querySelectorAll('[data-candle-body]')).toHaveLength(22);
    expect(screen.getByTestId('kline-newer-bar')).toHaveTextContent('最新 01/30 收 130.00');
  });

  it('puts the year on the axis when the range crosses a year', async () => {
    mockGetHistory.mockResolvedValue([
      bar('2025-12-30', 100, 101),
      bar('2025-12-31', 101, 102),
      bar('2026-01-02', 102, 103),
    ]);
    renderChart();
    const chart = await screen.findByRole('img');
    expect(chart.getAttribute('aria-label')).toContain('2025/12/30');
    expect(chart.getAttribute('aria-label')).toContain('2026/01/02');
    expect(chart).toHaveTextContent('2025/12/30');
  });

  it('moves a plain tooltip with the arrow keys', async () => {
    mockGetHistory.mockResolvedValue(makeBars(10));
    renderChart();
    const chart = await screen.findByRole('img');
    fireEvent.keyDown(chart, { key: 'ArrowLeft' });
    expect(screen.getByTestId('kline-tooltip')).toHaveTextContent('2026-01-10');
    fireEvent.keyDown(chart, { key: 'ArrowLeft' });
    expect(screen.getByTestId('kline-tooltip')).toHaveTextContent('2026-01-09');
    fireEvent.keyDown(chart, { key: 'Escape' });
    expect(screen.queryByTestId('kline-tooltip')).not.toBeInTheDocument();
  });

  it('draws dashed target and stop reference lines', async () => {
    mockGetHistory.mockResolvedValue([bar('2026-11-10', 171.74, 167.99), bar('2026-11-11', 168.21, 168.82)]);
    renderChart();
    const chart = await screen.findByRole('img');
    const dashed = [...chart.querySelectorAll('line[stroke-dasharray="3 3"]')];
    expect(dashed.map((line) => line.getAttribute('stroke'))).toEqual([hsl('--market-up'), hsl('--market-down')]);
    // Labels live in the legend; the right gutter carries non-overlapping value tags.
    expect(screen.getByTestId('kline-target-legend')).toHaveTextContent('目標 181.05');
    expect(screen.getByTestId('kline-stop-legend')).toHaveTextContent('停損 159.50');
    const tops = ['kline-target-tag', 'kline-last-close', 'kline-stop-tag']
      .map((id) => parseFloat(screen.getByTestId(id).style.top))
      .sort((left, right) => left - right);
    tops.slice(1).forEach((top, index) => expect(top - tops[index]).toBeGreaterThanOrEqual(16));
  });

  it('describes keyboard use and only announces keyboard stepping', async () => {
    mockGetHistory.mockResolvedValue(makeBars(10));
    renderChart();
    const chart = await screen.findByRole('img');
    expect(chart).toHaveAttribute('aria-roledescription', 'K 線圖');
    const hint = document.getElementById(chart.getAttribute('aria-describedby') as string);
    expect(hint).toHaveTextContent('左右方向鍵');
    const live = document.querySelector('[aria-live="polite"]') as HTMLElement;
    fireEvent.mouseMove(chart.firstElementChild as HTMLElement, { clientX: 100 });
    expect(live).toBeEmptyDOMElement();
    // Hover picked the first bar; the arrow key then steps from it and is announced.
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    expect(live.textContent).toMatch(/^2026-01-\d\d 開/);
    fireEvent.blur(chart);
    expect(screen.queryByTestId('kline-tooltip')).not.toBeInTheDocument();
    expect(chart.className).toContain('focus-visible:[outline-offset:-2px]');
    expect(chart.className).not.toMatch(/outline-none/);
  });

  it('gives range buttons 44px touch targets on phones', async () => {
    mockGetHistory.mockResolvedValue(makeBars(10));
    renderChart();
    await screen.findByRole('img');
    expect(screen.getByRole('button', { name: '6M' })).toHaveClass('min-h-11', 'md:min-h-10');
  });
});
