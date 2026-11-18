import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import { UiLanguageToggle } from '../UiLanguageToggle';

describe('UiLanguageToggle', () => {
  afterEach(() => {
    localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
  });

  it('offers 简体 / 繁體 / EN and persists 繁體 as zh-TW', () => {
    localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh');

    render(
      <UiLanguageProvider>
        <UiLanguageToggle />
      </UiLanguageProvider>,
    );

    const trigger = screen.getByRole('button', { name: '切换界面语言' });
    expect(trigger).not.toHaveAttribute('title');
    fireEvent.click(trigger);

    expect(screen.getByRole('menuitemradio', { name: '简体' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('menuitemradio', { name: '繁體' })).toBeInTheDocument();
    expect(screen.getByRole('menuitemradio', { name: 'EN' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('menuitemradio', { name: '繁體' }));

    expect(localStorage.getItem(UI_LANGUAGE_STORAGE_KEY)).toBe('zh-TW');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '切換介面語言' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('zh-TW');
  });

  it('marks the selected language with a check and a neutral fill', () => {
    localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'en');

    render(
      <UiLanguageProvider>
        <UiLanguageToggle variant="nav" />
      </UiLanguageProvider>,
    );

    const trigger = screen.getByRole('button', { name: 'Switch UI language' });
    expect(trigger).toHaveClass('rounded-[var(--radius)]');
    fireEvent.click(trigger);
    const selected = screen.getByRole('menuitemradio', { name: 'EN' });
    expect(selected).toHaveClass('bg-foreground/10', 'text-foreground', 'rounded-[var(--radius)]');
    expect(selected.className).not.toMatch(/bg-primary|rounded-xl/);
    expect(selected.querySelector('svg.lucide-check')).toHaveClass('text-foreground');
  });
});
