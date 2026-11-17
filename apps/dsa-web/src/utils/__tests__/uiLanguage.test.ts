import { describe, expect, it } from 'vitest';

import { normalizeUiLanguage, resolveInitialUiLanguage, UI_LANGUAGE_STORAGE_KEY } from '../uiLanguage';

function createStorage(value: string | null): Storage {
  const store = new Map<string, string>();
  if (value !== null) {
    store.set(UI_LANGUAGE_STORAGE_KEY, value);
  }
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, nextValue: string) => {
      store.set(key, nextValue);
    },
  };
}

describe('normalizeUiLanguage', () => {
  it('accepts zh, zh-TW and en and rejects unsupported values', () => {
    expect(normalizeUiLanguage('zh')).toBe('zh');
    expect(normalizeUiLanguage('zh-TW')).toBe('zh-TW');
    expect(normalizeUiLanguage('en')).toBe('en');
    expect(normalizeUiLanguage('fr')).toBeNull();
    expect(normalizeUiLanguage(null)).toBeNull();
  });
});

describe('resolveInitialUiLanguage (spec: Initial language selection)', () => {
  it.each([
    { languages: ['zh-TW'], stored: null, expected: 'zh-TW' },
    { languages: ['zh-Hant-HK'], stored: null, expected: 'zh-TW' },
    { languages: ['zh-CN'], stored: null, expected: 'zh' },
    { languages: ['zh'], stored: null, expected: 'zh-TW' },
    { languages: ['en-US'], stored: null, expected: 'en' },
    { languages: ['fr-FR'], stored: null, expected: 'zh-TW' },
    { languages: ['zh-CN'], stored: 'en', expected: 'en' },
  ])('navigator.languages=$languages stored=$stored -> $expected', ({ languages, stored, expected }) => {
    expect(resolveInitialUiLanguage({
      storage: createStorage(stored),
      navigatorLike: { language: languages[0], languages },
    })).toBe(expected);
  });

  it('maps the remaining spec table tags', () => {
    const resolve = (tag: string) => resolveInitialUiLanguage({
      storage: createStorage(null),
      navigatorLike: { language: tag, languages: [tag] },
    });
    expect(resolve('zh-HK')).toBe('zh-TW');
    expect(resolve('zh-MO')).toBe('zh-TW');
    expect(resolve('zh-Hant')).toBe('zh-TW');
    expect(resolve('zh-SG')).toBe('zh');
    expect(resolve('zh-Hans')).toBe('zh');
    expect(resolve('zh-Hans-HK')).toBe('zh');
    expect(resolve('en')).toBe('en');
  });

  it('ignores unsupported stored values', () => {
    expect(resolveInitialUiLanguage({
      storage: createStorage('ko'),
      navigatorLike: { language: 'zh-CN', languages: ['zh-CN'] },
    })).toBe('zh');
  });
});
