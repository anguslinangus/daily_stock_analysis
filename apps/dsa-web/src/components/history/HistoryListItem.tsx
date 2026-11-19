import type React from 'react';
import { Tooltip } from '../common';
import type { HistoryItem } from '../../types/analysis';
import { buildDecisionActionLabelMap, getDecisionActionLabel } from '../../utils/decisionAction';
import { formatDateTime } from '../../utils/format';
import { getMarketPhaseSummaryValue } from '../../utils/marketPhase';
import { localizeMarketReviewRow } from '../../utils/marketReviewRow';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { useTextOverflow } from '../../hooks/useTextOverflow';
import { RowChangeFigure, RowFacts, RowScoreFigure } from './HomeListRow';

interface HistoryListItemProps {
  item: HistoryItem;
  isViewing: boolean; // Indicates if this report is currently being viewed in the right panel
  isChecked: boolean; // Indicates if the checkbox is checked for bulk operations
  isDeleting: boolean;
  onToggleChecked: (recordId: number) => void;
  onClick: (recordId: number) => void;
}

export const HistoryListItem: React.FC<HistoryListItemProps> = ({
  item: rawItem,
  isViewing,
  isChecked,
  isDeleting,
  onToggleChecked,
  onClick,
}) => {
  const { language, t } = useUiLanguage();
  const item = localizeMarketReviewRow(rawItem, language);
  const hasScore = typeof item.sentimentScore === 'number';
  const stockName = item.stockName || item.stockCode;
  const actionLabels = buildDecisionActionLabelMap(t);
  const operationLabel = getDecisionActionLabel(
    item.action,
    item.actionLabel,
    item.operationAdvice,
    t('history.sentiment'),
    actionLabels,
  );
  const phaseLabel = getMarketPhaseSummaryValue(item.marketPhaseSummary, language);
  const [nameRef, nameTruncated] = useTextOverflow<HTMLSpanElement>(stockName);

  const itemButton = (
    <button
      type="button"
      onClick={() => onClick(item.id)}
      aria-current={isViewing ? 'true' : undefined}
      aria-label={t('history.itemAria', { name: stockName, code: item.stockCode })}
      className="w-full min-w-0 flex-1 text-left group/item"
    >
      <span className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-2.5 gap-y-0.5">
        <span
          ref={nameRef}
          className="block w-full min-w-0 truncate text-sm font-semibold text-foreground"
        >
          {stockName}
        </span>
        <span className="flex shrink-0 items-center justify-end gap-1" data-testid="history-card-actions">
          {hasScore ? <RowScoreFigure score={item.sentimentScore as number} label={operationLabel} /> : null}
        </span>
        <span className="flex min-w-0 items-center gap-2 font-mono text-xs text-muted-text" data-testid="history-card-meta">
          <span>{item.stockCode}</span>
          <span data-figure="">{formatDateTime(item.createdAt)}</span>
        </span>
        <span className="text-right">
          <RowChangeFigure value={item.changePct} />
        </span>
      </span>
      <RowFacts
        testId="history-card-facts"
        facts={phaseLabel ? [{ key: 'phase', node: phaseLabel }] : []}
      />
    </button>
  );

  return (
    <div className={`home-history-item selectable-row ${isViewing ? 'selectable-row-selected' : ''} flex items-start gap-2 px-4 py-2 group`}>
      <div className="pt-1">
        <input
          type="checkbox"
          checked={isChecked}
          onChange={() => onToggleChecked(item.id)}
          disabled={isDeleting}
          className="h-3.5 w-3.5 cursor-pointer rounded border-subtle-hover bg-transparent accent-foreground disabled:opacity-50"
        />
      </div>
      <Tooltip content={stockName} disabled={!nameTruncated} className="min-w-0 flex-1">
        {itemButton}
      </Tooltip>
    </div>
  );
};
