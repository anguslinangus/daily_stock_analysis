import type { Root } from 'mdast';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { describe, expect, it } from 'vitest';
import { remarkReportMarks, STATUS_MARK_ATTRIBUTE } from '../remarkReportMarks';

type AnyNode = {
  type: string;
  value?: string;
  children?: AnyNode[];
  data?: { hName?: string; hProperties?: Record<string, string> };
};

const transform = (markdown: string): AnyNode => {
  const processor = unified().use(remarkParse).use(remarkGfm).use(remarkReportMarks);
  return processor.runSync(processor.parse(markdown) as Root) as unknown as AnyNode;
};

// Flattens the tree to text, writing each status mark as [state].
const flatten = (node: AnyNode): string => {
  if (node.type === 'statusMark') {
    expect(node.data?.hName).toBe('span');
    return `[${node.data?.hProperties?.[STATUS_MARK_ATTRIBUTE]}]`;
  }
  if (typeof node.value === 'string') {
    return node.type === 'inlineCode' ? `\`${node.value}\`` : node.value;
  }
  return (node.children ?? []).map(flatten).join(node.type === 'root' ? '\n' : '');
};

const findFirst = (node: AnyNode, type: string): AnyNode | undefined => {
  if (node.type === type) return node;
  for (const child of node.children ?? []) {
    const hit = findFirst(child, type);
    if (hit) return hit;
  }
  return undefined;
};

describe('remarkReportMarks (spec: Report Markdown renders without emoji)', () => {
  it.each([
    ['\u{2705} 支撐', '[pass]支撐'],
    ['\u{2714}\u{FE0F} 支撐', '[pass]支撐'],
    ['\u{2611}\u{FE0F} 支撐', '[pass]支撐'],
    ['\u{274C} 跌破', '[fail]跌破'],
    ['\u{2716}\u{FE0F} 跌破', '[fail]跌破'],
    ['\u{26A0}\u{FE0F} 風險', '[check]風險'],
    ['\u{26A0} 風險', '[check]風險'],
    ['\u{1F6A8} 風險', '風險'],
    ['\u{2757} 風險', '風險'],
    ['\u{2713} 多头排列', '[pass]多头排列'],
    ['\u{2717} 跌破', '[fail]跌破'],
    ['\u{1F1FA}\u{1F1F8} 美股', '美股'],
    ['1\u{FE0F}\u{20E3} 第一步', '1 第一步'],
    ['前 \u{27A1}\u{FE0F} 後', '前 \u{27A1} 後'],
    ['\u{1F7E2} 訊號', '訊號'],
    ['\u{1F7E1} 訊號', '訊號'],
    ['\u{1F7E0} 訊號', '訊號'],
    ['\u{1F534} 訊號', '訊號'],
    ['\u{26AA} 訊號', '訊號'],
    ['\u{1F4C8} 上證', '上證'],
    ['\u{1F4C9} 上證', '上證'],
    ['\u{1F4CA} 業績', '業績'],
    ['\u{1F4CC} 結論', '結論'],
    ['\u{2728} 催化', '催化'],
    ['\u{1F4E2} 動態', '動態'],
    ['\u{1F6E1}\u{FE0F} 防守', '防守'],
  ])('%s → %s', (markdown, expected) => {
    expect(flatten(transform(markdown))).toBe(expected);
  });

  it('keeps emoji inside inline code and code blocks', () => {
    expect(flatten(transform('狀態 `\u{2705}` 原樣'))).toBe('狀態 `\u{2705}` 原樣');
    expect(flatten(transform('```\n\u{2705} raw\n```'))).toBe('\u{2705} raw');
  });

  it('turns the reduce signal line into plain words', () => {
    expect(flatten(transform('**\u{1F7E0} 減碼** | 看空'))).toBe('減碼 | 看空');
  });

  it('cleans the historical report body without leading spaces', () => {
    const tree = transform([
      '## \u{1F4CA} 業績預期',
      '',
      '**\u{1F4CA} 業績預期**: 穩定',
      '',
      '**\u{1F6A8} 風險警報**:',
      '',
      '- \u{26A0}\u{FE0F}【2026-11-14】重大風險',
    ].join('\n'));
    expect(flatten(tree)).toBe('業績預期\n業績預期: 穩定\n風險警報:\n[check]【2026-11-14】重大風險');
    expect(findFirst(findFirst(tree, 'strong') as AnyNode, 'statusMark')).toBeUndefined();
    expect(findFirst(tree, 'heading')?.children?.[0]).toMatchObject({ type: 'text', value: '業績預期' });
    const paragraph = findFirst(findFirst(tree, 'listItem') as AnyNode, 'paragraph');
    expect(paragraph?.children?.[0]?.type).toBe('statusMark');
  });

  it('cleans emoji inside table cells', () => {
    expect(flatten(transform('| 項目 | 狀態 |\n| --- | --- |\n| 多頭排列 | \u{2705} 是 |'))).toBe('項目狀態多頭排列[pass]是');
  });

  it('keeps the original characters as the label of a link made only of emoji (review L9)', () => {
    const link = findFirst(transform('[\u{1F517}](https://example.com) 來源'), 'link') as AnyNode & {
      data?: { hProperties?: Record<string, string> };
    };
    expect(link.children).toEqual([]);
    expect(link.data?.hProperties?.['aria-label']).toBe('\u{1F517}');
  });
});

describe('remarkReportMarks (spec: Native mark prefixes are parsed like status emoji)', () => {
  it.each([
    ['\u{25A0} 通過 多頭排列', '[pass]通過 多頭排列'],
    ['\u{25A1} 量能配合', '[check]量能配合'],
    ['\u{25C6} 乖離過大', '[fail]乖離過大'],
    ['- \u{25A0} 檢查項1：多頭排列', '[pass]檢查項1：多頭排列'],
    ['- **\u{25C6} 不符** 乖離', '[fail]不符 乖離'],
  ])('%s → %s', (markdown, expected) => {
    expect(flatten(transform(markdown))).toBe(expected);
  });

  it('keeps a native mark in the middle of a sentence (句中的 ■ 保留)', () => {
    expect(flatten(transform('句中的 \u{25A0} 保留'))).toBe('句中的 \u{25A0} 保留');
    expect(flatten(transform('- 項目 \u{25C6} 中段'))).toBe('項目 \u{25C6} 中段');
    expect(flatten(transform('## \u{25A0} 標題'))).toBe('\u{25A0} 標題');
    expect(flatten(transform('| A |\n| --- |\n| \u{25A1} 格 |'))).toBe('A\u{25A1} 格');
  });

  it('puts the mark first in the list item paragraph', () => {
    const tree = transform('- \u{25A1} 量能配合\n- \u{2705} 多頭');
    const paragraph = findFirst(findFirst(tree, 'listItem') as AnyNode, 'paragraph');
    expect(paragraph?.children?.[0]?.type).toBe('statusMark');
    expect(paragraph?.children?.[1]).toMatchObject({ type: 'text', value: '量能配合' });
    expect(flatten(tree)).toBe('[check]量能配合[pass]多頭');
  });
});
