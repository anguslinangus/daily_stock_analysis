import { describe, expect, it } from 'vitest';

import { UI_TEXT, type UiTextKey } from '../uiText';
import { ZH_TW_PHRASE_OVERRIDES } from '../zhTwOverrides';
import { ALERT_FORM_TEXT, ALERT_LIST_TEXT, BACKTEST_DIRECTION_EXPECTED_LABELS, PORTFOLIO_TEXT } from '../../locales/featureText';
import { SCREENING_TEXT, screeningText } from '../../locales/screening';

describe('zh-TW UI text', () => {
  it('has a zh-TW value for every zh key', () => {
    const zhKeys = Object.keys(UI_TEXT.zh) as UiTextKey[];
    const missing = zhKeys.filter((key) => typeof UI_TEXT['zh-TW'][key] !== 'string' || UI_TEXT['zh-TW'][key] === '');
    expect(missing, `zh-TW 缺少以下 key：${missing.join(', ')}`).toEqual([]);
  });

  it('applies finance overrides to keys containing 止损', () => {
    const stopLossKeys = (Object.keys(UI_TEXT.zh) as UiTextKey[]).filter((key) => UI_TEXT.zh[key].includes('止损'));
    expect(stopLossKeys.length).toBeGreaterThan(0);
    for (const key of stopLossKeys) {
      expect(UI_TEXT['zh-TW'][key], key).toContain('停損');
      expect(UI_TEXT['zh-TW'][key], key).not.toMatch(/止损|止損/);
    }
    expect(UI_TEXT['zh-TW']['decisionSignals.stopLoss']).toBe('停損');
  });

  it('keeps at least 10 finance phrase overrides', () => {
    expect(Object.keys(ZH_TW_PHRASE_OVERRIDES).length).toBeGreaterThanOrEqual(10);
    expect(ZH_TW_PHRASE_OVERRIDES['止损']).toBe('停損');
    expect(ZH_TW_PHRASE_OVERRIDES['市盈率']).toBe('本益比');
  });

  it('keeps language option endonyms unconverted', () => {
    expect(UI_TEXT['zh-TW']['language.option.zh']).toBe('简体');
    expect(UI_TEXT['zh-TW']['language.option.zhTW']).toBe('繁體');
  });

  it('leaves zh and en text untouched', () => {
    expect(UI_TEXT.zh['decisionSignals.stopLoss']).toBe('止损');
    expect(UI_TEXT.en['language.toggle']).toBe('Switch UI language');
  });
});

describe('zh-TW feature and screening text', () => {
  it('provides zh-TW featureText entries generated from zh', () => {
    expect(BACKTEST_DIRECTION_EXPECTED_LABELS['zh-TW'].long).toBe('作多');
    expect(BACKTEST_DIRECTION_EXPECTED_LABELS['zh-TW'].cash).toBe('空手');
    expect(BACKTEST_DIRECTION_EXPECTED_LABELS.zh.long).toBe('做多');
    expect(Object.keys(PORTFOLIO_TEXT['zh-TW'])).toEqual(Object.keys(PORTFOLIO_TEXT.zh));
  });

  it('provides zh-TW screening text for every zh key', () => {
    const missing = Object.keys(SCREENING_TEXT.zh).filter((key) => !(key in SCREENING_TEXT['zh-TW']));
    expect(missing, `zh-TW 缺少以下 key：${missing.join(', ')}`).toEqual([]);
    expect(screeningText('zh-TW', 'enable')).toBe('開啟選股');
    expect(screeningText('zh', 'enable')).toBe('开启选股');
  });

  it('converts CJK display text stored under a `value` key', () => {
    expect(screeningText('zh-TW', 'value')).toBe('價值');
    expect(screeningText('zh', 'value')).toBe('价值');
  });

  it('uses the Taiwan form for 复盘 instead of OpenCC 覆盤', () => {
    expect(ZH_TW_PHRASE_OVERRIDES['复盘']).toBe('復盤');
  });
});

