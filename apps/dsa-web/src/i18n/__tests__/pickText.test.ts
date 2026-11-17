import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../zhTwInline.generated', () => ({
  ZH_TW_INLINE_TEXT: {
    设置已保存: '設定已儲存',
    '共 {count} 条记录': '共 {count} 條記錄',
  },
}));

import { pickText } from '../pickText';

describe('pickText', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns en text for en', () => {
    expect(pickText('en', { zh: '设置已保存', en: 'Settings saved' })).toBe('Settings saved');
  });

  it('returns simplified text for zh', () => {
    expect(pickText('zh', { zh: '设置已保存', en: 'Settings saved' })).toBe('设置已保存');
  });

  it('returns generated traditional text for zh-TW', () => {
    expect(pickText('zh-TW', { zh: '设置已保存', en: 'Settings saved' })).toBe('設定已儲存');
  });

  it('falls back to the simplified source when zh-TW lookup misses, warning once', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(pickText('zh-TW', { zh: '未收录文案', en: 'Missing' })).toBe('未收录文案');
    expect(pickText('zh-TW', { zh: '未收录文案', en: 'Missing' })).toBe('未收录文案');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('未收录文案');
  });

  it('replaces {name} params in every language', () => {
    const texts = { zh: '共 {count} 条记录', en: '{count} records' };
    expect(pickText('en', texts, { count: 3 })).toBe('3 records');
    expect(pickText('zh', texts, { count: 3 })).toBe('共 3 条记录');
    expect(pickText('zh-TW', texts, { count: 3 })).toBe('共 3 條記錄');
    expect(pickText('zh', { zh: '缺 {missing}', en: '' }, { count: 1 })).toBe('缺 {missing}');
  });
});
