// @vitest-environment node

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

type Rgb = [number, number, number];

const css = readFileSync(resolve(__dirname, '..', 'src', 'index.css'), 'utf8');

function readBlock(selector: RegExp): string {
  const match = css.match(selector);
  return match?.[1] ?? '';
}

const BLOCKS = {
  light: readBlock(/:root\s*\{([\s\S]*?)\n\}/),
  dark: readBlock(/\.dark\s*\{([\s\S]*?)\n\}/),
} as const;

type Theme = keyof typeof BLOCKS;

function readTokens(block: string): Map<string, string> {
  const tokens = new Map<string, string>();
  for (const match of block.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    tokens.set(match[1], match[2].trim());
  }
  return tokens;
}

const TOKENS: Record<Theme, Map<string, string>> = {
  light: readTokens(BLOCKS.light),
  dark: readTokens(BLOCKS.dark),
};

/** Resolve a token to its raw "H S% L%" triplet, following var() aliases. */
function triplet(theme: Theme, name: string, depth = 0): [number, number, number] {
  const raw = TOKENS[theme].get(name) ?? (theme === 'dark' ? TOKENS.light.get(name) : undefined);
  if (raw === undefined) {
    throw new Error(`missing token --${name} (${theme})`);
  }
  const alias = raw.match(/^var\(--([a-z0-9-]+)\)$/);
  if (alias && depth < 5) {
    return triplet(theme, alias[1], depth + 1);
  }
  const parts = raw.match(/^(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%$/);
  if (!parts) {
    throw new Error(`--${name} (${theme}) is not an HSL triplet: ${raw}`);
  }
  return [Number(parts[1]), Number(parts[2]), Number(parts[3])];
}

function hslToRgb([h, s, l]: [number, number, number]): Rgb {
  const sat = s / 100;
  const light = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sat * Math.min(light, 1 - light);
  const f = (n: number) => light - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

function luminance([r, g, b]: Rgb): number {
  const channel = (value: number) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function mix(top: Rgb, bottom: Rgb, alpha: number): Rgb {
  return [0, 1, 2].map((i) => top[i] * alpha + bottom[i] * (1 - alpha)) as Rgb;
}

const rgb = (theme: Theme, name: string) => hslToRgb(triplet(theme, name));

const REQUIRED_TOKENS = [
  'background',
  'card',
  'popover',
  'elevated',
  'hover',
  'secondary',
  'muted',
  'border',
  'input',
  'foreground',
  'secondary-text',
  'muted-text',
  'primary',
  'primary-foreground',
  'primary-hover',
  'primary-active',
  'primary-text',
  'primary-subtle',
  'ring',
  'success',
  'warning',
  'danger',
  'destructive',
  'destructive-foreground',
  'market-up',
  'market-down',
];

type Pair = {
  label: string;
  fg: string;
  bg: string;
  min: number;
  /** Optional tinted background: `fg`-coloured overlay of this alpha on `bg`. */
  tint?: Partial<Record<Theme, number>>;
  themes?: Theme[];
};

// design.md「B. 對比表」
const PAIRS: Pair[] = [
  { label: 'foreground / background', fg: 'foreground', bg: 'background', min: 4.5 },
  { label: 'foreground / card', fg: 'foreground', bg: 'card', min: 4.5 },
  { label: 'foreground / hover', fg: 'foreground', bg: 'hover', min: 4.5 },
  { label: 'secondary-text / card', fg: 'secondary-text', bg: 'card', min: 4.5 },
  { label: 'muted-text / card', fg: 'muted-text', bg: 'card', min: 4.5 },
  { label: 'muted-text / background', fg: 'muted-text', bg: 'background', min: 4.5 },
  { label: 'muted-text / hover', fg: 'muted-text', bg: 'hover', min: 4.5 },
  { label: 'primary-foreground / primary', fg: 'primary-foreground', bg: 'primary', min: 4.5 },
  { label: 'primary-foreground / primary-hover', fg: 'primary-foreground', bg: 'primary-hover', min: 4.5 },
  { label: 'primary-foreground / primary-active', fg: 'primary-foreground', bg: 'primary-active', min: 4.5 },
  { label: 'primary-text / card', fg: 'primary-text', bg: 'card', min: 4.5 },
  { label: 'primary-text / primary-subtle', fg: 'primary-text', bg: 'primary-subtle', min: 4.5 },
  { label: 'ring / background', fg: 'ring', bg: 'background', min: 3 },
  { label: 'ring / card', fg: 'ring', bg: 'card', min: 3 },
  { label: 'input / card', fg: 'input', bg: 'card', min: 3 },
  { label: 'input / background', fg: 'input', bg: 'background', min: 3 },
  { label: 'market-up / card', fg: 'market-up', bg: 'card', min: 4.5 },
  { label: 'market-down / card', fg: 'market-down', bg: 'card', min: 4.5 },
  { label: 'market-up / background', fg: 'market-up', bg: 'background', min: 4.5 },
  { label: 'market-down / background', fg: 'market-down', bg: 'background', min: 4.5 },
  { label: 'success / card', fg: 'success', bg: 'card', min: 4.5 },
  { label: 'warning / card', fg: 'warning', bg: 'card', min: 4.5 },
  { label: 'danger / card', fg: 'danger', bg: 'card', min: 4.5 },
  { label: 'destructive-foreground / destructive', fg: 'destructive-foreground', bg: 'destructive', min: 4.5 },
  { label: 'market-down / market-down tint', fg: 'market-down', bg: 'card', min: 4.5, tint: { dark: 0.12, light: 0.08 } },
  { label: 'market-up / market-up tint', fg: 'market-up', bg: 'card', min: 4.5, tint: { light: 0.08 }, themes: ['light'] },
  { label: 'warning / warning tint', fg: 'warning', bg: 'card', min: 4.5, tint: { light: 0.08 }, themes: ['light'] },
];

const THEMES: Theme[] = ['dark', 'light'];

// spec.md「Example: Recommended brand values」與「Example: Market token values」
const EXPECTED_TRIPLETS: Array<[Theme, string, string]> = [
  ['dark', 'primary', '220 85% 64%'],
  ['dark', 'primary-foreground', '220 6% 7%'],
  ['dark', 'ring', '220 85% 64%'],
  ['dark', 'market-up', '145 55% 48%'],
  ['dark', 'market-down', '0 75% 64%'],
  ['light', 'primary', '222 72% 47%'],
  ['light', 'primary-foreground', '0 0% 100%'],
  ['light', 'ring', '222 72% 47%'],
  ['light', 'market-up', '145 70% 27%'],
  ['light', 'market-down', '0 72% 42%'],
];

describe('theme palette tokens', () => {
  it.each(EXPECTED_TRIPLETS)('%s --%s equals the documented value %s', (theme, name, expected) => {
    expect(triplet(theme, name).map((value, index) => (index === 0 ? `${value}` : `${value}%`)).join(' ')).toBe(expected);
  });

  it.each(THEMES)('defines every required token in the %s block', (theme) => {
    for (const name of REQUIRED_TOKENS) {
      expect(() => triplet(theme, name), `--${name}`).not.toThrow();
    }
  });

  it.each(THEMES)('keeps the %s brand hue out of the cyan and purple ranges', (theme) => {
    for (const name of ['primary', 'ring', 'primary-text', 'primary-hover', 'primary-active']) {
      const [hue] = triplet(theme, name);
      expect(hue >= 175 && hue <= 200, `--${name} hue ${hue}`).toBe(false);
      expect(hue >= 250 && hue <= 300, `--${name} hue ${hue}`).toBe(false);
    }
  });

  it.each(THEMES)('maps market-up to green and market-down to red in %s', (theme) => {
    const [upHue] = triplet(theme, 'market-up');
    const [downHue] = triplet(theme, 'market-down');
    expect(upHue >= 130 && upHue <= 160).toBe(true);
    expect(downHue <= 10 || downHue >= 350).toBe(true);
  });

  for (const theme of THEMES) {
    for (const pair of PAIRS) {
      if (pair.themes && !pair.themes.includes(theme)) continue;
      it(`${theme}: ${pair.label} >= ${pair.min}:1`, () => {
        const fg = rgb(theme, pair.fg);
        let bg = rgb(theme, pair.bg);
        const alpha = pair.tint?.[theme];
        if (alpha !== undefined) {
          bg = mix(fg, bg, alpha);
        }
        expect(contrast(fg, bg)).toBeGreaterThanOrEqual(pair.min);
      });
    }
  }
});
