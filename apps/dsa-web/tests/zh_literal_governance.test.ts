import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/**
 * 寫死中文字面值治理：介面文字必須來自語系來源（UI_TEXT、featureText 等）或 pickText 的 zh 值。
 * 只用來比對後端資料、不會原樣顯示的字串表，在所屬陳述式前加 `// zh-match: <比對對象>` 單行註解；
 * 這個豁免只適用於非 JSX 的字串字面值，JSX 文字與 JSX 屬性值一律回報。
 * 偵測範圍：漢字、CJK 標點（U+3000–303F）與全形字元（U+FF00–FFEF）；以 AST 解碼後的文字比對，
 * 因此 `\u4e2d` 這類跳脫寫法同樣會被抓到。
 */

const srcRoot = join(process.cwd(), 'src');
const hanPattern = /[\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/;
/** 原始內容預篩：含漢字／CJK 字元，或含 `\\u` 跳脫（可能解碼成漢字）的檔案才需要解析。 */
const rawPrefilterPattern = new RegExp(`${hanPattern.source}|\\\\u`);

/** 語系來源檔（相對 src 的 POSIX 路徑）：檔內中文即為文案本身。 */
export const ZH_LITERAL_SOURCE_FILES: readonly string[] = [
  'i18n/uiText.ts',
  'i18n/zhTwOverrides.ts',
  'locales/featureText.ts',
  'locales/screening.ts',
  'locales/settingsHelp.ts',
  'locales/reportComponents.ts',
  'utils/systemConfigI18n.ts',
  'utils/reportLanguage.ts',
  'utils/marketPhase.ts',
];

export type ZhLiteralViolation = { file: string; line: number; text: string };

function isExemptPath(path: string): boolean {
  return (
    ZH_LITERAL_SOURCE_FILES.includes(path) ||
    /(^|\/)__tests__\//.test(path) ||
    /\.test\.tsx?$/.test(path) ||
    /\.generated\.ts$/.test(path) ||
    /\.d\.ts$/.test(path) ||
    !/\.tsx?$/.test(path)
  );
}

function calleeText(expression: ts.LeftHandSideExpression): string {
  if (ts.isIdentifier(expression)) return expression.text;
  if (ts.isPropertyAccessExpression(expression)) return `${calleeText(expression.expression)}.${expression.name.text}`;
  return '';
}

/** `zh` 屬性值且位於 pickText(language, { zh, en }) 的第二個引數。 */
function isPickTextZhValue(node: ts.Node): boolean {
  const property = node.parent;
  if (!property || !ts.isPropertyAssignment(property) || property.initializer !== node) return false;
  const name = property.name;
  if (!(ts.isIdentifier(name) || ts.isStringLiteral(name)) || name.text !== 'zh') return false;
  const objectLiteral = property.parent;
  const call = objectLiteral?.parent;
  return Boolean(
    call && ts.isCallExpression(call) && calleeText(call.expression) === 'pickText' && call.arguments[1] === objectLiteral,
  );
}

function isInsideConsoleCall(node: ts.Node): boolean {
  for (let current = node.parent; current; current = current.parent) {
    if (ts.isCallExpression(current) && calleeText(current.expression).startsWith('console.')) return true;
  }
  return false;
}

/** JSX 文字、JSX 屬性值與 JSX 運算式子節點：會原樣顯示，`// zh-match:` 不豁免。 */
function isJsxDisplayed(node: ts.Node): boolean {
  if (ts.isJsxText(node)) return true;
  let parent = node.parent;
  // `{cond ? '甲' : '乙'}`、`{a ?? '甲'}` 這類值同樣直接顯示
  while (parent && (ts.isParenthesizedExpression(parent) || ts.isConditionalExpression(parent) || ts.isBinaryExpression(parent))) {
    parent = parent.parent;
  }
  return Boolean(parent && (ts.isJsxAttribute(parent) || ts.isJsxExpression(parent)));
}

function nearestStatement(node: ts.Node): ts.Node | undefined {
  for (let current = node.parent; current; current = current.parent) {
    if (ts.isSourceFile(current)) return undefined;
    if (ts.isStatement(current) || ts.isClassElement(current)) return current;
  }
  return undefined;
}

function hasZhMatchComment(statement: ts.Node, content: string): boolean {
  const ranges = ts.getLeadingCommentRanges(content, statement.getFullStart()) ?? [];
  return ranges.some((range) => /^\/\/\s*zh-match:\s*\S/.test(content.slice(range.pos, range.end)));
}

/** 每個非允許檔案中、含漢字且未經語系來源的 JSX 文字與字串／模板字面值。 */
export function findHardcodedZhLiterals(files: Array<{ path: string; content: string }>): ZhLiteralViolation[] {
  const violations: ZhLiteralViolation[] = [];
  for (const { path, content } of files) {
    if (isExemptPath(path) || !rawPrefilterPattern.test(content)) continue;
    const sourceFile = ts.createSourceFile(
      path,
      content,
      ts.ScriptTarget.Latest,
      true,
      path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );
    const report = (node: ts.Node, text: string) => {
      if (!hanPattern.test(text)) return;
      if (isPickTextZhValue(node) || isInsideConsoleCall(node)) return;
      const statement = isJsxDisplayed(node) ? undefined : nearestStatement(node);
      if (statement && hasZhMatchComment(statement, content)) return;
      const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
      violations.push({ file: path, line: line + 1, text: text.trim() });
    };
    const visit = (node: ts.Node) => {
      if (ts.isJsxText(node)) {
        report(node, node.text);
      } else if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
        report(node, node.text);
      } else if (ts.isTemplateExpression(node)) {
        report(node, [node.head.text, ...node.templateSpans.map((span) => span.literal.text)].join('${}'));
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
  }
  return violations;
}

function collectSourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) return collectSourceFiles(fullPath);
    return /\.tsx?$/.test(fullPath) ? [fullPath] : [];
  });
}

