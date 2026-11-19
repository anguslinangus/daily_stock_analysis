import { describe, expect, it } from 'vitest';
import { checklistMarkState, parseChecklistItem, splitStatusEmoji, stripEmoji, stripLeadingEmoji } from '../reportMarks';

describe('splitStatusEmoji (spec: Example: Emoji mapping)', () => {
  it.each([
    ['\u{2705} 通過', 'pass'],
    ['\u{2714}\u{FE0F} 通過', 'pass'],
    ['\u{2611}\u{FE0F} 通過', 'pass'],
    ['\u{274C} 不符', 'fail'],
    ['\u{2716}\u{FE0F} 不符', 'fail'],
    ['\u{26A0}\u{FE0F} 待查', 'check'],
    ['\u{26A0} 待查', 'check'],
    ['\u{2713} 通過', 'pass'],
    ['\u{2717} 不符', 'fail'],
  ])('%s maps to %s', (text, status) => {
    const parts = splitStatusEmoji(text);
    expect(parts[0]).toEqual({ status });
    expect(parts.slice(1).join('')).toMatch(/^(通過|不符|待查)$/);
  });

  it.each([
    '\u{1F7E2}', '\u{1F7E1}', '\u{1F7E0}', '\u{1F534}', '\u{26AA}', '\u{1F4C8}', '\u{1F4C9}',
    '\u{1F4CA}', '\u{1F4CC}', '\u{2728}', '\u{1F4E2}', '\u{1F4F0}', '\u{1F4AD}', '\u{1F4A1}', '\u{1F3AF}',
    '\u{1F6E1}\u{FE0F}', '\u{1F9E9}', '\u{1F4DC}', '\u{1F4CB}', '\u{1F4BC}', '\u{1F4B0}', '\u{1F4CD}',
    '\u{1F195}', '\u{23F0}', '\u{1F402}', '\u{1F43B}', '\u{1F38A}', '\u{1F6D1}', '\u{1F535}', '\u{1F310}',
    '\u{1F916}', '\u{1F680}', '\u{1F6A8}', '\u{2757}', '\u{1F1FA}\u{1F1F8}', '\u{1F1E8}',
    '\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}',
  ])('%s is removed with the spaces after it', (emoji) => {
    expect(splitStatusEmoji(`${emoji} 標題`)).toEqual(['標題']);
  });

  it('keeps ©, ®, ™ and arrows as text', () => {
    expect(splitStatusEmoji('© 2026 DSA® ™ → ↑ ↓')).toEqual(['© 2026 DSA® ™ → ↑ ↓']);
  });

  it('splits status marks out of running text and drops decorative emoji', () => {
    expect(splitStatusEmoji('\u{2705} 支撐有效 \u{1F680}')).toEqual([{ status: 'pass' }, '支撐有效 ']);
    expect(splitStatusEmoji('前段 \u{26A0}\u{FE0F}【2026-11-14】重大風險')).toEqual(['前段 ', { status: 'check' }, '【2026-11-14】重大風險']);
    expect(splitStatusEmoji('')).toEqual([]);
  });

  it('treats a ZWJ sequence as one emoji', () => {
    expect(splitStatusEmoji('\u{1F469}\u{200D}\u{1F4BB} 分析師')).toEqual(['分析師']);
  });
});

describe('stripLeadingEmoji', () => {
  it('removes status and decorative emoji before the text', () => {
    expect(stripLeadingEmoji('\u{26A0}\u{FE0F} 未配置搜索渠道')).toBe('未配置搜索渠道');
    expect(stripLeadingEmoji('\u{1F4CA}\u{1F4C8} 大盤')).toBe('大盤');
    expect(stripLeadingEmoji('→ 箭頭保留')).toBe('→ 箭頭保留');
  });
});

describe('parseChecklistItem', () => {
  it.each([
    ['\u{26A0}\u{FE0F} 检查项1：多头排列', 'check', '多头排列'],
    ['\u{26A0} 檢查項3：量能配合', 'check', '量能配合'],
    ['\u{2705} Check 2: Bias is reasonable', 'pass', 'Bias is reasonable'],
    ['\u{274C} check 4：No major negatives', 'fail', 'No major negatives'],
    ['\u{1F4CC} 觀察量能', 'unknown', '觀察量能'],
    ['量能待觀察', 'unknown', '量能待觀察'],
  ])('%s', (text, state, rest) => {
    expect(parseChecklistItem(text)).toEqual({ state, text: rest });
  });

  it('maps unknown to the none mark', () => {
    expect(checklistMarkState('unknown')).toBe('none');
    expect(checklistMarkState('fail')).toBe('fail');
  });
});

