/**
 * Number formatting for the home report figures. Every output is meant for a
 * `font-mono tabular-nums` element; missing values render as an em dash.
 */
import type { UiLanguage, UiTextKey } from '../i18n/uiText';

export const EM_DASH = '—';
/** U+2212 MINUS SIGN, so negative figures line up with the plus sign in tabular columns. */
export const MINUS_SIGN = '−';

const isFiniteNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/** Fixed decimals (2 by default) with thousands separators. */
export function formatPrice(value: number | null | undefined, decimals = 2): string {
  if (!isFiniteNumber(value)) {
    return EM_DASH;
  }
  const text = Math.abs(value).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return value < 0 ? `${MINUS_SIGN}${text}` : text;
}

/** Signed number such as `+1.20` or `−3.59`; zero has no sign. */
export function formatSignedNumber(value: number | null | undefined, decimals = 2): string {
  if (!isFiniteNumber(value)) {
    return EM_DASH;
  }
  const rounded = Number(value.toFixed(decimals));
  const text = Math.abs(rounded).toFixed(decimals);
  if (rounded > 0) return `+${text}`;
  if (rounded < 0) return `${MINUS_SIGN}${text}`;
  return text;
}

/** Signed percentage such as `+7.77%` or `−4.16%`; zero has no sign. */
export function formatSignedPercent(value: number | null | undefined, decimals = 2): string {
  const text = formatSignedNumber(value, decimals);
  return text === EM_DASH ? text : `${text}%`;
}

/** `2026-11-13` → `11/13`; other strings are returned unchanged. */
export function formatShortDate(value: string): string {
  const match = /^\d{4}-(\d{2})-(\d{2})/.exec(value);
  return match ? `${match[1]}/${match[2]}` : value;
}

/** `2026-11-13` → `2026/11/13`; other strings are returned unchanged. */
export function formatFullDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return match ? `${match[1]}/${match[2]}/${match[3]}` : value;
}

/** Volume in 萬／億 for Chinese interfaces and compact K/M/B for English. */
export function formatKlineVolume(
  value: number | null | undefined,
  language: UiLanguage,
  t: (key: UiTextKey) => string,
): string {
  if (!isFiniteNumber(value)) {
    return EM_DASH;
  }
  if (language === 'en') {
    return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(value);
  }
  if (Math.abs(value) >= 1e8) {
    return `${(value / 1e8).toFixed(2)} ${t('report.unit.hundredMillion')}`;
  }
  if (Math.abs(value) >= 1e4) {
    return `${(value / 1e4).toFixed(2)} ${t('report.unit.tenThousand')}`;
  }
  return value.toLocaleString('en-US', { maximumFractionDigits: 0 });
}
