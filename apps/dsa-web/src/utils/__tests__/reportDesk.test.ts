import { describe, expect, it } from 'vitest';
import {
  buildKeyLevels,
  countFilledSegments,
  parseChecklistItem,
  parseLevel,
  selectDashboard,
  stripLabelPrefix,
  stripLeadingEmoji,
} from '../reportDesk';

describe('parseLevel (spec: Level text parsing)', () => {
  it.each([
    ['181.05（突破看 195–200）', 181.05, '（突破看 195–200）'],
    ['168.00 MA10 縮量確認', 168, 'MA10 縮量確認'],
    ['等待回測確認', null, '等待回測確認'],
  ])('%s', (text, value, note) => {
    expect(parseLevel(text)).toEqual({ value, note });
  });

  it('drops a label prefix and the currency unit from real report text', () => {
    expect(parseLevel('理想買入點：168.00元（MA10附近，需確認獲支撐且量能縮減）')).toEqual({
      value: 168,
      note: '（MA10附近，需確認獲支撐且量能縮減）',
    });
  });

  it.each([
    ['MA20 下方約 1%，159.50', 159.5],
    ['Ideal entry point: 168.00 (near MA10)', 168],
    ['跌破MA20（約161元）停損', 161],
    ['RSI14 回到 50 以下再看 152.3', 50],
    ['等待 MA5 上穿 MA10', null],
  ])('skips MA/indicator digits and percentages in %s', (text, value) => {
    expect(parseLevel(text).value).toBe(value);
  });

  it('drops an English label prefix', () => {
    expect(parseLevel('Ideal entry point: 168.00 (near MA10)')).toEqual({ value: 168, note: '(near MA10)' });
  });

  it('accepts thousands separators', () => {
    expect(parseLevel('1,234.50 前高').value).toBe(1234.5);
  });

  it('returns an empty note for empty input', () => {
    expect(parseLevel(undefined)).toEqual({ value: null, note: '' });
  });
});

describe('buildKeyLevels (spec: Levels sorted with distances)', () => {
  it('sorts the levels around the current price with signed distances', () => {
    const rows = buildKeyLevels(
      {
        takeProfit: '181.05（突破看 195–200）',
        idealBuy: '168.00 MA10 縮量確認',
        secondaryBuy: '161.00',
        stopLoss: '159.50',
      },
      167.99,
    );
    expect(rows.map((row) => [row.kind, row.value, row.distance])).toEqual([
      ['takeProfit', 181.05, '+7.77%'],
      ['idealBuy', 168, '+0.01%'],
      ['current', 167.99, '—'],
      ['secondaryBuy', 161, '−4.16%'],
      ['stopLoss', 159.5, '−5.05%'],
    ]);
  });

  it('puts levels without a number last and omits the current row without a price', () => {
    const rows = buildKeyLevels({ takeProfit: '等待回測確認', stopLoss: '159.50' }, undefined);
    expect(rows.map((row) => [row.kind, row.distance])).toEqual([
      ['stopLoss', '—'],
      ['takeProfit', '—'],
    ]);
  });
});

describe('parseChecklistItem (spec: Checklist mapping)', () => {
  it.each([
    ['⚠️ 检查项1：多头排列', 'check', '多头排列'],
    ['✅ 检查项2：乖离率合理', 'pass', '乖离率合理'],
    ['❌ 检查项4：无重大利空', 'fail', '无重大利空'],
    ['⚠ 檢查項3：量能配合', 'check', '量能配合'],
    ['量能待觀察', 'unknown', '量能待觀察'],
  ])('%s', (text, state, rest) => {
    expect(parseChecklistItem(text)).toEqual({ state, text: rest });
  });
});

describe('selectDashboard', () => {
  it('reads camelCased dashboard fields and drops wrong types', () => {
    const dashboard = selectDashboard({
      details: {
        rawResult: {
          confidenceLevel: '中',
          dashboard: {
            intelligence: { riskAlerts: ['a', 3, ''], positiveCatalysts: 'nope' },
            battlePlan: {
              actionChecklist: ['✅ x'],
              positionStrategy: { suggestedPosition: '2 成', entryPlan: '分批', riskControl: 7 },
            },
            phaseDecision: { nextCheckTime: '09:45', watchConditions: ['開盤觀察'] },
            coreConclusion: { timeSensitivity: '本週內' },
          },
        },
      },
    });
    expect(dashboard).toEqual({
      riskAlerts: ['a'],
      positiveCatalysts: [],
      actionChecklist: ['✅ x'],
      suggestedPosition: '2 成',
      nextCheckTime: '09:45',
      positionStrategy: { suggestedPosition: '2 成', entryPlan: '分批', riskControl: null },
      watchConditions: ['開盤觀察'],
      timeSensitivity: '本週內',
      confidenceLevel: '中',
    });
  });

  it('accepts snake_case keys', () => {
    const dashboard = selectDashboard({
      details: { rawResult: { dashboard: { battle_plan: { action_checklist: ['❌ y'] } } } },
    });
    expect(dashboard.actionChecklist).toEqual(['❌ y']);
  });

  it('returns empty values for a missing or malformed dashboard', () => {
    expect(selectDashboard({ details: { rawResult: { dashboard: [] } } }).riskAlerts).toEqual([]);
    expect(selectDashboard(null).nextCheckTime).toBeNull();
  });
});

describe('countFilledSegments (spec: Filled segment count)', () => {
  it.each([[0, 0], [4, 0], [42, 8], [99, 19], [100, 20], [130, 20], [-5, 0]])('score %s fills %s', (score, filled) => {
    expect(countFilledSegments(score)).toBe(filled);
  });
});

describe('stripLeadingEmoji', () => {
  it('removes status emoji before the text', () => {
    expect(stripLeadingEmoji('⚠️【2026-11-14】重大風險')).toBe('【2026-11-14】重大風險');
    expect(stripLeadingEmoji('✅ Q3 強勁')).toBe('Q3 強勁');
  });
});

describe('stripLabelPrefix', () => {
  it('drops a repeated label before a colon', () => {
    expect(stripLabelPrefix('建議部位：2成（保守）')).toBe('2成（保守）');
    expect(stripLabelPrefix('2 成')).toBe('2 成');
  });
});
