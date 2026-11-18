/**
 * Pure helpers that turn a stock report into the night desk's right-column data:
 * key levels with distances, entry checklist states and the dashboard fields the panels read.
 */
import { getSentimentLabel, type AnalysisReport, type ReportStrategy } from '../types/analysis';
import { REPORT_COMPONENT_TEXT_ZH_TW } from '../locales/reportComponents.zhTW.generated';
import { normalizeReportLanguage, normalizeReportTextLanguage, type ReportTextLanguage } from './reportLanguage';
import { EM_DASH, formatSignedPercent } from './reportFigures';

// ---------------------------------------------------------------------------
// Level text parsing
// ---------------------------------------------------------------------------

export type ParsedLevel = { value: number | null; note: string };

// First price-like number; thousands separators allowed (1,234.50). No sign: ranges use dashes.
// Skipped: digits glued to letters (MA5, MA20, RSI14) or to another number, and percentages (1%).
const NUMBER_PATTERN = /(?<![A-Za-z\d.,])(?:\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)(?![\d.,]*\s*%)(?![A-Za-z])/;
// A short label before a colon, e.g. 「理想買入點：」 or "Ideal entry point:", is the row label's echo.
const LABEL_PREFIX_PATTERN = /^[^\d：:]{1,24}[：:]\s*/;
// Currency units written right after the number.
const UNIT_PATTERN = /^\s*(?:美元|港元|港币|港幣|元|USD|HKD|CNY)/i;

/**
 * The first decimal number in a strategy level becomes its value; the remaining text is the note.
 * `181.05（突破看 195–200）` → 181.05 with note `（突破看 195–200）`; text without a number has
 * a null value and keeps the whole text as the note.
 */
export function parseLevel(text: string | null | undefined): ParsedLevel {
  const source = (text ?? '').trim();
  if (!source) {
    return { value: null, note: '' };
  }
  const prefixMatch = LABEL_PREFIX_PATTERN.exec(source);
  const body = prefixMatch && NUMBER_PATTERN.test(source.slice(prefixMatch[0].length))
    ? source.slice(prefixMatch[0].length)
    : source;
  const match = NUMBER_PATTERN.exec(body);
  if (!match || match.index === undefined) {
    return { value: null, note: source };
  }
  const value = Number(match[0].replace(/,/g, ''));
  if (!Number.isFinite(value)) {
    return { value: null, note: source };
  }
  const before = body.slice(0, match.index);
  const after = body.slice(match.index + match[0].length).replace(UNIT_PATTERN, '');
  const note = `${before}${after}`.replace(/\s{2,}/g, ' ').trim();
  return { value, note };
}

/** Drops a short `標籤：` prefix that repeats the row label, e.g. 「建議部位：2成」 → 「2成」. */
export const stripLabelPrefix = (text: string): string => {
  const match = LABEL_PREFIX_PATTERN.exec(text);
  const rest = match ? text.slice(match[0].length).trim() : '';
  return rest || text;
};

// ---------------------------------------------------------------------------
// Key levels
// ---------------------------------------------------------------------------

export type KeyLevelKind = 'takeProfit' | 'idealBuy' | 'current' | 'secondaryBuy' | 'stopLoss';

export type KeyLevelRow = {
  kind: KeyLevelKind;
  value: number | null;
  note: string;
  /** Signed percentage distance from the current price, or an em dash. */
  distance: string;
};

const STRATEGY_FIELDS: Array<{ kind: Exclude<KeyLevelKind, 'current'>; field: keyof ReportStrategy }> = [
  { kind: 'takeProfit', field: 'takeProfit' },
  { kind: 'idealBuy', field: 'idealBuy' },
  { kind: 'secondaryBuy', field: 'secondaryBuy' },
  { kind: 'stopLoss', field: 'stopLoss' },
];

/**
 * The four strategy levels plus the current price, highest value first. Distance is
 * (level − current) / current × 100 with two decimals; levels without a number go last.
 */
