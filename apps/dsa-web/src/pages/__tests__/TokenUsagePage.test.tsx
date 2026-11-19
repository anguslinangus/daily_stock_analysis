import { useState } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ShellSlotProvider, useShellSlotContent } from '../../components/layout/ShellSlotContext';
import { UiLanguageProvider } from '../../contexts/UiLanguageContext';
import TokenUsagePage from '../TokenUsagePage';

const { get } = vi.hoisted(() => ({
  get: vi.fn(),
}));

vi.mock('../../api/index', () => ({
  default: { get },
}));

const dashboardResponse = {
  period: 'month',
  from_date: '2026-06-01',
  to_date: '2026-06-11',
  total_calls: 3,
  total_prompt_tokens: 120,
  total_completion_tokens: 280,
  total_tokens: 400,
  by_call_type: [
    {
      call_type: 'analysis',
      calls: 2,
      prompt_tokens: 100,
      completion_tokens: 200,
      total_tokens: 300,
    },
    {
      call_type: 'agent',
      calls: 1,
      prompt_tokens: 20,
      completion_tokens: 80,
      total_tokens: 100,
    },
  ],
  by_model: [
    {
      model: 'openai/gpt-test',
      calls: 2,
      prompt_tokens: 100,
      completion_tokens: 200,
      total_tokens: 300,
      max_total_tokens: 240,
    },
    {
      model: 'custom-router',
      calls: 1,
      prompt_tokens: 20,
      completion_tokens: 80,
      total_tokens: 100,
      max_total_tokens: 100,
    },
  ],
  recent_calls: [
    {
      id: 1,
      called_at: '2026-06-11T09:30:00',
      call_type: 'analysis',
      model: 'openai/gpt-test',
      stock_code: '600519',
      prompt_tokens: 40,
      completion_tokens: 200,
      total_tokens: 240,
    },
  ],
};

function makeDashboardResponse(overrides: Partial<typeof dashboardResponse> = {}) {
  return {
    ...dashboardResponse,
    ...overrides,
  };
}

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((promiseResolve, promiseReject) => {
    resolve = promiseResolve;
    reject = promiseReject;
  });
  return { promise, resolve, reject };
}

const ShellSlotOutlet = () => {
  const slot = useShellSlotContent();
  return slot ? <div data-testid="shell-top-bar-slot">{slot}</div> : null;
};

function renderPage() {
  return render(
    <UiLanguageProvider>
      <ShellSlotProvider>
        <ShellSlotOutlet />
        <TokenUsagePage />
      </ShellSlotProvider>
    </UiLanguageProvider>
  );
}

const figureStrip = () => document.querySelector('[data-figure-strip]') as HTMLElement;

beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem('dsa.uiLanguage', 'zh');
  vi.clearAllMocks();
  get.mockResolvedValue({ data: dashboardResponse });
});

