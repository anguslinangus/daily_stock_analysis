// @vitest-environment node

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(__dirname, '..', 'src', 'index.css'), 'utf8');

describe('home mobile stock sidebar styles', () => {
  it('keeps the home panel shells unclipped on mobile from an unlayered rule', () => {
    const mobileShellIndex = css.indexOf('.home-stock-scroll-shell {');
    const mobileShellRule = css.match(/(?:^|\n)\.home-stock-scroll-shell\s*\{([\s\S]*?)\}/);

    expect(mobileShellIndex).toBeGreaterThanOrEqual(0);
    expect(mobileShellRule?.[1]).toMatch(/overflow:\s*visible;/);
    // Unlayered: it follows every @layer block, so Tailwind overflow utilities cannot win over it.
    expect(mobileShellIndex).toBeGreaterThan(css.lastIndexOf('@layer'));
    // The glass-card surface is gone; the shell no longer needs a compound override.
    expect(css).not.toMatch(/\.glass-card/);
  });

  it('restores clipping at the desktop breakpoint', () => {
    const desktopRule = css.match(
      /@media \(min-width: 48rem\)\s*\{\s*\.home-stock-scroll-shell\s*\{([\s\S]*?)\}\s*\}/,
    );

    expect(desktopRule?.[1]).toMatch(/overflow:\s*hidden;/);
  });
});
