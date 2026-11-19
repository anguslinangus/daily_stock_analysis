import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { Check, Languages } from 'lucide-react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { UiLanguage, UiTextKey } from '../../i18n/uiText';
import { useMenuKeyboard } from '../../hooks/useMenuKeyboard';
import { cn } from '../../utils/cn';
import { SHELL_SLOT_BUTTON_CLASS } from '../layout/shellSlotStyles';

type UiLanguageToggleVariant = 'default' | 'nav';

const LANGUAGE_OPTIONS: Array<{ value: UiLanguage; labelKey: UiTextKey }> = [
  { value: 'zh', labelKey: 'language.option.zh' },
  { value: 'zh-TW', labelKey: 'language.option.zhTW' },
  { value: 'en', labelKey: 'language.option.en' },
];

interface UiLanguageToggleProps {
  variant?: UiLanguageToggleVariant;
  /** Classes for the top bar label (the 更多 sheet always shows its label). */
  labelClassName?: string;
}

export const UiLanguageToggle: React.FC<UiLanguageToggleProps> = ({
  variant = 'default',
  labelClassName,
}) => {
  const { language, setLanguage, t } = useUiLanguage();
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

  const isNavVariant = variant === 'nav';
  const { triggerProps, getItemProps, closeMenu } = useMenuKeyboard({
    open,
    setOpen,
    itemCount: LANGUAGE_OPTIONS.length,
    checkedIndex: LANGUAGE_OPTIONS.findIndex((option) => option.value === language),
    triggerRef,
  });
  const label = language === 'en' ? t('language.current') : t('language.uiLanguage');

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
        aria-label={t('language.toggle')}
      >
        <Languages className={cn('shrink-0', isNavVariant ? 'h-5 w-5' : 'h-4 w-4')} />
        {isNavVariant ? (
          <span className="truncate text-[1.02rem] font-medium">{label}</span>
        ) : (
          <span className={labelClassName ?? 'hidden sm:inline'}>{label}</span>
        )}
      </button>

      {open ? (
        <div
          role="menu"
          aria-label={t('language.menu')}
          className={cn(
            'z-[100] min-w-[8rem] overflow-hidden rounded-[var(--radius)] border border-border bg-popover p-1 shadow-[0_12px_28px_rgba(0,0,0,0.24)]',
            isNavVariant
              ? 'absolute bottom-full left-0 mb-2 w-max min-w-[9rem]'
              : 'absolute right-0 mt-2'
          )}
        >
          {LANGUAGE_OPTIONS.map(({ value, labelKey }, index) => {
            const isActive = language === value;
            return (
              <button
                key={value}
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                {...getItemProps(index)}
                lang={value === 'zh' ? 'zh-CN' : value}
                onClick={() => {
                  setLanguage(value);
                  closeMenu();
                }}
                className={cn(
                  'flex min-h-10 w-full items-center justify-between gap-3 rounded-[var(--radius)] px-3 py-2 text-sm transition-colors',
                  // Checked option: --foreground text and a check, no fill. The highlighted (hovered or focused) option takes --hover. Never the selection hue.
                  'hover:bg-hover focus:bg-hover active:bg-pressed focus-visible:[outline-offset:-2px]',
                  isActive ? 'text-foreground' : 'text-secondary-text hover:text-foreground focus:text-foreground'
                )}
              >
                <span>{t(labelKey)}</span>
                {isActive ? <Check className="h-4 w-4 text-foreground" aria-hidden="true" /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
};