function readSourceEntries(): Array<{ path: string; content: string }> {
  return collectSourceFiles(srcRoot).map((filePath) => ({
    path: filePath.slice(srcRoot.length + 1).split('\\').join('/'),
    content: readFileSync(filePath, 'utf8'),
  }));
}

describe('hard-coded Chinese literal governance', () => {
  it('finds no hard-coded Chinese literal outside localization sources', () => {
    const violations = findHardcodedZhLiterals(readSourceEntries()).map(({ file, line, text }) => `${file}:${line} ${text}`);
    expect(violations).toEqual([]);
  });
});

describe('findHardcodedZhLiterals', () => {
  const scan = (path: string, content: string) => findHardcodedZhLiterals([{ path, content }]);

  it('reports a new JSX literal with file, line and text', () => {
    const result = scan('pages/PortfolioPage.tsx', 'export const A = () => (\n  <button>保存</button>\n);\n');
    expect(result).toEqual([{ file: 'pages/PortfolioPage.tsx', line: 2, text: '保存' }]);
  });

  it('allows a data matching table with a leading zh-match comment', () => {
    const content = "// zh-match: backend operation_advice keywords\nconst KEYWORDS = ['买入', '卖出'];\n";
    expect(scan('utils/decisionAction.ts', content)).toEqual([]);
  });

  it('reports each literal of the same table without the zh-match comment', () => {
    const content = "const KEYWORDS = ['买入', '卖出'];\n";
    expect(scan('utils/decisionAction.ts', content).map(({ text }) => text)).toEqual(['买入', '卖出']);
  });

  describe('literal classification', () => {
    it.each([
      ['JSX text in pages/ChatPage.tsx', 'pages/ChatPage.tsx', 'export const A = () => <p>暂无历史对话</p>;', true],
      [
        'placeholder attribute in StockAutocomplete.tsx',
        'components/StockAutocomplete/StockAutocomplete.tsx',
        'export const A = () => <input placeholder="输入股票代码或名称" />;',
        true,
      ],
      ['zh property of pickText', 'pages/ChatPage.tsx', "const a = pickText(language, { zh: '高', en: 'High' });", false],
      ['value in UI_TEXT.zh', 'i18n/uiText.ts', "const zh = { 'common.cancel': '取消' };", false],
      ['argument of console.warn', 'pages/ChatPage.tsx', "console.warn(`缺少 ${key}`);", false],
      [
        'statement with leading zh-match comment',
        'pages/StockScreeningPage.tsx',
        "// zh-match: screening progress messages\nconst KEYS = { '正在加载': 'loading' };",
        false,
      ],
      ['\\u escape of a Han character', 'pages/ChatPage.tsx', "const a = '\\u4e2d\\u6587';", true],
      ['\\u escape inside a template literal', 'pages/ChatPage.tsx', 'const a = `${n}\\u4e2a`;', true],
      ['standalone CJK punctuation', 'pages/ChatPage.tsx', "const open = '（';", true],
      ['standalone fullwidth colon', 'pages/ChatPage.tsx', "const sep = '：';", true],
      ['escaped fullwidth form', 'pages/ChatPage.tsx', "const sep = '\\uff1a';", true],
      ['ASCII-only file with an unrelated \\u escape', 'pages/ChatPage.tsx', "const nbsp = '\\u00a0';", false],
      [
        'JSX text under a zh-match comment',
        'pages/ChatPage.tsx',
        'export const A = () => {\n  // zh-match: not a match table\n  return <p>暂无历史对话</p>;\n};',
        true,
      ],
      [
        'JSX attribute value under a zh-match comment',
        'pages/ChatPage.tsx',
        '// zh-match: not a match table\nexport const A = () => <input placeholder="输入股票代码" />;',
        true,
      ],
      [
        'JSX expression literal under a zh-match comment',
        'pages/ChatPage.tsx',
        "// zh-match: not a match table\nexport const A = () => <input title={'输入股票代码'} />;",
        true,
      ],
      ['file under __tests__/', 'pages/__tests__/ChatPage.test.tsx', "const a = '暂无历史对话';", false],
      ['file named *.test.tsx', 'pages/ChatPage.test.tsx', "const a = '暂无历史对话';", false],
    ])('%s', (_label, path, content, reported) => {
      expect(scan(path, content).length > 0).toBe(reported);
    });
  });
});
