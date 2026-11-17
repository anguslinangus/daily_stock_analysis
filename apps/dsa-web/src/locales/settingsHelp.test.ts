import { describe, expect, it } from 'vitest';

import { getSettingsHelpContent } from './settingsHelp';
import { getCategoryTitle, getFieldDescription, getFieldDescriptionZh, getFieldOptionLabel, getFieldTitle } from '../utils/systemConfigI18n';

const flattenHelp = (help: ReturnType<typeof getSettingsHelpContent>) => [
  help?.summary,
  help?.usage,
  ...(help?.valueNotes ?? []),
  ...(help?.impact ?? []),
  ...(help?.notes ?? []),
].filter(Boolean).join(' ');

describe('SearXNG settings help', () => {
  it('describes public SearXNG discovery as opt-in in Chinese', () => {
    const description = getFieldDescriptionZh('SEARXNG_PUBLIC_INSTANCES_ENABLED');

    expect(description).toContain('默认关闭');
    expect(description).toContain('设为 true');
    expect(description).not.toContain('设为 false 可禁用该默认行为');
  });
});

describe('Skill Outcome auto-weight settings help', () => {
  it('describes the attributable Outcome threshold in Chinese', () => {
    const help = getSettingsHelpContent(
      'settings.agent.AGENT_SKILL_AUTOWEIGHT',
      undefined,
      'zh',
    );
    const visibleCopy = flattenHelp(help);

    expect(visibleCopy).toContain('Outcome');
    expect(visibleCopy).toContain('30');
    expect(visibleCopy).toContain('1.0');
    expect(visibleCopy).toContain('不使用全局回测胜率');
    expect(visibleCopy).not.toContain('依赖回测');
    expect(getFieldDescriptionZh('AGENT_SKILL_AUTOWEIGHT')).toContain('Outcome');
  });

  it('describes the attributable Outcome threshold in English', () => {
    const help = getSettingsHelpContent(
      'settings.agent.AGENT_SKILL_AUTOWEIGHT',
      undefined,
      'en',
    );
    const visibleCopy = flattenHelp(help);

    expect(visibleCopy).toContain('Outcome');
    expect(visibleCopy).toContain('30');
    expect(visibleCopy).toContain('1.0');
    expect(visibleCopy).toContain('Global backtest win rates never substitute');
    expect(visibleCopy).not.toContain('Depends on backtest');
  });

  it('does not present Backtest as the Skill auto-weight data source', () => {
    const zhHelp = flattenHelp(getSettingsHelpContent(
      'settings.backtest.BACKTEST_ENABLED',
      undefined,
      'zh',
    ));
    const enHelp = flattenHelp(getSettingsHelpContent(
      'settings.backtest.BACKTEST_ENABLED',
      undefined,
      'en',
    ));

    expect(zhHelp).toContain('Skill Outcome');
    expect(zhHelp).toContain('不直接');
    expect(enHelp).toContain('Skill Outcome');
    expect(enHelp).toContain('does not directly');
  });
});

describe('zh-TW settings help and system config labels', () => {
  it('returns Traditional Chinese help content for zh-TW', () => {
    const help = getSettingsHelpContent('settings.agent.AGENT_SKILL_AUTOWEIGHT', undefined, 'zh-TW');
    expect(help?.title).toBe('策略自動權重');
    expect(flattenHelp(help)).toContain('不使用全域回測勝率');
    expect(getSettingsHelpContent('settings.unknown', '說明', 'zh-TW')?.title).toBe('設定說明');
    expect(getSettingsHelpContent('settings.unknown', '说明', 'zh')?.title).toBe('配置说明');
  });

  it('returns Traditional Chinese category, field and option labels for zh-TW', () => {
    expect(getCategoryTitle('base', undefined, 'zh-TW')).toBe('基礎設定');
    expect(getCategoryTitle('base', undefined, 'zh')).toBe('基础设置');
    expect(getFieldDescription('SEARXNG_PUBLIC_INSTANCES_ENABLED', '', 'zh-TW')).toContain('預設關閉');
    expect(getFieldTitle('SEARXNG_PUBLIC_INSTANCES_ENABLED', '', 'zh-TW')).toBe('SearXNG 公共實例自動發現');
    expect(getFieldOptionLabel('AGENT_SKILL_ROUTING', 'auto', undefined, 'zh-TW')).toBe('自動（按市場狀態）');
    expect(getFieldOptionLabel('AGENT_SKILL_ROUTING', 'auto', undefined, 'zh')).toBe('自动（按市场状态）');
  });
});
