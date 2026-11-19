import type React from 'react';
import { useEffect, useRef } from 'react';
import { Bell, Bot, Database, Layers3, LineChart, Settings2, SlidersHorizontal } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { getCategoryDescription, getCategoryTitle } from '../../utils/systemConfigI18n';
import type { SystemConfigCategory, SystemConfigCategorySchema, SystemConfigItem } from '../../types/systemConfig';
import { cn } from '../../utils/cn';
import { UnderlineTabs } from '../common/UnderlineTabs';

interface SettingsCategoryNavProps {
  categories: SystemConfigCategorySchema[];
  itemsByCategory: Record<string, SystemConfigItem[]>;
  activeCategory: string;
  onSelect: (category: string) => void;
}

const categoryIconMap: Partial<Record<SystemConfigCategory, LucideIcon>> = {
  system: Settings2,
  base: SlidersHorizontal,
  data_source: Database,
  ai_model: Layers3,
  notification: Bell,
  agent: Bot,
  backtest: LineChart,
};

/**
 * Settings categories. At 1024px and up: a vertical list of selectable rows (hover = 1px --input
 * outline; current = --hover with a 1px --primary left edge). Below 1024px: the shared UnderlineTabs
 * (aria-pressed filter mode) in one row that scrolls
 * inside its own row (no visible scrollbar) and keeps the current tab in view. Counts are plain
 * mono figures, never badges.
 */
export const SettingsCategoryNav: React.FC<SettingsCategoryNavProps> = ({
  categories,
  itemsByCategory,
  activeCategory,
  onSelect,
}) => {
  const { language, t } = useUiLanguage();
  const isWide = useMediaQuery('(min-width: 1024px)');
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const tabsNavRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isWide) {
      return;
    }
    const node = Array.from(tabsNavRef.current?.querySelectorAll<HTMLElement>('[data-tab]') ?? [])
      .find((tab) => tab.dataset.tab === activeCategory);
    // jsdom and older engines may not implement scrollIntoView.
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    }
  }, [activeCategory, isWide]);

  const entries = categories.map((category) => ({
    key: category.category,
    isActive: category.category === activeCategory,
    count: (itemsByCategory[category.category] || []).length,
    title: getCategoryTitle(category.category, category.title, language),
    description: getCategoryDescription(category.category, category.description, language),
    Icon: categoryIconMap[category.category] ?? Layers3,
  }));

  if (!isWide) {
    return (
      <nav ref={tabsNavRef} aria-label={t('settings.categoryNavTitle')} data-nav-layout="tabs" className="min-w-0">
        <div data-settings-category-tabs="" className="min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <UnderlineTabs
            mode="filter"
            ariaLabel={t('settings.categoryNavTitle')}
            className="border-b border-border"
            value={activeCategory}
            onChange={onSelect}
            items={entries.map(({ key, count, title }) => ({
              id: key,
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <span>{title}</span>
                  <span data-figure="" data-category-count="" className="font-mono text-xs text-muted-text">
                    {count}
                  </span>
                </span>
              ),
            }))}
          />
        </div>
      </nav>
    );
  }

  return (
    <nav
      data-surface="card"
      data-nav-layout="list"
      className="rounded-[var(--radius)] border border-border bg-card p-1.5"
      aria-label={t('settings.categoryNavTitle')}
    >
      <div className="space-y-0.5">
        {entries.map(({ key, isActive, count, title, description, Icon }) => (
          <button
            key={key}
            ref={(node) => {
              itemRefs.current[key] = node;
            }}
            type="button"
            // Selectable row: hover draws a 1px --input outline, the current item fills --hover with a 1px --primary left edge.
            className={cn(
              'selectable-row flex w-full min-w-0 items-start gap-3 rounded-[var(--radius)] border-l border-transparent px-3 py-2.5 text-left',
              isActive && 'selectable-row-selected',
            )}
            onClick={() => onSelect(key)}
            aria-current={isActive ? 'page' : undefined}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-text" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className={cn('block truncate text-sm', isActive ? 'text-foreground' : 'text-secondary-text')}>
                {title}
              </span>
              {description ? (
                <span className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted-text">{description}</span>
              ) : null}
            </span>
            <span data-figure="" data-category-count="" className="mt-0.5 shrink-0 font-mono text-xs text-muted-text">
              {count}
            </span>
          </button>
        ))}
      </div>
    </nav>
  );
};
