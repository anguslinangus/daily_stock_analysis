import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Selection-hue tints and resting shadows on chat / session / quick-question / skill rules are
// guarded for every selector by `findCssContractViolations` in ui_governance.test.ts.

describe('research page styles', () => {
  it('stops the pending reply dots under prefers-reduced-motion', () => {
    const css = readFileSync(join(process.cwd(), 'src', 'index.css'), 'utf8');
    expect(css).toMatch(/\.chat-pending-dots > span \{[^}]*animation: chat-pending-beat/);
    const reduced = /@media \(prefers-reduced-motion: reduce\) \{\s*\.chat-pending-dots > span \{([^}]*)\}/.exec(css);
    expect(reduced).not.toBeNull();
    expect(reduced?.[1]).toMatch(/animation: none/);
  });
});
