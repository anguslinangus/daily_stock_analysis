import type React from 'react';
import { useId } from 'react';
import { cn } from '../../utils/cn';

type DeskPanelProps = {
  title: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  /** Extra classes for the heading row (the default is the 14px 16px 8px panel heading). */
  headingClassName?: string;
  'data-testid'?: string;
};

/** Night desk panel: --card surface, 6px corners, 1px --border, no resting shadow, 12px muted heading. */
export const DeskPanel: React.FC<DeskPanelProps> = ({ title, children, className, headingClassName, ...rest }) => {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      data-surface="card"
      data-testid={rest['data-testid']}
      className={cn('min-w-0 rounded-[var(--radius)] border border-border bg-card', className)}
    >
      <h2 id={headingId} className={cn('px-4 pt-3.5 pb-2 text-xs font-medium text-muted-text', headingClassName)}>
        {title}
      </h2>
      {children}
    </section>
  );
};

/**
 * Renders a uiText template such as `風險 {risks}・利多 {catalysts}` with each parameter set as a
 * tabular mono figure, so counts in panel titles line up with the other figures.
 */
export const TemplateFigures: React.FC<{ template: string; params: Record<string, string | number> }> = ({ template, params }) => (
  <>
    {template.split(/(\{\w+\})/g).filter(Boolean).map((part, index) => {
      const match = /^\{(\w+)\}$/.exec(part);
      if (match && params[match[1]] !== undefined) {
        return (
          <span key={index} className="font-mono" data-figure="">
            {params[match[1]]}
          </span>
        );
      }
      return <span key={index}>{part}</span>;
    })}
  </>
);
