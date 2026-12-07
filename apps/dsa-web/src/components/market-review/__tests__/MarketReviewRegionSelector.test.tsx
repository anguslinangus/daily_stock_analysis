import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import { MarketReviewRegionSelector } from '../MarketReviewRegionSelector';
import { serializeMarketReviewRegions } from '../../../utils/marketReviewRegion';

describe('MarketReviewRegionSelector', () => {
  beforeEach(() => {
    window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh');
  });

  it('serializes canonical UI selections at the HTTP boundary', () => {
    expect(serializeMarketReviewRegions(['kr', 'jp'])).toBe('jp,kr');
    expect(serializeMarketReviewRegions(['tw', 'hk'])).toBe('hk,tw');
    expect(serializeMarketReviewRegions(['hk', 'us', 'jp', 'kr'])).toBe('hk,us,jp,kr');
    expect(serializeMarketReviewRegions(['hk', 'us', 'jp', 'kr', 'tw'])).toBe('both');
  });

  it('keeps the runtime-resolved server default opaque and emits a canonical override', () => {
    const onChange = vi.fn();
    render(
      <UiLanguageProvider>
        <MarketReviewRegionSelector onChange={onChange} />
      </UiLanguageProvider>,
    );

    expect(screen.getByRole('button', { name: '选择大盘复盘市场' })).toHaveTextContent(
      '服务器默认',
    );
    expect(screen.getByRole('button', { name: '选择大盘复盘市场' })).not.toHaveTextContent('A 股');
    fireEvent.click(screen.getByRole('button', { name: '选择大盘复盘市场' }));
    expect(screen.getByText('由服务器在提交时决定')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: /A 股/ })).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /港股/ })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: /美股/ })).not.toBeChecked();

    fireEvent.click(screen.getByRole('checkbox', { name: /台股/ }));
    expect(onChange).toHaveBeenLastCalledWith(['tw']);
  });

  it('supports all markets and restoring the server default', () => {
    const onChange = vi.fn();
    render(
      <UiLanguageProvider>
        <MarketReviewRegionSelector
          value={['us']}
          onChange={onChange}
        />
      </UiLanguageProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: '选择大盘复盘市场' }));
    fireEvent.click(screen.getByRole('button', { name: '全部市场' }));
    expect(onChange).toHaveBeenLastCalledWith(['hk', 'us', 'jp', 'kr', 'tw']);

    fireEvent.click(screen.getByRole('button', { name: /服务器默认/ }));
    expect(onChange).toHaveBeenLastCalledWith(undefined);
  });

  it('marks selected regions with a check and aria-checked, without accent fills', () => {
    render(
      <UiLanguageProvider>
        <MarketReviewRegionSelector value={['us', 'tw']} onChange={vi.fn()} />
      </UiLanguageProvider>,
    );

    const trigger = screen.getByRole('button', { name: '选择大盘复盘市场' });
    fireEvent.click(trigger);
    const menu = screen.getByRole('dialog', { name: '选择大盘复盘市场' });
    const us = screen.getByRole('checkbox', { name: /美股/ });
    const hk = screen.getByRole('checkbox', { name: /港股/ });
    expect(us).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('checkbox', { name: /台股/ })).toHaveAttribute('aria-checked', 'true');
    expect(hk).toHaveAttribute('aria-checked', 'false');
    expect(us.querySelector('svg')).toHaveClass('text-foreground', 'opacity-100');
    expect(hk.querySelector('svg')).toHaveClass('opacity-0');
    expect(menu).toHaveClass('bg-card', 'border-border', 'rounded-[var(--radius)]');

    for (const element of [trigger, menu, ...Array.from(menu.querySelectorAll('*'))]) {
      const className = element.getAttribute('class') ?? '';
      expect(className).not.toMatch(/\bbg-primary/);
      expect(className).not.toMatch(/\btext-primary\b/);
    }
  });

  it('keeps at least one market selected in override mode', () => {
    const onChange = vi.fn();
    render(
      <UiLanguageProvider>
        <MarketReviewRegionSelector value={['us']} onChange={onChange} />
      </UiLanguageProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: '选择大盘复盘市场' }));
    fireEvent.click(screen.getByRole('checkbox', { name: /美股/ }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('closes an open menu and blocks every option when disabled', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <UiLanguageProvider>
        <MarketReviewRegionSelector value={['us']} onChange={onChange} />
      </UiLanguageProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: '选择大盘复盘市场' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    const hkCheckbox = screen.getByRole('checkbox', { name: /港股/ });

    rerender(
      <UiLanguageProvider>
        <MarketReviewRegionSelector value={['us']} disabled onChange={onChange} />
      </UiLanguageProvider>,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '选择大盘复盘市场' })).toBeDisabled();
    fireEvent.click(hkCheckbox);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('closes only its own menu on Escape and returns focus to its trigger', () => {
    const outerKeyDown = vi.fn();
    render(
      <UiLanguageProvider>
        <div onKeyDown={outerKeyDown}>
          <MarketReviewRegionSelector value={['us']} onChange={vi.fn()} />
        </div>
      </UiLanguageProvider>,
    );
    const trigger = screen.getByRole('button', { name: '选择大盘复盘市场' });
    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole('dialog', { name: '选择大盘复盘市场' }), { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: '选择大盘复盘市场' })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(outerKeyDown).not.toHaveBeenCalled();
  });
});
