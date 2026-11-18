import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseCssRules } from './research-pages-styles.test';

const TOOL_SELECTOR_PREFIXES = ['.settings-', '.backtest-', '.login-'];
const accentTintPattern = /--primary-subtle|hsl\(var\(--primary\)\s*\//;
// `inset 1px` shadows draw lines (selection lines, rules), not elevation, so they are allowed.
const restingShadowPattern = /box-shadow:\s*(?!\s|none\b|inset\b)[^;]+/;

/** `index.css:line selector match` for tool page rules with a selection-hue tint or a resting shadow. */
export function findToolStyleViolations(css: string): string[] {
  return parseCssRules(css)
    .filter(({ selector }) => selector.split(',').some((part) => {
      const normalized = part.trim().replace(/^\.dark\s+/, '');
      return TOOL_SELECTOR_PREFIXES.some((prefix) => normalized.startsWith(prefix));
    }))
    .flatMap(({ selector, body, line }) => {
      const found: string[] = [];
      const tint = body.match(accentTintPattern);
      if (tint) found.push(`index.css:${line} ${selector} ${tint[0]}`);
      const isInteractionState = /:(hover|focus|focus-visible|active)\b/.test(selector);
      const shadow = isInteractionState ? null : body.match(restingShadowPattern);
      if (shadow) found.push(`index.css:${line} ${selector} ${shadow[0].trim()}`);
      return found;
    });
}

/** `index.css:line declaration` for translucent `--settings-surface*` values in the night (`.dark`) token block. */
export function findTranslucentNightSettingsSurfaces(css: string): string[] {
  const block = /(^|\n)\.dark\s*\{([\s\S]*?)\n\}/.exec(css);
  if (!block) return [];
  const offset = css.slice(0, block.index + block[1].length).split('\n').length - 1;
  return block[2].split('\n').flatMap((line, index) => {
    const match = line.match(/(--settings-surface[\w-]*):\s*([^;]+);/);
    return match && match[2].includes('/') ? [`index.css:${offset + index + 1} ${match[1]}`] : [];
  });
}

const css = readFileSync(join(process.cwd(), 'src', 'index.css'), 'utf8');

describe('tool page styles', () => {
  it('keeps settings, backtest and login rules free of selection-hue tints and resting shadows', () => {
    expect(findToolStyleViolations(css)).toEqual([]);
  });

  it('keeps night settings surfaces opaque', () => {
    expect(findTranslucentNightSettingsSurfaces(css)).toEqual([]);
  });

  it('reports a tinted or shadowed tool rule and ignores other selectors', () => {
    const sample = [
      '.home-card { background: hsl(var(--primary-subtle)); }',
      '.backtest-force-btn.active {',
      '  background: hsl(var(--primary-subtle));',
      '}',
      '.dark .settings-card { box-shadow: 0 1px 2px black; }',
      '.login-panel { box-shadow: none; }',
      '.settings-button:hover { box-shadow: 0 0 0 1px red; }',
      '.settings-row { box-shadow: inset 1px 0 0 hsl(var(--primary)); }',
    ].join('\n');
    expect(findToolStyleViolations(sample)).toEqual([
      'index.css:2 .backtest-force-btn.active --primary-subtle',
      'index.css:5 .dark .settings-card box-shadow: 0 1px 2px black',
    ]);
  });

  it('reports a translucent night settings surface', () => {
    expect(findTranslucentNightSettingsSurfaces(':root {\n  --settings-surface: hsl(0 0% 100% / 0.02);\n}\n.dark {\n  --x: 1;\n  --settings-surface: hsl(0 0% 100% / 0.02);\n  --settings-surface-hover: hsl(var(--hover));\n}')).toEqual([
      'index.css:6 --settings-surface',
    ]);
  });
});
