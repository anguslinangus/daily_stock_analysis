import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const srcRoot = join(process.cwd(), 'src');
const nativeTitlePattern = /<(button|a|input|textarea|select|div|span)\b[^>]*\btitle=/;
const inputTerminalPattern = /\binput-terminal\b/;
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

describe('web UI governance guards', () => {
  it('does not reintroduce native title attributes on common interactive elements', () => {
    const violations = sourceFiles.filter((filePath) => nativeTitlePattern.test(readFileSync(filePath, 'utf8')));
    expect(violations).toEqual([]);
  });

  it('keeps the neutral palette free of cyan/purple aliases, glows and decorative gradients', () => {
    expect(findLegacyPaletteViolations()).toEqual([]);
  });

  it('keeps input-terminal out of application source', () => {
    const violations = sourceFiles.filter((filePath) => inputTerminalPattern.test(readFileSync(filePath, 'utf8')));
    expect(violations).toEqual([]);
  });
});
