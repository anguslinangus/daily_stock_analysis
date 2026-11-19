/**
 * Emoji matching for backend / LLM report text. Every emoji this module recognizes is written as a
 * `\u{…}` escape so the governance test (no literal emoji in application source) needs no exceptions.
 * The night desk never shows these characters: status emoji become a `StatusMark`, the rest are removed.
 */

export type StatusMarkState = 'pass' | 'check' | 'fail' | 'none';

/** Status emoji with an unambiguous meaning, mapped to the mark that replaces them. */
export const STATUS_EMOJI: Readonly<Record<string, Exclude<StatusMarkState, 'none'>>> = {
  '\u{2705}': 'pass', // white heavy check mark
  '\u{2714}': 'pass', // heavy check mark
  '\u{2611}': 'pass', // ballot box with check
  '\u{2713}': 'pass', // check mark (stock_analyzer writes it before 多头排列)
  '\u{274C}': 'fail', // cross mark
  '\u{2716}': 'fail', // heavy multiplication x
  '\u{2717}': 'fail', // ballot x
  '\u{26A0}': 'check', // warning sign
};

/**
 * Inside checklist items the alarm emoji are a verdict, not decoration: an item the model marks with
 * a siren or an exclamation mark failed. Elsewhere (headings such as 「風險警報」) they are removed.
 */
const CHECKLIST_ONLY_EMOJI: Readonly<Record<string, Exclude<StatusMarkState, 'none'>>> = {
  '\u{1F6A8}': 'fail', // police car light
  '\u{2757}': 'fail', // heavy exclamation mark
};

// Symbols that are Extended_Pictographic or Dingbats but read as ordinary text in reports: ©, ®, ™,
// arrows, circled digits, heavy arrows, ‼ ℹ ⌚ ⌛ ⁉, the play triangles, small squares, wavy dash and
// the circled ideographs. They are kept (only a trailing variation selector is dropped).
// zh-match: CJK text symbols (〰 〽 ㊗ ㊙) matched in backend / LLM report text, never displayed from here
const TEXT_SYMBOLS = String.raw`[\u{00A9}\u{00AE}\u{203C}\u{2049}\u{2122}\u{2139}\u{2190}-\u{21FF}\u{231A}\u{231B}\u{25AA}\u{25AB}\u{25B6}\u{25C0}\u{2776}-\u{2793}\u{2794}-\u{27BF}\u{2934}\u{2935}\u{2B05}-\u{2B07}\u{3030}\u{303D}\u{3297}\u{3299}]`;
// One emoji: an Extended_Pictographic or Dingbats (U+2700–U+27BF) character that is not a text symbol,
// a regional-indicator flag, with the variation selectors, skin tones, keycap mark, tag characters
// (subdivision flags) and ZWJ joins that belong to the same glyph.
const EMOJI_CORE = String.raw`(?:(?!${TEXT_SYMBOLS})[\p{Extended_Pictographic}\u{2700}-\u{27BF}]|[\u{1F1E6}-\u{1F1FF}]{1,2})`;
// Selectors, skin tones and tags sit in separate alternatives: one character class mixing them reads
// as a modified emoji to no-misleading-character-class.
const EMOJI_TAIL = String.raw`(?:[\u{FE0E}\u{FE0F}]|[\u{1F3FB}-\u{1F3FF}]|[\u{E0020}-\u{E007F}]|\u{20E3})*`;
const EMOJI_UNIT = `${EMOJI_CORE}${EMOJI_TAIL}(?:\\u{200D}${EMOJI_CORE}${EMOJI_TAIL})*`;

/** Matches one emoji (with its selectors / ZWJ joins) and the spaces that follow it. */
export const EMOJI_PATTERN = new RegExp(`(${EMOJI_UNIT})[ \\t\\u{3000}]*`, 'gu');

