import { useMemo, useSyncExternalStore } from 'react';

const subscribe = (onChange: () => void): (() => void) => {
  if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') {
    return () => undefined;
  }
  // next-themes switches the theme by toggling the root class; re-read the tokens then.
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
  return () => observer.disconnect();
};

const readTokens = (names: readonly string[]): string => {
  if (typeof document === 'undefined' || typeof getComputedStyle !== 'function') {
    return names.map(() => '').join('|');
  }
  const style = getComputedStyle(document.documentElement);
  return names.map((name) => style.getPropertyValue(name).trim()).join('|');
};

/**
 * Resolves HSL-triple CSS tokens (e.g. `--card: 0 0% 100%`) into concrete `hsl(...)` colors for
 * SVG attributes, re-reading them when the theme class changes. A token that cannot be read
 * resolves to `currentColor` so the chart never renders invisible marks.
 */
export function useCssColors<T extends string>(names: readonly T[]): Record<T, string> {
  const key = names.join('|');
  const snapshot = useSyncExternalStore(
    subscribe,
    () => readTokens(names),
    () => names.map(() => '').join('|'),
  );
  return useMemo(() => {
    const values = snapshot.split('|');
    const tokenNames = key.split('|') as T[];
    return tokenNames.reduce((colors, name, index) => {
      const value = values[index];
      colors[name] = value ? `hsl(${value})` : 'currentColor';
      return colors;
    }, {} as Record<T, string>);
  }, [key, snapshot]);
}
