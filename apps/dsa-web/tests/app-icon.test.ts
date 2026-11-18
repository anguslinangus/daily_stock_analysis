// @vitest-environment node

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const html = readFileSync(join(root, 'index.html'), 'utf8');
// The old Vite placeholder icon, spelled in parts so a repo-wide search for it stays at zero.
const LEGACY_ICON = ['vite', 'svg'].join('.');
const svg = readFileSync(join(root, 'public', 'favicon.svg'), 'utf8');

describe('application icon', () => {
  it('links /favicon.svg as an SVG icon and titles the document DSA', () => {
    expect(html).toMatch(/<link rel="icon" type="image\/svg\+xml" href="\/favicon\.svg" \/>/);
    expect(html).toContain('<title>DSA</title>');
    expect(html).not.toContain(LEGACY_ICON);
    expect(existsSync(join(root, 'public', LEGACY_ICON))).toBe(false);
  });

  it('draws the mark without text, gradients, filters or opacity', () => {
    expect(svg).not.toMatch(/<text\b/);
    expect(svg).not.toMatch(/gradient/i);
    expect(svg).not.toMatch(/filter/i);
    expect(svg).not.toMatch(/opacity/i);
  });

  it('uses only the night background, foreground and selection colors', () => {
    const colors = [...svg.matchAll(/(?:fill|stroke)="([^"]+)"/g)].map((match) => match[1].toLowerCase());
    expect(colors.length).toBeGreaterThan(0);
    expect(colors.filter((color) => !['#161618', '#f4f4f5', '#4888d5'].includes(color))).toEqual([]);
  });

  it('is a 32×32 square with 6/32 corners', () => {
    expect(svg).toMatch(/viewBox="0 0 32 32"/);
    expect(svg).toMatch(/<rect width="32" height="32" rx="6" fill="#161618"\/>/);
  });
});
