import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { UiLanguageProvider } from '../../../contexts/UiLanguageContext';
import type { UiLanguage } from '../../../i18n/uiText';
import { UI_LANGUAGE_STORAGE_KEY } from '../../../utils/uiLanguage';
import { SettingsHelpButton } from '../SettingsHelpButton';

const ENV_LIST_HREF = 'https://github.com/ZhuLinsen/daily_stock_analysis/blob/main/docs/full-guide.md#环境变量完整列表';

function renderHelpButton(language: UiLanguage, docs: Array<{ label: string; href: string }>) {
  window.localStorage.setItem(UI_LANGUAGE_STORAGE_KEY, language);
  render(
    <UiLanguageProvider>
      <SettingsHelpButton
        fieldKey="STOCK_LIST"
        title="STOCK_LIST"
        helpKey="__test_missing_help_key__"
        description="help summary"
        docs={docs}
      />
    </UiLanguageProvider>,
  );
  fireEvent.click(screen.getByRole('button', { expanded: false }));
  return screen.getByRole('dialog');
}

describe('SettingsHelpButton doc link labels', () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it('shows the backend doc label in Traditional Chinese for zh-TW', () => {
    const dialog = renderHelpButton('zh-TW', [{ label: '完整指南：环境变量完整列表', href: ENV_LIST_HREF }]);

    expect(screen.getByRole('link', { name: '完整指南：環境變數完整列表' })).toHaveAttribute('href', ENV_LIST_HREF);
    expect(dialog.textContent ?? '').not.toContain('环境变量');
  });

  it('shows an English doc label for en', () => {
    const dialog = renderHelpButton('en', [{ label: '完整指南：环境变量完整列表', href: ENV_LIST_HREF }]);

    expect(screen.getByRole('link', { name: 'Full guide: complete environment variable list' })).toBeInTheDocument();
    expect(dialog.querySelector('a')?.textContent ?? '').not.toMatch(/[㐀-鿿]/);
  });

  it('keeps a label that has no table entry, such as one already translated by the caller', () => {
    renderHelpButton('zh-TW', [{ label: 'LLM 通道設定說明', href: 'https://example.com/docs' }]);

    expect(screen.getByRole('link', { name: 'LLM 通道設定說明' })).toBeInTheDocument();
  });
});
