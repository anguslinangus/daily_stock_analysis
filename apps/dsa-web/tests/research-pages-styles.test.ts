import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const RESEARCH_SELECTOR_PREFIXES = ['.chat-', '.session-item', '.quick-question', '.skill-desc'];
const accentTintPattern = /--primary-subtle|hsl\(var\(--primary\)\s*\//;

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

/** `index.css:line selector match` for research-page rules that tint a background or border with the selection hue. */
export function findResearchStyleViolations(css: string): string[] {
  return parseCssRules(css)
    .filter(({ selector }) => selector.split(',').some((part) => {
      const normalized = part.trim().replace(/^\.dark\s+/, '');
      return RESEARCH_SELECTOR_PREFIXES.some((prefix) => normalized.startsWith(prefix));
    }))
    .flatMap(({ selector, body, line }) => {
      const match = body.match(accentTintPattern);
      return match ? [`index.css:${line} ${selector} ${match[0]}`] : [];
    });
}

describe('research page styles', () => {
  it('keeps chat, session, quick question and skill description rules free of selection-hue tints', () => {
    const css = readFileSync(join(process.cwd(), 'src', 'index.css'), 'utf8');
    expect(findResearchStyleViolations(css)).toEqual([]);
  });

  it('stops the pending reply dots under prefers-reduced-motion', () => {
    const css = readFileSync(join(process.cwd(), 'src', 'index.css'), 'utf8');
    expect(css).toMatch(/\.chat-pending-dots > span \{[^}]*animation: chat-pending-beat/);
    const reduced = /@media \(prefers-reduced-motion: reduce\) \{\s*\.chat-pending-dots > span \{([^}]*)\}/.exec(css);
    expect(reduced).not.toBeNull();
    expect(reduced?.[1]).toMatch(/animation: none/);
  });

  it('reports a tinted research rule and ignores other selectors', () => {
    const css = [
      '.home-card { background: hsl(var(--primary-subtle)); }',
      '.session-item.active {',
      '  border-color: hsl(var(--primary) / 0.32);',
      '}',
      '@media (max-width: 767px) {',
      '  .dark .chat-progress-item-thinking, .x { background: hsl(var(--primary-subtle)); }',
      '}',
      '.chat-ok { border-left: 1px solid hsl(var(--primary)); }',
    ].join('\n');
    expect(findResearchStyleViolations(css)).toEqual([
      'index.css:2 .session-item.active hsl(var(--primary) /',
      'index.css:6 .dark .chat-progress-item-thinking, .x --primary-subtle',
    ]);
  });
});