describe('TokenUsagePage', () => {
  it('renders token summary, model breakdowns, and recent calls from the dashboard API shape', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { level: 1, name: '用量' })).toHaveClass('sr-only');
    await waitFor(() => expect(figureStrip()).toBeInTheDocument());
    expect(within(figureStrip()).getByText('400')).toBeInTheDocument();
    expect(screen.getAllByText('openai/gpt-test')).toHaveLength(2);
    expect(screen.getAllByText('个股分析')).toHaveLength(2);
    expect(screen.getByText(/600519/)).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith('/api/v1/usage/dashboard', {
      params: { period: 'month', limit: 50 },
    });
  });

  it('renders English copy when the UI language is English', async () => {
    window.localStorage.setItem('dsa.uiLanguage', 'en');

    renderPage();

    expect(await screen.findByRole('heading', { level: 1, name: 'Usage' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Today' })).toBeInTheDocument();
    expect(screen.getAllByText('Stock analysis')).toHaveLength(2);
    expect(screen.getByText('Latest 50 LLM token audit records.')).toBeInTheDocument();
    expect(screen.queryByText('Token 用量监控')).not.toBeInTheDocument();
  });

  it('keeps the newest period data when dashboard requests resolve out of order', async () => {
    const monthRequest = createDeferred<{ data: typeof dashboardResponse }>();
    const todayRequest = createDeferred<{ data: typeof dashboardResponse }>();
    const todayResponse = makeDashboardResponse({
      period: 'today',
      from_date: '2026-06-15',
      to_date: '2026-06-15',
      total_calls: 9,
      total_prompt_tokens: 700,
      total_completion_tokens: 200,
      total_tokens: 900,
      by_call_type: [
        {
          call_type: 'analysis',
          calls: 9,
          prompt_tokens: 700,
          completion_tokens: 200,
          total_tokens: 900,
        },
      ],
      by_model: [
        {
          model: 'openai/gpt-test',
          calls: 9,
          prompt_tokens: 700,
          completion_tokens: 200,
          total_tokens: 900,
          max_total_tokens: 300,
        },
      ],
      recent_calls: [],
    });

    get.mockImplementation((_url, config) => {
      const period = config?.params?.period;
      if (period === 'month') {
        return monthRequest.promise;
      }
      if (period === 'today') {
        return todayRequest.promise;
      }
      return Promise.resolve({ data: dashboardResponse });
    });

    renderPage();

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith('/api/v1/usage/dashboard', {
        params: { period: 'month', limit: 50 },
      });
    });

    fireEvent.click(screen.getByRole('button', { name: '今日' }));

    await waitFor(() => {
      expect(get).toHaveBeenLastCalledWith('/api/v1/usage/dashboard', {
        params: { period: 'today', limit: 50 },
      });
    });

    await act(async () => {
      todayRequest.resolve({ data: todayResponse });
    });

    await waitFor(() => expect(figureStrip()).toBeInTheDocument());
    expect(within(figureStrip()).getByText('900')).toBeInTheDocument();

    await act(async () => {
      monthRequest.resolve({ data: dashboardResponse });
    });

    await waitFor(() => {
      expect(within(figureStrip()).getByText('900')).toBeInTheDocument();
    });
    expect(screen.queryByText('400')).not.toBeInTheDocument();
  });

  it('marks the new period at once, sets aria-busy and hides every previous figure until the new period arrives', async () => {
    const todayRequest = createDeferred<{ data: typeof dashboardResponse }>();
    get.mockImplementation((_url, config) => (
      config?.params?.period === 'today' ? todayRequest.promise : Promise.resolve({ data: dashboardResponse })
    ));
    renderPage();

    await waitFor(() => expect(within(figureStrip()).getByText('400')).toBeInTheDocument());
    const region = screen.getByTestId('usage-figures');
    expect(region).not.toHaveAttribute('aria-busy');

    fireEvent.click(screen.getByRole('button', { name: '今日' }));

    expect(screen.getByRole('button', { name: '今日' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '本月' })).toHaveAttribute('aria-pressed', 'false');
    expect(region).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('400')).not.toBeInTheDocument();
    expect(screen.queryByText(/2026-06-01/)).not.toBeInTheDocument();
    // Labels stay in place; each figure is a flat --hover bar.
    expect(within(figureStrip()).getByText('总 Token')).toBeInTheDocument();
    const bars = figureStrip().querySelectorAll('[data-loading-bar]');
    expect(bars.length).toBeGreaterThanOrEqual(4);
    bars.forEach((bar) => expect(bar).toHaveClass('bg-hover'));

    await act(async () => {
      todayRequest.resolve({ data: makeDashboardResponse({ period: 'today', total_tokens: 900 }) });
    });
    await waitFor(() => expect(within(figureStrip()).getByText('900')).toBeInTheDocument());
    expect(region).not.toHaveAttribute('aria-busy');
    expect(figureStrip().querySelector('[data-loading-bar]')).toBeNull();
  });

  it('keeps the current figures visible while 重新整理 reloads the same period', async () => {
    renderPage();
    const slot = await screen.findByTestId('shell-top-bar-slot');
    await waitFor(() => expect(within(figureStrip()).getByText('400')).toBeInTheDocument());

    const refreshRequest = createDeferred<{ data: typeof dashboardResponse }>();
    get.mockImplementation(() => refreshRequest.promise);
    fireEvent.click(within(slot).getByRole('button', { name: '刷新' }));

    expect(within(slot).getByRole('button', { name: '刷新' })).toHaveAttribute('aria-busy', 'true');
    expect(within(figureStrip()).getByText('400')).toBeInTheDocument();
    expect(screen.getByTestId('usage-figures')).not.toHaveAttribute('aria-busy');
    await act(async () => {
      refreshRequest.resolve({ data: dashboardResponse });
    });
  });

  it('shows a failed period load inside the figures region with 重试', async () => {
    get.mockRejectedValueOnce(new Error('boom'));
    renderPage();

    const region = screen.getByTestId('usage-figures');
    const alert = await within(region).findByRole('alert');
    get.mockResolvedValue({ data: dashboardResponse });
    fireEvent.click(within(alert).getByRole('button', { name: '重试' }));
    await waitFor(() => expect(within(figureStrip()).getByText('400')).toBeInTheDocument());
    expect(within(region).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('reloads dashboard when period changes', async () => {
    renderPage();

    await screen.findByRole('heading', { level: 1, name: '用量' });
    fireEvent.click(screen.getByRole('button', { name: '今日' }));

    await waitFor(() => {
      expect(get).toHaveBeenLastCalledWith('/api/v1/usage/dashboard', {
        params: { period: 'today', limit: 50 },
      });
    });
  });

  it('puts 重新整理 in the top bar slot, re-requests on click and clears the slot on leaving', async () => {
    const Harness = () => {
      const [shown, setShown] = useState(true);
      return (
        <UiLanguageProvider>
          <ShellSlotProvider>
            <ShellSlotOutlet />
            <button type="button" onClick={() => setShown(false)}>leave</button>
            {shown ? <TokenUsagePage /> : null}
          </ShellSlotProvider>
        </UiLanguageProvider>
      );
    };
    render(<Harness />);

    const slot = await screen.findByTestId('shell-top-bar-slot');
    const refresh = within(slot).getByRole('button', { name: '刷新' });
    await waitFor(() => expect(refresh).not.toBeDisabled());
    expect(get).toHaveBeenCalledTimes(1);
    fireEvent.click(refresh);
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2));
    expect(get).toHaveBeenLastCalledWith('/api/v1/usage/dashboard', { params: { period: 'month', limit: 50 } });

    fireEvent.click(screen.getByRole('button', { name: 'leave' }));
    expect(screen.queryByTestId('shell-top-bar-slot')).not.toBeInTheDocument();
  });

  it('renders exactly one sr-only h1 and the totals as one figure strip led by total tokens', async () => {
    renderPage();

    await waitFor(() => expect(figureStrip()).toBeInTheDocument());
    const headings = document.querySelectorAll('h1');
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveClass('sr-only');
    expect(headings[0]).toHaveTextContent('用量');
    expect(document.querySelectorAll('[data-figure-strip]')).toHaveLength(1);
    const lead = figureStrip().querySelector('[data-lead="true"]');
    expect(lead).toHaveTextContent('总 Token');
    expect(lead).toHaveTextContent('400');
  });

  it('draws call type bars at their true share with no minimum width and no primary fill', async () => {
    get.mockResolvedValue({
      data: makeDashboardResponse({
        total_tokens: 1000,
        by_call_type: [
          { call_type: 'agent', calls: 1, prompt_tokens: 50, completion_tokens: 40, total_tokens: 90 },
          { call_type: 'analysis', calls: 5, prompt_tokens: 500, completion_tokens: 400, total_tokens: 900 },
          { call_type: 'market_review', calls: 1, prompt_tokens: 5, completion_tokens: 5, total_tokens: 10 },
        ],
      }),
    });
    renderPage();

    const panel = await screen.findByTestId('usage-call-types');
    await waitFor(() => expect(panel.querySelectorAll('[data-bar]')).toHaveLength(3));
    const bars = Array.from(panel.querySelectorAll<HTMLElement>('[data-bar]'));
    expect(bars.map((bar) => bar.style.width)).toEqual(['90%', '9%', '1%']);
    bars.forEach((bar) => {
      expect(bar.className).not.toMatch(/\bbg-primary\b/);
      expect(bar).not.toHaveAttribute('data-emphasis');
    });
    const rows = within(panel).getAllByRole('listitem');
    expect(rows[0]).toHaveTextContent('个股分析');
    expect(within(rows[0]).getByText('900')).toHaveAttribute('data-figure');
    expect(within(rows[0]).getByText('90.0%')).toHaveAttribute('data-figure');
    expect(within(rows[2]).getByText('1.0%')).toBeInTheDocument();
  });

  it('shows a desk empty state and no track when the call type total is zero', async () => {
    get.mockResolvedValue({
      data: makeDashboardResponse({
        by_call_type: [
          { call_type: 'analysis', calls: 3, prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
        ],
      }),
    });
    renderPage();

    const panel = await screen.findByTestId('usage-call-types');
    expect(within(panel).getByText('暂无调用类型占比').closest('[data-variant]')).toHaveAttribute('data-variant', 'desk');
    expect(panel.querySelector('[data-bar]')).toBeNull();
    expect(panel.querySelector('[data-allocation-row]')).toBeNull();
  });

  it('marks the selected period with an underline and no accent fill', async () => {
    renderPage();

    const month = await screen.findByRole('button', { name: '本月' });
    expect(month).toHaveAttribute('aria-pressed', 'true');
    expect(month).toHaveClass('after:bg-primary');
    expect(month.className).not.toMatch(/bg-primary-subtle/);
    fireEvent.click(screen.getByRole('button', { name: '今日' }));
    const today = screen.getByRole('button', { name: '今日' });
    expect(today).toHaveAttribute('aria-pressed', 'true');
    expect(today.className).not.toMatch(/bg-primary-subtle/);
    expect(screen.getByRole('button', { name: '本月' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('uses desk empty states when there are no calls', async () => {
    get.mockResolvedValue({
      data: makeDashboardResponse({ total_calls: 0, total_tokens: 0, by_call_type: [], by_model: [], recent_calls: [] }),
    });
    renderPage();

    expect((await screen.findByText('暂无 Token 用量记录')).closest('[data-variant]')).toHaveAttribute('data-variant', 'desk');
    expect(document.querySelector('[data-variant="default"]')).toBeNull();
  });

  it('uses Chinese token labels instead of Prompt/Completion tokens in zh-TW', async () => {
    window.localStorage.setItem('dsa.uiLanguage', 'zh-TW');
    renderPage();

    await waitFor(() => expect(screen.getAllByText(/輸入 Token/).length).toBeGreaterThan(0));
    expect(screen.getAllByText(/輸出 Token/).length).toBeGreaterThan(0);
    expect(document.body).not.toHaveTextContent('Prompt tokens');
    expect(document.body).not.toHaveTextContent('Completion tokens');
    const callTypes = screen.getByTestId('usage-call-types');
    expect(callTypes).toHaveTextContent(/次 · 輸入 [\d,]+ · 輸出 [\d,]+/);
    expect(callTypes).not.toHaveTextContent(/Prompt|Completion/);
    expect(figureStrip().querySelector('[data-lead="true"]')).toHaveTextContent('總 Token');
  });
});
