/**
 * Shared class for a text+icon action placed in the shell top-bar slot (44px tall below 768px).
 * Hover applies only while enabled (`enabled:hover:`). Keyboard focus uses the global 2px `--ring` outline from the base layer; pressing shows `--pressed`.
 */
export const SHELL_SLOT_BUTTON_CLASS =
  'inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full border border-input bg-transparent px-3 text-sm text-secondary-text transition-colors enabled:hover:border-foreground/40 enabled:hover:bg-hover enabled:hover:text-foreground active:border-foreground/40 active:bg-pressed active:text-foreground disabled:cursor-not-allowed disabled:opacity-50 md:h-[34px] md:min-w-0';
