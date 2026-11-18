import { useState } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ShellSlotProvider, useShellSlotContent } from '../../components/layout/ShellSlotContext';
import { UiLanguageProvider, useUiLanguage } from '../../contexts/UiLanguageContext';
import DataCenterPage from '../DataCenterPage';
import { dataCenterWarningLabel } from '../../locales/featureText';

const { getOverview } = vi.hoisted(() => ({ getOverview: vi.fn() }));

vi.mock('../../api/dataCapability', () => ({
  dataCapabilityApi: { getOverview: () => getOverview() },
}));

const overview = {
  asOf: '2026-08-29T09:30:00+08:00',
  providers: [
    {
      name: 'akshare',
      label: 'AkShare',
      enabled: true,
      configured: true,
      status: 'partial',
      priority: 0,
      markets: ['CN'],
      datasets: ['quote.snapshot', 'financial.snapshot'],
      datasetMarkets: {
        'quote.snapshot': ['CN'],
        'financial.snapshot': ['CN'],
      },
      warnings: ['runtime_probe_unknown'],
      lastError: null,
      cooldown: false,
    },
  ],
  datasets: [
    {
      dataset: 'screening.snapshot',
      status: 'unknown',
      source: 'em_datacenter',
      stale: null,
      lastSuccess: null,
      lastError: null,
      fallbackFrom: [],
      coverage: null,
      warnings: ['screening_health_unknown'],
    },
    {
      dataset: 'quote.snapshot',
      status: 'ok',
      source: 'akshare',
      stale: false,
      lastSuccess: '2026-08-29T09:29:00+08:00',
      lastError: null,
      fallbackFrom: [],
      coverage: null,
      warnings: [],
    },
    {
      dataset: 'quote.realtime',
      status: 'ok',
      source: null,
      stale: null,
      lastSuccess: null,
      lastError: null,
      fallbackFrom: [],
      coverage: {
        markets: {
          cn: { status: 'ok', source: 'tencent', fallback_from: [], warnings: [] },
          us: { status: 'ok', source: 'yfinance', fallback_from: [], warnings: [] },
        },
      },
      warnings: [],
    },
    {
      dataset: 'daily.quality',
      status: 'partial',
      source: 'efinance',
      stale: null,
      lastSuccess: null,
      lastError: null,
      fallbackFrom: [],
      coverage: {
        markets: {
          cn: { status: 'ok', source: 'efinance', fallback_from: [], warnings: [] },
          hk: { status: 'unavailable', source: null, fallback_from: [], warnings: [] },
          us: { status: 'unavailable', source: null, fallback_from: [], warnings: [] },
        },
      },
      warnings: [],
    },
  ],
  priorities: [
    { scenario: 'cn.quote', providers: ['tencent', 'akshare'], source: 'runtime', warnings: [] },
  ],
  warnings: ['screening_health_unknown'],
};

