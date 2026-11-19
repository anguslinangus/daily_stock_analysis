// @vitest-environment node

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(process.cwd(), 'src', 'index.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const body = (selector: string) => css.match(new RegExp(`\\n${selector.replace(/[.:()]/g, '\\$&')} \\{([^}]*)\\}`))?.[1];

describe('backtest 1 日验证 / 强制重跑 toggles: hover is distinct from the pressed state', () => {
  it('keeps the rest background on hover (the selectable-row outline marks hover)', () => {
    const hovered = body('.backtest-force-btn:hover:not(:disabled)');
    expect(hovered).toBeDefined();
    expect(hovered).not.toMatch(/background/);
  });

  it('leaves the pressed fill and primary edge to .selectable-row[aria-pressed="true"]', () => {
    const active = body('.backtest-force-btn.active');
    expect(active).toMatch(/color:\s*hsl\(var\(--foreground\)\)/);
    expect(active).not.toMatch(/background|border/);
  });
});