export function buildKeyLevels(strategy: ReportStrategy | undefined, currentPrice: number | null | undefined): KeyLevelRow[] {
  const current = typeof currentPrice === 'number' && Number.isFinite(currentPrice) && currentPrice > 0 ? currentPrice : null;
  const rows: KeyLevelRow[] = [];
  for (const { kind, field } of STRATEGY_FIELDS) {
    const text = strategy?.[field];
    if (typeof text !== 'string' || !text.trim()) {
      continue;
    }
    const { value, note } = parseLevel(text);
    rows.push({
      kind,
      value,
      note,
      distance: value !== null && current !== null ? formatSignedPercent(((value - current) / current) * 100) : EM_DASH,
    });
  }
  if (current !== null) {
    rows.push({ kind: 'current', value: current, note: '', distance: EM_DASH });
  }
  const numeric = rows.filter((row) => row.value !== null);
  const textual = rows.filter((row) => row.value === null);
  // Stable sort: on equal values the current price stays after the strategy level.
  numeric.sort((left, right) => (right.value as number) - (left.value as number));
  return [...numeric, ...textual];
}

// ---------------------------------------------------------------------------
// Entry checklist
// ---------------------------------------------------------------------------

export type ChecklistState = 'pass' | 'check' | 'fail' | 'unknown';
export type ChecklistItem = { state: ChecklistState; text: string };

const CHECKLIST_PREFIX_PATTERN = /^(?:检查项|檢查項)\s*\d+\s*[：:]\s*/;

/** ✅ → pass, ⚠️ (with or without U+FE0F) → check, ❌ → fail; the emoji and 檢查項N： prefix are removed. */
export function parseChecklistItem(text: string): ChecklistItem {
  const trimmed = text.trim();
  let state: ChecklistState = 'unknown';
  let rest = trimmed;
  if (trimmed.startsWith('✅')) {
    state = 'pass';
    rest = trimmed.slice('✅'.length);
  } else if (trimmed.startsWith('⚠')) {
    state = 'check';
    rest = trimmed.slice('⚠'.length).replace(/^️/, '');
  } else if (trimmed.startsWith('❌')) {
    state = 'fail';
    rest = trimmed.slice('❌'.length);
  }
  return { state, text: rest.trim().replace(CHECKLIST_PREFIX_PATTERN, '').trim() };
}

// Leading status emoji on risk / catalyst lines; the panel draws its own − / + sign.
const LEADING_EMOJI_PATTERN = /^(?:\p{Extended_Pictographic}\uFE0F?\s*)+/u;

export const stripLeadingEmoji = (text: string): string => text.replace(LEADING_EMOJI_PATTERN, '').trim();

// ---------------------------------------------------------------------------
// Dashboard selection
// ---------------------------------------------------------------------------

export type DeskDashboard = {
  riskAlerts: string[];
  positiveCatalysts: string[];
  actionChecklist: string[];
  suggestedPosition: string | null;
  nextCheckTime: string | null;
  positionStrategy: { suggestedPosition: string | null; entryPlan: string | null; riskControl: string | null };
  watchConditions: string[];
  timeSensitivity: string | null;
  /** `rawResult.confidence_level` (e.g. 中), shown next to the core conclusion label. */
  confidenceLevel: string | null;
};

type UnknownRecord = Record<string, unknown>;

const asRecord = (value: unknown): UnknownRecord | null => (
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as UnknownRecord : null
);

// The history API deep-camelCases payloads, but raw results stored elsewhere may keep snake_case.
const pick = (record: UnknownRecord | null, camel: string, snake: string): unknown => (
  record ? record[camel] ?? record[snake] : undefined
);

const asText = (value: unknown): string | null => (typeof value === 'string' && value.trim() ? value.trim() : null);

const asTextList = (value: unknown): string[] => (
  Array.isArray(value) ? value.map(asText).filter((item): item is string => item !== null) : []
);