function LanguageSwitch() {
  const { language, setLanguage } = useUiLanguage();
  return <button onClick={() => setLanguage(language === 'zh' ? 'en' : 'zh')}>switch language</button>;
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

const ShellSlotOutlet = () => {
  const slot = useShellSlotContent();
  return slot ? <div data-testid="shell-top-bar-slot">{slot}</div> : null;
};

function renderWithSlot() {
  return render(
    <MemoryRouter>
      <ShellSlotProvider>
        <ShellSlotOutlet />
        <DataCenterPage />
      </ShellSlotProvider>
    </MemoryRouter>,
  );
}

function stubViewport(width: number) {
  vi.stubGlobal('matchMedia', (query: string) => {
    const min = /min-width:\s*(\d+)px/.exec(query);
    const max = /max-width:\s*(\d+)px/.exec(query);
    const matches = (min ? width >= Number(min[1]) : true) && (max ? width <= Number(max[1]) : true) && Boolean(min || max);
    return { matches, media: query, addEventListener: () => undefined, removeEventListener: () => undefined };
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

beforeEach(() => {
  vi.clearAllMocks();
  getOverview.mockResolvedValue(overview);
});

describe('DataCenterPage', () => {
  it('renders the canonical overview without requesting or exposing configuration values', async () => {
    render(<MemoryRouter><DataCenterPage /></MemoryRouter>);

    expect(await screen.findByRole('heading', { name: '数据中心' })).toBeInTheDocument();
    expect(getOverview).toHaveBeenCalledTimes(1);
    expect(screen.getByText('AkShare')).toBeInTheDocument();
    expect(screen.getByText('screening.snapshot')).toBeInTheDocument();
    expect(screen.getByText('cn: tencent / us: yfinance')).toBeInTheDocument();
    expect(screen.getByText('cn: efinance')).toBeInTheDocument();
    expect(screen.getAllByText('screening_health_unknown', { exact: false })).toHaveLength(2);
    expect(screen.getByText('tencent → akshare')).toBeInTheDocument();
    expect(screen.queryByText(/API[_ ]?KEY/i)).not.toBeInTheDocument();
  });

  it('keeps cold-start quality unknown instead of presenting it as healthy', async () => {
    render(<MemoryRouter><DataCenterPage /></MemoryRouter>);

    const row = (await screen.findByText('screening.snapshot')).closest('tr');
    expect(row).toHaveTextContent('未知');
    expect(row).not.toHaveTextContent('正常');
  });

  it('shows empty and error states and can retry the endpoint', async () => {
    getOverview.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({
      asOf: '2026-08-29T09:30:00+08:00',
      providers: [],
      datasets: [],
      priorities: [],
      warnings: [],
    });

    render(<MemoryRouter><DataCenterPage /></MemoryRouter>);

    expect(await screen.findByText('数据概览加载失败')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '重试' }));
    expect(await screen.findByText('暂无能力数据')).toBeInTheDocument();
    await waitFor(() => expect(getOverview).toHaveBeenCalledTimes(2));
  });

  it('ignores an older request that finishes after a language-triggered reload', async () => {
    const first = deferred<typeof overview>();
    const second = deferred<typeof overview>();
    getOverview.mockReset().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);

    render(
      <UiLanguageProvider>
        <LanguageSwitch />
        <MemoryRouter><DataCenterPage /></MemoryRouter>
      </UiLanguageProvider>,
    );

    await waitFor(() => expect(getOverview).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: 'switch language' }));
    await waitFor(() => expect(getOverview).toHaveBeenCalledTimes(2));

    second.resolve(overview);
    expect(await screen.findByText('AkShare')).toBeInTheDocument();
    first.reject(new Error('stale failure'));

    await waitFor(() => expect(screen.queryByText('Failed to load data overview')).not.toBeInTheDocument());
    expect(screen.getByText('AkShare')).toBeInTheDocument();
  });

  it('renders one sr-only h1, no page header, and 重新整理 in the top bar slot', async () => {
    renderWithSlot();

    await screen.findByText('AkShare');
    const headings = document.querySelectorAll('h1');
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveClass('sr-only');
    expect(headings[0]).toHaveTextContent('数据中心');
    expect(screen.queryByText('Data Center')).not.toBeInTheDocument();
    expect(screen.queryByText('只读查看数据源能力、数据集质量和运行时路由优先级，不展示原始配置值。')).not.toBeInTheDocument();

    const slot = screen.getByTestId('shell-top-bar-slot');
    const refresh = within(slot).getByRole('button', { name: '刷新' });
    await waitFor(() => expect(refresh).not.toBeDisabled());
    // The old in-page refresh button is gone: the only refresh control is the slot one.
    expect(screen.getAllByRole('button', { name: /刷新/ })).toEqual([refresh]);
    fireEvent.click(refresh);
    await waitFor(() => expect(getOverview).toHaveBeenCalledTimes(2));
  });

  it('clears the top bar slot when the page unmounts', async () => {
    const Harness = () => {
      const [shown, setShown] = useState(true);
      return (
        <MemoryRouter>
          <ShellSlotProvider>
            <ShellSlotOutlet />
            <button type="button" onClick={() => setShown(false)}>leave</button>
            {shown ? <DataCenterPage /> : null}
          </ShellSlotProvider>
        </MemoryRouter>
      );
    };
    render(<Harness />);

    expect(await screen.findByTestId('shell-top-bar-slot')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'leave' }));
    expect(screen.queryByTestId('shell-top-bar-slot')).not.toBeInTheDocument();
  });

  it('lists providers and priorities as panel rows and the overview as a figure strip', async () => {
    renderWithSlot();

    const provider = (await screen.findByText('AkShare')).closest('li');
    expect(provider).toHaveTextContent('部分可用');
    expect(document.querySelectorAll('[data-figure-strip]')).toHaveLength(1);
    expect(screen.getByText('tencent → akshare').closest('li')).toHaveTextContent('cn.quote');
    const table = document.querySelector('table');
    expect(table?.className ?? '').not.toMatch(/min-w-\[/);
    expect(document.querySelector('.overflow-x-auto')).toBeNull();
    expect(screen.queryByText('--')).not.toBeInTheDocument();
  });

  it('shows every dataset field as a two-line list item below 768px', async () => {
    stubViewport(390);
    renderWithSlot();

    const item = (await screen.findByText('quote.snapshot')).closest('li');
    expect(document.querySelector('table')).toBeNull();
    expect(item).toHaveTextContent('正常');
    expect(item).toHaveTextContent('akshare');
    expect(item?.querySelector('[data-figure]')).not.toBeNull();
    expect(within(screen.getByText('screening.snapshot').closest('li') as HTMLElement).getByText('screening_health_unknown')).toBeInTheDocument();
  });

  it('uses desk empty states for missing datasets and priorities', async () => {
    getOverview.mockResolvedValue({ ...overview, datasets: [], priorities: [] });
    renderWithSlot();

    expect((await screen.findByText('暂无数据集质量记录')).closest('[data-variant]')).toHaveAttribute('data-variant', 'desk');
    expect(screen.getByText('暂无优先级配置').closest('[data-variant]')).toHaveAttribute('data-variant', 'desk');
    expect(document.querySelector('[data-variant="default"]')).toBeNull();
  });

  it('uses a desk empty state when there is no capability data', async () => {
    getOverview.mockResolvedValue({ ...overview, providers: [], datasets: [], priorities: [], warnings: [] });
    renderWithSlot();

    expect((await screen.findByText('暂无能力数据')).closest('[data-variant]')).toHaveAttribute('data-variant', 'desk');
  });

  it('labels provider status and warning codes instead of showing raw values in zh-TW', async () => {
    window.localStorage.setItem('dsa.uiLanguage', 'zh-TW');
    getOverview.mockResolvedValue({
      ...overview,
      providers: [{ ...overview.providers[0], status: 'unconfigured', warnings: ['runtime_probe_not_performed'] }],
    });
    render(
      <UiLanguageProvider>
        <MemoryRouter><DataCenterPage /></MemoryRouter>
      </UiLanguageProvider>,
    );

    const provider = (await screen.findByText('AkShare')).closest('li') as HTMLElement;
    expect(provider).toHaveTextContent('未設定');
    expect(provider).toHaveTextContent('尚未探測執行狀態');
    expect(provider).not.toHaveTextContent('unconfigured');
    expect(provider).not.toHaveTextContent('runtime_probe_not_performed');
    window.localStorage.removeItem('dsa.uiLanguage');
  });

  it.each([
    ['zh', '包含未知、部分可用、已过期或不可用'],
    ['zh-TW', '包含未知、部分可用、已過期或不可用'],
    ['en', 'Includes Unknown, Partial, Stale, or Unavailable'],
  ])('labels the statuses in the attention hint instead of raw codes (%s)', async (language, hint) => {
    window.localStorage.setItem('dsa.uiLanguage', language);
    render(
      <UiLanguageProvider>
        <MemoryRouter><DataCenterPage /></MemoryRouter>
      </UiLanguageProvider>,
    );

    expect(await screen.findByText(hint)).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/unknown、partial|unknown, partial/);
    window.localStorage.removeItem('dsa.uiLanguage');
  });

  it('labels scoped and source-status warning codes, keeping unknown codes as is', () => {
    expect(dataCenterWarningLabel('en', 'hk:source_status:longbridge:unconfigured')).toBe('hk: longbridge status: Not configured');
    expect(dataCenterWarningLabel('zh-TW', 'cn:runtime_probe_not_performed')).toBe('cn: 尚未探測執行狀態');
    expect(dataCenterWarningLabel('en', 'screening_health_unknown')).toBe('screening_health_unknown');
  });
});
