import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SystemConfigCategorySchema, SystemConfigItem } from '../../../types/systemConfig';
import { SettingsCategoryNav } from '../SettingsCategoryNav';

const categories = [
  { category: 'base', title: 'Base', description: '', displayOrder: 1, fields: [] },
  { category: 'ai_model', title: 'AI', description: '', displayOrder: 2, fields: [] },
  { category: 'notification', title: 'Notification', description: '', displayOrder: 3, fields: [] },
] as SystemConfigCategorySchema[];

const item = (key: string) => ({ key, value: '' }) as unknown as SystemConfigItem;
const itemsByCategory: Record<string, SystemConfigItem[]> = {
  base: [item('A'), item('B'), item('C')],
  ai_model: [item('D'), item('E')],
  notification: [],
};

function mockViewport(width: number) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => {
      const min = /min-width:\s*(\d+)px/.exec(query);
      const max = /max-width:\s*(\d+)px/.exec(query);
      return {
        matches: min ? width >= Number(min[1]) : max ? width <= Number(max[1]) : false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      };
    }),
  });
}

function renderNav(activeCategory = 'ai_model', onSelect = vi.fn()) {
  return render(
    <SettingsCategoryNav
      categories={categories}
      itemsByCategory={itemsByCategory}
      activeCategory={activeCategory}
      onSelect={onSelect}
    />,
  );
}

const BADGE_CLASSES = ['rounded-full', 'inline-flex', 'border'];

describe('SettingsCategoryNav', () => {
  beforeEach(() => {
    HTMLElement.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    delete (window as { matchMedia?: unknown }).matchMedia;
  });

  it('renders a vertical list at 1024px and up with the current item marked by aria-current and a left line', () => {
    mockViewport(1440);
    renderNav('ai_model');

    const nav = screen.getByRole('navigation', { name: '配置分类' });
    expect(nav).toHaveAttribute('data-nav-layout', 'list');
    const buttons = within(nav).getAllByRole('button');
    expect(buttons).toHaveLength(3);

    const current = buttons.find((button) => button.getAttribute('aria-current') === 'page');
    expect(current).toHaveTextContent('AI 模型');
    // Selection fills --hover with a 1px --primary left edge (.selectable-row-selected); hover only draws an outline.
    expect(current).toHaveClass('selectable-row', 'selectable-row-selected', 'border-l');
    for (const button of buttons.filter((item) => item !== current)) {
      expect(button).toHaveClass('selectable-row');
      expect(button).not.toHaveClass('selectable-row-selected');
      expect(button.className).not.toMatch(/hover:bg-hover/);
    }
    expect(current?.className).not.toMatch(/settings-nav-item-active|bg-primary/);
    expect(buttons.filter((button) => button.hasAttribute('aria-current'))).toHaveLength(1);
    // The uppercase tracked heading is gone; the label lives on the nav only.
    expect(nav.querySelector('.uppercase')).toBeNull();
  });

  it('shows counts as plain mono figures without badge styling', () => {
    mockViewport(1440);
    renderNav('ai_model');

    const counts = screen.getAllByText((_, element) => element?.hasAttribute('data-category-count') ?? false);
    expect(counts.map((node) => node.textContent)).toEqual(['3', '2', '0']);
    for (const count of counts) {
      expect(count).toHaveAttribute('data-figure');
      expect(count.className).toContain('text-muted-text');
      expect(count.className).not.toMatch(/\bbg-/);
      for (const badgeClass of BADGE_CLASSES) {
        expect(count.classList.contains(badgeClass)).toBe(false);
      }
    }
  });

  it('renders underline tabs below 1024px in a row that hides its scrollbar', () => {
    mockViewport(768);
    renderNav('base');

    const nav = screen.getByRole('navigation', { name: '配置分类' });
    expect(nav).toHaveAttribute('data-nav-layout', 'tabs');
    const row = nav.querySelector('[data-settings-category-tabs]') as HTMLElement;
    expect(row.className).toContain('overflow-x-auto');
    expect(row.className).toContain('[scrollbar-width:none]');
    expect(row.className).toContain('[&::-webkit-scrollbar]:hidden');

    const current = within(nav).getByRole('button', { pressed: true });
    expect(current).toHaveTextContent('基础设置');
    expect(current.className).toContain('after:bg-primary');
    expect(current.className).toContain('min-h-11');
    expect(current.querySelector('svg')).toBeNull();
    const other = within(nav).getAllByRole('button').filter((button) => button !== current);
    for (const button of other) {
      expect(button.className).not.toContain('after:bg-primary');
    }
  });

  it('renders tabs where matchMedia is unavailable and scrolls the current tab into view', () => {
    const onSelect = vi.fn();
    const { rerender } = renderNav('base', onSelect);
    expect(screen.getByRole('navigation')).toHaveAttribute('data-nav-layout', 'tabs');

    fireEvent.click(screen.getByRole('button', { name: /通知/ }));
    expect(onSelect).toHaveBeenCalledWith('notification');

    vi.mocked(HTMLElement.prototype.scrollIntoView).mockClear();
    rerender(
      <SettingsCategoryNav
        categories={categories}
        itemsByCategory={itemsByCategory}
        activeCategory="notification"
        onSelect={onSelect}
      />,
    );
    expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalledWith({ inline: 'nearest', block: 'nearest' });
    expect(screen.getByRole('button', { pressed: true })).toHaveTextContent(/通知/);
  });

  it('does not throw when scrollIntoView is not implemented', () => {
    const original = HTMLElement.prototype.scrollIntoView;
    // @ts-expect-error simulate an engine without scrollIntoView
    delete HTMLElement.prototype.scrollIntoView;
    try {
      expect(() => renderNav('base')).not.toThrow();
    } finally {
      HTMLElement.prototype.scrollIntoView = original;
    }
  });
});
