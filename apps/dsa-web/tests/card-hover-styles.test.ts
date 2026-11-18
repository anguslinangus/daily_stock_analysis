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
