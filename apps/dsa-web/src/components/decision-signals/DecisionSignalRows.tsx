import type React from 'react';
import { Badge } from '../common';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import type { DecisionSignalItem } from '../../types/decisionSignals';
import { cn } from '../../utils/cn';
import { MISSING_FIGURE } from '../../utils/signedNumber';
import {
  STATUS_LABEL_KEYS,
  STATUS_VARIANTS,
  formatConfidence,
  formatDateTime,
  formatEntryRange,
  formatNumber,
  getActionLabel,
  getActionVariant,
} from './signalFormat';

type DecisionSignalRowsProps = {
  items: DecisionSignalItem[];
  selectedId?: number | null;
  onSelect: (item: DecisionSignalItem) => void;
  'data-testid'?: string;
};

/** A figure cell value: missing values become a grey em dash. */
const Figure: React.FC<{ value: string; className?: string }> = ({ value, className }) => (
  value === MISSING_FIGURE || value === ''
    ? <span className={cn('text-muted-text', className)}>{MISSING_FIGURE}</span>
    : <span className={cn('font-mono', className)} data-figure="">{value}</span>
);

const SELECTED_ROW = 'bg-hover';
const SELECTED_EDGE = 'shadow-[inset_1px_0_0_hsl(var(--primary))]';
const HEAD_CELL = 'px-3 py-2 text-xs font-normal text-muted-text first:pl-4 last:pr-4';
const NUM_HEAD = cn(HEAD_CELL, 'text-right');
const CELL = 'px-3 py-2.5 align-middle first:pl-4 last:pr-4';
const NUM_CELL = cn(CELL, 'text-right whitespace-nowrap');

/**
 * Night desk decision signal rows: one table at ≥1180px (nine columns), five columns with a
 * price subline at 768–1179px, and two-line rows below 768px. Activating a row opens its details;
 * the open row is marked by --hover and a 1px --primary left edge.
 */
