// @vitest-environment node

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(process.cwd(), 'src', 'index.css'), 'utf8');
const rule = (selector: string) => css.match(new RegExp(`\\n${selector.replace(/[.:]/g, '\\$&')} \\{([^}]*)\\}`))?.[1];

describe('hovered report card does not lift', () => {
  it('only steps the border color on hover: no transform and no shadow', () => {
    const hovered = rule('.card-hover-border:hover');
    expect(hovered).toBeDefined();
    expect(hovered).toMatch(/border-color/);
    expect(hovered).not.toMatch(/transform|box-shadow/);
    expect(rule('.card-hover-border')).not.toMatch(/transform|box-shadow/);
    expect(rule('.terminal-card')).not.toMatch(/box-shadow/);
  });
});

describe('selectable rows: hover is distinct from selection', () => {
  const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((match) => ({ selector: match[1].trim(), body: match[2] }));
  const selectableRules = rules.filter(({ selector }) => /\.selectable-row/.test(selector));

  it('never fills a hovered selectable row with --hover', () => {
    const hovered = selectableRules.filter(({ selector }) => /:hover/.test(selector));
    expect(hovered.length).toBeGreaterThan(0);
    for (const { body } of hovered) {
      expect(body).not.toMatch(/background/);
      expect(body).toMatch(/outline:\s*1px solid hsl\(var\(--input\)\)/);
    }
  });

  it('marks selection with --hover and a --primary edge, and pressing with --pressed', () => {
    const selected = selectableRules.find(({ selector }) => selector.startsWith('.selectable-row-selected'));
    expect(selected?.body).toMatch(/background:\s*hsl\(var\(--hover\)\)/);
    expect(selected?.body).toMatch(/border-left-color:\s*hsl\(var\(--primary\)\)/);
    expect(selected?.selector).toContain('.selectable-row[aria-pressed="true"]');
    const pressed = selectableRules.find(({ selector }) => selector === '.selectable-row:active');
    expect(pressed?.body).toMatch(/background:\s*hsl\(var\(--pressed\)\)/);
  });
});
