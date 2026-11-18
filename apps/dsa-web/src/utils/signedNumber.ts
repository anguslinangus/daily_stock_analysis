export type SignedTone = 'up' | 'down' | 'flat';

const MINUS_SIGN = '−';

/** The value as displayed: rounded to `decimals`, with −0 normalized to 0. */
function roundForDisplay(value: number, decimals: number): number {
  const rounded = Number(value.toFixed(decimals));
  return rounded === 0 ? 0 : rounded;
}

/**
 * Direction of a change as shown: decided by the value rounded to `decimals`, so 0.004 shown as
 * 0.00 is flat rather than "up".
 */
export function signedTone(value: number | null | undefined, decimals: number): SignedTone {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'flat';
  const rounded = roundForDisplay(value, decimals);
  if (rounded > 0) return 'up';
  if (rounded < 0) return 'down';
  return 'flat';
}

/** `+1,234.50` / `−88.00` / `0.00`: explicit sign (U+2212 for negatives) on the rounded, grouped value. */
export function formatSignedNumber(value: number, decimals: number, options: { grouping?: boolean } = {}): string {
  const rounded = roundForDisplay(value, decimals);
  const sign = rounded > 0 ? '+' : rounded < 0 ? MINUS_SIGN : '';
  const magnitude = options.grouping === false
    ? Math.abs(rounded).toFixed(decimals)
    : Math.abs(rounded).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return `${sign}${magnitude}`;
}

/** Text token class of a signed change: green up, red down, --muted-text when flat or missing. */
export function signedToneClass(value: number | null | undefined, decimals: number): string {
  const tone = signedTone(value, decimals);
  return tone === 'up' ? 'text-market-up' : tone === 'down' ? 'text-market-down' : 'text-muted-text';
}
