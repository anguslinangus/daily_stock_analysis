/**
 * Settings save contract with the real `useSystemConfig` hook: only the HTTP layer is mocked, so these
 * tests pin the exact `systemConfigApi.update` payload, the reset path, and the separation between the
 * settings save and the AI channel editor's own save.
 */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SettingsPage from '../SettingsPage';

const api = vi.hoisted(() => ({
  getConfig: vi.fn(),
  validate: vi.fn(),
  update: vi.fn(),
  getSetupStatus: vi.fn(),
  getSchedulerStatus: vi.fn(),
  exportEnv: vi.fn(),
  importEnv: vi.fn(),
  runSchedulerNow: vi.fn(),
}));

vi.mock('../../api/systemConfig', async () => {
  const actual = await vi.importActual<typeof import('../../api/systemConfig')>('../../api/systemConfig');
  return { ...actual, systemConfigApi: api };
});

vi.mock('../../api/screening', () => ({
  screeningApi: { enable: vi.fn() },
  notifyScreeningConfigChanged: vi.fn(),
  notifySystemConfigChanged: vi.fn(),
}));

vi.mock('../../api/analysis', () => ({ analysisApi: { analyzeAsync: vi.fn() } }));

vi.mock('../../hooks', async () => {
  const actual = await vi.importActual<typeof import('../../hooks')>('../../hooks');
  return {
    ...actual,
    useAuth: () => ({ authEnabled: true, passwordChangeable: false, refreshStatus: vi.fn() }),
  };
});

vi.mock('../../components/settings', async () => {
  const actual = await vi.importActual<typeof import('../../components/settings')>('../../components/settings');
  return {
    ...actual,
    AuthSettingsCard: () => null,
    ChangePasswordCard: () => null,
    IntelligentImport: () => null,
    GenerationBackendStatusPanel: () => null,
    AgentBackendStatusPanel: () => null,
    NotificationTestPanel: () => null,
    LLMChannelEditor: ({ onDirtyChange }: { onDirtyChange?: (dirty: boolean) => void }) => (
      <button type="button" onClick={() => onDirtyChange?.(true)}>
        edit llm channel
      </button>
    ),
  };
});

function textItem(key: string, category: string, value: string, displayOrder: number) {
  return {
    key,
    value,
    rawValueExists: true,
    isMasked: false,
    schema: {
      key,
      category,
      dataType: 'string',
      uiControl: 'text',
      isSensitive: false,
      isRequired: false,
      isEditable: true,
      options: [],
      validation: {},
      displayOrder,
    },
  };
}

const CONFIG = {
  configVersion: 'v7',
  maskToken: '******',
  llmModelProviders: [],
  items: [
    textItem('FINNHUB_KEY_LABEL', 'data_source', 'alpha', 1),
    textItem('FUTU_HK_REALTIME_SOURCE_PRIORITY', 'data_source', 'futu,yfinance', 2),
    textItem('LITELLM_CONFIG', 'ai_model', '', 1),
  ],
};

function renderPage() {
  const router = createMemoryRouter([{ path: '/settings', element: <SettingsPage /> }], {
    initialEntries: ['/settings'],
  });
  return render(<RouterProvider router={router} />);
}

async function openCategory(title: RegExp) {
  fireEvent.click(await screen.findByRole('button', { name: title }));
}

async function editField(key: string, value: string) {
  const input = await waitFor(() => {
    const node = document.getElementById(`setting-${key}`);
    if (!node) throw new Error(`missing field ${key}`);
    return node as HTMLInputElement;
  });
  fireEvent.change(input, { target: { value } });
}

