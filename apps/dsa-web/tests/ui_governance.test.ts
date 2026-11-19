import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUTTON_VARIANT_CLASSES } from '../src/components/common/Button';
import { SHELL_SLOT_BUTTON_CLASS } from '../src/components/layout/shellSlotStyles';
import { EMOJI_PATTERN } from '../src/utils/reportMarks';

const srcRoot = join(process.cwd(), 'src');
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

const smallPxPattern = /\btext-\[(?:length:)?(\d+(?:\.\d+)?)px\]/g;
const smallRemPattern = /\btext-\[(?:length:)?(\d*\.?\d+)rem\]/g;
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


// ===================== App-wide night desk contract (night-desk-contract) =====================

type SourceEntry = { path: string; content: string };

/** Floating component files: the only `.tsx` files allowed to cast a shadow. */
const FLOATING_SHADOW_FILES = new Set([
  'components/common/Drawer.tsx',
  'components/common/ConfirmDialog.tsx',
  'components/common/Tooltip.tsx',
  'components/StockAutocomplete/SuggestionsList.tsx',
  'components/layout/MobileTabBar.tsx',
  'components/theme/ThemeToggle.tsx',
  'components/i18n/UiLanguageToggle.tsx',
  'components/layout/DesktopUpdateIndicator.tsx',
  'components/market-review/MarketReviewRegionSelector.tsx',
  'components/settings/SettingsAlert.tsx',
  'components/settings/SettingsHelpButton.tsx',
  'components/common/ToastViewport.tsx',
]);
/** The largest allocation bar is the chart's main data series, the only allowed `bg-primary` fill. */
const PRIMARY_FILL_FILES = new Set(['components/common/AllocationBarList.tsx']);

/** Start of a class token (after whitespace, a quote, a brace or a paren) plus its variant prefixes. */
/**
 * Start of a class token (after whitespace, a quote, a brace or a paren) plus its variant prefixes
 * (`hover:`, `md:`, `min-[1180px]:`, `[&>svg]:`, `data-[state=open]:`, `group-hover/x:`), and an
 * optional `!` important marker.
 */
