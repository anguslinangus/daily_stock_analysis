import type { Parent, Root, RootContent, Text } from 'mdast';
import remarkGfm from 'remark-gfm';
import { splitStatusEmoji, type StatusMarkState } from './reportMarks';

/** The hast attribute `ReportMarkdownBody` and `ChatPage` look for to render a `StatusMark`. */
export const STATUS_MARK_ATTRIBUTE = 'data-status-mark';

type StatusMarkNode = {
  type: 'statusMark';
  children: [];
  data: { hName: 'span'; hProperties: Record<string, string> };
};

// Code keeps its characters verbatim; raw html is never rendered by react-markdown.
const SKIPPED = new Set(['code', 'inlineCode', 'html']);
// Containers whose text should not start with the space an emoji used to sit in front of.
const TRIMMED_CONTAINERS = new Set(['heading', 'strong', 'emphasis', 'paragraph', 'tableCell', 'link']);

const statusMarkNode = (status: Exclude<StatusMarkState, 'none'>): StatusMarkNode => ({
  type: 'statusMark',
  children: [],
  data: { hName: 'span', hProperties: { [STATUS_MARK_ATTRIBUTE]: status } },
});

const rewriteText = (node: Text): RootContent[] | null => {
  const parts = splitStatusEmoji(node.value);
  if (parts.length === 1 && parts[0] === node.value) {
    return null;
  }
  return parts.map((part) => (
    typeof part === 'string'
      ? ({ type: 'text', value: part } as Text)
      : (statusMarkNode(part.status) as unknown as RootContent)
  ));
};

const visit = (parent: Parent): void => {
  let changed = false;
  const next: RootContent[] = [];
  for (const child of parent.children as RootContent[]) {
    if (SKIPPED.has(child.type)) {
      next.push(child);
      continue;
    }
    if (child.type === 'text') {
      const replaced = rewriteText(child);
      if (replaced) {
        changed = true;
        next.push(...replaced);
        continue;
      }
    }
    if ('children' in child && Array.isArray(child.children)) {
      visit(child as Parent);
    }
    next.push(child);
  }
  if (!changed) {
    return;
  }
  if (parent.type === 'link' && !next.some((child) => child.type !== 'text' || child.value.trim() !== '')) {
    // A link made only of emoji would lose its name; keep the original characters as its label.
    const original = (parent.children as RootContent[]).map((child) => (child.type === 'text' ? child.value : '')).join('').trim();
    const data = (parent.data ??= {}) as { hProperties?: Record<string, string> };
    data.hProperties = { ...data.hProperties, 'aria-label': original };
  }
  const first = next[0];
  if (first?.type === 'text' && TRIMMED_CONTAINERS.has(parent.type)) {
    first.value = first.value.trimStart();
  }
  parent.children = next.filter((child) => child.type !== 'text' || child.value !== '') as Parent['children'];
};

/**
 * Remark plugin for report and chat Markdown: status emoji (U+2705, U+26A0, U+274C …) become `statusMark` nodes that
 * render as `<span data-status-mark="pass|check|fail">`, every other emoji is removed. Copy and download
 * actions keep using the raw Markdown, so only the rendered view changes.
 */
export function remarkReportMarks() {
  return (tree: Root): void => {
    visit(tree);
  };
}

/** Remark plugins for every report and chat Markdown view: GFM tables plus the emoji → status mark rewrite. */
export const REPORT_REMARK_PLUGINS = [remarkGfm, remarkReportMarks];