// 與後端 tests/test_report_language_zh_tw.py 的 expected 表內容相同（task 4.6），兩邊必須同步修改。
const SHARED_FINANCE_TERMS: ReadonlyArray<readonly [string, string]> = [
  ['止损', '停損'],
  ['止盈', '停利'],
  ['市盈率', '本益比'],
  ['市净率', '股價淨值比'],
  ['筹码', '籌碼'],
  ['做多', '作多'],
  ['做空', '放空'],
  ['空仓', '空手'],
  ['仓位', '部位'],
  ['加仓', '加碼'],
  ['减仓', '減碼'],
  ['换手率', '週轉率'],
  ['主力资金', '主力資金'],
  ['利好', '利多'],
];

describe('zh-TW finance terms shared with backend', () => {
  it.each(SHARED_FINANCE_TERMS)('override %s → %s', (source, target) => {
    expect(ZH_TW_PHRASE_OVERRIDES[source]).toBe(target);
  });
});

// ---------------------------------------------------------------------------
// 台灣用語禁用詞：掃描所有 zh-TW 生成資料（UI_TEXT['zh-TW']、各 *_ZH_TW 匯出、ZH_TW_INLINE_TEXT）
// ---------------------------------------------------------------------------
const ZH_TW_BANNED_TERMS = [
  '型別', '訪問', '隻', '計劃', '工作臺', '身份憑證', '告警', '渠道', '默認', '加載', '數據', '程序',
  // 修正輪 7.4：OpenCC 與片語覆寫的副作用
  '唯讀取', '茅臺', '超時', '併發', '提交併', '併合併', '合並行', '服務端', '鏈路', '群聊', '私聊', '推送', '字首', '文本', '“', '”', '預警', '配置', '復雜',
] as const;

/** 允許清單：`<匯出名>.<key 路徑>` → 允許的禁用詞與理由。 */
const ZH_TW_BANNED_TERM_ALLOWLIST: Record<string, { term: string; reason: string }> = {
  'UI_TEXT_ZH_TW.runFlow.severity.warning': { term: '告警', reason: '執行流程嚴重度標籤，保留「告警」' },
  'UI_TEXT_ZH_TW.runFlow.events.filter.problems': { term: '告警', reason: '執行流程問題篩選，保留「失敗/告警」' },
  'SETTINGS_HELP_ZH_TW.help.settings.llm_channel.api_surface.valueNotes[0]': { term: '型別', reason: '「模型別名」的字面重疊，不是「型別」' },
};

const generatedModules = import.meta.glob<Record<string, unknown>>(
  ['../*.generated.ts', '../../locales/*.generated.ts', '../../utils/*.generated.ts'],
  { eager: true },
);

function collectStrings(value: unknown, path: string, out: Array<[string, string]>): void {
  if (typeof value === 'string') {
    out.push([path, value]);
  } else if (Array.isArray(value)) {
    value.forEach((item, index) => collectStrings(item, `${path}[${index}]`, out));
  } else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) collectStrings(child, `${path}.${key}`, out);
  }
}

export function findBannedZhTwTerms(entries: Array<[string, string]>): string[] {
  const hits: string[] = [];
  for (const [path, text] of entries) {
    for (const term of ZH_TW_BANNED_TERMS) {
      if (!text.includes(term)) continue;
      if (ZH_TW_BANNED_TERM_ALLOWLIST[path]?.term === term) continue;
      hits.push(`${path}: ${term}`);
    }
  }
  return hits;
}