const LEADING_EMOJI_PATTERN = new RegExp(`^(?:${EMOJI_UNIT}\\s*)+`, 'u');
// Keycaps (1️⃣) keep their digit; a selector left behind a kept text symbol (↔️) is dropped.
const KEYCAP_PATTERN = /([0-9#*])\u{FE0F}?\u{20E3}/gu;
const STRAY_SELECTOR_PATTERN = /[\u{FE0E}\u{FE0F}]/gu;

/** Rewrites keycaps to their digit and drops variation selectors that no longer follow an emoji. */
const normalizeKeycaps = (text: string): string => text.replace(KEYCAP_PATTERN, '$1');
const dropStraySelectors = (text: string): string => text.replace(STRAY_SELECTOR_PATTERN, '');

/** The mark state for one matched emoji, or null when it is decorative. */
export const statusOfEmoji = (
  emoji: string,
  { checklist = false }: { checklist?: boolean } = {},
): Exclude<StatusMarkState, 'none'> | null => {
  const base = Array.from(emoji)[0] ?? '';
  return STATUS_EMOJI[base] ?? (checklist ? CHECKLIST_ONLY_EMOJI[base] ?? null : null);
};

/** Removes leading emoji (status or decorative) and the spaces after them. */
export const stripLeadingEmoji = (text: string): string => (
  dropStraySelectors(normalizeKeycaps(text.trim()).replace(LEADING_EMOJI_PATTERN, '')).trim()
);

/** Removes every emoji (status or decorative) wherever it sits, for plain-text labels such as section titles. */
export const stripEmoji = (text: string): string => (
  dropStraySelectors(normalizeKeycaps(text).replace(EMOJI_PATTERN, '')).replace(/\s{2,}/g, ' ').trim()
);

export type StatusEmojiPart = string | { status: Exclude<StatusMarkState, 'none'> };

/**
 * Splits text into plain runs and status marks. Status emoji become `{ status }`; every other emoji is
 * removed. Spaces after an emoji are consumed, so `U+2705 支撐有效 U+1F680` → `[{pass}, '支撐有效 ']`.
 * Text without emoji comes back as a single string (or an empty array for empty input).
 */
export function splitStatusEmoji(rawText: string): StatusEmojiPart[] {
  const text = normalizeKeycaps(rawText);
  const parts: StatusEmojiPart[] = [];
  let buffer = '';
  let last = 0;
  for (const match of text.matchAll(EMOJI_PATTERN)) {
    const index = match.index ?? 0;
    buffer += text.slice(last, index);
    last = index + match[0].length;
    const status = statusOfEmoji(match[1]);
    if (status) {
      if (buffer) {
        parts.push(dropStraySelectors(buffer));
      }
      buffer = '';
      parts.push({ status });
    }
  }
  buffer = dropStraySelectors(buffer + text.slice(last));
  if (buffer) {
    parts.push(buffer);
  }
  return parts;
}

// ---------------------------------------------------------------------------
// Entry checklist
// ---------------------------------------------------------------------------

export type ChecklistState = 'pass' | 'check' | 'fail' | 'unknown';
export type ChecklistItem = { state: ChecklistState; text: string };

// The English prompts number items as "Check N:", so the prefix is stripped in both languages.
const CHECKLIST_PREFIX_PATTERN = /^(?:检查项|檢查項|Check)\s*\d+\s*[：:]\s*/i;

// Models sometimes wrap an item as a Markdown bullet or bold run (`- **<emoji> 检查项1：…**`).
const CHECKLIST_WRAPPER_PATTERN = /^(?:[-*•]\s+)?(?:\*\*)?/;

/** Native marks the backend now writes instead of emoji: black square, white square, black diamond. */
export const NATIVE_MARKS: Readonly<Record<string, Exclude<StatusMarkState, 'none'>>> = {
  '\u{25A0}': 'pass',
  '\u{25A1}': 'check',
  '\u{25C6}': 'fail',
};

/** A native mark at the start of the text, with an optional selector and the spaces after it. */
export const LEADING_NATIVE_MARK_PATTERN = /^([\u{25A0}\u{25A1}\u{25C6}])[\u{FE0E}\u{FE0F}]?[ \t\u{3000}]*/u;

const STATE_WORDS: Readonly<Record<string, Exclude<StatusMarkState, 'none'>>> = {
  通过: 'pass',
  通過: 'pass',
  Pass: 'pass',
  待查: 'check',
  Check: 'check',
  不符: 'fail',
  Fail: 'fail',
};

// One rule shared with the backend (src/report_marks.py), locked by tests/fixtures/checklist_prefix_cases.json:
// state words are case-sensitive and never the "Check N:" item number (digit lookahead). Right after a
// native mark or status emoji a state word may end with a colon, a space or the text; with no mark it
// counts only when a colon follows, so a sentence such as "Check volume above average" stays unknown.
const STATE_WORD_PATTERN = /^(通过|通過|待查|不符|Pass|Check|Fail)(?!\s*\d+\s*[：:])\s*[：:]\s*/;
const STATE_WORD_AFTER_MARK_PATTERN = /^(通过|通過|待查|不符|Pass|Check|Fail)(?!\s*\d+\s*[：:])(?:\s*[：:]\s*|\s+|$)/;

/**
 * Leading ■ / U+2705 / U+2713 → pass, □ / U+26A0 (with or without U+FE0F) → check, ◆ / U+274C / U+2717 /
 * U+1F6A8 / U+2757 → fail, a bare 通過／待查／不符 (Pass／Check／Fail) word prefix → that state,
 * anything else → unknown. The mark, a label word after a native mark, a leading bullet or bold
 * marker and a 檢查項N： / Check N: prefix are removed from the text.
 */
export function parseChecklistItem(text: string): ChecklistItem {
  let trimmed = text.trim();
  const wrapper = CHECKLIST_WRAPPER_PATTERN.exec(trimmed)?.[0] ?? '';
  if (wrapper) {
    trimmed = trimmed.slice(wrapper.length);
    if (wrapper.includes('**')) {
      trimmed = trimmed.replace(/\*\*/g, '');
    }
  }
  let state: ChecklistState = 'unknown';
  let rest = trimmed;
  const native = LEADING_NATIVE_MARK_PATTERN.exec(trimmed);
  const leading = native ? null : LEADING_EMOJI_PATTERN.exec(trimmed);
  if (native) {
    state = NATIVE_MARKS[native[1]];
    rest = trimmed.slice(native[0].length);
  } else if (leading) {
    state = statusOfEmoji(leading[0].trim(), { checklist: true }) ?? 'unknown';
    rest = dropStraySelectors(trimmed.slice(leading[0].length));
  }
  if (state !== 'unknown') {
    const label = STATE_WORD_AFTER_MARK_PATTERN.exec(rest);
    if (label) {
      rest = rest.slice(label[0].length);
    }
  } else if (!leading) {
    const word = STATE_WORD_PATTERN.exec(rest);
    if (word) {
      state = STATE_WORDS[word[1]];
      rest = rest.slice(word[0].length);
    }
  }
  return { state, text: dropStraySelectors(rest).trim().replace(CHECKLIST_PREFIX_PATTERN, '').trim() };
}

/** Checklist state → mark state (`unknown` has no shape and shows an em dash). */
export const checklistMarkState = (state: ChecklistState): StatusMarkState => (state === 'unknown' ? 'none' : state);
