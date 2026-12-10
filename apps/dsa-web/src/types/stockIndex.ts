/**
 * Stock Index Type Definitions
 *
 * Stock data index for autocomplete functionality
 */

/**
 * Mainland A-share (CN) and Beijing (BSE) rows were removed from the frozen index.
 * The frozen index carries no TW rows; TW suggestions come from the live search fallback.
 */
export type Market = 'HK' | 'US' | 'JP' | 'KR' | 'TW' | 'INDEX' | 'ETF';
export type AssetType = 'stock' | 'index' | 'etf';

/**
 * Stock index item (full format)
 */
export interface StockIndexItem {
  /** Canonical code: 00700.HK */
  canonicalCode: string;
  /** Display code: 00700 */
  displayCode: string;
  /** Chinese name: 腾讯控股 */
  nameZh: string;
  /** English name: Tencent Holdings */
  nameEn?: string;
  /** Pinyin full: tengxunkonggu */
  pinyinFull?: string;
  /** Pinyin abbreviation: txkg */
  pinyinAbbr?: string;
  /** Aliases: ["腾讯"] */
  aliases?: string[];
  /** Market */
  market: Market;
  /** Asset type */
  assetType: AssetType;
  /** Is active */
  active: boolean;
  /** Popularity */
  popularity?: number;
}

/**
 * Stock search suggestion item
 */
export interface StockSuggestion {
  /** Canonical code */
  canonicalCode: string;
  /** Display code */
  displayCode: string;
  /** Chinese name */
  nameZh: string;
  /** Market */
  market: Market;
  /** Match type */
  matchType: 'exact' | 'prefix' | 'contains' | 'fuzzy';
  /** Match field */
  matchField: 'code' | 'name' | 'pinyin' | 'alias';
  /** Sort score */
  score: number;
  /** Where the suggestion came from; absent means the static index */
  source?: 'index' | 'live';
}

/**
 * Compressed format stock index item (for reducing file size)
 */
export type StockIndexTuple = [
  string,  // canonicalCode
  string,  // displayCode
  string,  // nameZh
  string | undefined, // pinyinFull
  string | undefined, // pinyinAbbr
  string[], // aliases (required, use empty array if none)
  Market,
  AssetType,
  boolean, // active
  number | undefined, // popularity
];

/**
 * Stock index data (supports two formats)
 */
export type StockIndexData = StockIndexItem[] | StockIndexTuple[];