describe('zh-TW Taiwan terminology', () => {
  it('scans every generated zh-TW export', () => {
    const names = Object.values(generatedModules).flatMap((module) => Object.keys(module));
    expect(names).toEqual(expect.arrayContaining(['UI_TEXT_ZH_TW', 'FEATURE_TEXT_ZH_TW', 'SCREENING_TEXT_ZH_TW', 'SETTINGS_HELP_ZH_TW', 'ZH_TW_INLINE_TEXT']));
    expect(names.length).toBe(9);
  });

  it('contains no banned term outside the per-key allowlist', () => {
    const entries: Array<[string, string]> = [];
    for (const module of Object.values(generatedModules)) {
      for (const [name, value] of Object.entries(module)) collectStrings(value, name, entries);
    }
    expect(findBannedZhTwTerms(entries)).toEqual([]);
  });

  it('reports the key whose value contains a banned term', () => {
    expect(findBannedZhTwTerms([['UI_TEXT_ZH_TW.demo.type', '規則型別']])).toEqual(['UI_TEXT_ZH_TW.demo.type: 型別']);
  });

  it('keeps 告警 only for the run flow severity and problems filter', () => {
    expect(UI_TEXT['zh-TW']['runFlow.severity.warning']).toBe('告警');
    expect(UI_TEXT['zh-TW']['runFlow.events.filter.problems']).toBe('失敗/告警');
    expect(UI_TEXT['zh-TW']['layout.nav.alerts']).toBe('警示');
  });

  it('reads alert rule titles as 警示規則', () => {
    expect(ALERT_LIST_TEXT['zh-TW'].title).toBe('警示規則');
    expect(ALERT_FORM_TEXT['zh-TW'].cardTitle).toBe('建立警示規則');
  });

  it('keeps the adverb 只 instead of the measure word 隻', () => {
    const entries: Array<[string, string]> = [];
    collectStrings(generatedModules['../../locales/settingsHelp.zhTW.generated.ts'], 'help', entries);
    expect(entries.some(([, text]) => text.includes('只影響本次手動執行'))).toBe(true);
  });

  it('fixes Taiwan-term side effects (7.4)', () => {
    expect(UI_TEXT['zh-TW']['settings.generationBackendStatusDescription']).toContain('只讀取設定');
    expect(screeningText('zh-TW', 'returnedCount', { count: 3 })).toBe('回傳 3 檔');
    expect(UI_TEXT['zh-TW']['watchlist.batchPartiallySubmitted']).toContain('{unconfirmed} 檔未確認，已停止後續提交並重新整理');
    expect(UI_TEXT['zh-TW']['watchlist.batchIncompleteResponse']).toBe('批次介面本組請求 {requested} 檔，僅確認 {confirmed} 檔，回傳結果不完整');
    expect(UI_TEXT['zh-TW']['settings.agentBackendStatusDescription'].startsWith('只檢查')).toBe(true);
    expect(UI_TEXT['zh-TW']['settings.intelligentImportDescription']).toContain('並合併到自選股');
    expect(UI_TEXT['zh-TW']['errors.upstream_timeout.message']).toBe('伺服器連線外部服務時逾時，請稍後重試，或檢查目前網路與代理設定。');
    expect(UI_TEXT['zh-TW']['errors.screening.failed.message']).toContain('選股取得行情');
    expect(UI_TEXT['zh-TW']['stockTrend.backToCurrentReport']).toBe('返回目前報告');
    expect(UI_TEXT['zh-TW']['settings.setupGuideConfigureLlm']).toBe('設定模型');
    expect(UI_TEXT['zh-TW']['settings.llm.quickAddHint']).toBe('先選擇預設服務商，再一鍵建立設定草稿。');
    expect(UI_TEXT['zh-TW']['chat.emptyDescriptionDefault']).toContain('「蘋果現在能買嗎」');
    expect(PORTFOLIO_TEXT['zh-TW'].stopLossWarning).toBe('停損接近警示');
  });

  it('uses Taiwan terms on the login page', () => {
    expect(UI_TEXT['zh-TW']['login.loginDescription']).toBe('存取 DSA 量化決策引擎需要有效的登入憑證。');
    expect(UI_TEXT['zh-TW']['login.loginSubmit']).toContain('工作台');
    expect(UI_TEXT['zh-TW']['login.setupDescription']).toContain('工作台');
  });
});
