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
  'pressed',
  'secondary',
  'muted',
  'border',
  'input',
  'foreground',
  'secondary-text',
  'muted-text',
  'primary',
  'primary-text',
  'primary-subtle',
  'ring',
  'success',
  'warning',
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
  // Inverse primary button draws --background text on a --foreground fill.
  { label: 'background / foreground', fg: 'background', bg: 'foreground', min: 4.5 },
  { label: 'secondary-text / background', fg: 'secondary-text', bg: 'background', min: 4.5 },
  { label: 'secondary-text / hover', fg: 'secondary-text', bg: 'hover', min: 4.5 },
  { label: 'foreground / card', fg: 'foreground', bg: 'card', min: 4.5 },
  { label: 'foreground / hover', fg: 'foreground', bg: 'hover', min: 4.5 },
  { label: 'secondary-text / card', fg: 'secondary-text', bg: 'card', min: 4.5 },
  { label: 'muted-text / card', fg: 'muted-text', bg: 'card', min: 4.5 },
  { label: 'muted-text / background', fg: 'muted-text', bg: 'background', min: 4.5 },
  { label: 'muted-text / hover', fg: 'muted-text', bg: 'hover', min: 4.5 },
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
  { label: 'warning / background', fg: 'warning', bg: 'background', min: 4.5 },
  { label: 'success / background', fg: 'success', bg: 'background', min: 4.5 },
  { label: 'destructive / card', fg: 'destructive', bg: 'card', min: 4.5 },
  { label: 'destructive / background', fg: 'destructive', bg: 'background', min: 4.5 },
  { label: 'destructive / card', fg: 'destructive', bg: 'card', min: 4.5 },
  { label: 'destructive-foreground / destructive', fg: 'destructive-foreground', bg: 'destructive', min: 4.5 },
  // interaction-feedback: a pressed control keeps its label.
  { label: 'foreground / pressed', fg: 'foreground', bg: 'pressed', min: 4.5 },
  { label: 'secondary-text / pressed', fg: 'secondary-text', bg: 'pressed', min: 4.5 },
  // interaction-feedback: signed figures and status text appear on selected (--hover) rows.
  { label: 'success / hover', fg: 'success', bg: 'hover', min: 4.5 },
  { label: 'warning / hover', fg: 'warning', bg: 'hover', min: 4.5 },
  { label: 'destructive / hover', fg: 'destructive', bg: 'hover', min: 4.5 },
  { label: 'market-up / hover', fg: 'market-up', bg: 'hover', min: 4.5 },
  { label: 'market-down / hover', fg: 'market-down', bg: 'hover', min: 4.5 },
  { label: 'primary-text / hover', fg: 'primary-text', bg: 'hover', min: 4.5 },
  { label: 'ring / hover', fg: 'ring', bg: 'hover', min: 3 },
  { label: 'market-down / market-down tint', fg: 'market-down', bg: 'card', min: 4.5, tint: { dark: 0.12, light: 0.08 } },
  { label: 'market-up / market-up tint', fg: 'market-up', bg: 'card', min: 4.5, tint: { light: 0.08 }, themes: ['light'] },
  { label: 'warning / warning tint', fg: 'warning', bg: 'card', min: 4.5, tint: { light: 0.08 }, themes: ['light'] },
];

const THEMES: Theme[] = ['dark', 'light'];

// spec.md「Example: Surface and selection values」與「Example: Market token values」（夜盤 = .dark，日盤 = :root）
const EXPECTED_TRIPLETS: Array<[Theme, string, string]> = [
  ['dark', 'background', '240 4% 9%'],
  ['dark', 'card', '240 8% 7%'],
  ['dark', 'foreground', '240 5% 96%'],
  ['dark', 'primary', '213 63% 56%'],
  ['dark', 'ring', '213 63% 56%'],
  ['dark', 'market-up', '153 48% 47%'],
  ['dark', 'market-down', '350 73% 66%'],
  ['dark', 'hover', '240 4% 17%'],
  ['dark', 'pressed', '240 4% 21%'],
  ['dark', 'popover', '240 4% 10%'],
  ['dark', 'elevated', '240 4% 13%'],
  ['light', 'background', '240 5% 96%'],
  ['light', 'card', '0 0% 100%'],
  ['light', 'foreground', '240 6% 7%'],
  ['light', 'primary', '212 59% 45%'],
  ['light', 'ring', '212 59% 45%'],
  ['light', 'market-up', '152 71% 25%'],
  ['light', 'market-down', '352 64% 43%'],
  ['light', 'hover', '240 6% 88%'],
  ['light', 'pressed', '240 6% 84%'],
  ['light', 'popover', '0 0% 100%'],
  ['light', 'elevated', '0 0% 100%'],
];

