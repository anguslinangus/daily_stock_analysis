import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import { HomeAnalysisBar, type HomeAnalysisBarProps } from '../HomeAnalysisBar';

vi.mock('../../../hooks/useStockIndex', () => ({
  useStockIndex: () => ({ index: [], loading: false, fallback: true, loaded: false }),
}));

const baseProps = (overrides: Partial<HomeAnalysisBarProps> = {}): HomeAnalysisBarProps => ({
  query: '',
  onQueryChange: vi.fn(),
  onSubmit: vi.fn(),
  isAnalyzing: false,
  strategyOptions: [
    { id: '', name: '預設策略', description: '系統預設' },
    { id: 'trend', name: '趨勢', description: '順勢' },
  ],
  selectedStrategyId: '',
  onStrategyChange: vi.fn(),
  onMarketReviewRegionChange: vi.fn(),
  notify: false,
  onNotifyChange: vi.fn(),
  isSubmittingMarketReview: false,
  onTriggerMarketReview: vi.fn(),
  showHistoryButton: false,
  onOpenHistory: vi.fn(),
  ...overrides,
});

const renderBar = (props: HomeAnalysisBarProps): ReturnType<typeof render> => {
  window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh-TW');
  return render(<UiLanguageProvider><HomeAnalysisBar {...props} /></UiLanguageProvider>);
};

afterEach(() => window.localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY));

describe('HomeAnalysisBar', () => {
  it('disables 分析 while the input is empty or an analysis is submitting', () => {
    const { rerender } = renderBar(baseProps());
    const analyze = screen.getByRole('button', { name: '分析' });
    expect(analyze).toBeDisabled();
    // The reason is visible text tied to the button, and the not-allowed cursor is not blocked.
    expect(analyze).toHaveAccessibleDescription('需先輸入股票代碼');
    expect(analyze.className).not.toMatch(/pointer-events-none/);
    rerender(<UiLanguageProvider><HomeAnalysisBar {...baseProps({ query: 'PLTR', isAnalyzing: true })} /></UiLanguageProvider>);
    const pending = screen.getByRole('button', { name: /送出中/ });
    expect(pending).toBeDisabled();
    expect(pending).toHaveAttribute('aria-busy', 'true');
    expect(pending).not.toHaveAccessibleDescription();
  });

  it('registers focusSearch, which moves focus to the 股票代碼 input, and clears it on unmount', () => {
    const onRegisterFocus = vi.fn();
    const { unmount } = renderBar(baseProps({ onRegisterFocus }));
    const focusSearch = onRegisterFocus.mock.calls[0][0] as () => void;
    expect(typeof focusSearch).toBe('function');
    focusSearch();
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: '股票代碼' }));
    unmount();
    expect(onRegisterFocus).toHaveBeenLastCalledWith(null);
  });

  it('submits on click and on Enter with an inverse neutral primary button', () => {
    const props = baseProps({ query: 'PLTR' });
    renderBar(props);
    const analyze = screen.getByRole('button', { name: '分析' });
    expect(analyze).toHaveAttribute('data-variant', 'primary');
    expect(analyze.className).toContain('bg-foreground');
    fireEvent.click(analyze);
    expect(props.onSubmit).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(screen.getByRole('textbox', { name: '股票代碼' }), { key: 'Enter' });
    expect(props.onSubmit).toHaveBeenCalledTimes(2);
    expect(props.onSubmit).toHaveBeenLastCalledWith('PLTR', undefined, undefined);
  });

  it('sizes the controls for touch and 16px input text below 768px', () => {
    renderBar(baseProps({ query: 'PLTR' }));
    const input = screen.getByRole('textbox', { name: '股票代碼' });
    expect(input).toHaveClass('h-11', 'md:h-[34px]', 'text-base', 'font-mono', 'rounded-full');
    expect(screen.getByRole('button', { name: '分析' })).toHaveClass('h-11', 'md:h-[34px]');
  });

  it('opens the options popover in a portal, selects a strategy and closes on Escape', async () => {
    const props = baseProps({ query: 'PLTR' });
    const { container } = renderBar(props);
    const trigger = screen.getByRole('button', { name: '分析選項' });
    fireEvent.click(trigger);
    const dialog = await screen.findByRole('dialog', { name: '分析選項' });
    expect(container.contains(dialog)).toBe(false);
    expect(within(dialog).getByText('個股分析')).toBeInTheDocument();
    expect(within(dialog).getByRole('checkbox', { name: '推播通知' })).toHaveClass('accent-foreground');
    await waitFor(() => expect(within(dialog).getByRole('radio', { name: /預設策略/ })).toHaveFocus());

    fireEvent.keyDown(within(dialog).getByRole('radio', { name: /預設策略/ }), { key: 'ArrowDown' });
    expect(within(dialog).getByRole('radio', { name: /趨勢/ })).toHaveFocus();
    fireEvent.click(within(dialog).getByRole('radio', { name: /趨勢/ }));
    expect(props.onStrategyChange).toHaveBeenCalledWith('trend');

    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: '分析選項' })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('shows the history button only when asked, with a clock icon instead of a menu icon', () => {
    const props = baseProps({ showHistoryButton: true });
    const { container } = renderBar(props);
    const history = screen.getByRole('button', { name: '歷史報告' });
    expect(history).toHaveClass('min-[1180px]:hidden');
    fireEvent.click(history);
    expect(props.onOpenHistory).toHaveBeenCalled();
    expect(container.querySelector('path[d="M4 6h16M4 12h16M4 18h16"]')).toBeNull();
  });

  it('keeps 大盤復盤 in the bar from 1024px and in the popover below', async () => {
    const props = baseProps();
    renderBar(props);
    const inBar = screen.getByRole('button', { name: '大盤復盤' });
    expect(inBar).toHaveClass('hidden', 'lg:inline-flex');
    fireEvent.click(screen.getByRole('button', { name: '分析選項' }));
    const dialog = await screen.findByRole('dialog', { name: '分析選項' });
    const inPopover = within(dialog).getByRole('button', { name: '大盤復盤' });
    expect(inPopover.parentElement).toHaveClass('lg:hidden');
    fireEvent.click(inPopover);
    expect(props.onTriggerMarketReview).toHaveBeenCalled();
  });

  it('closes the options popover when focus leaves it', async () => {
    window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh-TW');
    render(
      <UiLanguageProvider>
        <HomeAnalysisBar {...baseProps({ query: 'PLTR' })} />
        <button type="button">elsewhere</button>
      </UiLanguageProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: '分析選項' }));
    const dialog = await screen.findByRole('dialog', { name: '分析選項' });
    const radio = within(dialog).getAllByRole('radio')[0];
    fireEvent.blur(radio, { relatedTarget: screen.getByRole('button', { name: 'elsewhere' }) });
    expect(screen.queryByRole('dialog', { name: '分析選項' })).not.toBeInTheDocument();
  });
});
