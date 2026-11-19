import type React from 'react';
import { Fragment } from 'react';
import { formatSignedFigure, signedToneClass } from '../../utils/signedNumber';

/*
 * Night desk home side-list rows (history list, stock bar, watchlist) are plain rows: the row
 * element carries `.home-history-item` (1px --border top rule, 1px transparent left edge, --card)
 * plus `.selectable-row` / `.selectable-row-selected` (--primary left edge on --hover; hover draws a
 * 1px --input outline only) — see index.css.
 */

/** Line 1, right column: the score with its action word, e.g. `42 觀望`. */
export const RowScoreFigure: React.FC<{ score: number; label?: string | null }> = ({ score, label }) => (
  <span className="whitespace-nowrap text-xs text-secondary-text">
    <span className="font-mono text-[13px] font-semibold text-foreground" data-figure="">{score}</span>
    {label ? ` ${label}` : null}
  </span>
);

/** Line 2, right column: the record's signed change percent (`−2.09%`), `—` when missing. */
export const RowChangeFigure: React.FC<{ value?: number | null }> = ({ value }) => (
  <span
    className={`whitespace-nowrap font-mono text-xs ${signedToneClass(value, 2)}`}
    data-figure=""
    data-testid="history-card-change"
  >
    {formatSignedFigure(value, 2, { suffix: '%' })}
  </span>
);

export interface RowFact {
  key: string;
  node: React.ReactNode;
}

/** Further facts as one 12px --secondary-text line joined by 「・」 (plain text, no dot elements). */
export const RowFacts: React.FC<{ facts: RowFact[]; testId?: string; className?: string }> = ({
  facts,
  testId,
  className = '',
}) => {
  if (facts.length === 0) return null;
  return (
    <span className={`mt-0.5 block min-w-0 break-words text-xs text-secondary-text ${className}`} data-testid={testId}>
      {facts.map((fact, index) => (
        <Fragment key={fact.key}>
          {index > 0 ? '・' : null}
          <span>{fact.node}</span>
        </Fragment>
      ))}
    </span>
  );
};
