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

  it('marks the selected language with a check and --foreground text, without a fill', () => {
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
    expect(selected).toHaveClass('text-foreground', 'rounded-[var(--radius)]', 'hover:bg-hover', 'focus:bg-hover');
    expect(selected.className).not.toMatch(/bg-foreground\/10/);
    expect(selected.className).not.toMatch(/bg-primary|rounded-xl/);
    expect(selected.querySelector('svg.lucide-check')).toHaveClass('text-foreground');
  });

  it('closes on Escape and returns focus to the trigger', () => {
    localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh');
    render(
      <UiLanguageProvider>
        <UiLanguageToggle />
      </UiLanguageProvider>,
    );

    const trigger = screen.getByRole('button', { name: '切换界面语言' });
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    const checked = screen.getByRole('menuitemradio', { name: '简体' });
    expect(document.activeElement).toBe(checked);
    fireEvent.keyDown(checked, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByRole('menuitemradio', { name: '繁體' }));

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
    expect(localStorage.getItem(UI_LANGUAGE_STORAGE_KEY)).toBe('zh');
  });

  it('chooses with Space and closes on Tab', () => {
    localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, 'zh');
    render(
      <UiLanguageProvider>
        <UiLanguageToggle />
      </UiLanguageProvider>,
    );

    const trigger = screen.getByRole('button', { name: '切换界面语言' });
    fireEvent.keyDown(trigger, { key: ' ' });
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Tab' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    fireEvent.keyDown(trigger, { key: 'Enter' });
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'End' });
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: ' ' });
    expect(localStorage.getItem(UI_LANGUAGE_STORAGE_KEY)).toBe('en');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});
