import { formatUiText, type UiLanguage, type UiTextParams } from './uiText';
import { ZH_TW_INLINE_TEXT } from './zhTwInline.generated';

export type PickTextSource = { zh: string; en: string };

const warnedMissing = new Set<string>();

function lookupZhTw(zh: string): string {
  const converted = ZH_TW_INLINE_TEXT[zh];
  if (typeof converted === 'string') {
    return converted;
  }

  if (import.meta.env.DEV && !warnedMissing.has(zh)) {
    warnedMissing.add(zh);
    console.warn(`[pickText] zh-TW 查表缺少「${zh}」，暫以簡體原文顯示；請執行 npm run i18n:zh-tw。`);
  }
  return zh;
}

/**
 * 依介面語言挑選行內文案。
 *
 * - `en` → `texts.en`；`zh` → `texts.zh`
 * - `zh-TW` → 由 `npm run i18n:zh-tw` 生成的 `zhTwInline.generated.ts` 查表（key 為簡體原文），
 *   查不到時回傳簡體原文（開發模式警告一次）。執行期不載入 opencc-js。
 *
 * `texts.zh` 必須是字串字面值（可為無插值的模板字串）才會被生成腳本收錄；需要變數時改用
 * `{name}` 佔位並傳入 `params`（與 `formatUiText` 相同規則）。
 */
export function pickText(language: UiLanguage, texts: PickTextSource, params?: UiTextParams): string {
  let template: string;
  if (language === 'en') {
    template = texts.en;
  } else if (language === 'zh-TW') {
    template = lookupZhTw(texts.zh);
  } else {
    template = texts.zh;
  }
  return formatUiText(template, params);
}
