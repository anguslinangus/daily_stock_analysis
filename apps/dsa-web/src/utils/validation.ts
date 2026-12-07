import { formatUiText, UI_TEXT, type UiLanguage } from '../i18n/uiText';

interface ValidationResult {
  valid: boolean;
  message?: string;
  normalized: string;
}

const SUPPORTED_QUERY_CHARACTERS = /^[A-Z0-9.\u3400-\u9FFF\s]+$/;

const STOCK_CODE_PATTERNS = [
  /^\d{5}$/, // HK code without prefix
  /^HK\d{1,5}$/, // HK-prefixed code, for example HK00700
  /^\d{1,5}\.HK$/, // HK suffix format, for example 00700.HK
  /^\d{4,5}\.T$/, // Japan Yahoo suffix format, for example 7203.T
  /^\d{6}\.(KS|KQ)$/, // Korea Yahoo suffix format, for example 005930.KS or 247540.KQ
  /^\d{4,6}\.(TW|TWO)$/, // Taiwan Yahoo suffix format, for example 2330.TW or 6488.TWO
  /^[A-Z]{1,5}(?:\.(?:US|[A-Z]))?$/, // Common US ticker format
];

/**
 * Mainland China A-share forms rejected by the backend gate
 * (`is_mainland_a_share_code`): bare six digits, SH/SZ/SS/BJ prefixes
 * (optionally dotted), .SH/.SZ/.SS/.BJ suffixes, and CSI index codes.
 */
const MAINLAND_A_SHARE_PATTERNS = [
  /^\d{6}$/,
  /^(SH|SZ|SS|BJ)\.?\d{6}$/,
  /^\d{6}\.(SH|SZ|SS|BJ|CSI)$/,
  /^CSI\d{6}$/,
];

export const isMainlandAShareCode = (value: string): boolean => {
  const normalized = value.trim().toUpperCase();
  return MAINLAND_A_SHARE_PATTERNS.some((regex) => regex.test(normalized));
};

/**
 * Check whether the input looks like a stock code.
 */
export const looksLikeStockCode = (value: string): boolean => {
  const normalized = value.trim().toUpperCase();
  return STOCK_CODE_PATTERNS.some((regex) => regex.test(normalized));
};

/**
 * Validate HK, US, JP, KR, and TW stock code formats; mainland A-share codes
 * get the explicit "no longer supported" message.
 */
export const validateStockCode = (value: string, language: UiLanguage = 'zh'): ValidationResult => {
  const normalized = value.trim().toUpperCase();

  if (!normalized) {
    return { valid: false, message: UI_TEXT[language]['stockInput.codeRequired'], normalized };
  }

  if (isMainlandAShareCode(normalized)) {
    return {
      valid: false,
      message: formatUiText(UI_TEXT[language]['stockInput.aShareUnsupported'], { code: value.trim() }),
      normalized,
    };
  }

  const valid = looksLikeStockCode(normalized);

  return {
    valid,
    message: valid ? undefined : UI_TEXT[language]['stockInput.invalidCodeFormat'],
    normalized,
  };
};

/**
 * Reject obviously invalid free-text queries before they reach the backend.
 */
export const isObviouslyInvalidStockQuery = (value: string): boolean => {
  const normalized = value.trim().toUpperCase();

  // Mainland A-share forms are handled by validateStockCode() with an explicit message.
  if (!normalized || looksLikeStockCode(normalized) || isMainlandAShareCode(normalized)) {
    return false;
  }

  if (!SUPPORTED_QUERY_CHARACTERS.test(normalized)) {
    return true;
  }

  const hasLetters = /[A-Z]/.test(normalized);
  const hasDigits = /\d/.test(normalized);

  return hasLetters && hasDigits;
};
