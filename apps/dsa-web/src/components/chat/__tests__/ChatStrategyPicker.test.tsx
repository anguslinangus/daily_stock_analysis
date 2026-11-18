import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SkillInfo } from '../../../api/agent';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import { ChatStrategyPicker } from '../ChatStrategyPicker';

const SKILLS: SkillInfo[] = [
  { id: 'chan_theory', name: '缠论', description: '缠中说禅的走势结构' },
  { id: 'wave_theory', name: '波浪理论', description: '艾略特波浪' },
  { id: 'bull_trend', name: '趋势分析', description: '多头趋势' },
  { id: 'ma_golden_cross', name: '均线金叉', description: '' },
];

const Harness = ({ initial = [], onChange }: { initial?: string[]; onChange?: (ids: string[]) => void }) => {
  const [ids, setIds] = useState<string[]>(initial);
  return (
    <ChatStrategyPicker
      skills={SKILLS}
      selectedIds={ids}
      max={3}
      onChange={(next) => {
        onChange?.(next);
        setIds(next);
      }}
    />
  );
};

const NAMES: Record<string, string> = { chan_theory: '缠论', wave_theory: '波浪理论', bull_trend: '趋势分析' };

describe('ChatStrategyPicker', () => {
  it.each([
    { selected: [], status: '未选策略时使用通用分析', clear: false, disabled: false },
    { selected: ['chan_theory'], status: '已选 1/3', clear: true, disabled: false },
    { selected: ['chan_theory', 'wave_theory'], status: '已选 2/3', clear: true, disabled: false },
    { selected: ['chan_theory', 'wave_theory', 'bull_trend'], status: '已选 3/3', clear: true, disabled: true },
  ])('shows "$status" for $selected.length selected strategies', ({ selected, status, clear, disabled }) => {
    render(<Harness initial={selected} />);
    const fieldset = screen.getByRole('group', { name: '策略' });
    expect(within(fieldset).getByTestId('chat-strategy-status')).toHaveTextContent(status);
    expect(within(fieldset).queryByRole('button', { name: '清除' }) !== null).toBe(clear);
    const unchecked = within(fieldset).getAllByRole('checkbox').filter((box) => !(box as HTMLInputElement).checked);
    unchecked.forEach((box) => expect((box as HTMLInputElement).disabled).toBe(disabled));
    selected.forEach((id) => expect(within(fieldset).getByRole('checkbox', { name: NAMES[id] })).toBeChecked());
  });

  it('reports selection order and points disabled options at the visible limit hint', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    fireEvent.click(screen.getByRole('checkbox', { name: '缠论' }));
    fireEvent.click(screen.getByRole('checkbox', { name: '波浪理论' }));
    fireEvent.click(screen.getByRole('checkbox', { name: '趋势分析' }));
    expect(onChange).toHaveBeenLastCalledWith(['chan_theory', 'wave_theory', 'bull_trend']);

    const rest = screen.getByRole('checkbox', { name: '均线金叉' });
    expect(rest).toBeDisabled();
    const hintId = rest.getAttribute('aria-describedby');
    expect(hintId).toBeTruthy();
    expect(document.getElementById(hintId as string)).toHaveTextContent('最多选 3 个');
    expect(screen.getAllByTestId('chat-strategy-check')).toHaveLength(3);
    expect(screen.getByRole('checkbox', { name: '缠论' })).toHaveClass('chat-strategy-checkbox');
  });

  it('clears the selection back to general analysis', () => {
    const onChange = vi.fn();
    render(<Harness initial={['chan_theory', 'wave_theory']} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: '清除' }));
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(screen.getByTestId('chat-strategy-status')).toHaveTextContent('未选策略时使用通用分析');
    expect(screen.queryAllByRole('checkbox', { checked: true })).toHaveLength(0);
  });

  it('shows the strategy description on keyboard focus but not after a pointer press', () => {
    render(<Harness />);
    const wave = screen.getByRole('checkbox', { name: '波浪理论' });
    const matches = vi.spyOn(wave, 'matches');

    matches.mockReturnValue(true);
    fireEvent.focus(wave);
    expect(screen.getByRole('tooltip')).toHaveTextContent('艾略特波浪');
    expect(wave.getAttribute('aria-describedby')).toBe(screen.getByRole('tooltip').id);
    fireEvent.blur(wave);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    matches.mockReturnValue(false);
    fireEvent.focus(wave);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('shows the description on hover only for hover-capable pointers', () => {
    const original = window.matchMedia;
    const stub = (canHover: boolean) => Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: canHover && query.includes('hover: hover'), media: query, onchange: null,
        addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
      })),
    });
    try {
      stub(false);
      const { unmount } = render(<Harness />);
      fireEvent.mouseEnter(screen.getByText('缠论').closest('label') as HTMLElement);
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      unmount();

      stub(true);
      render(<Harness />);
      fireEvent.mouseEnter(screen.getByText('缠论').closest('label') as HTMLElement);
      expect(screen.getByRole('tooltip')).toHaveTextContent('缠中说禅的走势结构');
    } finally {
      Object.defineProperty(window, 'matchMedia', { writable: true, configurable: true, value: original });
    }
  });

  it('gives 清除 a touch-size target and caps the open phone panel height', () => {
    render(<Harness initial={['chan_theory']} />);
    expect(screen.getByRole('button', { name: '清除' })).toHaveClass('min-h-11', 'md:min-h-0');
    expect(screen.getByTestId('chat-skill-picker-panel')).toHaveClass('max-h-[30dvh]', 'overflow-y-auto');
    expect(screen.getByText('策略', { selector: 'legend' })).toHaveClass('sr-only', 'md:not-sr-only');
  });

  describe('labels built-in skills by id', () => {
    const BACKEND_SKILLS: SkillInfo[] = [
      { id: 'bull_trend', name: '默认多头趋势', description: '默认个股分析优先策略' },
      { id: 'my_strategy', name: '我的策略', description: '自订说明' },
    ];
    const renderIn = (language: 'zh' | 'zh-TW' | 'en') => {
      window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, language);
      return render(
        <UiLanguageProvider>
          <ChatStrategyPicker skills={BACKEND_SKILLS} selectedIds={[]} max={3} onChange={() => undefined} />
        </UiLanguageProvider>,
      );
    };
    afterEach(() => window.localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY));

    it('Built-in skill in Traditional Chinese', () => {
      renderIn('zh-TW');
      expect(screen.getByRole('checkbox', { name: '預設多頭趨勢' })).toBeInTheDocument();
      expect(screen.queryByText('默认多头趋势')).not.toBeInTheDocument();
    });

    it('Built-in skill in English', () => {
      renderIn('en');
      expect(screen.getByRole('checkbox', { name: 'Bull Trend' })).toBeInTheDocument();
    });

    it.each(['zh', 'zh-TW', 'en'] as const)('Custom skill falls back (%s)', (language) => {
      renderIn(language);
      expect(screen.getByRole('checkbox', { name: '我的策略' })).toBeInTheDocument();
    });
  });

  it('collapses behind a disclosure button that names the selection', () => {
    render(<Harness initial={['wave_theory']} />);
    const toggle = screen.getByRole('button', { name: /策略.*波浪理论/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveClass('min-h-11', 'md:hidden');
    const panel = document.getElementById(toggle.getAttribute('aria-controls') as string) as HTMLElement;
    expect(panel).toHaveClass('hidden', 'md:block');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(panel).toHaveClass('block');
    expect(panel).not.toHaveClass('hidden');
  });

  it('joins the selected strategy names with the interface-language separator', () => {
    const { unmount } = render(<Harness initial={['chan_theory', 'bull_trend']} />);
    expect(screen.getByText('缠论、趋势分析')).toBeInTheDocument();
    unmount();
    window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'en');
    try {
      render(<UiLanguageProvider><Harness initial={['chan_theory', 'bull_trend']} /></UiLanguageProvider>);
      expect(screen.getByText('Chan Theory, Bull Trend')).toBeInTheDocument();
    } finally {
      window.localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
    }
  });
});
