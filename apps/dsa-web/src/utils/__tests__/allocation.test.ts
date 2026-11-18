import { describe, expect, it } from 'vitest';
import { buildAllocationRows } from '../allocation';

describe('buildAllocationRows', () => {
  it('keeps every row, sorted, when there are at most six parts (zero weights included)', () => {
    expect(buildAllocationRows([
      { name: '金融', value: 18.5 },
      { name: '其他產業', value: 0 },
      { name: '半導體', value: 42 },
    ], 6, '其他')).toEqual([
      { name: '半導體', weightPct: 42, isOther: false },
      { name: '金融', weightPct: 18.5, isOther: false },
      { name: '其他產業', weightPct: 0, isOther: false },
    ]);
  });

  it('folds the tail beyond six rows into one final 其他 row', () => {
    const rows = buildAllocationRows(
      [['G', 6], ['A', 20], ['C', 15], ['H', 4], ['B', 20], ['D', 15], ['E', 10], ['F', 10]]
        .map(([name, value]) => ({ name: name as string, value: value as number })),
      6,
      '其他',
    );
    expect(rows.map((row) => row.name)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', '其他']);
    expect(rows[6]).toEqual({ name: '其他', weightPct: 10, isOther: true });
  });

  it('treats non-finite weights as zero and defaults the other label', () => {
    const rows = buildAllocationRows(
      Array.from({ length: 8 }, (_, index) => ({ name: `S${index}`, value: index === 0 ? Number.NaN : 10 - index })),
    );
    expect(rows).toHaveLength(7);
    expect(rows[6]).toEqual({ name: 'Other', weightPct: 3, isOther: true });
  });
});
