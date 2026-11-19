import type React from 'react';
import { useCallback, useEffect, useRef } from 'react';

type UseMenuKeyboardOptions = {
  open: boolean;
  setOpen: (open: boolean) => void;
  itemCount: number;
  /** Index of the checked `menuitemradio`; focus lands here when the menu opens (falls back to 0). */
  checkedIndex: number;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
};

type TriggerProps = {
  onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => void;
  'aria-haspopup': 'menu';
  'aria-expanded': boolean;
};

type ItemProps = {
  ref: (node: HTMLElement | null) => void;
  tabIndex: -1;
  onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => void;
};

/**
 * Keyboard behaviour shared by the shell's ARIA menus (theme, interface language):
 * Enter, Space or ArrowDown on the trigger opens the menu with focus on the checked item, ArrowUp opens
 * it with focus on the last item;
 * ArrowDown / ArrowUp wrap, Home / End jump to the ends; Enter or Space chooses the focused item;
 * Escape closes and returns focus to the trigger; Tab closes and lets focus move on.
 * With no items the arrow keys do nothing.
 */
export function useMenuKeyboard({ open, setOpen, itemCount, checkedIndex, triggerRef }: UseMenuKeyboardOptions) {
  const itemRefs = useRef<Array<HTMLElement | null>>([]);
  const wasOpen = useRef(open);
  // Set by ArrowUp on a closed trigger: the next open lands on the last item instead of the checked one.
  const openAtLast = useRef(false);

  const focusItem = useCallback((index: number) => {
    itemRefs.current[index]?.focus();
  }, []);

  // Opening the menu (keyboard or pointer) moves focus to the checked item.
  useEffect(() => {
    if (open && !wasOpen.current && itemCount > 0) {
      if (openAtLast.current) focusItem(itemCount - 1);
      else focusItem(checkedIndex >= 0 && checkedIndex < itemCount ? checkedIndex : 0);
    }
    if (open !== wasOpen.current) openAtLast.current = false;
    wasOpen.current = open;
  }, [open, itemCount, checkedIndex, focusItem]);

  /** Close the menu and return focus to the trigger (after choosing an item or pressing Escape). */
  const closeMenu = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, [setOpen, triggerRef]);

  const triggerProps: TriggerProps = {
    'aria-haspopup': 'menu',
    'aria-expanded': open,
    onKeyDown: (event) => {
      if (event.key === 'Escape' && open) {
        event.preventDefault();
        closeMenu();
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (open) {
          if (itemCount > 0) focusItem(itemCount - 1);
        } else {
          openAtLast.current = true;
          setOpen(true);
        }
        return;
      }
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
        event.preventDefault();
        if (open) {
          if (itemCount > 0) focusItem(checkedIndex >= 0 ? checkedIndex : 0);
        } else {
          setOpen(true);
        }
      }
    },
  };

  const getItemProps = (index: number): ItemProps => ({
    ref: (node) => {
      itemRefs.current[index] = node;
    },
    tabIndex: -1,
    onKeyDown: (event) => {
      const last = itemCount - 1;
      switch (event.key) {
        case 'ArrowDown':
          event.preventDefault();
          if (last >= 0) focusItem(index >= last ? 0 : index + 1);
          break;
        case 'ArrowUp':
          event.preventDefault();
          if (last >= 0) focusItem(index <= 0 ? last : index - 1);
          break;
        case 'Home':
          event.preventDefault();
          if (last >= 0) focusItem(0);
          break;
        case 'End':
          event.preventDefault();
          if (last >= 0) focusItem(last);
          break;
        case 'Enter':
        case ' ':
          // Choose explicitly so Space (activated on keyup) and Enter behave the same everywhere.
          event.preventDefault();
          (event.currentTarget as HTMLElement).click();
          break;
        case 'Escape':
          event.preventDefault();
          closeMenu();
          break;
        case 'Tab':
          setOpen(false);
          break;
        default:
          break;
      }
    },
  });

  return { triggerProps, getItemProps, closeMenu };
}
