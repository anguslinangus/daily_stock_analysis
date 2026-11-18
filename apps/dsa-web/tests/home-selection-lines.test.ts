// @vitest-environment node

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (...segments: string[]) => readFileSync(resolve(__dirname, '..', 'src', ...segments), 'utf8');

const ruleBody = (css: string, selector: RegExp): string => css.match(selector)?.[1] ?? '';

describe('home selection marks are lines (night desk)', () => {
  const css = read('index.css');

  it('marks the selected history row with a 1px --primary left edge on a --hover row', () => {
    const body = ruleBody(css, /\.home-history-item-selected,\s*\.home-history-item-selected:hover\s*\{([\s\S]*?)\}/);
    expect(body).toMatch(/border-color:\s*hsl\(var\(--border\)\)/);
    expect(body).toMatch(/border-left-color:\s*hsl\(var\(--primary\)\)/);
    expect(body).toMatch(/background:\s*hsl\(var\(--hover\)\)/);
    expect(body).not.toMatch(/primary-subtle/);
  });

  it('keeps report chips neutral', () => {
    const chip = ruleBody(css, /\.home-accent-chip\s*\{([\s\S]*?)\}/);
    expect(chip).toMatch(/background:\s*hsl\(var\(--hover\)\)/);
    expect(chip).toMatch(/color:\s*hsl\(var\(--secondary-text\)\)/);
    expect(chip).not.toMatch(/box-shadow/);
    const pill = ruleBody(css, /\.home-accent-pill-link\s*\{([\s\S]*?)\}/);
    expect(pill).toMatch(/background:\s*hsl\(var\(--hover\)\)/);
  });

  it('uses the 6px card radius for home rows and panels', () => {
    for (const selector of [/\.home-subpanel\s*\{([\s\S]*?)\}/, /\.home-history-item\s*\{([\s\S]*?)\}/]) {
      expect(ruleBody(css, selector)).toMatch(/border-radius:\s*var\(--radius\)/);
    }
  });

  it('uses neutral checkboxes in the history lists', () => {
    for (const file of ['StockBar.tsx', 'HistoryList.tsx', 'HistoryListItem.tsx']) {
      const source = read('components', 'history', file);
      expect(source).not.toMatch(/accent-primary|focus:ring-primary/);
      expect(source).toMatch(/accent-foreground/);
    }
  });
});