const NEUTRAL_SURFACE_TOKENS = [
  'background', 'card', 'popover', 'elevated', 'hover', 'pressed', 'secondary', 'muted', 'border', 'input',
  'foreground', 'secondary-text', 'muted-text',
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
    for (const name of ['primary', 'ring', 'primary-text']) {
      const [hue] = triplet(theme, name);
      expect(hue >= 175 && hue <= 200, `--${name} hue ${hue}`).toBe(false);
      expect(hue >= 250 && hue <= 300, `--${name} hue ${hue}`).toBe(false);
    }
  });

  it.each(THEMES)('keeps the %s selection hue within 205–220 degrees', (theme) => {
    for (const name of ['primary', 'ring', 'primary-text', 'primary-subtle']) {
      const [hue] = triplet(theme, name);
      expect(hue >= 205 && hue <= 220, `--${name} hue ${hue}`).toBe(true);
    }
  });

  it.each(THEMES)('keeps %s surfaces and text neutral (saturation at most 8%)', (theme) => {
    for (const name of NEUTRAL_SURFACE_TOKENS) {
      const [, saturation] = triplet(theme, name);
      expect(saturation, `--${name} saturation`).toBeLessThanOrEqual(8);
    }
  });

  it('draws night cards darker than the page and day cards lighter than the page', () => {
    expect(triplet('dark', 'card')[2]).toBeLessThan(triplet('dark', 'background')[2]);
    expect(triplet('light', 'card')[2]).toBeGreaterThan(triplet('light', 'background')[2]);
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

describe('night desk typography and inverse primary action', () => {
  const stack = (name: string) =>
    (css.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1] ?? '').split(',').map((part) => part.trim().replace(/"/g, ''));

  it('orders the body stack Public Sans → PingFang TC → Microsoft JhengHei → Noto Sans TC → … sans-serif', () => {
    const body = stack('font-sans-stack');
    expect(body.slice(0, 4)).toEqual(['Public Sans', 'PingFang TC', 'Microsoft JhengHei', 'Noto Sans TC']);
    expect(body[body.length - 1]).toBe('sans-serif');
  });

  it('starts the figure stack with IBM Plex Mono and ends with monospace', () => {
    const mono = stack('font-mono-stack');
    expect(mono[0]).toBe('IBM Plex Mono');
    expect(mono[mono.length - 1]).toBe('monospace');
  });

  it('makes .font-mono tabular', () => {
    expect(css).toMatch(/\.font-mono\s*\{\s*font-variant-numeric:\s*tabular-nums;/);
  });

  it.each(['.btn-primary'])('draws %s as an inverse neutral button', (selector) => {
    const block = css.match(new RegExp(`\\${selector} \\{([^}]*)\\}`))?.[1] ?? '';
    expect(block).toContain('background: hsl(var(--foreground))');
    expect(block).toContain('color: hsl(var(--background))');
    expect(block).not.toContain('--primary');
  });
});


describe('status badges on hovered rows', () => {
  // Badge text sits on the row itself (no fill), so it must clear 4.5:1 on --card and on --hover.
  const BADGE_TEXT: Array<[Theme, string, string, number, number]> = [
    ['light', 'success', 'success', 4.77, 6.37],
    ['light', 'warning', 'warning', 4.73, 6.31],
    ['light', 'danger', 'destructive', 4.78, 6.37],
    ['dark', 'success', 'success', 5.36, 7.06],
    ['dark', 'warning', 'warning', 6.36, 8.38],
    ['dark', 'danger', 'destructive', 4.61, 6.08],
  ];

  it.each(BADGE_TEXT)('%s %s badge text (--%s) clears 4.5:1 on --hover (%s) and --card (%s)', (theme, _variant, token, onHover, onCard) => {
    const text = rgb(theme, token);
    const hover = contrast(text, rgb(theme, 'hover'));
    const card = contrast(text, rgb(theme, 'card'));
    expect(hover).toBeGreaterThanOrEqual(4.5);
    expect(card).toBeGreaterThanOrEqual(4.5);
    expect(Math.abs(hover - onHover)).toBeLessThanOrEqual(0.05);
    expect(Math.abs(card - onCard)).toBeLessThanOrEqual(0.05);
  });

  it.each(['light', 'dark'] as const)('%s neutral badge text (--secondary-text) clears 4.5:1 on --hover and --card', (theme) => {
    const text = rgb(theme, 'secondary-text');
    expect(contrast(text, rgb(theme, 'hover'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(text, rgb(theme, 'card'))).toBeGreaterThanOrEqual(4.5);
  });
});

describe('links and menu selection on neutral rows', () => {
  it.each(['light', 'dark'] as const)('%s text links (--primary-text) clear 4.5:1 on --card, --hover and --background', (theme) => {
    for (const bg of ['card', 'hover', 'background']) {
      expect(contrast(rgb(theme, 'primary-text'), rgb(theme, bg))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(['light', 'dark'] as const)('%s highlighted menu option (--hover) is distinguishable from --popover', (theme) => {
    const popover = rgb(theme, 'popover');
    const highlighted = rgb(theme, 'hover');
    expect(contrast(highlighted, popover)).toBeGreaterThanOrEqual(1.2);
    // The highlighted option's text keeps AA contrast on its fill.
    expect(contrast(rgb(theme, 'foreground'), highlighted)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(rgb(theme, 'secondary-text'), highlighted)).toBeGreaterThanOrEqual(4.5);
  });
});

// interaction-feedback「夜盤與日盤的 hover／pressed 數值」: hover must read on every surface it sits on,
// pressed must read as one step deeper than hover, and hover must never equal a resting surface.
describe('hover and pressed surface steps', () => {
  const HOVER_STEPS: Array<{ against: string; min: number }> = [
    { against: 'card', min: 1.2 },
    { against: 'background', min: 1.2 },
    { against: 'popover', min: 1.2 },
    { against: 'elevated', min: 1.1 },
  ];

  for (const theme of THEMES) {
    for (const { against, min } of HOVER_STEPS) {
      it(`${theme}: --hover / --${against} >= ${min}`, () => {
        const ratio = contrast(rgb(theme, 'hover'), rgb(theme, against));
        expect(ratio, `--hover vs --${against} (${theme}) = ${ratio.toFixed(3)}`).toBeGreaterThanOrEqual(min);
      });
    }

    it(`${theme}: --pressed / --hover >= 1.1`, () => {
      const ratio = contrast(rgb(theme, 'pressed'), rgb(theme, 'hover'));
      expect(ratio, `--pressed vs --hover (${theme}) = ${ratio.toFixed(3)}`).toBeGreaterThanOrEqual(1.1);
    });

    it(`${theme}: --hover differs from --popover and --elevated`, () => {
      const hover = triplet(theme, 'hover').join(' ');
      for (const other of ['popover', 'elevated']) {
        expect(triplet(theme, other).join(' '), `--hover and --${other} (${theme}) share one value`).not.toBe(hover);
      }
    });
  }

  it('places --pressed on the far side of --hover from --card', () => {
    // Night: card is darker, so pressed is lighter than hover. Day: card is lighter, so pressed is darker.
    expect(triplet('dark', 'pressed')[2]).toBeGreaterThan(triplet('dark', 'hover')[2]);
    expect(triplet('light', 'pressed')[2]).toBeLessThan(triplet('light', 'hover')[2]);
  });
});

// interaction-feedback spec examples (web-visual-theme「Selected computed ratios」「Market token values」
// 「Measured contrast of badge text」「Interaction token values and steps」, web-report-workspace highlight table):
// the documented numbers must match what the tokens compute, within ±0.05.
describe('documented interaction-feedback contrast examples', () => {
  const SPEC_EXAMPLES: Array<{ fg: string; bg: string; dark: number; light: number }> = [
    { fg: 'foreground', bg: 'card', dark: 17.27, light: 18.89 },
    { fg: 'muted-text', bg: 'hover', dark: 4.61, light: 4.61 },
    { fg: 'secondary-text', bg: 'pressed', dark: 4.99, light: 5.07 },
    { fg: 'foreground', bg: 'pressed', dark: 11.40, light: 12.76 },
    { fg: 'market-down', bg: 'hover', dark: 4.61, light: 4.78 },
    { fg: 'market-up', bg: 'hover', dark: 5.36, light: 4.77 },
    { fg: 'ring', bg: 'hover', dark: 3.94, light: 3.89 },
    { fg: 'input', bg: 'card', dark: 3.90, light: 3.61 },
    { fg: 'market-up', bg: 'card', dark: 7.06, light: 6.37 },
    { fg: 'market-down', bg: 'card', dark: 6.08, light: 6.37 },
    { fg: 'success', bg: 'hover', dark: 5.36, light: 4.77 },
    { fg: 'success', bg: 'card', dark: 7.06, light: 6.37 },
    { fg: 'warning', bg: 'hover', dark: 6.36, light: 4.73 },
    { fg: 'warning', bg: 'card', dark: 8.38, light: 6.31 },
    { fg: 'destructive', bg: 'hover', dark: 4.61, light: 4.78 },
    { fg: 'destructive', bg: 'card', dark: 6.08, light: 6.37 },
    { fg: 'hover', bg: 'card', dark: 1.32, light: 1.33 },
    { fg: 'hover', bg: 'background', dark: 1.26, light: 1.22 },
    { fg: 'hover', bg: 'popover', dark: 1.23, light: 1.33 },
    { fg: 'hover', bg: 'elevated', dark: 1.15, light: 1.33 },
    { fg: 'pressed', bg: 'hover', dark: 1.15, light: 1.11 },
  ];

  for (const { fg, bg, dark, light } of SPEC_EXAMPLES) {
    for (const [theme, expected] of [['dark', dark], ['light', light]] as const) {
      it(`${theme}: --${fg} / --${bg} = ${expected.toFixed(2)} (±0.05)`, () => {
        const ratio = contrast(rgb(theme, fg), rgb(theme, bg));
        expect(Math.abs(ratio - expected), `computed ${ratio.toFixed(3)}`).toBeLessThanOrEqual(0.05);
      });
    }
  }
});

// web-visual-theme「Disabled controls show why」: a disabled button (opacity 0.5 over its surface) keeps
// its label at 3:1 or more against its own composited fill.
describe('disabled button legibility (opacity-50)', () => {
  const DISABLED_OPACITY = 0.5;
  /** Label vs fill after the whole button is composited at `opacity` over `surface`. */
  const disabledContrast = (label: Rgb, fill: Rgb, surface: Rgb) => contrast(
    mix(label, surface, DISABLED_OPACITY),
    mix(fill, surface, DISABLED_OPACITY),
  );

  for (const theme of THEMES) {
    for (const surface of ['card', 'background']) {
      it(`${theme}: disabled primary (--background on --foreground) on --${surface} >= 3:1`, () => {
        const ratio = disabledContrast(rgb(theme, 'background'), rgb(theme, 'foreground'), rgb(theme, surface));
        expect(ratio, ratio.toFixed(3)).toBeGreaterThanOrEqual(3);
      });

      it(`${theme}: disabled outline (--foreground on transparent) on --${surface} >= 3:1`, () => {
        const ratio = disabledContrast(rgb(theme, 'foreground'), rgb(theme, surface), rgb(theme, surface));
        expect(ratio, ratio.toFixed(3)).toBeGreaterThanOrEqual(3);
      });
    }
  }

  it('flags a too-light day --input (240 3% 70%) as below 3:1 against --background', () => {
    // Spec scenario「A token edit that breaks contrast fails the test」: the helper must reject it.
    const ratio = contrast(hslToRgb([240, 3, 70]), rgb('light', 'background'));
    expect(ratio).toBeLessThan(3);
    expect(contrast(rgb('light', 'input'), rgb('light', 'background'))).toBeGreaterThanOrEqual(3);
  });

  it('flags a disabled label that would fade below 3:1', () => {
    // A mid-gray label on the day card drops under 3:1 once halved, so the helper is not vacuous.
    const ratio = disabledContrast(hslToRgb([240, 3, 60]), rgb('light', 'card'), rgb('light', 'card'));
    expect(ratio).toBeLessThan(3);
  });
});