const TOKEN = String.raw`(?<=^|[\s'"\x60{(,])((?:[\w[\]().%&/=>*_~+#!@-]+:)*)!?`;
const END = String.raw`(?![\w-])`;
const primaryFillPattern = new RegExp(String.raw`${TOKEN}(?:bg-primary(?:-subtle|-hover|-active|-text)?(?:\/\d+)?|bg-\[[^\]\s]*--primary[^\]\s]*\])${END}`, 'g');
const primaryAccentPattern = new RegExp(String.raw`${TOKEN}(?:accent-primary|accent-\[[^\]\s]*--primary[^\]\s]*\]|ring-primary|border-primary\/\d+)${END}`, 'g');
const radiusPattern = new RegExp(String.raw`${TOKEN}rounded(?:-[trblse]{1,2})?-(?:xl|2xl|3xl|\[(?!var\(--radius\)\]|2px\])[^\]]*\])${END}`, 'g');
const glassPattern = new RegExp(String.raw`${TOKEN}glass-(?:card|panel)(?:-lg)?${END}`, 'g');
/** Resting shadow utilities; an arbitrary `shadow-[…]` / `[box-shadow:…]` is allowed only when every layer is `inset`. */
const restingShadowUtilityPattern = new RegExp(String.raw`${TOKEN}(?:shadow(?:-(?:sm|md|lg|xl|2xl|card|soft-card(?:-strong)?|\[([^\]\s]*)\]))?|\[box-shadow:([^\]\s]*)\])${END}`, 'g');
const missingDashPattern = /(['"])--?\1/g;
/** Inline style shadows and radii bypass the utility checks; only floating files may set a shadow. */
const inlineShadowPattern = /\bboxShadow:\s*(['"`])((?:(?!\1).)*)\1/g;
const inlineRadiusPattern = /\bborderRadius:\s*([^,}\n]+)/g;
/** Names the night desk removed; reintroducing any of them fails (spec "Legacy tokens, classes, and components removed"). */
export const FORBIDDEN_LEGACY_NAMES = /--settings-|--chat-avatar-|--shell-sidebar-border|--nav-indicator-|--surface-[123]\b|--overlay-(?:hover|selected)\b|shadow-soft-card|\bglass-card\b|\bglass-panel\b|terminal-card-hover|home-accent-|dashboard-card/;

const STRING_OP_BEFORE_DASH = /(?:\.(?:replace|replaceAll)\([^)]*,\s*|\.(?:split|join|replaceAll|startsWith|endsWith|includes)\(\s*)$/;
const COMMENT_LINE = /^\s*(?:\/\/|\/?\*)/;

/** True when every comma-separated layer of an arbitrary shadow value starts with `inset`. */
function isInsetOnly(value: string): boolean {
  return value.split(',').every((layer) => /^inset[_\s]/.test(layer.trim()));
}

/** The utility a TOKEN match names, without its variant prefixes (`hover:`, `md:`) or `!` marker. */
function utilityName(match: RegExpMatchArray): string {
  return match[0].slice(match[1].length).replace(/^!/, '');
}

/** The tag text with every `{…}` expression removed (string literals inside are skipped too). */
function topLevelAttributes(tag: string): string {
  let depth = 0;
  let quote: string | null = null;
  let out = '';
  for (const char of tag) {
    if (quote) {
      if (char === quote) quote = null;
      if (depth === 0) out += char;
      continue;
    }
    if (char === '{') depth += 1;
    else if (char === '}') depth -= 1;
    else if (depth === 0) {
      if (char === '"' || char === "'") quote = char;
      out += char;
    } else if (char === '"' || char === "'" || char === '`') quote = char;
  }
  return out;
}

function lineOf(content: string, index: number): number {
  return content.slice(0, index).split('\n').length;
}

/**
 * `file:line match` for every night desk violation in application `.ts`/`.tsx` sources:
 * selection-hue fills and tints, large or arbitrary radii, glass, resting shadows, text below 11px,
 * `<EmptyState variant|icon>`, native `title=` on intrinsic elements, and `'--'` missing values.
 */
export function findNightDeskViolations(files: SourceEntry[]): string[] {
  const violations: string[] = [];
  for (const { path, content } of files) {
    if (!/\.tsx?$/.test(path)) continue;
    const lines = content.split('\n');
    lines.forEach((line, index) => {
      const at = `${path}:${index + 1}`;
      // Comment lines describe rules ("never casts a shadow"); they are not class lists.
      if (COMMENT_LINE.test(line)) return;
      const report = (pattern: RegExp) => {
        for (const match of line.matchAll(pattern)) violations.push(`${at} ${utilityName(match)}`);
      };
      if (!PRIMARY_FILL_FILES.has(path)) {
        for (const match of line.matchAll(primaryFillPattern)) {
          if (!/(^|:)(after|before):/.test(match[1])) violations.push(`${at} ${utilityName(match)}`);
        }
      }
      report(primaryAccentPattern);
      report(radiusPattern);
      report(glassPattern);
      if (!FLOATING_SHADOW_FILES.has(path)) {
        for (const match of line.matchAll(restingShadowUtilityPattern)) {
          const arbitrary = match[2] ?? match[3];
          if (arbitrary !== undefined && isInsetOnly(arbitrary)) continue;
          violations.push(`${at} ${utilityName(match)}`);
        }
        for (const match of line.matchAll(inlineShadowPattern)) {
          if (!/^none$/.test(match[2]) && !isInsetOnly(match[2])) violations.push(`${at} boxShadow`);
        }
      }
      for (const match of line.matchAll(inlineRadiusPattern)) {
        if (!/^(['"`])?(?:var\(--radius\)|2px|9999px|50%)\1?\s*$|^0\s*$/.test(match[1].trim())) violations.push(`${at} borderRadius`);
      }
      for (const match of line.matchAll(missingDashPattern)) {
        // A dash used as a string-operation argument (`replace(x, '-')`, `split('-')`) is not a display value.
        if (STRING_OP_BEFORE_DASH.test(line.slice(0, match.index))) continue;
        violations.push(`${at} ${match[0]}`);
      }
      const legacy = line.match(FORBIDDEN_LEGACY_NAMES);
      if (legacy && !violations.includes(`${at} ${legacy[0]}`)) violations.push(`${at} ${legacy[0]}`);
    });
    violations.push(...findSmallTextViolations([{ path, content }]));
    if (!path.endsWith('.tsx')) continue;
    const emptyStatePattern = /<EmptyState\b/g;
    let match: RegExpExecArray | null;
    while ((match = emptyStatePattern.exec(content)) !== null) {
      const tag = content.slice(match.index, findOpeningTagEnd(content, match.index + match[0].length) + 1);
      // Only the tag's own attributes count: `action={<Button variant="primary">}` is not an EmptyState prop.
      const prop = /\s(variant|icon)=/.exec(topLevelAttributes(tag));
      if (prop) violations.push(`${path}:${lineOf(content, match.index)} <EmptyState ${prop[1]}`);
    }
    const intrinsicPattern = /(?<![\w$.])<([a-z][\w-]*)(?=[\s/>])/g;
    while ((match = intrinsicPattern.exec(content)) !== null) {
      const start = match.index + match[0].length;
      const end = findOpeningTagEnd(content, start);
      const tag = content.slice(start, end);
      const title = /(?:^|\s)title=/.exec(tag);
      if (title) violations.push(`${path}:${lineOf(content, start + title.index)} <${match[1]} title=`);
    }
  }
  return violations;
}

const FLOATING_SELECTOR_PATTERN = /tooltip|popover|menu|dropdown|dialog|drawer|suggestion|toast/;
const INTERACTION_STATE_PATTERN = /:(hover|focus|focus-visible|focus-within|active)\b/;
const cssTintPattern = /--primary-subtle|hsl\(var\(--primary\)\s*\//;

/** Declared values of every custom property in a stylesheet. */
function customPropertyValues(css: string): Map<string, string[]> {
  const values = new Map<string, string[]>();
  for (const match of css.matchAll(/(?:^|[\s;{])(--[\w-]+)\s*:\s*([^;}]+)/g)) {
    values.set(match[1], [...(values.get(match[1]) ?? []), match[2].trim()]);
  }
  return values;
}

/** True when a box-shadow value draws elevation (not `none`, not an `inset` line), resolving `var()`. */
function isElevationShadow(value: string, values: Map<string, string[]>, seen = new Set<string>()): boolean {
  const trimmed = value.trim();
  if (/^(none|inset\b)/.test(trimmed) || trimmed === '') return false;
  const ref = /^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/.exec(trimmed);
  if (!ref) return true;
  const [, name, fallback] = ref;
  if (seen.has(name)) return false;
  seen.add(name);
  const declared = values.get(name);
  if (!declared) return fallback ? isElevationShadow(fallback, values, seen) : false;
  return declared.some((declaredValue) => isElevationShadow(declaredValue, values, seen));
}

/**
 * `index.css:line selector match` for stylesheet rules that break the night desk contract:
 * text below 11px, selection-hue tints outside the `:root`/`.dark` token blocks, and resting
 * elevation shadows on non-floating, non-interaction-state rules.
 */
export function findCssContractViolations(css: string): string[] {
  const values = customPropertyValues(css);
  const violations: string[] = [];
  css.split('\n').forEach((text, index) => {
    const legacy = text.match(FORBIDDEN_LEGACY_NAMES);
    if (legacy) violations.push(`index.css:${index + 1} ${legacy[0]}`);
  });
  for (const { selector, body, line } of parseCssRules(css)) {
    const name = selector.replace(/\s+/g, ' ');
    for (const match of body.matchAll(/font-size:\s*(\d*\.?\d+)(px|rem)\b/g)) {
      const px = match[2] === 'rem' ? Number(match[1]) * 16 : Number(match[1]);
      if (px < 11) violations.push(`index.css:${line} ${name} ${match[0]}`);
    }
    // Token blocks define the palette; `::selection` paints the text selection, not an element background.
    if (name === ':root' || name === '.dark' || name === '::selection') continue;
    for (const declaration of body.matchAll(/(background(?:-color)?|border(?:-[\w-]+)?)\s*:\s*([^;]+)/g)) {
      const tint = declaration[2].match(cssTintPattern);
      if (tint) violations.push(`index.css:${line} ${name} ${tint[0]}`);
    }
    if (name.split(',').every((part) => /:hover\b/.test(part))) {
      // Rows, cards and controls never move on hover, and hover never draws a selection-hue edge.
      const moved = body.match(/transform:\s*(?!none\b)[^;]+/);
      if (moved) violations.push(`index.css:${line} ${name} ${moved[0].trim()}`);
      for (const declaration of body.matchAll(/border(?:-[\w-]+)?\s*:\s*([^;]+)/g)) {
        if (/--primary\b|--border-accent\b/.test(declaration[1])) violations.push(`index.css:${line} ${name} hover primary border`);
      }
    }
    if (INTERACTION_STATE_PATTERN.test(name) || FLOATING_SELECTOR_PATTERN.test(name)) continue;
    for (const shadow of body.matchAll(/box-shadow:\s*([^;]+)/g)) {
      if (isElevationShadow(shadow[1], values)) violations.push(`index.css:${line} ${name} box-shadow`);
    }
  }
  return violations;
}

/** Regexes for the class prefixes that source builds through template literals (`chat-progress-dot-${state}`). */
function templateClassPrefixes(sources: string): string[] {
  return [...new Set([...sources.matchAll(/([A-Za-z][\w-]*-)\$\{/g)].map((match) => match[1]))];
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function usedAsWord(name: string, haystack: string): boolean {
  return new RegExp(`(?<![\\w-])${escapeRegExp(name)}(?![\\w-])`).test(haystack);
}

/**
 * Names of the custom properties and class selectors in `index.css` that nothing uses.
 * A property is used through `var(<name>)` in the stylesheet or by name in a source; a class is
 * used when a source names it or builds it from a template-literal prefix.
 */
export function findUnusedTokensAndClasses(css: string, sources: string[]): string[] {
  const joined = sources.join('\n');
  const unused: string[] = [];
  const declared = [...new Set([...css.matchAll(/(?:^|[\s;{])(--[\w-]+)\s*:/g)].map((match) => match[1]))];
  for (const name of declared) {
    const viaVar = new RegExp(`var\\(\\s*${escapeRegExp(name)}(?![\\w-])`).test(css);
    if (!viaVar && !usedAsWord(name, joined)) unused.push(name);
  }
  const prefixes = templateClassPrefixes(joined);
  const classes = new Set<string>();
  for (const { selector } of parseCssRules(css)) {
    if (selector.startsWith('@')) continue;
    for (const match of selector.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) classes.add(match[1]);
  }
  for (const name of classes) {
    if (usedAsWord(name, joined)) continue;
    if (prefixes.some((prefix) => name.startsWith(prefix))) continue;
    unused.push(`.${name}`);
  }
  return unused;
}

type TailwindTheme = Record<string, unknown>;

/** Flattened Tailwind color keys (`primary`, `primary-hover`, `muted-text`). */
function flattenColorKeys(colors: Record<string, unknown>): string[] {
  return Object.entries(colors).flatMap(([key, value]) => (
    value && typeof value === 'object'
      ? Object.keys(value as Record<string, unknown>).map((sub) => (sub === 'DEFAULT' ? key : `${key}-${sub}`))
      : [key]
  ));
}

const COLOR_UTILITIES = 'bg|text|border(?:-[trblxyse])?|ring(?:-offset)?|outline|fill|stroke|from|via|to|divide|placeholder|accent|caret|decoration|shadow';
const SPACING_UTILITIES = '-?(?:p|px|py|pt|pr|pb|pl|ps|pe|m|mx|my|mt|mr|mb|ml|ms|me|w|h|min-w|min-h|max-w|max-h|size|gap|gap-x|gap-y|inset|inset-x|inset-y|top|right|bottom|left|start|end|space-x|space-y|translate-x|translate-y|scroll-m|scroll-p|basis)';

/** `theme.extend.<group>.<key>` for every custom Tailwind key that no source or stylesheet uses. */
export function findUnusedTailwindKeys(extend: TailwindTheme, sources: string[]): string[] {
  const joined = sources.join('\n');
  const uses = (utilities: string, key: string) => new RegExp(
    `(?<![\\w-])(?:${utilities})-${escapeRegExp(key)}(?:\\/[\\d.]+)?(?![\\w-])`,
  ).test(joined);
  const groups: Array<[string, string, string[]]> = [
    ['colors', COLOR_UTILITIES, flattenColorKeys((extend.colors ?? {}) as Record<string, unknown>)],
    ['borderColor', 'border(?:-[trblxyse])?', Object.keys(extend.borderColor ?? {})],
    ['backgroundColor', 'bg', Object.keys(extend.backgroundColor ?? {})],
    ['boxShadow', 'shadow', Object.keys(extend.boxShadow ?? {})],
    ['borderRadius', 'rounded(?:-[trblse]{1,2})?', Object.keys(extend.borderRadius ?? {})],
    ['fontFamily', 'font', Object.keys(extend.fontFamily ?? {})],
    ['fontSize', 'text', Object.keys(extend.fontSize ?? {})],
    ['spacing', SPACING_UTILITIES, Object.keys(extend.spacing ?? {})],
    ['animation', 'animate', Object.keys(extend.animation ?? {})],
  ];
  const unused = groups.flatMap(([group, utilities, keys]) => (
    keys.filter((key) => !uses(utilities, key)).map((key) => `theme.extend.${group}.${key}`)
  ));
  const animationValues = Object.values((extend.animation ?? {}) as Record<string, string>).join(' ');
  for (const key of Object.keys(extend.keyframes ?? {})) {
    if (!usedAsWord(key, animationValues) && !usedAsWord(key, joined)) unused.push(`theme.extend.keyframes.${key}`);
  }
  return unused;
}

const TAILWIND_PALETTE = /^(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}$/;
/** Non-color values of the `bg-`, `text-` and `border-` utility families. */
const NON_COLOR_VALUES = new Set([
  'transparent', 'current', 'inherit', 'black', 'white', 'none', 'color',
  // text
  'xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl', 'left', 'center', 'right', 'justify', 'start', 'end',
  'wrap', 'nowrap', 'balance', 'pretty', 'ellipsis', 'clip',
  // bg
  'fixed', 'local', 'scroll', 'cover', 'contain', 'auto', 'top', 'bottom', 'no-repeat', 'repeat', 'repeat-x', 'repeat-y',
  'clip-border', 'clip-padding', 'clip-content', 'clip-text', 'origin-border', 'origin-padding', 'origin-content',
  'left-top', 'left-bottom', 'right-top', 'right-bottom', 'blend-normal', 'blend-multiply',
  // border
  '0', '2', '4', '8', 'x', 'y', 't', 'b', 'l', 'r', 's', 'e', 'x-0', 'y-0', 't-0', 'b-0', 'l-0', 'r-0', 's-0', 'e-0',
  't-2', 'b-2', 'l-2', 'r-2', 'x-2', 'y-2', 'l-4', 'b-4', 't-4',
  'solid', 'dashed', 'dotted', 'double', 'hidden', 'collapse', 'separate', 'spacing-0',
]);

/**
 * `bg-x` / `text-x` / `border-x` color classes used in source whose color is defined nowhere:
 * not a Tailwind theme color, not a default palette color, and not a class in `index.css`.
 * Such a class silently renders nothing (for example `bg-surface`).
 */
export function findUndefinedColorClasses(files: SourceEntry[], extend: TailwindTheme, css: string): string[] {
  const colors = new Set([
    ...flattenColorKeys((extend.colors ?? {}) as Record<string, unknown>),
    ...Object.keys(extend.borderColor ?? {}),
    ...Object.keys(extend.backgroundColor ?? {}),
    ...Object.keys(extend.fontSize ?? {}),
  ]);
  const cssClasses = new Set([...css.matchAll(/\.((?:bg|text|border)-[\w-]+)/g)].map((match) => match[1]));
  const pattern = new RegExp(String.raw`${TOKEN}((?:bg|text|border(?:-[trblxyse])?)-([a-z][a-z0-9-]*))(?:\/[\d.]+)?${END}`, 'g');
  const found: string[] = [];
  for (const { path, content } of files) {
    content.split('\n').forEach((line, index) => {
      if (COMMENT_LINE.test(line)) return;
      for (const match of line.matchAll(pattern)) {
        const [, , utility, value] = match;
        if (colors.has(value) || NON_COLOR_VALUES.has(value) || TAILWIND_PALETTE.test(value) || cssClasses.has(utility)) continue;
        if (/^(?:opacity|gradient|\[)/.test(value) || /^(?:x|y|t|b|l|r|s|e)-/.test(value) && colors.has(value.slice(2))) continue;
        found.push(`${path}:${index + 1} ${utility}`);
      }
    });
  }
  return found;
}

/** Keys of the `zh` table in `uiText.ts`. */
function uiTextKeys(uiTextSource: string): string[] {
  const block = /const zh = \{([\s\S]*?)\n\}(?: as const)?;/.exec(uiTextSource)?.[1] ?? '';
  return [...block.matchAll(/^\s*'([^']+)':/gm)].map((match) => match[1]);
}

/** Regexes for keys built at run time: `` `layout.route.${id}.title` `` and `'prefix.' + x`. */
function dynamicKeyPatterns(sources: string): RegExp[] {
  const patterns: RegExp[] = [];
  for (const match of sources.matchAll(/`([^`]*\$\{[^`]*)`/g)) {
    const parts = match[1].split(/\$\{[^}]*\}/);
    const statics = parts.join('');
    // The leading literal must name a key namespace (`layout.route.`), so `${base}.${suffix}` is not a key.
    if (!/^[A-Za-z][\w-]*\./.test(parts[0]) || !/^[\w.-]+$/.test(statics)) continue;
    patterns.push(new RegExp(`^${parts.map(escapeRegExp).join('[\\w.-]+')}$`));
  }
  for (const match of sources.matchAll(/(['"])([\w-]+(?:\.[\w-]+)*\.)\1\s*\+/g)) {
    patterns.push(new RegExp(`^${escapeRegExp(match[2])}`));
  }
  return patterns;
}

/** `zh` keys of `uiText.ts` that no application source names as a quoted literal or builds from a template. */
export function findUnusedUiTextKeys(uiTextSource: string, sources: string[]): string[] {
  const joined = sources.join('\n');
  const patterns = dynamicKeyPatterns(joined);
  return uiTextKeys(uiTextSource).filter((key) => {
    const quoted = new RegExp(`(['"\`])${escapeRegExp(key)}\\1`);
    return !quoted.test(joined) && !patterns.some((pattern) => pattern.test(key));
  });
}

type CssRule = { selector: string; body: string; line: number };

/** Innermost `selector { body }` rules of a stylesheet (comments removed, @media bodies included). */
export function parseCssRules(css: string): CssRule[] {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
  const rules: CssRule[] = [];
  const rulePattern = /([^{}]+)\{([^{}]*)\}/g;
  let match: RegExpExecArray | null;
  while ((match = rulePattern.exec(withoutComments)) !== null) {
    const selector = match[1].trim();
    const line = withoutComments.slice(0, match.index + match[1].length).split('\n').length;
    rules.push({ selector, body: match[2], line });
  }
  return rules;
}



// ===================== Interaction feedback contract (interaction-feedback) =====================

/** `index.css:line message` when the base layer lacks the pointer-cursor or the not-allowed rule. */
export function findCursorBaseRuleViolations(css: string): string[] {
  const violations: string[] = [];
  const baseRules = parseCssRules(css).filter(({ line }) => {
    const before = css.split('\n').slice(0, line).join('\n');
    const opened = before.lastIndexOf('@layer base');
    return opened >= 0;
  });
  const pointer = baseRules.find(({ selector, body }) => /cursor:\s*pointer/.test(body) && /\bbutton\b/.test(selector) && /a\[href\]/.test(selector) && /\[role="tab"\]/.test(selector));
  if (!pointer) violations.push('index.css base layer: no `cursor: pointer` rule for button, [role="tab"] and a[href]');
  const notAllowed = baseRules.find(({ selector, body }) => /cursor:\s*not-allowed/.test(body) && /:disabled/.test(selector) && /\[aria-disabled="true"\]/.test(selector));
  if (!notAllowed) violations.push('index.css base layer: no `cursor: not-allowed` rule for :disabled and [aria-disabled="true"]');
  return violations;
}

/** Names of the class lists that lack a pressed (`active:` background or border) utility. */
export function findMissingPressedStyles(classLists: Record<string, string>): string[] {
  return Object.entries(classLists)
    .filter(([, classes]) => !/(?:^|\s)active:(?:bg|border)-/.test(classes))
    .map(([name]) => name);
}

const disabledPointerEventsPattern = new RegExp(String.raw`${TOKEN}pointer-events-none${END}`, 'g');
const cursorBlockPattern = new RegExp(String.raw`${TOKEN}cursor-(?:default|auto)${END}`, 'g');
const tabRolePattern = /\brole(?:=|:\s*)["'{]*tab["'}]/;

/**
 * `file:line match` for interaction-feedback violations in application sources:
 * a `disabled:` variant combined with `pointer-events-none` on one button tag or class line,
 * `cursor-default` / `cursor-auto` on an element with an `onClick` handler, and a `role="tab"`
 * rendered outside the shared UnderlineTabs.
 */
export function findInteractionFeedbackViolations(files: SourceEntry[]): string[] {
  const violations: string[] = [];
  for (const { path, content } of files) {
    if (!/\.tsx?$/.test(path)) continue;
    content.split('\n').forEach((line, index) => {
      if (COMMENT_LINE.test(line)) return;
      const at = `${path}:${index + 1}`;
      for (const match of line.matchAll(disabledPointerEventsPattern)) {
        if (/(^|:)disabled:/.test(match[1]) || /\bdisabled:/.test(line)) violations.push(`${at} ${match[0].trim()}`);
      }
      if (path !== 'components/common/UnderlineTabs.tsx' && tabRolePattern.test(line)) violations.push(`${at} role="tab"`);
    });
    if (!path.endsWith('.tsx')) continue;
    const tagPattern = /<([A-Za-z][\w.]*)(?=[\s/>])/g;
    let match: RegExpExecArray | null;
    while ((match = tagPattern.exec(content)) !== null) {
      const start = match.index + match[0].length;
      const tag = content.slice(start, findOpeningTagEnd(content, start));
      if (!/\sonClick=/.test(tag)) continue;
      for (const cursor of tag.matchAll(cursorBlockPattern)) {
        violations.push(`${path}:${lineOf(content, start + (cursor.index ?? 0))} ${cursor[0].trim()}`);
      }
    }
  }
  return violations;
}

/** The `background` / `background-color` value a rule body declares, if any. */
function declaredBackground(body: string): string | null {
  return /background(?:-color)?\s*:\s*([^;]+)/.exec(body)?.[1].trim() ?? null;
}

/**
 * `index.css:line selector` for a selectable-item class (name contains item, row or category, with a
 * `-selected` or `[aria-pressed="true"]` sibling rule) whose `:hover` rule paints the same background
 * as its selected rule.
 */
export function findHoverLikeSelectionViolations(css: string): string[] {
  const rules = parseCssRules(css).filter(({ selector }) => !selector.startsWith('@'));
  const violations: string[] = [];
  for (const { selector, body, line } of rules) {
    for (const part of selector.split(',').map((piece) => piece.trim())) {
      const hovered = /^\.([\w-]*(?:item|row|category)[\w-]*)(?:[^\s,]*):hover\b/.exec(part);
      if (!hovered) continue;
      const name = hovered[1];
      const hoverBackground = declaredBackground(body);
      if (!hoverBackground) continue;
      const selectedRule = rules.find(({ selector: other }) => other.split(',').some((piece) => {
        const trimmed = piece.trim();
        return !/:hover\b/.test(trimmed) && (trimmed.startsWith(`.${name}-selected`) || trimmed.startsWith(`.${name}[aria-pressed="true"]`));
      }));
      if (selectedRule && declaredBackground(selectedRule.body) === hoverBackground) {
        violations.push(`index.css:${line} ${part}`);
      }
    }
  }
  return violations;
}

describe('web UI governance guards', () => {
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


});

const contractCss = readFileSync(join(srcRoot, 'index.css'), 'utf8');
const contractSourceEntries = readSourceEntries().filter(({ path }) => /\.tsx?$/.test(path));
const tailwindConfigSource = readFileSync(join(process.cwd(), 'tailwind.config.js'), 'utf8');
const indexHtmlSource = readFileSync(join(process.cwd(), 'index.html'), 'utf8');
const censusSources = [...contractSourceEntries.map(({ content }) => content), tailwindConfigSource, indexHtmlSource];
const UI_TEXT_TABLE_FILES = /^i18n\/(uiText\.ts|uiText\.zhTW\.generated\.ts|zhTwOverrides\.ts|zhTwInline\.generated\.ts)$/;
const uiTextSources = contractSourceEntries.filter(({ path }) => !UI_TEXT_TABLE_FILES.test(path)).map(({ content }) => content);
const uiTextSource = readFileSync(join(srcRoot, 'i18n', 'uiText.ts'), 'utf8');


describe('app-wide night desk contract', () => {
  it('finds no night desk violation in any application source file', () => {
    expect(findNightDeskViolations(contractSourceEntries)).toEqual([]);
  });

  it('finds no tint, resting shadow or small text in index.css', () => {
    expect(findCssContractViolations(contractCss)).toEqual([]);
  });

  it('leaves no unused custom property or class in index.css', () => {
    expect(findUnusedTokensAndClasses(contractCss, censusSources)).toEqual([]);
  });

  it('leaves no unused custom Tailwind key', async () => {
    const { default: config } = await import('../tailwind.config.js');
    expect(findUnusedTailwindKeys(config.theme.extend, [...censusSources, contractCss])).toEqual([]);
  });

  it('uses no undefined bg-/text-/border- color class', async () => {
    const { default: config } = await import('../tailwind.config.js');
    expect(findUndefinedColorClasses(contractSourceEntries, config.theme.extend, contractCss)).toEqual([]);
  });

  it('leaves no unused uiText key', () => {
    expect(findUnusedUiTextKeys(uiTextSource, uiTextSources)).toEqual([]);
  });

  it('keeps the form control font reset in the base layer', () => {
    expect(contractCss).toMatch(/@layer base \{\s*button,\s*input,\s*select,\s*textarea \{\s*font: inherit;\s*\}\s*\}/);
  });

  it('reports a violation on a page that had no guard before', () => {
    expect(findNightDeskViolations([
      { path: 'components/run-flow/RunFlowGraph.tsx', content: 'a\nb\nc\n<div className="px-3 py-2 shadow-soft-card" />' },
    ])).toEqual(['components/run-flow/RunFlowGraph.tsx:4 shadow-soft-card']);
  });

  it('passes the allowed forms', () => {
    expect(findNightDeskViolations([
      { path: 'pages/HomePage.tsx', content: '<div className="after:bg-primary rounded-[var(--radius)]" />' },
      { path: 'components/common/Drawer.tsx', content: '<div className="shadow-2xl" />' },
    ])).toEqual([]);
  });

  it.each([
    ['components/run-flow/RunFlowEventList.tsx', '<b className="bg-primary" />', true],
    ['components/common/AllocationBarList.tsx', '<b className="bg-primary" />', false],
    ['pages/SettingsPage.tsx', '<b className="before:bg-primary" />', false],
    ['components/theme/ThemeToggle.tsx', '<b className="bg-primary-subtle" />', true],
    ['components/history/StockHistoryTrendDrawer.tsx', '<p className="truncate" title={title}>', true],
    ['components/report/KLineChart.tsx', '<b className="rounded-[2px]" />', false],
    ['components/common/Loading.tsx', '<b className="shadow-soft-card" />', true],
    ['components/common/Tooltip.tsx', '<b className="shadow-[0_8px_24px_rgba(0,0,0,0.2)]" />', false],
    ['pages/PortfolioPage.tsx', "const v = x ?? null ? x : '--';", true],
    ['pages/AlertsPage.tsx', '<EmptyState variant="desk" title="a" />', true],
  ])('guard decision: %s %s reported=%s', (path, content, reported) => {
    expect(findNightDeskViolations([{ path, content }]).length > 0).toBe(reported);
  });

  it('ignores variant props of elements nested in an EmptyState action', () => {
    expect(findNightDeskViolations([{
      path: 'pages/X.tsx',
      content: '<EmptyState\n  title="a"\n  action={<Button variant="primary" onClick={() => go({ x: 1 })}>go</Button>}\n/>',
    }])).toEqual([]);
  });

  it.each([
    ['important prefix', '<b className="!bg-primary" />', 'bg-primary'],
    ['data-state variant', '<b className="data-[state=open]:bg-primary-subtle" />', 'bg-primary-subtle'],
    ['arbitrary child variant', '<b className="[&>svg]:shadow-lg" />', 'shadow-lg'],
    ['bare shadow', '<b className="px-2 shadow" />', 'shadow'],
    ['mixed arbitrary shadow', '<b className="shadow-[inset_0_1px_0_red,0_2px_4px_black]" />', 'shadow-[inset_0_1px_0_red,0_2px_4px_black]'],
    ['arbitrary box-shadow property', '<b className="[box-shadow:0_2px_4px_black]" />', '[box-shadow:0_2px_4px_black]'],
    ['inline boxShadow', "<b style={{ boxShadow: '0 2px 4px black' }} />", 'boxShadow'],
    ['inline borderRadius', "<b style={{ borderRadius: '12px' }} />", 'borderRadius'],
    ['arbitrary primary fill', '<b className="bg-[hsl(var(--primary)/0.1)]" />', 'bg-[hsl(var(--primary)/0.1)]'],
    ['primary text fill', '<b className="bg-primary-text" />', 'bg-primary-text'],
    ['arbitrary primary accent', '<input className="accent-[hsl(var(--primary))]" />', 'accent-[hsl(var(--primary))]'],
    ['length-typed small text', '<b className="text-[length:10px]" />', 'text-[length:10px]'],
    ['single dash missing value', "const v = x ?? '-';", "'-'"],
    ['legacy name', '<b className="terminal-card-hover" />', 'terminal-card-hover'],
  ])('reports %s', (_label, content, match) => {
    expect(findNightDeskViolations([{ path: 'components/x/Y.tsx', content }])).toEqual([`components/x/Y.tsx:1 ${match}`]);
  });

  it.each([
    ['inset-only arbitrary shadow', '<b className="shadow-[inset_0_1px_0_red]" />'],
    ['inline inset shadow', "<b style={{ boxShadow: 'inset 0 1px 0 red' }} />"],
    ['inline radius token', "<b style={{ borderRadius: 'var(--radius)' }} />"],
    ['dash as a string-operation argument', "const slug = name.replace(/\\s+/g, '-').split('-');"],
    ['comment mentioning a shadow', '// cards never cast a shadow'],
    ['shadow-none', '<b className="shadow-none" />'],
  ])('allows %s', (_label, content) => {
    expect(findNightDeskViolations([{ path: 'components/x/Y.tsx', content }])).toEqual([]);
  });

  it('reports a hover lift and a hover primary edge in index.css but not a selected row line', () => {
    const css = [
      '.a:hover { transform: translateY(-1px); }',
      '.b:hover { border-color: var(--border-accent); }',
      '.row-selected, .row-selected:hover { border-left-color: hsl(var(--primary)); }',
      '.c { --glass: 1; }',
      '.glass-card { color: red; }',
    ].join('\n');
    expect(findCssContractViolations(css)).toEqual([
      'index.css:5 glass-card',
      'index.css:1 .a:hover transform: translateY(-1px)',
      'index.css:2 .b:hover hover primary border',
    ]);
  });

  it('reports a color class that nothing defines', () => {
    const files = [{ path: 'pages/X.tsx', content: '<b className="bg-surface text-secondary-text border-input bg-red-500 text-sm bg-card/60" />' }];
    expect(findUndefinedColorClasses(files, { colors: { card: 'x', input: 'y' } }, '.text-secondary-text { color: red; }')).toEqual([
      'pages/X.tsx:1 bg-surface',
    ]);
  });

  it('reads multi-line tags for EmptyState props and native titles', () => {
    expect(findNightDeskViolations([{
      path: 'pages/X.tsx',
      content: '<EmptyState\n  title="a"\n  action={<Button title="x">go</Button>}\n/>\n<EmptyState\n  title="b"\n  icon={<Inbox />}\n/>\n<td\n  className="x"\n  title={t}\n>',
    }])).toEqual(['pages/X.tsx:5 <EmptyState icon', 'pages/X.tsx:11 <td title=']);
  });

  it('reports hover shadows, arbitrary radii and tints with their variant stripped', () => {
    expect(findNightDeskViolations([{
      path: 'components/x/Y.tsx',
      content: '<b className="hover:shadow-lg md:rounded-xl rounded-[1.35rem] hover:bg-primary/10 ring-primary border-primary/40 glass-card shadow-[inset_0_1px_0_red] rounded-t-[var(--radius)]" />',
    }])).toEqual([
      'components/x/Y.tsx:1 hover:bg-primary/10'.replace('hover:', ''),
      'components/x/Y.tsx:1 ring-primary',
      'components/x/Y.tsx:1 border-primary/40',
      'components/x/Y.tsx:1 rounded-xl',
      'components/x/Y.tsx:1 rounded-[1.35rem]',
      'components/x/Y.tsx:1 glass-card',
      'components/x/Y.tsx:1 shadow-lg',
    ]);
  });

  it('reports index.css small text, tints and resting shadows, and allows floating and interaction rules', () => {
    const css = [
      ':root {\n  --primary-subtle: 1;\n  --rest: 0 1px 2px black;\n  --flat: none;\n}',
      '.a { font-size: 10px; }',
      '.b { background: hsl(var(--primary) / 0.1); }',
      '.c { box-shadow: var(--rest); }',
      '.d { box-shadow: var(--flat); }',
      '.e:hover { box-shadow: 0 0 0 1px red; }',
      '.f-tooltip { box-shadow: 0 8px 24px black; }',
      '.g { box-shadow: inset 0 1px 0 red; }',
      '::selection { background-color: hsl(var(--primary-subtle)); }',
    ].join('\n');
    expect(findCssContractViolations(css)).toEqual([
      'index.css:6 .a font-size: 10px',
      'index.css:7 .b hsl(var(--primary) /',
      'index.css:8 .c box-shadow',
    ]);
  });

  it('reports an unused token', () => {
    expect(findUnusedTokensAndClasses(':root {\n  --chat-avatar-ai-bg: 1;\n  --used: 2;\n}\n.x { color: var(--used); }', ['className="x"'])).toEqual([
      '--chat-avatar-ai-bg',
    ]);
  });

  it('counts a template-literal class as used', () => {
    expect(findUnusedTokensAndClasses('.chat-progress-dot-running { color: red; }\n.unused-one { color: red; }', [
      'const c = `chat-progress-dot-${state}`;',
    ])).toEqual(['.unused-one']);
  });

  it('reports unused Tailwind keys by group', () => {
    expect(findUnusedTailwindKeys({
      colors: { primary: { DEFAULT: 'x', subtle: 'y' }, dim: 'z' },
      boxShadow: { 'soft-card': 'x' },
      borderRadius: { lg: 'x', xl: 'y' },
      animation: { 'fade-in': 'fadeIn 1s' },
      keyframes: { fadeIn: {}, floatIn: {} },
    }, ['<b className="hover:text-primary rounded-lg animate-fade-in" />'])).toEqual([
      'theme.extend.colors.primary-subtle',
      'theme.extend.colors.dim',
      'theme.extend.boxShadow.soft-card',
      'theme.extend.borderRadius.xl',
      'theme.extend.keyframes.floatIn',
    ]);
  });

  it('reports unused uiText keys and honours template-built keys', () => {
    const table = "const zh = {\n  'a.used': 'x',\n  'a.route.home.title': 'x',\n  'a.route.home.description': 'x',\n  'a.unused': 'x',\n} as const;";
    expect(findUnusedUiTextKeys(table, ["t('a.used')", 't(`a.route.${id}.title`)', 'const k = `${base}.${suffix}`;'])).toEqual([
      'a.route.home.description',
      'a.unused',
    ]);
  });
});


describe('interaction feedback contract', () => {
  it('keeps the pointer and not-allowed cursor rules in the base layer', () => {
    expect(findCursorBaseRuleViolations(contractCss)).toEqual([]);
  });

  it('scopes the :active pressed fallback away from inline text links and rendered prose', () => {
    const fallback = parseCssRules(contractCss).find(({ selector, body }) => /:active\s*$/.test(selector) && /background-color:\s*hsl\(var\(--pressed\)\)/.test(body));
    expect(fallback, 'pressed fallback rule').toBeDefined();
    const selector = fallback!.selector.replace(/\s+/g, ' ');
    // Every a[href] in the fallback is narrowed to control-like boxes; a bare `a[href]` would paint prose links.
    expect(selector.match(/a\[href\](?!:is\()/g) ?? []).toEqual([]);
    expect(selector).toMatch(/a\[href\]:is\([^)]*\.inline-flex/);
    expect(selector).toMatch(/:not\(:where\([^)]*\.prose[^)]*\) \*\)/);
    // Each selector in the list (controls, control-like links) keeps the prose exclusion.
    const parts = selector.split(/,\s*(?=:is\(|a\[href\])/);
    expect(parts.length).toBeGreaterThanOrEqual(2);
    for (const part of parts) expect(part, part).toMatch(/:not\(:where\([^)]*\.prose[^)]*\) \*\):active$/);
  });

  it('limits Button and shell slot hover fills to enabled controls', () => {
    for (const [name, classes] of Object.entries({ ...BUTTON_VARIANT_CLASSES, SHELL_SLOT_BUTTON_CLASS })) {
      const hover = classes.split(/\s+/).filter((token) => token.includes('hover:'));
      expect(hover.length, name).toBeGreaterThan(0);
      expect(hover.filter((token) => !token.startsWith('enabled:hover:')), name).toEqual([]);
    }
  });

  it('gives every Button variant and the shell slot button a pressed (active:) background or border', () => {
    expect(findMissingPressedStyles({ ...BUTTON_VARIANT_CLASSES, SHELL_SLOT_BUTTON_CLASS })).toEqual([]);
  });

  it('finds no blocked cursor, disabled pointer-events-none or stray role="tab" in any application source', () => {
    expect(findInteractionFeedbackViolations(contractSourceEntries)).toEqual([]);
  });

  it('never paints a hovered selectable item like the selected one in index.css', () => {
    expect(findHoverLikeSelectionViolations(contractCss)).toEqual([]);
  });

  it('reports a base layer without the cursor rules', () => {
    expect(findCursorBaseRuleViolations('@layer base {\n  body { margin: 0; }\n}')).toEqual([
      'index.css base layer: no `cursor: pointer` rule for button, [role="tab"] and a[href]',
      'index.css base layer: no `cursor: not-allowed` rule for :disabled and [aria-disabled="true"]',
    ]);
  });

  it('reports a variant that lost its pressed style', () => {
    expect(findMissingPressedStyles({
      ghost: 'border border-transparent hover:bg-hover',
      outline: 'border border-input hover:bg-hover active:bg-pressed',
      slot: 'rounded-full active:border-foreground/40',
    })).toEqual(['ghost']);
  });

  it('reports a button that blocks its cursor with file and line', () => {
    expect(findInteractionFeedbackViolations([{
      path: 'components/x/Y.tsx',
      content: 'a\n<button className="px-2 disabled:pointer-events-none disabled:opacity-50" />',
    }])).toEqual(['components/x/Y.tsx:2 disabled:pointer-events-none']);
  });

  it('reports cursor-default on a clickable element but not on a static one', () => {
    expect(findInteractionFeedbackViolations([{
      path: 'components/x/Y.tsx',
      content: '<div className="cursor-default">static</div>\n<button\n  type="button"\n  className="absolute inset-0 cursor-default"\n  onClick={close}\n/>',
    }])).toEqual(['components/x/Y.tsx:4 cursor-default']);
  });

  it('reports a role="tab" rendered outside UnderlineTabs', () => {
    expect(findInteractionFeedbackViolations([
      { path: 'pages/X.tsx', content: 'a\nb\n<button role="tab" aria-selected={x} />' },
      { path: 'components/common/UnderlineTabs.tsx', content: "role: 'tab'," },
    ])).toEqual(['pages/X.tsx:3 role="tab"']);
  });

  it('reports a hover painted like the selected row and names the :hover rule', () => {
    const css = [
      '.home-history-item { background: hsl(var(--card)); }',
      '.home-history-item:hover { background: hsl(var(--hover)); }',
      '.home-history-item-selected { background: hsl(var(--hover)); border-left-color: hsl(var(--primary)); }',
      '.settings-category:hover { outline: 1px solid hsl(var(--input)); }',
      '.settings-category[aria-pressed="true"] { background: hsl(var(--hover)); }',
    ].join('\n');
    expect(findHoverLikeSelectionViolations(css)).toEqual(['index.css:2 .home-history-item:hover']);
  });
});

// ---------------------------------------------------------------------------
// Emoji and icon tiles (report-native-marks)
// ---------------------------------------------------------------------------

/**
 * Application `.ts`/`.tsx` under src without tests, plus generated tables and index.css. UI text
 * sources (`i18n/uiText.ts`, `locales/*.ts`, `*.generated.ts`) are included on purpose: their strings
 * reach the screen.
 */
function collectMarkSourceEntries(): Array<{ path: string; content: string }> {
  const walk = (dir: string): string[] => readdirSync(dir).flatMap((entry) => {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      return entry === '__tests__' ? [] : walk(fullPath);
    }
    return /\.tsx?$/.test(entry) && !/\.test\.tsx?$/.test(entry) ? [fullPath] : [];
  });
  return [
    ...walk(srcRoot).map((filePath) => ({
      path: filePath.slice(srcRoot.length + 1).split('\\').join('/'),
      content: readFileSync(filePath, 'utf8'),
    })),
    { path: 'index.css', content: readFileSync(join(srcRoot, 'index.css'), 'utf8') },
  ];
}

// The one matcher the renderer uses, so the guard and the cleanup agree on what an emoji is.
const ESCAPED_EMOJI_PATTERN = /\\u\{(?:1F[0-9A-Fa-f]{3}|2[67][0-9A-Fa-f]{2})\}|\\u(?:2[67][0-9A-Fa-f]{2}|D83[C-E])/g;
const MATCHER_MODULE = 'utils/reportMarks.ts';

function findEmojiLiterals(entries: Array<{ path: string; content: string }>): string[] {
  const violations: string[] = [];
  for (const { path, content } of entries) {
    content.split('\n').forEach((line, index) => {
      for (const match of line.matchAll(new RegExp(EMOJI_PATTERN.source, 'gu'))) {
        violations.push(`${path}:${index + 1} ${match[1]}`);
      }
      if (path !== MATCHER_MODULE) {
        for (const match of line.matchAll(ESCAPED_EMOJI_PATTERN)) {
          violations.push(`${path}:${index + 1} ${match[0]}`);
        }
      }
    });
  }
  return violations;
}

const TILE_TONES = 'success|warning|danger|destructive|primary|market-up|market-down';
const ICON_TILE_BACKGROUND = new RegExp(String.raw`^bg-(?:(?:${TILE_TONES})\/(?:\d+|\[[^\]]+\])|\[[^\]]*--(?:${TILE_TONES})\b[^\]]*\/[^\]]*\])$`);
const SIZE_VALUE = String.raw`(\d+(?:\.\d+)?|\[[^\]]+\])`;
const stringLiteralPattern = /(['"`])((?:(?!\1)[^\\]|\\.)*)\1/g;

/** A class list that draws an icon tile: equal fixed square + centered content + translucent status / selection fill. */
function isIconTileClassList(classes: string): boolean {
  const unprefixed = classes.split(/\s+/).filter((token) => token && !token.includes(':') === true || /^\[[^\]]*\]$/.test(token));
  const tokens = new Set(unprefixed.filter((token) => !/^[a-z-]+:/.test(token)));
  const heights = [...tokens].map((token) => new RegExp(`^h-${SIZE_VALUE}$`).exec(token)?.[1]).filter(Boolean);
  const square = [...tokens].some((token) => new RegExp(`^size-${SIZE_VALUE}$`).test(token))
    || heights.some((height) => tokens.has(`w-${height}`));
  const centered = (tokens.has('items-center') && tokens.has('justify-center'))
    || tokens.has('place-items-center') || tokens.has('place-content-center');
  return square && centered && [...tokens].some((token) => ICON_TILE_BACKGROUND.test(token));
}

/** Index just past the bracket that closes the one at `start` (`(` / `{`), skipping string literals. */
function closingIndex(content: string, start: number): number {
  const open = content[start];
  const close = open === '(' ? ')' : '}';
  let depth = 0;
  for (let index = start; index < content.length; index += 1) {
    const char = content[index];
    if (char === '"' || char === "'" || char === '`') {
      const end = content.indexOf(char, index + 1);
      index = end === -1 ? content.length : end;
      continue;
    }
    if (char === open) depth += 1;
    if (char === close) {
      depth -= 1;
      if (depth === 0) return index + 1;
    }
  }
  return content.length;
}

/** Class expressions: every string literal inside one `className={…}`, `cn(…)` / `clsx(…)` call, or a lone literal. */
function classExpressions(content: string): Array<{ index: number; classes: string }> {
  const expressions: Array<{ index: number; classes: string }> = [];
  const covered: Array<[number, number]> = [];
  for (const match of content.matchAll(/\bclassName=\{|\b(?:cn|clsx|twMerge)\(/g)) {
    const start = (match.index ?? 0) + match[0].length - 1;
    if (covered.some(([from, to]) => start > from && start < to)) continue;
    const end = closingIndex(content, start);
    const body = content.slice(start, end);
    const classes = [...body.matchAll(stringLiteralPattern)].map((literal) => literal[2]).join(' ');
    expressions.push({ index: match.index ?? 0, classes });
    covered.push([start, end]);
  }
  for (const match of content.matchAll(stringLiteralPattern)) {
    const index = match.index ?? 0;
    if (!covered.some(([start, end]) => index > start && index < end)) {
      expressions.push({ index, classes: match[2] });
    }
  }
  return expressions;
}

function findIconTiles(entries: Array<{ path: string; content: string }>): string[] {
  const violations: string[] = [];
  for (const { path, content } of entries) {
    if (!/\.tsx?$/.test(path)) continue;
    for (const { index, classes } of classExpressions(content)) {
      if (isIconTileClassList(classes)) {
        violations.push(`${path}:${lineOf(content, index)} ${classes.replace(/\s+/g, ' ').trim()}`);
      }
    }
  }
  return violations;
}

describe('no emoji or icon tiles in application source (spec: No emoji or icon tiles in application source)', () => {
  const entries = collectMarkSourceEntries();

  it('scans uiText, locales, generated tables, components and index.css but not tests', () => {
    const paths = entries.map((entry) => entry.path);
    expect(paths).toContain('i18n/uiText.ts');
    expect(paths).toContain('i18n/uiText.zhTW.generated.ts');
    expect(paths).toContain('utils/reportMarks.ts');
    expect(paths).toContain('index.css');
    expect(paths.some((path) => path.startsWith('locales/'))).toBe(true);
    expect(paths.some((path) => path.includes('__tests__') || /\.test\./.test(path))).toBe(false);
  });

  it('finds no emoji literal in any application source', () => {
    expect(findEmojiLiterals(entries)).toEqual([]);
  });

  it('finds no icon tile in any application source', () => {
    expect(findIconTiles(entries)).toEqual([]);
  });

  it('reports an emoji literal in a component with file, line and character', () => {
    expect(findEmojiLiterals([
      { path: 'components/report/X.tsx', content: 'a\n<span>\u2705 通過</span>' },
    ])).toEqual(['components/report/X.tsx:2 \u2705']);
  });

  it('reports emoji in generated tables and in index.css content', () => {
    expect(findEmojiLiterals([
      { path: 'i18n/uiText.zhTW.generated.ts', content: '"a": "\u{1F680} 上線",' },
      { path: 'index.css', content: '.x::before { content: "\u26A0\uFE0F"; }' },
    ])).toEqual(['i18n/uiText.zhTW.generated.ts:1 \u{1F680}', 'index.css:1 \u26A0\uFE0F']);
  });

  it('accepts escaped matchers only in the matcher module and keeps text symbols', () => {
    expect(findEmojiLiterals([
      { path: 'utils/reportMarks.ts', content: "'\\u{2705}': 'pass',\nconst note = '© 2026 → ↑ ➜ ①';" },
    ])).toEqual([]);
    expect(findEmojiLiterals([
      { path: 'components/x/Y.tsx', content: "const pass = '\\u{2705}';\nconst rocket = '\\uD83D\\uDE80';" },
    ])).toEqual(['components/x/Y.tsx:1 \\u{2705}', 'components/x/Y.tsx:2 \\uD83D']);
  });

  it('reports an icon tile with file and line', () => {
    expect(findIconTiles([{
      path: 'components/report/X.tsx',
      content: 'a\n<div className="flex h-8 w-8 items-center justify-center rounded-[var(--radius)] bg-success/10">',
    }])).toEqual(['components/report/X.tsx:2 flex h-8 w-8 items-center justify-center rounded-[var(--radius)] bg-success/10']);
  });

  it.each([
    ['size-N with a market tone', "cn('size-6 items-center justify-center bg-market-up/15')"],
    ['a multi-line cn() call', "<div\n  className={cn(\n    'flex h-10 w-10',\n    'items-center justify-center',\n    active && 'text-x',\n    'bg-warning/10',\n  )}\n/>"],
    ['an arbitrary opacity', '<b className="flex h-8 w-8 items-center justify-center bg-danger/[0.12]" />'],
    ['an arbitrary hsl fill', '<b className="flex h-8 w-8 items-center justify-center bg-[hsl(var(--success)/.1)]" />'],
    ['grid place-items-center', '<b className="grid h-9 w-9 place-items-center bg-primary/10" />'],
    ['arbitrary square sizes', '<b className="flex h-[30px] w-[30px] items-center justify-center bg-success/10" />'],
  ])('reports %s', (_label, content) => {
    expect(findIconTiles([{ path: 'components/x/Y.tsx', content }])).toHaveLength(1);
  });

  it.each([
    'flex h-7 w-7 items-center justify-center hover:bg-warning/15',
    'flex h-8 w-10 items-center justify-center bg-success/10',
    'flex h-8 w-8 items-center justify-center bg-hover',
    'inline-block h-1.5 w-1.5 bg-success',
  ])('does not report %s', (classes) => {
    expect(findIconTiles([{ path: 'x.tsx', content: `<b className="${classes}" />` }])).toEqual([]);
  });
});
