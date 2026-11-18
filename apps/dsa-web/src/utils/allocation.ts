export type AllocationRow = {
  name: string;
  /** Weight in percent (0–100); the input is already a percentage and is not re-normalized. */
  weightPct: number;
  isOther: boolean;
};

/**
 * Ranked allocation rows: sorted by weight descending (ties keep input order); when there are
 * more than `maxRows` parts, the first `maxRows` are kept and the rest fold into one final
 * `otherLabel` row carrying their summed weight. Non-finite weights count as 0.
 */
export function buildAllocationRows(
  items: Array<{ name: string; value: number }>,
  maxRows = 6,
  otherLabel = 'Other',
): AllocationRow[] {
  const ranked = items
    .map((item) => ({ name: item.name, weightPct: Number.isFinite(item.value) ? item.value : 0, isOther: false }))
    .sort((left, right) => right.weightPct - left.weightPct);

  if (ranked.length <= maxRows) {
    return ranked;
  }

  const tail = ranked.slice(maxRows);
  return [
    ...ranked.slice(0, maxRows),
    { name: otherLabel, weightPct: tail.reduce((sum, row) => sum + row.weightPct, 0), isOther: true },
  ];
}
