import { describe, expect, it } from 'vitest';
import type { Message } from '../../stores/agentChatStore';
import { formatSessionAsMarkdown } from '../chatExport';

const messages: Message[] = [
  { id: '1', role: 'user', content: 'Analyze AAPL' },
  { id: '2', role: 'assistant', content: 'Apple looks steady.', skillName: 'Bull Trend' },
];

describe('formatSessionAsMarkdown', () => {
  it('uses an English title and role names when exported from the English interface', () => {
    const markdown = formatSessionAsMarkdown(messages, 'en');
    const lines = markdown.split('\n');
    expect(lines[0]).toBe('# Ask-stock chat');
    expect(lines[2]).toMatch(/^Generated: /);
    expect(markdown).toContain('## User');
    expect(markdown).toContain('## AI (Bull Trend)');
    expect(markdown).not.toMatch(/[㐀-鿿]/);
  });

  it('keeps the Simplified Chinese title by default', () => {
    const markdown = formatSessionAsMarkdown(messages);
    expect(markdown.split('\n')[0]).toBe('# 问股会话');
    expect(markdown).toContain('## 用户');
  });

  it('uses the Traditional Chinese title in the zh-TW interface', () => {
    expect(formatSessionAsMarkdown(messages, 'zh-TW').split('\n')[0]).toBe('# 問股會話');
  });
});
