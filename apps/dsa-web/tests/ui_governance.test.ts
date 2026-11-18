import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const srcRoot = join(process.cwd(), 'src');
const nativeTitlePattern = /<(button|a|input|textarea|select|div|span)\b[^>]*\btitle=/;
const inputTerminalPattern = /\binput-terminal\b/;
// Night desk: no translucent blurred surfaces anywhere in application source (TS/TSX and CSS).
const backdropPattern = /backdrop-(blur|filter)/;
// Neutral palette + single brand hue: no cyan/purple aliases, glows, decorative gradients or hard-coded hex colours.
const legacyPalettePattern =
  /\bcyan\b|-cyan\b|\bpurple\b|-purple\b|\bviolet\b|\bfuchsia\b|\bindigo\b|glow|bg-gradient|primary-gradient|drop-shadow-\[|rgba\(0, ?212, ?255|#00d4ff|#a855f7|hsl\(247 84%|hsl\(19[03] 100%|['"`]#[0-9a-fA-F]{3,8}['"`]/;

function collectSourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const fullPath = join(dir, entry);
    const stats = statSync(fullPath);

    if (stats.isDirectory()) {
      return collectSourceFiles(fullPath);
    }

    if (!/\.(ts|tsx)$/.test(fullPath)) {
      return [];
    }

    if (/\.test\.(ts|tsx)$/.test(fullPath)) {
      return [];
    }

    return [fullPath];
  });
}

const sourceFiles = collectSourceFiles(srcRoot);

/** Application `.tsx`/`.ts` sources plus `index.css`, as `{ path, content }` with `/` separators. */
function readSourceEntries(): Array<{ path: string; content: string }> {
  return [
    ...sourceFiles.map((filePath) => ({
      path: filePath.slice(srcRoot.length + 1).split('\\').join('/'),
      content: readFileSync(filePath, 'utf8'),
    })),
    { path: 'index.css', content: readFileSync(join(srcRoot, 'index.css'), 'utf8') },
  ];
}

/** index.css with the `:root` / `.dark` token blocks blanked out (those are covered by theme-palette-tokens.test.ts). */
function readStylesOutsideTokenBlocks(): string {
  const css = readFileSync(join(srcRoot, 'index.css'), 'utf8');
  return css.replace(/(^|\n)(:root|\.dark)\s*\{[\s\S]*?\n\}/g, (block) => block.replace(/[^\n]/g, ''));
}

function findLegacyPaletteViolations(): string[] {
  const violations: string[] = [];
  const check = (label: string, content: string) => {
    content.split('\n').forEach((line, index) => {
      const match = line.match(legacyPalettePattern);
      if (match) violations.push(`${label}:${index + 1} ${match[0]}`);
    });
  };
  for (const filePath of sourceFiles) {
    check(filePath.slice(srcRoot.length + 1), readFileSync(filePath, 'utf8'));
  }
  check('index.css', readStylesOutsideTokenBlocks());
  return violations;
}

function collectStyleFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      return collectStyleFiles(fullPath);
    }
    return /\.css$/.test(fullPath) ? [fullPath] : [];
  });
}

function findBackdropViolations(): string[] {
  const violations: string[] = [];
  for (const filePath of [...sourceFiles, ...collectStyleFiles(srcRoot)]) {
    readFileSync(filePath, 'utf8').split('\n').forEach((line, index) => {
      const match = line.match(backdropPattern);
      if (match) violations.push(`${filePath.slice(srcRoot.length + 1)}:${index + 1} ${match[0]}`);
    });
  }
  return violations;
}

export type AccentFillRule = {
  guardedPaths: RegExp[];
  pattern: RegExp;
  exempt?: ReadonlySet<string>;
};

/** `file:line match` for every line of a guarded file that matches the rule's pattern. */
export function findAccentFillViolations(
  files: Array<{ path: string; content: string }>,
  rule: AccentFillRule,
): string[] {
  const violations: string[] = [];
  for (const { path, content } of files) {
    if (rule.exempt?.has(path) || !rule.guardedPaths.some((pattern) => pattern.test(path))) {
      continue;
    }
    content.split('\n').forEach((line, index) => {
      const match = line.match(rule.pattern);
      if (match) violations.push(`${path}:${index + 1} ${match[0]}`);
    });
  }
  return violations;
}

