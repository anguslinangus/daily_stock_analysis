import { useCallback, useLayoutEffect, useState } from 'react';

/**
 * Tracks whether a CSS-truncated element (`truncate`) is cutting its text off
 * (`scrollWidth > clientWidth`). Re-measures on resize via ResizeObserver when available
 * and whenever `text` changes. Returns a callback ref for the measured element.
 */
export function useTextOverflow<T extends HTMLElement>(text: string): [(node: T | null) => void, boolean] {
  const [element, setElement] = useState<T | null>(null);
  const [overflowing, setOverflowing] = useState(false);
  const ref = useCallback((node: T | null) => setElement(node), []);

  useLayoutEffect(() => {
    if (!element) return;
    const measure = () => setOverflowing(element.scrollWidth > element.clientWidth);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, text]);

  return [ref, overflowing];
}
