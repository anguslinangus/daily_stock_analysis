import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseChecklistItem } from '../src/utils/reportMarks';

// Same table as tests/test_report_marks.py (repository root), so the web and backend parsers read
// checklist prefixes identically. The backend state `none` is `unknown` on the web.
const casesPath = join(process.cwd(), '..', '..', 'tests', 'fixtures', 'checklist_prefix_cases.json');
const { cases } = JSON.parse(readFileSync(casesPath, 'utf8')) as { cases: [string, string, string][] };

describe('parseChecklistItem (shared cross-language prefix table)', () => {
  it('loads the shared table', () => {
    expect(cases.length).toBeGreaterThan(10);
  });

  it.each(cases)('%s', (input, state, body) => {
    expect(parseChecklistItem(input)).toEqual({ state: state === 'none' ? 'unknown' : state, text: body });
  });
});