// Night desk home: the selection hue only draws 1px lines (an ::after line via `after:bg-primary`
// is a line, not a fill), checkboxes use the neutral accent, and panels never use rounded-2xl.
const homeAccentFillPattern = /(?<!after:)(?<!before:)\bbg-primary\b|\baccent-primary\b|\brounded-2xl\b/;
const HOME_GUARDED_PATHS = [
  /^pages\/HomePage\.tsx$/,
  /^components\/home\//,
  /^components\/report\//,
  /^components\/history\//,
  /^components\/watchlist\//,
];
const HOME_ACCENT_RULE: AccentFillRule = {
  guardedPaths: HOME_GUARDED_PATHS,
  pattern: homeAccentFillPattern,
};

/** `file:line match` for every accent fill, primary accent or rounded-2xl in the home-route sources. */
export function findHomeAccentFillViolations(files: Array<{ path: string; content: string }>): string[] {
  return findAccentFillViolations(files, HOME_ACCENT_RULE);
}

// Night desk research pages (/chat, /decision-signals, /portfolio): no accent fills or tints, no
// large or arbitrary radii other than var(--radius), no glass surfaces, no resting shadows.
export const researchAccentFillPattern =
  /(?<!after:)(?<!before:)\bbg-primary\b|\baccent-primary\b|\bring-primary\b|\bborder-primary\/\d+|\brounded-(xl|2xl|3xl)\b|\brounded-\[(?!var\(--radius\))|\bglass-(card|panel)|\bshadow-(sm|md|lg|xl|2xl|card|soft-card)\b/;
/** Every source path of the research pages (used by the helper tests). */
const RESEARCH_SOURCE_PATHS = [
  /^pages\/ChatPage\.tsx$/,
  /^pages\/DecisionSignalsPage\.tsx$/,
  /^pages\/PortfolioPage\.tsx$/,
  /^components\/chat\//,
  /^components\/decision-signals\//,
];
/** Research page sources already migrated to the night desk; each migration task adds its paths. */
export const RESEARCH_GUARDED_PATHS: RegExp[] = [
  /^pages\/ChatPage\.tsx$/,
  /^components\/chat\//,
  /^pages\/DecisionSignalsPage\.tsx$/,
  /^components\/decision-signals\//,
  /^pages\/PortfolioPage\.tsx$/,
];

/** Tool page sources migrated to the night desk; each migration task adds its paths (reuses the research pattern). */
export const TOOLS_GUARDED_PATHS: RegExp[] = [
  /^pages\/StockScreeningPage\.tsx$/,
  /^pages\/BacktestPage\.tsx$/,
  /^pages\/AlertsPage\.tsx$/,
  /^components\/alerts\//,
  /^pages\/SettingsPage\.tsx$/,
  /^components\/settings\//,
  /^pages\/DataCenterPage\.tsx$/,
  /^pages\/TokenUsagePage\.tsx$/,
  /^pages\/LoginPage\.tsx$/,
  /^pages\/NotFoundPage\.tsx$/,
  /^components\/layout\/RouteBoundary\.tsx$/,
  /^components\/market-review\//,
];

const smallPxPattern = /\btext-\[(\d+(?:\.\d+)?)px\]/g;
const smallRemPattern = /\btext-\[(\d*\.?\d+)rem\]/g;
const smallCssPattern = /font-size:\s*(\d*\.?\d+)(px|rem)\b/g;

/**
 * `file:line match` for text below 11px: `text-xxs`, `text-[Npx]` (N<11) or `text-[Nrem]` (<0.6875rem)
 * in `.ts`/`.tsx` files (class constants such as `alertTable.ts` included), and `font-size` below 11px (or 0.6875rem) in `index.css`.
 */
export function findSmallTextViolations(files: Array<{ path: string; content: string }>): string[] {
  const violations: string[] = [];
  for (const { path, content } of files) {
    const lines = content.split('\n');
    if (path.endsWith('.css')) {
      lines.forEach((line, index) => {
        for (const match of line.matchAll(smallCssPattern)) {
          const px = match[2] === 'rem' ? Number(match[1]) * 16 : Number(match[1]);
          if (px < 11) violations.push(`${path}:${index + 1} ${match[0]}`);
        }
      });
      continue;
    }
    if (!/\.tsx?$/.test(path)) continue;
    lines.forEach((line, index) => {
      if (/\btext-xxs\b/.test(line)) violations.push(`${path}:${index + 1} text-xxs`);
      for (const match of line.matchAll(smallPxPattern)) {
        if (Number(match[1]) < 11) violations.push(`${path}:${index + 1} ${match[0]}`);
      }
      for (const match of line.matchAll(smallRemPattern)) {
        if (Number(match[1]) < 0.6875) violations.push(`${path}:${index + 1} ${match[0]}`);
      }
    });
  }
  return violations;
}

/** Index of the `>` closing a JSX opening tag that starts at `start`, skipping `{…}` expressions and strings. */
function findOpeningTagEnd(content: string, start: number): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = start; i < content.length; i += 1) {
    const char = content[i];
    if (quote) {
      if (char === quote && content[i - 1] !== '\\') quote = null;
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      quote = char;
    } else if (char === '{') {
      depth += 1;
    } else if (char === '}') {
      depth -= 1;
    } else if (char === '>' && depth === 0) {
      return i;
    }
  }
  return content.length;
}

