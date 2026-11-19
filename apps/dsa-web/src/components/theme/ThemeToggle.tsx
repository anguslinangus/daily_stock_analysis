import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { UiTextKey } from '../../i18n/uiText';
import { useMenuKeyboard } from '../../hooks/useMenuKeyboard';
import { cn } from '../../utils/cn';
import { SHELL_SLOT_BUTTON_CLASS } from '../layout/shellSlotStyles';

type ThemeOption = 'light' | 'dark' | 'system';
type ThemeToggleVariant = 'default' | 'nav';

const THEME_OPTIONS: Array<{
  value: ThemeOption;
  labelKey: UiTextKey;
  icon: typeof Sun;
}> = [
  { value: 'light', labelKey: 'theme.light', icon: Sun },
  { value: 'dark', labelKey: 'theme.dark', icon: Moon },
  { value: 'system', labelKey: 'theme.system', icon: Monitor },
];

function resolveThemeLabel(theme: string | undefined, t: (key: UiTextKey) => string) {
  switch (theme) {
    case 'light':
      return t('theme.light');
    case 'dark':
      return t('theme.dark');
    default:
      return t('theme.system');
  }
}

interface ThemeToggleProps {
  variant?: ThemeToggleVariant;
  /** Classes for the top bar label (the 更多 sheet always shows its label). */
  labelClassName?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  variant = 'default',
  labelClassName,
}) => {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const { t } = useUiLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [open]);

  const activeTheme = (theme as ThemeOption | undefined) ?? 'system';
  const visualTheme = resolvedTheme ?? 'dark';
  const TriggerIcon = visualTheme === 'light' ? Sun : Moon;
  const isNavVariant = variant === 'nav';
  const { triggerProps, getItemProps, closeMenu } = useMenuKeyboard({
    open,
    setOpen,
    itemCount: THEME_OPTIONS.length,
    checkedIndex: THEME_OPTIONS.findIndex((option) => option.value === activeTheme),
    triggerRef,
  });

  return (
    <div className="relative" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        {...triggerProps}
        data-state={open ? 'open' : 'closed'}
        className={cn(
          isNavVariant
            ? 'group relative flex h-12 w-full select-none items-center gap-3 rounded-[var(--radius)] border border-transparent px-4 text-sm text-secondary-text transition-colors hover:bg-hover hover:text-foreground active:bg-pressed data-[state=open]:border-subtle data-[state=open]:bg-subtle data-[state=open]:text-foreground'
            : SHELL_SLOT_BUTTON_CLASS
        )}
        aria-label={t('theme.toggle')}
      >
        <TriggerIcon className={cn('shrink-0', isNavVariant ? 'h-5 w-5' : 'h-4 w-4')} />
        {isNavVariant ? (
          <span className="truncate text-[1.02rem] font-medium">{t('theme.theme')}</span>
        ) : (
          <span className={labelClassName ?? 'hidden sm:inline'}>{resolveThemeLabel(activeTheme, t)}</span>
        )}
      </button>

      {open ? (
        <div
          role="menu"
          aria-label={t('theme.menu')}
          className={cn(
            'z-[100] min-w-[8rem] overflow-hidden rounded-[var(--radius)] border border-border bg-popover p-1 shadow-[0_12px_28px_rgba(0,0,0,0.24)]',
            isNavVariant
              ? 'absolute bottom-full left-0 mb-2 w-max min-w-[9rem]'
              : 'absolute right-0 mt-2'
          )}
        >
          {THEME_OPTIONS.map(({ value, labelKey, icon: Icon }, index) => {
            const isActive = activeTheme === value;
            return (
              <button
                key={value}
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                {...getItemProps(index)}
                onClick={() => {
                  setTheme(value);
                  closeMenu();
                }}
                className={cn(
                  'flex w-full items-center justify-between rounded-[var(--radius)] px-3 py-2 text-sm transition-colors',
                  // Checked option: --foreground text and a check, no fill. The highlighted (hovered or focused) option takes --hover. Never the selection hue.
                  'hover:bg-hover focus:bg-hover active:bg-pressed focus-visible:[outline-offset:-2px]',
                  isActive ? 'text-foreground' : 'text-secondary-text hover:text-foreground focus:text-foreground'
                )}
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-4 w-4" />
                  {t(labelKey)}
                </span>
                {isActive ? <Check className="h-4 w-4 text-foreground" aria-hidden="true" /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
};
