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

  it('marks the selected theme with a check and a neutral fill, never the selection hue', async () => {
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
      expect(selected).toHaveClass('bg-foreground/10', 'text-foreground', 'rounded-[var(--radius)]');
      expect(selected.className).not.toMatch(/bg-primary|rounded-xl/);
      expect(selected.querySelector('svg.lucide-check')).toHaveClass('text-foreground');
      const other = screen.getByRole('menuitemradio', { name: '日盘' });
      expect(other.querySelector('svg.lucide-check')).toBeNull();
    } finally {
      localStorage.removeItem('theme');
    }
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