/** Reads `details.rawResult.dashboard` defensively: wrong types become empty values, never errors. */
export function selectDashboard(report: Pick<AnalysisReport, 'details'> | null | undefined): DeskDashboard {
  const rawResult = asRecord(report?.details?.rawResult);
  const dashboard = asRecord(rawResult?.dashboard);
  const intelligence = asRecord(dashboard?.intelligence);
  const battlePlan = asRecord(pick(dashboard, 'battlePlan', 'battle_plan'));
  const positionStrategy = asRecord(pick(battlePlan, 'positionStrategy', 'position_strategy'));
  const phaseDecision = asRecord(pick(dashboard, 'phaseDecision', 'phase_decision'));
  const coreConclusion = asRecord(pick(dashboard, 'coreConclusion', 'core_conclusion'));
  const suggestedPosition = asText(pick(positionStrategy, 'suggestedPosition', 'suggested_position'));
  return {
    riskAlerts: asTextList(pick(intelligence, 'riskAlerts', 'risk_alerts')),
    positiveCatalysts: asTextList(pick(intelligence, 'positiveCatalysts', 'positive_catalysts')),
    actionChecklist: asTextList(pick(battlePlan, 'actionChecklist', 'action_checklist')),
    suggestedPosition,
    nextCheckTime: asText(pick(phaseDecision, 'nextCheckTime', 'next_check_time')),
    positionStrategy: {
      suggestedPosition,
      entryPlan: asText(pick(positionStrategy, 'entryPlan', 'entry_plan')),
      riskControl: asText(pick(positionStrategy, 'riskControl', 'risk_control')),
    },
    watchConditions: asTextList(pick(phaseDecision, 'watchConditions', 'watch_conditions')),
    timeSensitivity: asText(pick(coreConclusion, 'timeSensitivity', 'time_sensitivity')),
    confidenceLevel: asText(pick(rawResult, 'confidenceLevel', 'confidence_level')),
  };
}

// ---------------------------------------------------------------------------
// Report market snapshot
// ---------------------------------------------------------------------------

export type ReportSnapshotQuote = {
  open: number | null;
  high: number | null;
  low: number | null;
  prevClose: number | null;
  /** Volume as the report wrote it (e.g. 1516.96 萬股); the units vary by market. */
  volumeText: string | null;
};

const snapshotNumber = (value: unknown): number | null => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value !== 'string' || !/^\s*-?[\d,]+(?:\.\d+)?\s*$/.test(value)) {
    return null;
  }
  const parsed = Number(value.replace(/,/g, ''));
  return Number.isFinite(parsed) ? parsed : null;
};

/**
 * The open / high / low / previous close the report itself captured (`rawResult.market_snapshot`),
 * used for the quote row when no daily bar matches the report day. Missing values ("N/A") are null.
 */
export function selectMarketSnapshot(report: Pick<AnalysisReport, 'details'> | null | undefined): ReportSnapshotQuote | null {
  const snapshot = asRecord(pick(asRecord(report?.details?.rawResult), 'marketSnapshot', 'market_snapshot'));
  if (!snapshot) {
    return null;
  }
  const volume = asText(snapshot.volume);
  const quote: ReportSnapshotQuote = {
    open: snapshotNumber(snapshot.open),
    high: snapshotNumber(snapshot.high),
    low: snapshotNumber(snapshot.low),
    prevClose: snapshotNumber(pick(snapshot, 'prevClose', 'prev_close')),
    volumeText: volume && volume.toUpperCase() !== 'N/A' ? volume : null,
  };
  return Object.values(quote).some((value) => value !== null) ? quote : null;
}

// ---------------------------------------------------------------------------
// Score labels
// ---------------------------------------------------------------------------

/** Sentiment label for a score in the report text language (zh-TW labels come from the generated table). */
export function resolveSentimentLabel(score: number, language: ReportTextLanguage): string {
  const textLanguage = normalizeReportTextLanguage(language);
  const label = getSentimentLabel(score, normalizeReportLanguage(textLanguage));
  return textLanguage === 'zh-TW'
    ? (REPORT_COMPONENT_TEXT_ZH_TW.sentimentLabels as Record<string, string>)[label] ?? label
    : label;
}

/** Filled segments of the 20-segment score bar: floor(clamp(score, 0, 100) / 5). */
export function countFilledSegments(score: number): number {
  const clamped = Number.isFinite(score) ? Math.min(100, Math.max(0, score)) : 0;
  return Math.floor(clamped / 5);
}
