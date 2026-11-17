import { describe, expect, it } from 'vitest';

import { UI_TEXT, type UiTextKey } from '../uiText';
import { ZH_TW_PHRASE_OVERRIDES } from '../zhTwOverrides';
import { BACKTEST_DIRECTION_EXPECTED_LABELS, PORTFOLIO_TEXT } from '../../locales/featureText';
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