describe('SettingsPage save contract (real useSystemConfig)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    HTMLElement.prototype.scrollIntoView = vi.fn();
    api.getConfig.mockResolvedValue(structuredClone(CONFIG));
    api.validate.mockResolvedValue({ valid: true, issues: [] });
    api.update.mockResolvedValue({
      success: true,
      configVersion: 'v8',
      appliedCount: 1,
      skippedMaskedCount: 0,
      reloadTriggered: true,
      updatedKeys: ['FUTU_HK_REALTIME_SOURCE_PRIORITY'],
      warnings: [],
    });
    api.getSetupStatus.mockResolvedValue({
      isComplete: true,
      readyForSmoke: false,
      requiredMissingKeys: [],
      nextStepKey: null,
      checks: [],
    });
    api.getSchedulerStatus.mockResolvedValue({
      enabled: false,
      running: false,
      scheduleTimes: [],
      nextRunAt: null,
      lastRunAt: null,
      lastSuccessAt: null,
      lastError: null,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const expectedPayload = {
    configVersion: 'v7',
    maskToken: '******',
    reloadNow: true,
    items: [{ key: 'FUTU_HK_REALTIME_SOURCE_PRIORITY', value: 'yfinance,futu' }],
  };

  it('shows 已保存 in the bar after a successful save, then removes the bar after 3 seconds', async () => {
    // shouldAdvanceTime keeps the mocked API promises and waitFor polling moving on the real clock while
    // still letting the test jump the 3s 已保存 window explicitly.
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderPage();
    await openCategory(/^数据源/);
    await editField('FUTU_HK_REALTIME_SOURCE_PRIORITY', 'yfinance,futu');
    fireEvent.click(screen.getByRole('button', { name: /保存配置/ }));

    await waitFor(() => {
      expect(screen.getByRole('region', { name: '保存变更' })).toHaveAttribute('data-state', 'saved');
    });
    const bar = screen.getByRole('region', { name: '保存变更' });
    expect(bar).toHaveTextContent('已保存');
    expect(within(bar).queryByRole('button')).not.toBeInTheDocument();
    expect(document.querySelector('[data-sticky-action-live]')).toHaveTextContent('已保存');
    expect(api.update).toHaveBeenCalledTimes(1);
    expect(api.update.mock.calls[0]).toStrictEqual([expectedPayload]);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500);
    });
    expect(screen.getByRole('region', { name: '保存变更' })).toHaveAttribute('data-state', 'saved');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600);
    });
    expect(screen.queryByRole('region', { name: '保存变更' })).not.toBeInTheDocument();
    expect(document.querySelector('[data-sticky-action-live]')).toBeEmptyDOMElement();
  });

  it('puts a failed update into the error state and 重试保存 re-sends the identical payload', async () => {
    api.update.mockRejectedValueOnce(new Error('network down'));
    renderPage();
    await openCategory(/^数据源/);
    await editField('FUTU_HK_REALTIME_SOURCE_PRIORITY', 'yfinance,futu');
    fireEvent.click(screen.getByRole('button', { name: /保存配置/ }));

    await waitFor(() => {
      expect(screen.getByRole('region', { name: '保存变更' })).toHaveAttribute('data-state', 'error');
    });
    expect(api.update).toHaveBeenCalledTimes(1);
    const bar = screen.getByRole('region', { name: '保存变更' });
    const retryButton = within(bar).getByRole('button', { name: '重试保存' });

    fireEvent.click(retryButton);
    await waitFor(() => expect(api.update).toHaveBeenCalledTimes(2));
    expect(api.update.mock.calls[1]).toStrictEqual(api.update.mock.calls[0]);
    expect(api.update.mock.calls[1]).toStrictEqual([expectedPayload]);
    await waitFor(() => {
      expect(screen.getByRole('region', { name: '保存变更' })).toHaveAttribute('data-state', 'saved');
    });
  });

  it('sends exactly the edited item with the loaded version and mask token', async () => {
    renderPage();
    await openCategory(/^数据源/);
    await editField('FUTU_HK_REALTIME_SOURCE_PRIORITY', 'yfinance,futu');

    fireEvent.click(screen.getByRole('button', { name: /保存配置/ }));

    await waitFor(() => expect(api.update).toHaveBeenCalledTimes(1));
    expect(api.validate).toHaveBeenCalledWith({
      items: [{ key: 'FUTU_HK_REALTIME_SOURCE_PRIORITY', value: 'yfinance,futu' }],
    });
    expect(api.update.mock.calls[0]).toStrictEqual([
      {
        configVersion: 'v7',
        maskToken: '******',
        reloadNow: true,
        items: [{ key: 'FUTU_HK_REALTIME_SOURCE_PRIORITY', value: 'yfinance,futu' }],
      },
    ]);
  });

  it('sends every edited item in the same single request', async () => {
    renderPage();
    await openCategory(/^数据源/);
    await editField('FINNHUB_KEY_LABEL', 'beta');
    await editField('FUTU_HK_REALTIME_SOURCE_PRIORITY', 'yfinance');

    fireEvent.click(screen.getByRole('button', { name: /保存配置/ }));

    await waitFor(() => expect(api.update).toHaveBeenCalledTimes(1));
    expect(api.update.mock.calls[0]).toStrictEqual([
      {
        configVersion: 'v7',
        maskToken: '******',
        reloadNow: true,
        items: [
          { key: 'FINNHUB_KEY_LABEL', value: 'beta' },
          { key: 'FUTU_HK_REALTIME_SOURCE_PRIORITY', value: 'yfinance' },
        ],
      },
    ]);
  });

  it('reset restores the loaded values without calling any save API', async () => {
    renderPage();
    await openCategory(/^数据源/);
    await editField('FUTU_HK_REALTIME_SOURCE_PRIORITY', 'yfinance');

    fireEvent.click(screen.getByRole('button', { name: '重置' }));

    await waitFor(() => {
      expect((document.getElementById('setting-FUTU_HK_REALTIME_SOURCE_PRIORITY') as HTMLInputElement).value).toBe('futu,yfinance');
    });
    expect(api.validate).not.toHaveBeenCalled();
    expect(api.update).not.toHaveBeenCalled();
    expect(screen.queryByRole('region', { name: '保存变更' })).not.toBeInTheDocument();
  });

  it('never calls the settings save API when only the AI channel editor is dirty', async () => {
    renderPage();
    await openCategory(/^AI 模型/);
    fireEvent.click(await screen.findByRole('button', { name: 'edit llm channel' }));

    const bar = await screen.findByRole('region', { name: '保存变更' });
    const saveButton = screen.getByRole('button', { name: /保存配置/ });
    expect(bar).toHaveAttribute('data-state', 'dirty');
    expect(saveButton).toBeDisabled();
    const statusId = saveButton.getAttribute('aria-describedby');
    expect(statusId).toBeTruthy();
    expect(document.getElementById(statusId as string)).toHaveTextContent('AI 通道有未保存的变更，请在 AI 通道区块保存');

    fireEvent.click(saveButton);
    expect(api.validate).not.toHaveBeenCalled();
    expect(api.update).not.toHaveBeenCalled();
  });
});
