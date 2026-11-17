import type { UiLanguage } from '../i18n/uiText';

export const UI_LANGUAGE_STORAGE_KEY = 'dsa.uiLanguage';

export const DEFAULT_UI_LANGUAGE: UiLanguage = 'zh-TW';

export function normalizeUiLanguage(value?: string | null): UiLanguage | null {
  if (value === 'zh' || value === 'zh-TW' || value === 'en') {
    return value;
  }
  return null;
}

/**
 * 將單一瀏覽器語系標籤對應到介面語言：
 * - zh-TW / zh-HK / zh-MO / zh-Hant* / 裸 zh → zh-TW
 * - zh-CN / zh-SG / zh-Hans* → zh
 * - en* → en
 * - 其他 → null（交由下一個候選或預設值決定）
 */
export function mapBrowserLanguageTag(tag: string): UiLanguage | null {
  const subtags = tag.trim().toLowerCase().replace(/_/g, '-').split('-').filter(Boolean);
  const [primary, ...rest] = subtags;

  if (primary === 'en') {
    return 'en';
  }
  if (primary !== 'zh') {
    return null;
  }
  if (rest.includes('hans')) {
    return 'zh';
  }
  if (rest.includes('hant')) {
    return 'zh-TW';
  }
  if (rest.includes('cn') || rest.includes('sg')) {
    return 'zh';
  }
  return 'zh-TW';
}

function getStoredUiLanguage(storage?: Storage | null): UiLanguage | null {
  if (!storage) {
    return null;
  }

  try {
    return normalizeUiLanguage(storage.getItem(UI_LANGUAGE_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function getUiLanguageStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function persistUiLanguage(storage: Storage | null, language: UiLanguage): void {
  if (!storage) {
    return;
  }

  try {
    storage.setItem(UI_LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Ignore storage failures; in-memory language still updates.
  }
}

function getBrowserUiLanguage(navigatorLike?: Pick<Navigator, 'language' | 'languages'> | null): UiLanguage {
  const languageCandidates = [
    ...(Array.isArray(navigatorLike?.languages) ? navigatorLike?.languages ?? [] : []),
    navigatorLike?.language,
  ].filter((language): language is string => Boolean(language));

  for (const candidate of languageCandidates) {
    const mapped = mapBrowserLanguageTag(candidate);
    if (mapped) {
      return mapped;
    }
  }

  return DEFAULT_UI_LANGUAGE;
}

export function resolveInitialUiLanguage({
  storage,
  navigatorLike,
}: {
  storage?: Storage | null;
  navigatorLike?: Pick<Navigator, 'language' | 'languages'> | null;
} = {}): UiLanguage {
  const stored = getStoredUiLanguage(storage);
  if (stored) {
    return stored;
  }

  return getBrowserUiLanguage(navigatorLike);
}

export function getRuntimeInitialLanguage(): UiLanguage {
  if (typeof window === 'undefined') {
    return DEFAULT_UI_LANGUAGE;
  }

  return resolveInitialUiLanguage({
    storage: getUiLanguageStorage(),
    navigatorLike: window.navigator,
  });
}

const INTL_LOCALE_BY_UI_LANGUAGE: Record<UiLanguage, string> = {
  zh: 'zh-CN',
  'zh-TW': 'zh-TW',
  en: 'en-US',
};

/** 介面語言對應的 Intl / toLocaleString 語系標籤（zh → zh-CN、zh-TW → zh-TW、en → en-US）。 */
export function getUiIntlLocale(language: UiLanguage): string {
  return INTL_LOCALE_BY_UI_LANGUAGE[language];
}
