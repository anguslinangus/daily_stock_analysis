// @vitest-environment node

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (...segments: string[]) => readFileSync(resolve(__dirname, '..', 'src', ...segments), 'utf8');

const ruleBody = (css: string, selector: RegExp): string => css.match(selector)?.[1] ?? '';

describe('home selection marks are lines (night desk)', () => {
  const css = read('index.css');

  it('marks the selected row with a 1px --primary left edge on a --hover row (.selectable-row-selected)', () => {
    const body = ruleBody(css, /\.selectable-row-selected,\s*\.selectable-row\[aria-pressed="true"\]\s*\{([\s\S]*?)\}/);
    expect(body).toMatch(/border-left-color:\s*hsl\(var\(--primary\)\)/);
    expect(body).toMatch(/background:\s*hsl\(var\(--hover\)\)/);
    expect(body).not.toMatch(/primary-subtle/);
  });

  it('keeps a hovered unselected row on --card with a 1px --input outline, never the --hover fill', () => {
    expect(css).not.toMatch(/\.home-history-item:hover/);
    const hover = ruleBody(css, /\.selectable-row:not\(\.selectable-row-selected\):not\(\[aria-pressed="true"\]\):hover:not\(:focus-visible\)\s*\{([\s\S]*?)\}/);
    expect(hover).toMatch(/outline:\s*1px solid hsl\(var\(--input\)\)/);
    expect(hover).not.toMatch(/background/);
    expect(ruleBody(css, /\.selectable-row:active\s*\{([\s\S]*?)\}/)).toMatch(/background:\s*hsl\(var\(--pressed\)\)/);
  });

  it.each(['history/HistoryListItem.tsx', 'history/StockBarItem.tsx', 'watchlist/HomeStockWorkspace.tsx'])('%s rows use the shared selectable-row classes', (file) => {
    const source = read('components', ...file.split('/'));
    expect(source).toMatch(/home-history-item selectable-row \$\{\w+ \? 'selectable-row-selected' : ''\}/);
  });

  it('uses the 6px card radius for home panels', () => {
    for (const selector of [/\.home-subpanel\s*\{([\s\S]*?)\}/, /\.home-stock-scroll-shell\s*\{([\s\S]*?)\}/]) {
      expect(ruleBody(css, selector)).toMatch(/border-radius:\s*var\(--radius\)/);
    }
  });

  it('draws home side-list rows as plain rows: a --border top rule and a transparent left edge on --card', () => {
    const body = ruleBody(css, /\.home-history-item\s*\{([\s\S]*?)\}/);
    expect(body).toMatch(/border-top:\s*1px solid hsl\(var\(--border\)\)/);
    expect(body).toMatch(/border-left:\s*1px solid transparent/);
    expect(body).toMatch(/background:\s*hsl\(var\(--card\)\)/);
    expect(body).not.toMatch(/border-radius|box-shadow|transform/);
  });

  it('uses neutral checkboxes in the history lists', () => {
    for (const file of ['StockBar.tsx', 'HistoryList.tsx', 'HistoryListItem.tsx']) {
      const source = read('components', 'history', file);
      expect(source).not.toMatch(/accent-primary|focus:ring-primary/);
      expect(source).toMatch(/accent-foreground/);
    }
  });
});
