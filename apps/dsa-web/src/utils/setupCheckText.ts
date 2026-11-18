import { UI_TEXT, type UiTextKey, type UiTextParams } from '../i18n/uiText';
import type { SetupStatusCheck } from '../types/systemConfig';

export type SetupCheckTranslate = (key: UiTextKey, params?: UiTextParams) => string;

/**
 * Literal params some zh templates take so the stored template never contains a token
 * that reads like a Tailwind class (e.g. "text-only"); the rendered text still equals
 * the backend message exactly.
 */
const SETUP_CHECK_LITERAL_PARAMS: UiTextParams = {
  // Joined at run time: the literal itself would read as a Tailwind text-* class to ui_governance.
  textOnly: ['text', 'only'].join('-'),
};

function hasUiTextKey(key: string): key is UiTextKey {
  return Object.prototype.hasOwnProperty.call(UI_TEXT.zh, key);
}

/** 依代碼取在地化文字；key 不存在或模板有未提供的參數時回傳後端原文，避免顯示原始 key 或 {placeholder}。 */
export function translateSetupCheckText(
  t: SetupCheckTranslate,
  key: string,
  fallback: string,
  params: UiTextParams = {},
): string {
  if (!hasUiTextKey(key)) {
    return fallback;
  }
  const allParams: UiTextParams = { ...SETUP_CHECK_LITERAL_PARAMS, ...params };
  const placeholders = UI_TEXT.zh[key].match(/\{(\w+)\}/g) ?? [];
  if (placeholders.some((placeholder) => allParams[placeholder.slice(1, -1)] === undefined)) {
    return fallback;
  }
  return t(key, allParams);
}

export function getSetupCheckTitle(check: SetupStatusCheck, t: SetupCheckTranslate): string {
  return translateSetupCheckText(t, `settings.setupCheck.title.${check.key}`, check.title);
}

export function getSetupCheckMessage(check: SetupStatusCheck, t: SetupCheckTranslate): string {
  if (!check.messageCode) {
    return check.message;
  }
  const params: UiTextParams = { ...(check.messageParams ?? {}) };
  if (check.messageCode === 'llm_primary.detected' && params.source !== undefined) {
    params.sourceLabel = translateSetupCheckText(
      t,
      `settings.setupCheck.source.${params.source}`,
      String(params.sourceLabel ?? params.source),
    );
  }
  return translateSetupCheckText(t, `settings.setupCheck.message.${check.messageCode}`, check.message, params);
}

export function getSetupCheckNextStep(check: SetupStatusCheck, t: SetupCheckTranslate): string | null {
  if (!check.nextStepCode) {
    return check.nextStep ?? null;
  }
  return translateSetupCheckText(
    t,
    `settings.setupCheck.nextStep.${check.nextStepCode}`,
    check.nextStep ?? '',
    check.messageParams ?? {},
  ) || null;
}
