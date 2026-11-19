import type React from 'react';
import Markdown from 'react-markdown';
import type { StatusMarkState } from '../../utils/reportMarks';
import { REPORT_REMARK_PLUGINS, STATUS_MARK_ATTRIBUTE } from '../../utils/remarkReportMarks';
import { StatusMark } from '../common/StatusMark';

const MARK_STATES = new Set<StatusMarkState>(['pass', 'check', 'fail']);

/**
 * `span` renderer shared by report and chat Markdown: spans produced by `remarkReportMarks` become an
 * unlabelled `StatusMark`; any other span renders unchanged.
 */
export const MarkdownSpan: React.FC<React.ComponentProps<'span'> & { node?: unknown }> = (props) => {
  const state = (props as Record<string, unknown>)[STATUS_MARK_ATTRIBUTE];
  if (typeof state === 'string' && MARK_STATES.has(state as StatusMarkState)) {
    return <StatusMark state={state as StatusMarkState} className="mr-1.5 align-middle" />;
  }
  // react-markdown passes its hast `node`; it is not a DOM attribute.
  const spanProps: React.ComponentProps<'span'> & { node?: unknown } = { ...props };
  delete spanProps.node;
  return <span {...spanProps} />;
};

// The page owns the only h1 (report title or a sr-only page heading), so a `#` line in the
// markdown renders as an h2 that keeps the h1 look.
const markdownComponents = {
  h1: ({ className, children, id }: React.ComponentProps<'h1'>) => (
    <h2 data-markdown-h1="" id={id} className={['text-xl', className].filter(Boolean).join(' ')}>
      {children}
    </h2>
  ),
  span: MarkdownSpan,
};

interface ReportMarkdownBodyProps {
  content: string;
  className?: string;
  testId?: string;
}

export const ReportMarkdownBody: React.FC<ReportMarkdownBodyProps> = ({
  content,
  className = '',
  testId,
}) => (
  <div
    data-testid={testId}
    className={`home-markdown-prose prose prose-invert prose-sm max-w-none
      prose-headings:text-foreground prose-headings:font-semibold prose-headings:mt-4 prose-headings:mb-2
      prose-h1:text-xl
      prose-h2:text-lg
      prose-h3:text-base
      prose-p:leading-relaxed prose-p:mb-3 prose-p:last:mb-0
      prose-strong:text-foreground prose-strong:font-semibold
      prose-ul:my-2 prose-ol:my-2 prose-li:my-1
      prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:before:content-none prose-code:after:content-none
      prose-pre:border
      prose-table:border-collapse
      prose-hr:my-4
      prose-a:no-underline hover:prose-a:underline
      prose-blockquote:text-secondary-text
      whitespace-pre-line break-words
      ${className}
    `}
  >
    <Markdown remarkPlugins={REPORT_REMARK_PLUGINS} components={markdownComponents}>
      {content}
    </Markdown>
  </div>
);