/** `file:line <EmptyState` for every `<EmptyState …>` opening tag (multi-line) without `variant="desk"`. */
export function findDefaultEmptyStateCalls(files: Array<{ path: string; content: string }>): string[] {
  const violations: string[] = [];
  for (const { path, content } of files) {
    if (!path.endsWith('.tsx')) continue;
    const tagPattern = /<EmptyState\b/g;
    let match: RegExpExecArray | null;
    while ((match = tagPattern.exec(content)) !== null) {
      const end = findOpeningTagEnd(content, match.index + match[0].length);
      const tag = content.slice(match.index, end + 1);
      if (!/\bvariant="desk"/.test(tag)) {
        const line = content.slice(0, match.index).split('\n').length;
        violations.push(`${path}:${line} <EmptyState`);
      }
    }
  }
  return violations;
}


describe('web UI governance guards', () => {
  it('does not reintroduce native title attributes on common interactive elements', () => {
    const violations = sourceFiles.filter((filePath) => nativeTitlePattern.test(readFileSync(filePath, 'utf8')));
    expect(violations).toEqual([]);
  });

  it('keeps the neutral palette free of cyan/purple aliases, glows and decorative gradients', () => {
    expect(findLegacyPaletteViolations()).toEqual([]);
  });

  it('keeps backdrop blur and backdrop-filter out of application source', () => {
    expect(findBackdropViolations()).toEqual([]);
  });

  it('keeps input-terminal out of application source', () => {
    const violations = sourceFiles.filter((filePath) => inputTerminalPattern.test(readFileSync(filePath, 'utf8')));
    expect(violations).toEqual([]);
  });

  it('keeps accent fills, primary checkbox accents and rounded-2xl out of the home route', () => {
    const files = sourceFiles.map((filePath) => ({
      path: filePath.slice(srcRoot.length + 1).split('\\').join('/'),
      content: readFileSync(filePath, 'utf8'),
    }));
    expect(findHomeAccentFillViolations(files)).toEqual([]);
  });

  it('keeps accent fills, large radii, glass and resting shadows out of the migrated research pages', () => {
    const files = sourceFiles.map((filePath) => ({
      path: filePath.slice(srcRoot.length + 1).split('\\').join('/'),
      content: readFileSync(filePath, 'utf8'),
    }));
    expect(findAccentFillViolations(files, {
      guardedPaths: RESEARCH_GUARDED_PATHS,
      pattern: researchAccentFillPattern,
    })).toEqual([]);
  });

  it('reports a research page violation and allows selection lines', () => {
    const rule = { guardedPaths: RESEARCH_SOURCE_PATHS, pattern: researchAccentFillPattern };
    expect(findAccentFillViolations([
      { path: 'pages/PortfolioPage.tsx', content: 'a\nb\n<div className="h-full rounded-full bg-primary" />' },
    ], rule)).toEqual(['pages/PortfolioPage.tsx:3 bg-primary']);
    expect(findAccentFillViolations([
      { path: 'pages/ChatPage.tsx', content: 'className="after:bg-primary"' },
    ], rule)).toEqual([]);
    expect(findAccentFillViolations([
      { path: 'components/chat/X.tsx', content: 'rounded-[var(--radius)] shadow-none\nrounded-xl\nrounded-[1.25rem]\nglass-card\nshadow-2xl\nborder-primary/35\nring-primary' },
      { path: 'components/report/X.tsx', content: 'rounded-xl' },
    ], rule)).toEqual([
      'components/chat/X.tsx:2 rounded-xl',
      'components/chat/X.tsx:3 rounded-[',
      'components/chat/X.tsx:4 glass-card',
      'components/chat/X.tsx:5 shadow-2xl',
      'components/chat/X.tsx:6 border-primary/35',
      'components/chat/X.tsx:7 ring-primary',
    ]);
  });

  it('guards StockHistoryTrendDrawer without an exemption', () => {
    expect(findHomeAccentFillViolations([
      { path: 'components/history/StockHistoryTrendDrawer.tsx', content: '<div className="bg-primary/12" />' },
    ])).toEqual(['components/history/StockHistoryTrendDrawer.tsx:1 bg-primary']);
  });

  it('keeps accent fills, large radii, glass and resting shadows out of the migrated tool pages', () => {
    expect(findAccentFillViolations(readSourceEntries(), {
      guardedPaths: TOOLS_GUARDED_PATHS,
      pattern: researchAccentFillPattern,
    })).toEqual([]);
  });

  it('guards every tool page source path', () => {
    const samples = [
      'pages/StockScreeningPage.tsx', 'pages/BacktestPage.tsx', 'pages/SettingsPage.tsx', 'components/settings/X.tsx',
      'pages/AlertsPage.tsx', 'components/alerts/X.tsx', 'pages/DataCenterPage.tsx', 'pages/TokenUsagePage.tsx',
      'pages/LoginPage.tsx', 'pages/NotFoundPage.tsx', 'components/layout/RouteBoundary.tsx', 'components/market-review/X.tsx',
    ];
    expect(TOOLS_GUARDED_PATHS).toHaveLength(12);
    expect(samples.filter((path) => !TOOLS_GUARDED_PATHS.some((pattern) => pattern.test(path)))).toEqual([]);
  });

  it('reports a tool page violation with its file and line', () => {
    const rule = { guardedPaths: [/^pages\/TokenUsagePage\.tsx$/], pattern: researchAccentFillPattern };
    expect(findAccentFillViolations([
      { path: 'pages/TokenUsagePage.tsx', content: 'a\n<div className="h-full rounded-full bg-primary" />' },
    ], rule)).toEqual(['pages/TokenUsagePage.tsx:2 bg-primary']);
  });

  it('keeps text below 11px out of application source and the Tailwind font sizes', () => {
    expect(findSmallTextViolations(readSourceEntries())).toEqual([]);
    const tailwindConfig = readFileSync(join(process.cwd(), 'tailwind.config.js'), 'utf8');
    const fontSizes = /fontSize:\s*\{([^}]*)\}/.exec(tailwindConfig)?.[1] ?? '';
    const tooSmall = [...fontSizes.matchAll(/(\w+):\s*'(\d+(?:\.\d+)?)px'/g)].filter((match) => Number(match[2]) < 11);
    expect(tooSmall.map((match) => match[1])).toEqual([]);
  });

  it('reports small text with its file and line', () => {
    expect(findSmallTextViolations([
      { path: 'components/history/StockBarItem.tsx', content: 'a\nb\nc\nd\n<span className="text-[10px]" />' },
    ])).toEqual(['components/history/StockBarItem.tsx:5 text-[10px]']);
  });

  it.each([
    ['x.tsx', '<b className="text-[10px]" />', true],
    ['x.tsx', '<b className="text-[11px]" />', false],
    ['x.tsx', '<b className="text-xxs" />', true],
    ['x.tsx', '<b className="text-[0.625rem]" />', true],
    ['components/alerts/alertTable.ts', "export const CELL = 'text-[10px]';", true],
    ['index.css', '.a { font-size: 10px; }', true],
    ['index.css', '.a { font-size: 0.6875rem; }', false],
  ])('small text sizes: %s %s reported=%s', (path, content, reported) => {
    expect(findSmallTextViolations([{ path, content }]).length > 0).toBe(reported);
  });

  it('keeps default-variant EmptyState calls out of application source', () => {
    expect(findDefaultEmptyStateCalls(readSourceEntries())).toEqual([]);
  });

  it('parses multi-line EmptyState tags including JSX attribute values', () => {
    expect(findDefaultEmptyStateCalls([
      {
        path: 'pages/X.tsx',
        content: '<EmptyState\n  title="a"\n  action={<Button>go</Button>}\n/>\n<EmptyState\n  action={<b>x</b>}\n  variant="desk"\n/>',
      },
    ])).toEqual(['pages/X.tsx:1 <EmptyState']);
  });

  it('reports the file and line of a home accent fill', () => {
    expect(findHomeAccentFillViolations([
      { path: 'components/home/Example.tsx', content: 'const a = 1;\n<div className="bg-primary-subtle" />' },
      { path: 'components/report/Tabs.tsx', content: '<b className="after:bg-primary" />' },
      { path: 'pages/ChatPage.tsx', content: '<div className="bg-primary" />' },
    ])).toEqual(['components/home/Example.tsx:2 bg-primary']);
  });
});
