import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import { ThemeProvider } from '../ThemeProvider';
import { ThemeToggle } from '../ThemeToggle';

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-color-scheme: dark)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

describe('ThemeToggle', () => {
  it('opens the theme menu and shows all theme modes', async () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: '切换主题' }));

    expect(await screen.findByRole('menu', { name: '盘面主题' })).toBeInTheDocument();
    expect(screen.getByRole('menuitemradio', { name: '日盘' })).toBeInTheDocument();
    expect(screen.getByRole('menuitemradio', { name: '夜盘' })).toBeInTheDocument();
    expect(screen.getByRole('menuitemradio', { name: '跟随系统' })).toBeInTheDocument();
  });

  it('marks the selected theme with a check and --foreground text, and highlights with --hover, never the selection hue', async () => {
    localStorage.setItem('theme', 'dark');
    try {
      render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );

      fireEvent.click(screen.getByRole('button', { name: '切换主题' }));
      const selected = await screen.findByRole('menuitemradio', { name: '夜盘' });
      expect(selected).toHaveAttribute('aria-checked', 'true');
      expect(selected).toHaveClass('text-foreground', 'rounded-[var(--radius)]', 'hover:bg-hover', 'focus:bg-hover', 'active:bg-pressed');
      expect(selected.className).not.toMatch(/bg-foreground\/10/);
      expect(selected.className).not.toMatch(/bg-primary|rounded-xl/);
      expect(selected.querySelector('svg.lucide-check')).toHaveClass('text-foreground');
      const other = screen.getByRole('menuitemradio', { name: '日盘' });
      expect(other.querySelector('svg.lucide-check')).toBeNull();
    } finally {
      localStorage.removeItem('theme');
    }
  });

  it('supports the keyboard: ArrowDown opens on the checked item, arrows wrap, Enter chooses and returns focus', async () => {
    localStorage.setItem('theme', 'dark');
    try {
      render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );
      const trigger = screen.getByRole('button', { name: '切换主题' });
      expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      trigger.focus();

      fireEvent.keyDown(trigger, { key: 'ArrowDown' });
      const night = await screen.findByRole('menuitemradio', { name: '夜盘' });
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(document.activeElement).toBe(night);

      fireEvent.keyDown(night, { key: 'ArrowDown' });
      const system = screen.getByRole('menuitemradio', { name: '跟随系统' });
      expect(document.activeElement).toBe(system);
      fireEvent.keyDown(system, { key: 'ArrowDown' });
      const day = screen.getByRole('menuitemradio', { name: '日盘' });
      expect(document.activeElement).toBe(day);
      fireEvent.keyDown(day, { key: 'End' });
      expect(document.activeElement).toBe(system);
      fireEvent.keyDown(system, { key: 'Home' });
      expect(document.activeElement).toBe(day);
      fireEvent.keyDown(day, { key: 'ArrowUp' });
      expect(document.activeElement).toBe(system);
      fireEvent.keyDown(system, { key: 'ArrowDown' });
      expect(document.activeElement).toBe(day);

      fireEvent.keyDown(day, { key: 'Enter' });
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      expect(localStorage.getItem('theme')).toBe('light');
      expect(document.activeElement).toBe(trigger);
    } finally {
      localStorage.removeItem('theme');
    }
  });

  it('opens on the last item with ArrowUp on the closed trigger', async () => {
    localStorage.setItem('theme', 'dark');
    try {
      render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );
      const trigger = screen.getByRole('button', { name: '切换主题' });
      trigger.focus();

      fireEvent.keyDown(trigger, { key: 'ArrowUp' });
      const items = await screen.findAllByRole('menuitemradio');
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(document.activeElement).toBe(items[items.length - 1]);

      // Closing and reopening with ArrowDown goes back to the checked item.
      fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Escape' });
      fireEvent.keyDown(trigger, { key: 'ArrowDown' });
      expect(document.activeElement).toBe(await screen.findByRole('menuitemradio', { name: '夜盘' }));
    } finally {
      localStorage.removeItem('theme');
    }
  });

  it('closes on Escape without choosing and returns focus to the trigger', async () => {
    localStorage.setItem('theme', 'dark');
    try {
      render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );
      const trigger = screen.getByRole('button', { name: '切换主题' });
      trigger.focus();
      fireEvent.keyDown(trigger, { key: 'Enter' });
      const night = await screen.findByRole('menuitemradio', { name: '夜盘' });
      fireEvent.keyDown(night, { key: 'ArrowDown' });
      fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'Escape' });

      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      expect(document.activeElement).toBe(trigger);
      expect(localStorage.getItem('theme')).toBe('dark');
    } finally {
      localStorage.removeItem('theme');
    }
  });

  it('uses the shared top-bar slot class so focus shows the global 2px outline', () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    );

    const trigger = screen.getByRole('button', { name: '切换主题' });
    expect(trigger).toHaveClass('active:bg-pressed', 'h-11', 'md:h-[34px]');
    expect(trigger.className).not.toMatch(/focus-visible:ring|focus-visible:outline-none/);
  });

  it('draws the 更多 sheet trigger with the shared radius', () => {
    render(
      <ThemeProvider>
        <ThemeToggle variant="nav" />
      </ThemeProvider>
    );

    const trigger = screen.getByRole('button', { name: '切换主题' });
    expect(trigger).toHaveClass('rounded-[var(--radius)]');
    expect(trigger.className).not.toMatch(/rounded-(xl|2xl)|rounded-\[1\.35rem\]/);
  });

  describe.each([
    ['en', 'Toggle theme', 'Night', 'Day', 'System'],
    ['zh-TW', '切換主題', '夜盤', '日盤', '跟隨系統'],
  ])('in %s', (language, toggleName, night, day, system) => {
    afterEach(() => {
      localStorage.removeItem(UI_LANGUAGE_STORAGE_KEY);
      localStorage.removeItem('theme');
    });

    it('labels the night, day and system options and keeps the dark/light classes', async () => {
      localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, language);
      render(
        <UiLanguageProvider>
          <ThemeProvider>
            <ThemeToggle />
          </ThemeProvider>
        </UiLanguageProvider>
      );

      fireEvent.click(screen.getByRole('button', { name: toggleName }));
      expect(await screen.findByRole('menuitemradio', { name: night })).toBeInTheDocument();
      expect(screen.getByRole('menuitemradio', { name: system })).toBeInTheDocument();

      fireEvent.click(screen.getByRole('menuitemradio', { name: day }));
      expect(document.documentElement).toHaveClass('light');
      expect(localStorage.getItem('theme')).toBe('light');

      fireEvent.click(screen.getByRole('button', { name: toggleName }));
      fireEvent.click(screen.getByRole('menuitemradio', { name: night }));
      expect(document.documentElement).toHaveClass('dark');
      expect(localStorage.getItem('theme')).toBe('dark');
    });
  });
});
