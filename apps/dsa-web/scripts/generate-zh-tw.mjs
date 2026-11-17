#!/usr/bin/env node
/**
 * 由簡體（zh）文案產生台灣繁體（zh-TW）文案。
 *
 * 流程：讀取各來源模組的 zh 結構 → 以佔位符保護 zhTwOverrides 的片語 → OpenCC s2twp
 * （opencc-js: from 'cn' to 'twp'）→ 還原覆寫片語 → 寫出 *.zhTW.generated.ts。
 *
 * opencc-js 只在此腳本使用，執行期不載入。輸出為確定性結果，重複執行內容相同（冪等）。
 *
 * 另會掃描 src 中 pickText(language, { zh, en }) 的 zh 字面值，產生 src/i18n/zhTwInline.generated.ts
 * 查表，並輸出仍以 `language === 'en' ? … : …` 等三元式硬寫中文、或呼叫 toLegacyUiLanguage() 的
 * 殘留清單（寫入 .zh-tw-residue.txt）。
 *
 * 用法：npm run i18n:zh-tw            （只印出殘留清單，不失敗）
 *       npm run i18n:zh-tw -- --check  （殘留數 > 0 或 pickText 有無法收錄的 zh 值時以非 0 結束）
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import * as OpenCC from 'opencc-js';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(scriptDir, '..');
const srcRoot = path.join(appRoot, 'src');
const nodeRequire = createRequire(import.meta.url);

const HEADER = [
  '// 此檔案由 scripts/generate-zh-tw.mjs 自動產生，勿手改，執行 npm run i18n:zh-tw 重新產生。',
  '// 來源：zh 文案經 OpenCC s2twp 轉換並套用 src/i18n/zhTwOverrides.ts。',
].join('\n');

// 不轉換的欄位：選項值與連結會送回後端或作為識別值使用。
// 程式值欄位（皆為 ASCII）；僅在字串不含 CJK 字元時跳過，含 CJK 的顯示文字照常轉換。
const SKIP_KEYS = new Set(['value', 'href', 'url']);
const HAN_PATTERN = /[㐀-鿿豈-﫿]/;

// ---------------------------------------------------------------------------
// 最小 TS 模組載入器：以 typescript.transpileModule 轉成 CJS 後執行。
// 生成檔（*.zhTW.generated）一律以空物件替代，讓輸出不依賴上一次的生成結果。
// ---------------------------------------------------------------------------
const moduleCache = new Map();
// 生成檔替身：任何具名匯出都是空物件，讓來源模組可正常求值（zh-TW 一律回退）。
const GENERATED_STUB = new Proxy({}, {
  get: (_target, key) => (typeof key === 'string' && key !== '__esModule' ? {} : undefined),
});

function resolveLocal(fromFile, specifier) {
  const base = path.resolve(path.dirname(fromFile), specifier);
  const candidates = [base, `${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')];
  const found = candidates.find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
  if (!found) {
    throw new Error(`無法解析模組 ${specifier}（來自 ${path.relative(appRoot, fromFile)}）`);
  }
  return found;
}

function loadTsModule(file) {
  const cached = moduleCache.get(file);
  if (cached) {
    return cached.exports;
  }

  const source = fs.readFileSync(file, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    fileName: file,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  });

  const module = { exports: {} };
  moduleCache.set(file, module);

  const localRequire = (specifier) => {
    if (specifier.startsWith('.')) {
      if (/\.zhTW\.generated$|zhTwInline\.generated$/.test(specifier)) {
        return GENERATED_STUB;
      }
      return loadTsModule(resolveLocal(file, specifier));
    }
    return nodeRequire(specifier);
  };

  new Function('exports', 'require', 'module', '__filename', '__dirname', outputText)(
    module.exports,
    localRequire,
    module,
    file,
    path.dirname(file),
  );
  return module.exports;
}

const load = (relativePath) => loadTsModule(path.join(srcRoot, relativePath));

// ---------------------------------------------------------------------------
// 轉換
// ---------------------------------------------------------------------------
const { ZH_TW_PHRASE_OVERRIDES, ZH_TW_UI_TEXT_KEY_OVERRIDES } = load('i18n/zhTwOverrides.ts');
const phraseOverrides = Object.entries(ZH_TW_PHRASE_OVERRIDES)
  .sort(([a], [b]) => b.length - a.length || a.localeCompare(b));
const openccConvert = OpenCC.Converter({ from: 'cn', to: 'twp' });

const TOKEN_START = '';
const TOKEN_END = '';
const TOKEN_PATTERN = new RegExp(`${TOKEN_START}(\\d+)${TOKEN_END}`, 'g');

function toZhTw(text) {
  if (!HAN_PATTERN.test(text)) {
    return text;
  }

  let protectedText = text;
  phraseOverrides.forEach(([from], index) => {
    if (protectedText.includes(from)) {
      protectedText = protectedText.split(from).join(`${TOKEN_START}${index}${TOKEN_END}`);
    }
  });

  const converted = openccConvert(protectedText);
  return converted.replace(TOKEN_PATTERN, (_match, index) => phraseOverrides[Number(index)][1]);
}

function deepConvert(value, keyName, trail) {
  if (typeof value === 'string') {
    return keyName && SKIP_KEYS.has(keyName) && !HAN_PATTERN.test(value) ? value : toZhTw(value);
  }
  if (Array.isArray(value)) {
    return value.map((item, index) => deepConvert(item, undefined, `${trail}[${index}]`));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, deepConvert(child, key, `${trail}.${key}`)]),
    );
  }
  if (typeof value === 'function') {
    throw new Error(`zh 結構中不支援函式：${trail}`);
  }
  return value;
}

// ---------------------------------------------------------------------------
// 輸出
// ---------------------------------------------------------------------------
function writeGenerated(relativePath, { typeImports = [], exportName, typeAnnotation, data }) {
  const body = JSON.stringify(data, null, 2);
  const lines = [HEADER, ''];
  if (typeImports.length) {
    lines.push(...typeImports, '');
  }
  lines.push(`export const ${exportName}: ${typeAnnotation} = ${body};`, '');
  const target = path.join(srcRoot, relativePath);
  fs.writeFileSync(target, lines.join('\n'), 'utf8');
  console.log(`[i18n:zh-tw] wrote ${path.relative(appRoot, target)}`);
}

function generateUiText() {
  const { UI_TEXT } = load('i18n/uiText.ts');
  const data = deepConvert(UI_TEXT.zh, undefined, 'UI_TEXT.zh');
  for (const [key, text] of Object.entries(ZH_TW_UI_TEXT_KEY_OVERRIDES)) {
    if (!(key in UI_TEXT.zh)) {
      throw new Error(`ZH_TW_UI_TEXT_KEY_OVERRIDES 含不存在的 key：${key}`);
    }
    data[key] = text;
  }
  writeGenerated('i18n/uiText.zhTW.generated.ts', {
    typeImports: ["import type { UiTextKey } from './uiText';"],
    exportName: 'UI_TEXT_ZH_TW',
    typeAnnotation: 'Record<UiTextKey, string>',
    data,
  });
}

function generateFeatureText() {
  const featureText = load('locales/featureText.ts');
  const data = {};
  for (const [name, value] of Object.entries(featureText)) {
    if (value && typeof value === 'object' && 'zh' in value) {
      data[name] = deepConvert(value.zh, undefined, `${name}.zh`);
    }
  }
  writeGenerated('locales/featureText.zhTW.generated.ts', {
    exportName: 'FEATURE_TEXT_ZH_TW',
    typeAnnotation: 'Record<string, unknown>',
    data,
  });
}

function generateScreening() {
  const { SCREENING_TEXT } = load('locales/screening.ts');
  writeGenerated('locales/screening.zhTW.generated.ts', {
    typeImports: ["import type { ScreeningTextKey } from './screening';"],
    exportName: 'SCREENING_TEXT_ZH_TW',
    typeAnnotation: 'Record<ScreeningTextKey, string>',
    data: deepConvert(SCREENING_TEXT.zh, undefined, 'SCREENING_TEXT.zh'),
  });
}

function generateSettingsHelp() {
  const { SETTINGS_HELP_ZH_SOURCE } = load('locales/settingsHelp.ts');
  writeGenerated('locales/settingsHelp.zhTW.generated.ts', {
    typeImports: ["import type { SettingsHelpContent } from './settingsHelp';"],
    exportName: 'SETTINGS_HELP_ZH_TW',
    typeAnnotation: '{ help: Record<string, SettingsHelpContent>; fallbackTitle: string }',
    data: deepConvert(SETTINGS_HELP_ZH_SOURCE, undefined, 'SETTINGS_HELP_ZH_SOURCE'),
  });
}

function generateSystemConfig() {
  const { SYSTEM_CONFIG_I18N_ZH_SOURCE } = load('utils/systemConfigI18n.ts');
  writeGenerated('utils/systemConfigI18n.zhTW.generated.ts', {
    typeImports: ["import type { SystemConfigCategory } from '../types/systemConfig';"],
    exportName: 'SYSTEM_CONFIG_I18N_ZH_TW',
    typeAnnotation: [
      '{',
      '  categoryTitles: Record<SystemConfigCategory, string>;',
      '  categoryDescriptions: Partial<Record<SystemConfigCategory, string>>;',
      '  fieldTitles: Record<string, string>;',
      '  fieldDescriptions: Record<string, string>;',
      '  fieldOptionLabels: Record<string, Record<string, string>>;',
      '}',
    ].join('\n'),
    data: deepConvert(SYSTEM_CONFIG_I18N_ZH_SOURCE, undefined, 'SYSTEM_CONFIG_I18N_ZH_SOURCE'),
  });
}

function generateReportText() {
  const { getReportText } = load('utils/reportLanguage.ts');
  writeGenerated('utils/reportLanguage.zhTW.generated.ts', {
    typeImports: ["import type { ReportTextKey } from './reportLanguage';"],
    exportName: 'REPORT_TEXT_ZH_TW',
    typeAnnotation: 'Record<ReportTextKey, string>',
    data: deepConvert(getReportText('zh'), undefined, 'REPORT_TEXT.zh'),
  });
}

function generateReportComponents() {
  const { REPORT_COMPONENT_TEXT_ZH_SOURCE } = load('locales/reportComponents.ts');
  writeGenerated('locales/reportComponents.zhTW.generated.ts', {
    typeImports: ["import type { ReportComponentTextZhTw } from './reportComponents';"],
    exportName: 'REPORT_COMPONENT_TEXT_ZH_TW',
    typeAnnotation: 'ReportComponentTextZhTw',
    data: deepConvert(REPORT_COMPONENT_TEXT_ZH_SOURCE, undefined, 'REPORT_COMPONENT_TEXT_ZH_SOURCE'),
  });
}

function generateMarketPhase() {
  const { MARKET_PHASE_TEXT_ZH_SOURCE } = load('utils/marketPhase.ts');
  writeGenerated('utils/marketPhase.zhTW.generated.ts', {
    typeImports: ["import type { MarketPhaseText } from './marketPhase';"],
    exportName: 'MARKET_PHASE_TEXT_ZH_TW',
    typeAnnotation: 'MarketPhaseText',
    data: deepConvert(MARKET_PHASE_TEXT_ZH_SOURCE, undefined, 'MARKET_PHASE_TEXT_ZH_SOURCE'),
  });
}

generateUiText();
generateFeatureText();
generateScreening();
generateSettingsHelp();
generateSystemConfig();
generateReportText();
generateReportComponents();
generateMarketPhase();

// ---------------------------------------------------------------------------
// pickText 行內文案查表與殘留清單
// ---------------------------------------------------------------------------
const CHECK_MODE = process.argv.includes('--check');
const RESIDUE_FILE = path.join(appRoot, '.zh-tw-residue.txt');
const LANGUAGE_LITERALS = new Set(['en', 'zh', 'zh-TW']);
const LANGUAGE_NAME_PATTERN = /lang|locale/i;
const LANGUAGE_FLAG_PATTERN = /^is(En|Zh|English|Chinese|Traditional)/;

function listSourceFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== '__tests__') {
        results.push(...listSourceFiles(full));
      }
    } else if (/\.(ts|tsx)$/.test(entry.name)
      && !/\.test\.(ts|tsx)$/.test(entry.name)
      && !/\.generated\.ts$/.test(entry.name)
      && !entry.name.endsWith('.d.ts')) {
      results.push(full);
    }
  }
  return results;
}

const unwrapParens = (node) => (ts.isParenthesizedExpression(node) ? unwrapParens(node.expression) : node);

function calleeName(expression) {
  if (ts.isIdentifier(expression)) return expression.text;
  if (ts.isPropertyAccessExpression(expression)) return expression.name.text;
  return undefined;
}

function isLanguageCondition(condition) {
  const node = unwrapParens(condition);
  if (ts.isIdentifier(node)) {
    return LANGUAGE_FLAG_PATTERN.test(node.text);
  }
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.ExclamationToken) {
    return isLanguageCondition(node.operand);
  }
  if (!ts.isBinaryExpression(node)) return false;
  const op = node.operatorToken.kind;
  if (op !== ts.SyntaxKind.EqualsEqualsEqualsToken && op !== ts.SyntaxKind.ExclamationEqualsEqualsToken) {
    return false;
  }
  const isLangLiteral = (side) => ts.isStringLiteralLike(side) && LANGUAGE_LITERALS.has(side.text);
  const isLangRef = (side) => {
    const name = calleeName(unwrapParens(side));
    return Boolean(name && LANGUAGE_NAME_PATTERN.test(name));
  };
  return (isLangLiteral(node.right) && isLangRef(node.left)) || (isLangLiteral(node.left) && isLangRef(node.right));
}

function isLanguageTernary(node) {
  return ts.isConditionalExpression(node) && isLanguageCondition(node.condition);
}

function scanSources() {
  const inlineTexts = new Set();
  const unsupported = [];
  const residue = [];
  const files = listSourceFiles(srcRoot).sort();

  for (const file of files) {
    const rel = path.relative(srcRoot, file).split(path.sep).join('/');
    const source = fs.readFileSync(file, 'utf8');
    if (!source.includes('pickText(') && !source.includes('toLegacyUiLanguage(') && !/(===|!==)|\bis[A-Z]/.test(source)) {
      continue;
    }
    const sourceFile = ts.createSourceFile(
      file,
      source,
      ts.ScriptTarget.Latest,
      true,
      file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );
    const lineOf = (node) => sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;
    const snippetOf = (node) => {
      const text = node.getText(sourceFile).replace(/\s+/g, ' ').trim();
      return text.length > 100 ? `${text.slice(0, 97)}...` : text;
    };

    const visit = (node) => {
      if (ts.isCallExpression(node)) {
        const name = calleeName(node.expression);
        if (name === 'pickText') {
          const texts = node.arguments[1] && unwrapParens(node.arguments[1]);
          const zhProp = texts && ts.isObjectLiteralExpression(texts)
            ? texts.properties.find((prop) => ts.isPropertyAssignment(prop) && prop.name.getText(sourceFile) === 'zh')
            : undefined;
          const zhValue = zhProp && unwrapParens(zhProp.initializer);
          if (zhValue && (ts.isStringLiteral(zhValue) || ts.isNoSubstitutionTemplateLiteral(zhValue))) {
            inlineTexts.add(zhValue.text);
          } else {
            unsupported.push({ file: rel, line: lineOf(node), snippet: snippetOf(node) });
          }
        } else if (name === 'toLegacyUiLanguage') {
          residue.push({ file: rel, line: lineOf(node), kind: 'toLegacyUiLanguage', snippet: snippetOf(node) });
        }
      }

      if (isLanguageTernary(node)) {
        const parent = unwrapParensParent(node);
        const nestedInChain = parent && isLanguageTernary(parent) && parent.condition !== node && !isWrappedCondition(parent, node);
        if (!nestedInChain && HAN_PATTERN.test(node.getText(sourceFile))) {
          residue.push({ file: rel, line: lineOf(node), kind: 'ternary', snippet: snippetOf(node) });
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
  }

  return { inlineTexts, unsupported, residue };
}

function unwrapParensParent(node) {
  let parent = node.parent;
  while (parent && ts.isParenthesizedExpression(parent)) {
    parent = parent.parent;
  }
  return parent;
}

function isWrappedCondition(parent, node) {
  return unwrapParens(parent.condition) === node;
}

function residueGroup(file) {
  if (file.startsWith('pages/')) return file;
  const dir = path.posix.dirname(file);
  return dir === '.' ? file : dir;
}

function generateInlineTextAndResidue() {
  const { inlineTexts, unsupported, residue } = scanSources();

  const sortedKeys = [...inlineTexts].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const data = Object.fromEntries(sortedKeys.map((zh) => [zh, toZhTw(zh)]));
  writeGenerated('i18n/zhTwInline.generated.ts', {
    exportName: 'ZH_TW_INLINE_TEXT',
    typeAnnotation: 'Readonly<Record<string, string>>',
    data,
  });
  console.log(`[i18n:zh-tw] pickText inline entries: ${sortedKeys.length}`);

  const groups = new Map();
  for (const item of residue) {
    const key = residueGroup(item.file);
    const group = groups.get(key) ?? { ternary: 0, toLegacyUiLanguage: 0 };
    group[item.kind] += 1;
    groups.set(key, group);
  }
  const groupLines = [...groups.entries()]
    .sort(([a, ga], [b, gb]) => (gb.ternary + gb.toLegacyUiLanguage) - (ga.ternary + ga.toLegacyUiLanguage) || (a < b ? -1 : 1))
    .map(([key, g]) => `  ${String(g.ternary + g.toLegacyUiLanguage).padStart(4)}  ${key}  (ternary ${g.ternary}, toLegacyUiLanguage ${g.toLegacyUiLanguage})`);
  const ternaryCount = residue.filter((item) => item.kind === 'ternary').length;
  const legacyCount = residue.length - ternaryCount;

  const lines = [
    '# zh-TW 殘留清單（由 scripts/generate-zh-tw.mjs 產生，勿手改）',
    `# total: ${residue.length} (ternary with CJK: ${ternaryCount}, toLegacyUiLanguage calls: ${legacyCount})`,
    `# unsupported pickText zh values: ${unsupported.length}`,
    '',
    '## by group',
    ...groupLines,
    '',
    '## entries',
    ...residue.map((item) => `src/${item.file}:${item.line}  [${item.kind}]  ${item.snippet}`),
  ];
  if (unsupported.length) {
    lines.push('', '## unsupported pickText (zh 必須是字串字面值，變數請用 {name} 佔位 + params)');
    lines.push(...unsupported.map((item) => `src/${item.file}:${item.line}  ${item.snippet}`));
  }
  lines.push('');
  fs.writeFileSync(RESIDUE_FILE, lines.join('\n'), 'utf8');

  console.log(`[i18n:zh-tw] residue: ${residue.length} (ternary ${ternaryCount}, toLegacyUiLanguage ${legacyCount}) → ${path.relative(appRoot, RESIDUE_FILE)}`);
  groupLines.forEach((line) => console.log(line));
  if (unsupported.length) {
    console.log(`[i18n:zh-tw] unsupported pickText zh values: ${unsupported.length}`);
    unsupported.forEach((item) => console.log(`  src/${item.file}:${item.line}  ${item.snippet}`));
  }

  if (CHECK_MODE && (residue.length > 0 || unsupported.length > 0)) {
    console.error('[i18n:zh-tw] --check failed: 仍有殘留或無法收錄的 pickText 文案。');
    process.exitCode = 1;
  }
}

generateInlineTextAndResidue();