export const DecisionSignalRows: React.FC<DecisionSignalRowsProps> = ({ items, selectedId = null, onSelect, ...rest }) => {
  const { language, t } = useUiLanguage();
  const isPhone = useMediaQuery('(max-width: 767px)');
  const isWide = useMediaQuery('(min-width: 1180px)');

  const rowName = (item: DecisionSignalItem) => t('decisionSignals.viewDetailsFor', { stock: item.stockName || item.stockCode });

  if (isPhone) {
    return (
      <ul data-testid={rest['data-testid']} data-layout="list" className="border-t border-border">
        {items.map((item) => {
          const selected = item.id === selectedId;
          return (
            <li
              key={item.id}
              aria-selected={selected}
              className={cn('border-b border-border', selected && cn(SELECTED_ROW, SELECTED_EDGE))}
            >
              <button
                type="button"
                onClick={() => onSelect(item)}
                aria-label={rowName(item)}
                className={cn('block min-h-11 w-full px-4 py-2.5 text-left transition-colors active:bg-pressed', !selected && 'hover:outline hover:outline-1 hover:-outline-offset-1 hover:outline-input')}
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate text-sm font-medium text-foreground">{item.stockName || item.stockCode}</span>
                  <Badge variant={getActionVariant(item)} className="shrink-0">{getActionLabel(item, t)}</Badge>
                </span>
                <span className="mt-1 flex flex-wrap items-center gap-x-1 text-[13px] text-muted-text">
                  <span className="font-mono" data-figure="">{item.stockCode}</span>
                  <span aria-hidden="true">・</span>
                  <span>{t(STATUS_LABEL_KEYS[item.status])}</span>
                  <span aria-hidden="true">・</span>
                  <Figure value={formatNumber(item.score)} />
                  <span aria-hidden="true">・</span>
                  <Figure value={formatDateTime(item.createdAt, language)} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <table data-testid={rest['data-testid']} data-layout={isWide ? 'wide' : 'tablet'} className="w-full table-fixed border-collapse text-sm">
      <thead>
        <tr className="border-b border-border text-left">
          <th scope="col" className={cn(HEAD_CELL, isWide ? 'w-[18%]' : 'w-[40%]')}>{t('decisionSignals.columnSymbol')}</th>
          <th scope="col" className={HEAD_CELL}>{t('decisionSignals.action')}</th>
          {isWide ? <th scope="col" className={HEAD_CELL}>{t('decisionSignals.status')}</th> : null}
          <th scope="col" className={NUM_HEAD}>{t('decisionSignals.score')}</th>
          <th scope="col" className={NUM_HEAD}>{t('decisionSignals.confidence')}</th>
          {isWide ? (
            <>
              <th scope="col" className={NUM_HEAD}>{t('decisionSignals.entryRange')}</th>
              <th scope="col" className={NUM_HEAD}>{t('decisionSignals.stopLoss')}</th>
              <th scope="col" className={NUM_HEAD}>{t('decisionSignals.targetPrice')}</th>
            </>
          ) : null}
          <th scope="col" className={NUM_HEAD}>{t('decisionSignals.createdAt')}</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => {
          const selected = item.id === selectedId;
          const entryRange = formatEntryRange(item, '–');
          const stopLoss = formatNumber(item.stopLoss);
          const target = formatNumber(item.targetPrice);
          return (
            <tr
              key={item.id}
              aria-selected={selected}
              onClick={() => onSelect(item)}
              className={cn(
                // Hover is distinct from selection: an unselected row shows a 1px --input outline, the selected row the --hover fill.
                'cursor-pointer border-b border-border transition-colors',
                !selected && 'hover:outline hover:outline-1 hover:-outline-offset-1 hover:outline-input',
                // The row button carries keyboard focus; the ring outlines the whole row, sublines included.
                'has-[button:focus-visible]:outline has-[button:focus-visible]:outline-2 has-[button:focus-visible]:-outline-offset-2 has-[button:focus-visible]:outline-ring',
                selected && SELECTED_ROW,
              )}
            >
              <td className={cn(CELL, 'min-w-0', selected && SELECTED_EDGE)}>
                <button
                  type="button"
                  aria-label={rowName(item)}
                  className="block w-full min-w-0 text-left focus-visible:outline-none hover:[&>span:first-child]:underline active:bg-pressed"
                >
                  <span className="block truncate font-medium text-foreground">{item.stockName || item.stockCode}</span>
                  <span className="block truncate font-mono text-xs text-muted-text" data-figure="">{item.stockCode}</span>
                </button>
                {!isWide ? (
                  <span className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-muted-text">
                    <span>{t('decisionSignals.entryRange')} <Figure value={entryRange} /></span>
                    <span>{t('decisionSignals.stopLoss')} <Figure value={stopLoss} /></span>
                    <span>{t('decisionSignals.targetPrice')} <Figure value={target} /></span>
                  </span>
                ) : null}
              </td>
              <td className={CELL}>
                <span className="flex flex-nowrap items-center gap-1.5 whitespace-nowrap">
                  <Badge variant={getActionVariant(item)} className="shrink-0">{getActionLabel(item, t)}</Badge>
                  {!isWide ? <Badge variant={STATUS_VARIANTS[item.status]} className="shrink-0">{t(STATUS_LABEL_KEYS[item.status])}</Badge> : null}
                </span>
              </td>
              {isWide ? (
                <td className={CELL}>
                  <Badge variant={STATUS_VARIANTS[item.status]}>{t(STATUS_LABEL_KEYS[item.status])}</Badge>
                </td>
              ) : null}
              <td className={NUM_CELL}><Figure value={formatNumber(item.score)} /></td>
              <td className={NUM_CELL}><Figure value={formatConfidence(item.confidence)} /></td>
              {isWide ? (
                <>
                  <td className={NUM_CELL}><Figure value={entryRange} /></td>
                  <td className={NUM_CELL}><Figure value={stopLoss} /></td>
                  <td className={NUM_CELL}><Figure value={target} /></td>
                </>
              ) : null}
              <td className={cn(NUM_CELL, 'text-secondary-text')}><Figure value={formatDateTime(item.createdAt, language)} /></td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
};
