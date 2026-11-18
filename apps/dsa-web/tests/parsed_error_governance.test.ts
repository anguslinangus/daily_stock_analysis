// @vitest-environment node

/**
 * ParsedApiError display governance.
 *
 * A ParsedApiError carries zh default copy (title / message). UI code (components, pages,
 * hooks, contexts, stores) must show it through `localizeParsedApiError(parsed, language)`
 * or `formatParsedApiError(parsed, language)` from src/api/error.ts, never by reading
 * `.title` / `.message` directly. src/api/** (which builds the errors) and tests are exempt.
 *
 * A line is reported when it reads `.title` / `.message` from:
 *   1. an identifier named like a parsed error (`parsed`, `parsedError`, `fooParsedError`, ...);
 *   2. the result of `getParsedApiError(...)` / `parseApiError(...)`;
 *   3. a name narrowed by `isParsedApiError(name)` within the next few lines;
 *   4. a name declared in the same file with the type `ParsedApiError`.
 * Lines that call `localizeParsedApiError(` / `formatParsedApiError(` are accepted. A read that
 * is not displayed (e.g. a comparison) can be marked with a trailing `// raw-parsed-error: <reason>`.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const srcRoot = join(process.cwd(), 'src');
const SCANNED_DIRS = ['components', 'pages', 'hooks', 'contexts', 'stores'];
const NARROWING_WINDOW = 6;
/**
 * Files that implement the localized display themselves: ApiErrorAlert renders through
 * localizeParsedApiError and only compares the raw `message` with `rawMessage` to decide
 * whether to show details.
 */
const ALLOWED_FILES = new Set(['components/common/ApiErrorAlert.tsx']);

type SourceEntry = { path: string; content: string };

function collect(dir: string): string[] {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return [];
  }
  return entries.flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) return entry === '__tests__' ? [] : collect(full);
    return /\.tsx?$/.test(entry) && !/\.test\.tsx?$/.test(entry) ? [full] : [];
  });
}

const FIELD = String.raw`\??\.(?:title|message)\b`;
const PARSED_NAME = new RegExp(String.raw`\b(?:parsed|parsedError|parsedApiError|\w+ParsedError)${FIELD}`);
const PARSE_CALL = new RegExp(String.raw`\b(?:getParsedApiError|parseApiError)\((?:[^()]|\([^()]*\))*\)${FIELD}`);
const NARROWING = /\bisParsedApiError\(\s*([\w.]+)\s*\)/g;
const TYPED_NAME = /\b(\w+)\??\s*:\s*(?:Readonly<)?ParsedApiError\b/g;
const ACCEPTED = /\b(?:localizeParsedApiError|formatParsedApiError)\(|\/\/ raw-parsed-error:/;
const COMMENT_LINE = /^\s*(?:\/\/|\/?\*)/;

function escape(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function findRawParsedErrorReads(files: SourceEntry[]): string[] {
  const found: string[] = [];
  for (const { path, content } of files) {
    if (ALLOWED_FILES.has(path)) continue;
    const lines = content.split('\n');
    const typedNames = new Set([...content.matchAll(TYPED_NAME)].map((match) => match[1]));
    const typedPattern = typedNames.size
      ? new RegExp(String.raw`(?<![\w.])(?:${[...typedNames].map(escape).join('|')})${FIELD}`)
      : null;
    const narrowedUntil = new Map<number, RegExp[]>();
    lines.forEach((line, index) => {
      for (const match of line.matchAll(NARROWING)) {
        const pattern = new RegExp(String.raw`(?<![\w.])${escape(match[1])}${FIELD}`);
        for (let offset = 0; offset <= NARROWING_WINDOW; offset += 1) {
          const list = narrowedUntil.get(index + offset) ?? [];
          list.push(pattern);
          narrowedUntil.set(index + offset, list);
        }
      }
    });
    lines.forEach((line, index) => {
      if (COMMENT_LINE.test(line) || ACCEPTED.test(line)) return;
      const hit = PARSED_NAME.test(line)
        || PARSE_CALL.test(line)
        || Boolean(typedPattern?.test(line))
        || (narrowedUntil.get(index) ?? []).some((pattern) => pattern.test(line));
      if (hit) found.push(`${path}:${index + 1}`);
    });
  }
  return found;
}

const sourceEntries: SourceEntry[] = SCANNED_DIRS
  .flatMap((dir) => collect(join(srcRoot, dir)))
  .map((full) => ({ path: relative(srcRoot, full), content: readFileSync(full, 'utf8') }));

describe('ParsedApiError display governance', () => {
  it('scans the UI source tree', () => {
    expect(sourceEntries.length).toBeGreaterThan(50);
  });

  it('shows ParsedApiError fields only through localizeParsedApiError / formatParsedApiError', () => {
    expect(findRawParsedErrorReads(sourceEntries)).toEqual([]);
  });

  it.each([
    ['const parsed = getParsedApiError(e);\nsetError(parsed.message || fallback);', true],
    ['setError(getParsedApiError(e).message);', true],
    ['setError(getParsedApiError(normalize(e)).title);', true],
    ['setText(error.parsedError.message);', true],
    ['{isParsedApiError(error) ? (\n  <Alert\n    message={error.message}\n  />\n) : null}', true],
    ['type Props = { error: ParsedApiError | null };\nconst a = <p>{error?.message}</p>;', true],
    ['const { message } = localizeParsedApiError(parsed, language);', false],
    ['setError(localizeParsedApiError(parsed, language).message || fallback);', false],
    ['setError(formatParsedApiError(getParsedApiError(e), language));', false],
    ['if (parsed.message === RAW) return; // raw-parsed-error: compares, not shown', false],
    ['const total = parsed.length;', false],
    ['setError(e instanceof Error ? e.message : fallback);', false],
    ['// parsed.message is localized below', false],
  ])('detects raw reads: %s -> %s', (content, reported) => {
    expect(findRawParsedErrorReads([{ path: 'components/X.tsx', content }]).length > 0).toBe(reported);
  });
});