describe('stripEmoji', () => {
  it('removes trailing and inner emoji from a plain-text title', () => {
    expect(stripEmoji('一、盤面總覽 \u{1F4CA}')).toBe('一、盤面總覽');
    expect(stripEmoji('五、風險 \u{26A0}\u{FE0F} 提示')).toBe('五、風險 提示');
    expect(stripEmoji('© 2026 →')).toBe('© 2026 →');
  });
});

describe('emoji edge cases (review M1 / M2 / L7)', () => {
  it('turns a keycap into its digit', () => {
    expect(splitStatusEmoji('1\u{FE0F}\u{20E3} 第一步')).toEqual(['1 第一步']);
    expect(stripEmoji('#\u{20E3} 標籤')).toBe('# 標籤');
  });

  it.each([
    '\u{2794}', '\u{27A1}', '\u{2776}', '\u{2460}', '\u{2B05}', '\u{2B06}', '\u{2B07}', '\u{2934}', '\u{2935}',
    '\u{3030}', '\u{303D}', '\u{3297}', '\u{3299}', '\u{203C}', '\u{2049}', '\u{2139}', '\u{231A}', '\u{25B6}', '\u{25C0}',
  ])('keeps the text symbol %s', (symbol) => {
    expect(splitStatusEmoji(`前 ${symbol} 後`)).toEqual([`前 ${symbol} 後`]);
  });

  it('drops the variation selector left behind a kept symbol', () => {
    expect(splitStatusEmoji('多空 \u{2194}\u{FE0F} 震盪')).toEqual(['多空 \u{2194} 震盪']);
    expect(stripEmoji('\u{25B6}\u{FE0F} 播放')).toBe('\u{25B6} 播放');
  });

  it('maps the backend ✓ / ⚠ MACD lines', () => {
    expect(splitStatusEmoji('\u{2713} 多头排列，持续上涨')).toEqual([{ status: 'pass' }, '多头排列，持续上涨']);
    expect(splitStatusEmoji('\u{26A0} 空头排列')).toEqual([{ status: 'check' }, '空头排列']);
  });
});

describe('parseChecklistItem (review D2 / L6)', () => {
  it.each([
    ['\u{1F6A8} 检查项5：重大利空', 'fail', '重大利空'],
    ['\u{2757} 检查项6：量能萎缩', 'fail', '量能萎缩'],
    ['- \u{2705} 检查项1：多头排列', 'pass', '多头排列'],
    ['**\u{274C} 检查项2：乖离过大**', 'fail', '乖离过大'],
    ['- **\u{26A0}\u{FE0F} Check 3:** volume', 'check', 'volume'],
    ['\u{2713} 均线多头', 'pass', '均线多头'],
  ])('%s', (text, state, rest) => {
    expect(parseChecklistItem(text)).toEqual({ state, text: rest });
  });
});

describe('parseChecklistItem (spec: Native mark prefixes are parsed like status emoji)', () => {
  it.each([
    ['\u{25A0} 檢查項1：多頭排列', 'pass', '多頭排列'],
    ['\u{25A1} 检查项2：量能配合', 'check', '量能配合'],
    ['\u{25C6} 檢查項3：乖離率合理', 'fail', '乖離率合理'],
    ['\u{25C6} 不符 檢查項2：乖離率合理', 'fail', '乖離率合理'],
    ['\u{25A0} 通过 检查项1：多头排列', 'pass', '多头排列'],
    ['\u{25A1} 待查：量能', 'check', '量能'],
    ['\u{25A1} Check 3: volume confirms', 'check', 'volume confirms'],
    ['\u{25A0} Pass Check 1: trend', 'pass', 'trend'],
    ['- **\u{25C6} Fail** 檢查項4：利空', 'fail', '利空'],
    ['通過：籌碼健康', 'pass', '籌碼健康'],
    ['通过 筹码健康', 'unknown', '通过 筹码健康'],
    ['待查: 量能', 'check', '量能'],
    ['不符：跌破均線', 'fail', '跌破均線'],
    ['Pass: trend intact', 'pass', 'trend intact'],
    ['Check volume first', 'unknown', 'Check volume first'],
    ['Fail: below MA20', 'fail', 'below MA20'],
    ['Check 3: volume confirms', 'unknown', 'volume confirms'],
    ['Passive inflow', 'unknown', 'Passive inflow'],
    ['Checklist done', 'unknown', 'Checklist done'],
    ['通过率偏低', 'unknown', '通过率偏低'],
    ['估值合理', 'unknown', '估值合理'],
    ['乖離 \u{25A0} 收斂', 'unknown', '乖離 \u{25A0} 收斂'],
  ])('%s', (text, state, rest) => {
    expect(parseChecklistItem(text)).toEqual({ state, text: rest });
  });
});

