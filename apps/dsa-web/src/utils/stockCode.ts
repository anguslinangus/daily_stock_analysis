/**
 * Normalize stock code by stripping exchange prefixes/suffixes.
 *
 * Mirrors the behavior of data_provider.base.normalize_stock_code in the backend.
 * Mainland A-share prefixes/suffixes (SH/SZ/BJ) are no longer normalized: those
 * codes are rejected by validateStockCode() and the backend gate.
 *
 *   HK00700     → HK00700    00700       → HK00700
 *   00700.HK    → HK00700
 *   hk1810      → HK01810    1810.HK     → HK01810
 *   7203.T      → 7203.T     005930.KS   → 005930.KS
 *   AAPL        → AAPL       TSLA        → TSLA
 */
export function normalizeStockCode(stockCode: string): string {
  const code = stockCode.trim();
  const upper = code.toUpperCase();

  // Normalize HK prefix to a canonical 5-digit form (e.g. hk1810 → HK01810)
  if (upper.startsWith('HK') && !upper.startsWith('HK.')) {
    const candidate = upper.slice(2);
    if (/^\d{1,5}$/.test(candidate) && candidate.length >= 1 && candidate.length <= 5) {
      return `HK${candidate.padStart(5, '0')}`;
    }
  }

  // Pure 5-digit codes are HK stocks by validateStockCode() contract.
  if (/^\d{5}$/.test(upper)) {
    return `HK${upper}`;
  }

  // Canonicalize JP/KR/TW suffix forms and .HK suffix to the HK prefix form
  if (code.includes('.')) {
    const dotIndex = code.lastIndexOf('.');
    const base = code.slice(0, dotIndex);
    const suffix = code.slice(dotIndex + 1).toUpperCase();

    // JP/KR Yahoo suffix-only codes are canonical as uppercase suffix forms.
    if (suffix === 'T' && /^\d{4,5}$/.test(base)) {
      return `${base}.${suffix}`;
    }
    if ((suffix === 'KS' || suffix === 'KQ') && /^\d{6}$/.test(base)) {
      return `${base}.${suffix}`;
    }
    // TW Yahoo suffix-only codes (TWSE `.TW` / TPEx `.TWO`), base 4-6 digits.
    if ((suffix === 'TW' || suffix === 'TWO') && /^\d{4,6}$/.test(base)) {
      return `${base}.${suffix}`;
    }

    // 00700.HK → HK00700
    if (suffix === 'HK' && /^\d{1,5}$/.test(base)) {
      return `HK${base.padStart(5, '0')}`;
    }
  }

  return code;
}

function stockCodeMatchKey(stockCode: string): string {
  return normalizeStockCode(stockCode).toUpperCase();
}

export function areStockCodesEquivalent(left: string, right: string): boolean {
  if (!left.trim() || !right.trim()) return false;
  return stockCodeMatchKey(left) === stockCodeMatchKey(right);
}

export function findMatchingStockCode(codes: string[], stockCode: string): string | undefined {
  if (!stockCode.trim()) return undefined;
  const targetKey = stockCodeMatchKey(stockCode);
  return codes.find((code) => code.trim() && stockCodeMatchKey(code) === targetKey);
}

export function includesStockCode(codes: string[], stockCode: string): boolean {
  return findMatchingStockCode(codes, stockCode) !== undefined;
}

// ============ Asset-aware identity key (PR #2312) ============
//
// Tasks, history items, stock-bar rows and reports may carry an optional
// `asset_type`. Stored legacy reports tagged `assetType=index` keep their own
// case-folded bucket so they never fold into a same-code stock row;
// `normalizeStockCode` is deliberately NOT applied to them.

export type AssetAwareAssetType = 'stock' | 'index';

function foldIndexKey(code: string): string {
  // Locale-independent: `toLocaleLowerCase()` under the Turkish locale maps
  // `I` to dotless `ı`. The stored code is plain ASCII, so `toLowerCase()`
  // is always correct.
  return code.trim().toLowerCase();
}

/**
 * Asset-aware identity key shared by stock-bar, watchlist fallback, active
 * task, completed-refresh and batch-dedupe grouping.
 *
 * - `assetType === 'index'` (stored legacy rows) -> case-folded bucket (never
 *   runs stock normalization, so it stays distinct from a same-code stock).
 * - otherwise (stock or unknown) -> existing stock normalization semantics.
 */
export function toAssetAwareCodeKey(
  code: string | null | undefined,
  assetType?: AssetAwareAssetType | null,
): string {
  const trimmed = (code ?? '').trim();
  if (!trimmed) return '';
  if (assetType === 'index') {
    return foldIndexKey(trimmed);
  }
  return normalizeStockCode(trimmed).toUpperCase();
}

/**
 * Asset-aware equivalence used by row selection / notice matching: an index
 * row never matches a same-code stock row, because each side carries its own
 * asset type.
 */
export function areAssetAwareCodesEquivalent(
  left: string | null | undefined,
  leftAssetType: AssetAwareAssetType | null | undefined,
  right: string | null | undefined,
  rightAssetType: AssetAwareAssetType | null | undefined,
): boolean {
  const leftKey = toAssetAwareCodeKey(left, leftAssetType);
  const rightKey = toAssetAwareCodeKey(right, rightAssetType);
  return Boolean(leftKey && rightKey && leftKey === rightKey);
}
