import { formatUiText, type UiLanguage } from '../i18n/uiText';
import { CURRENCY_FORMAT_TEXT } from '../locales/featureText';
import { MINUS_SIGN } from './reportFigures';
import { MISSING_FIGURE } from './signedNumber';

export const SUPPORTED_CURRENCIES = ['USD', 'CNY', 'HKD', 'TWD', 'JPY', 'KRW'] as const;
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];
export type FxStatus = 'fresh' | 'stale' | 'missing';

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  CNY: '¥',
  HKD: 'HK$',
  TWD: 'NT$',
  JPY: 'JP¥',
  KRW: '₩',
};

const EN_UNITS: Array<[number, string]> = [
  [1, ''],
  [1e3, 'K'],
  [1e6, 'M'],
  [1e9, 'B'],
  [1e12, 'T'],
];

/**
 * Pick the unit for a magnitude, rolling over when rounding reaches the next unit
 * (999,950 → 1.0M rather than 1000.0K; 9,999.996 → 1 萬).
 */
function pickUnit(magnitude: number, units: Array<[number, string]>, format: (scaled: number, unit: string) => string): [string, string] {
  let index = 0;
  units.forEach(([threshold], i) => {
    if (magnitude >= threshold) index = i;
  });
  for (;;) {
    const [threshold, unit] = units[index];
    const text = format(magnitude / threshold, unit);
    const rounded = Number(text.replace(/,/g, ''));
    if (index + 1 < units.length && rounded * threshold >= units[index + 1][0]) {
      index += 1;
      continue;
    }
    return [text, unit];
  }
}

export function currencySymbol(currency: string | null | undefined): string {
  const code = (currency || '').toUpperCase();
  return CURRENCY_SYMBOLS[code] ?? (code ? `${code} ` : '');
}

function isChinese(language: UiLanguage): boolean {
  return language === 'zh' || language === 'zh-TW';
}

/** Up to two decimals with grouping; a whole number drops `.00` (1000 → "1,000", 12.345 → "12.35"). */
function formatScaled(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  const whole = Number.isInteger(rounded);
  return rounded.toLocaleString('en-US', {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Compact money: USD always `$12.3B` (K/M/B/T, one decimal); other currencies use
 * 億/萬 in Chinese UIs (`¥1.23 億`) and K/M/B/T in English (`¥123.5M`). Below 1000: two decimals.
 */
export function formatCompactMoney(
  value: number | null | undefined,
  currency: string | null | undefined,
  language: UiLanguage,
): string {
  if (value == null || !Number.isFinite(value) || !currency) return MISSING_FIGURE;
  const code = currency.toUpperCase();
  const symbol = currencySymbol(code);
  const sign = value < 0 ? MINUS_SIGN : '';
  const magnitude = Math.abs(value);
  if (code === 'USD' || !isChinese(language)) {
    const [text, unit] = pickUnit(magnitude, EN_UNITS, (scaled, u) => scaled.toFixed(u ? 1 : 2));
    return `${sign}${symbol}${text}${unit}`;
  }
  const words = CURRENCY_FORMAT_TEXT[language];
  const zhUnits: Array<[number, string]> = [[1, ''], [1e4, words.wan], [1e8, words.yi]];
  const [text, unit] = pickUnit(magnitude, zhUnits, (scaled, u) => (u ? formatScaled(scaled) : scaled.toFixed(2)));
  return unit ? `${sign}${symbol}${text} ${unit}` : `${sign}${symbol}${text}`;
}

/** Price with its currency symbol and two decimals (`$2.56`). */
export function formatCurrencyPrice(value: number | null | undefined, currency: string | null | undefined): string {
  if (value == null || !Number.isFinite(value) || !currency) return MISSING_FIGURE;
  return `${currencySymbol(currency)}${value.toFixed(2)}`;
}

/** Marker text for a non-fresh FX status ('' when fresh). */
export function fxStatusLabel(status: FxStatus | string | null | undefined, language: UiLanguage): string {
  const text = CURRENCY_FORMAT_TEXT[language];
  if (status === 'stale') return text.fxStale;
  if (status === 'missing' || status == null) return text.fxMissing;
  return '';
}

export type EquivalentInput = {
  nativeAmount: number | null | undefined;
  rate: number | null | undefined;
  fxStatus: FxStatus | string | null | undefined;
  baseCurrency: string | null | undefined;
  language: UiLanguage;
  /** Compact money (`$171.5M`) instead of a price (`$2.56`). */
  compact?: boolean;
};

/**
 * Base currency equivalent text shown after a native value, matching reports:
 * fresh `≈ $2.56`, stale `≈ $2.56 · 匯率過期`, missing `無匯率`. Empty when nothing to show.
 */
export function formatEquivalent({ nativeAmount, rate, fxStatus, baseCurrency, language, compact = false }: EquivalentInput): string {
  if (nativeAmount == null || !Number.isFinite(nativeAmount) || !baseCurrency) return '';
  if (fxStatus === 'missing' || rate == null || !Number.isFinite(rate)) return fxStatusLabel('missing', language);
  const base = nativeAmount * rate;
  const baseText = compact ? formatCompactMoney(base, baseCurrency, language) : formatCurrencyPrice(base, baseCurrency);
  const marker = fxStatus === 'stale' ? ` · ${fxStatusLabel('stale', language)}` : '';
  return `≈ ${baseText}${marker}`;
}

/** Native text followed by its equivalent in the report form: `¥18.50（≈ $2.56）` / `¥18.50 (≈ $2.56)`. */
export function formatWithEquivalent(nativeText: string, input: EquivalentInput): string {
  const equivalent = formatEquivalent(input);
  if (!equivalent) return nativeText;
  return formatUiText(CURRENCY_FORMAT_TEXT[input.language].equivalentWrap, { native: nativeText, equivalent });
}

/** True when a context needs an equivalent (native differs from base). */
export function needsEquivalent(nativeCurrency: string | null | undefined, baseCurrency: string | null | undefined): boolean {
  return Boolean(nativeCurrency && baseCurrency && nativeCurrency.toUpperCase() !== baseCurrency.toUpperCase());
}
