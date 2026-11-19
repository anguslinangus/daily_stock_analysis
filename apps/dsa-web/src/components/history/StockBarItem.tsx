import type React from 'react';
import { Button, Tooltip } from '../common';
import type { StockBarItem as StockBarItemType } from '../../types/analysis';
import { buildDecisionActionLabelMap, getDecisionActionLabel } from '../../utils/decisionAction';
import { formatDateTime } from '../../utils/format';
import { getMarketPhaseSummaryValue } from '../../utils/marketPhase';
import { localizeMarketReviewRow } from '../../utils/marketReviewRow';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { useTextOverflow } from '../../hooks/useTextOverflow';
import { RowFacts, RowScoreFigure, type RowFact } from './HomeListRow';

/**
 * The /stock-bar payload carries no change percent, so the stock-bar row omits the change figure;
 * the watchlist reuses this shape for rows whose item may carry one.
 */
export type StockBarRowItem = StockBarItemType & { changePct?: number | null };

interface StockBarItemProps {
  item: StockBarRowItem;
  isViewing: boolean;
  onClick: (recordId: number) => void;
  onDelete?: (stockCode: string) => void;
  isDeleting?: boolean;
  isMarketReview?: boolean;
  /** Rendered at the row's left edge, outside the row button (e.g. the bulk-select checkbox). */
  leading?: React.ReactNode;
}

export const StockBarItemComponent: React.FC<StockBarItemProps> = ({
  item: rawItem,
  isViewing,
  onClick,
  onDelete,
  isDeleting = false,
  isMarketReview = false,
  leading,
}) => {
  const { language, t } = useUiLanguage();
  const item = localizeMarketReviewRow(rawItem, language);
  const sentimentScore = typeof item.sentimentScore === 'number' ? item.sentimentScore : null;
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
  const facts: RowFact[] = [];
  if (item.analysisCount > 1) {
    facts.push({ key: 'count', node: t('history.analysisCount', { count: item.analysisCount }) });
  }
  if (phaseLabel) {
    facts.push({ key: 'phase', node: phaseLabel });
  }

  const itemButton = (
    <button
      type="button"
      onClick={() => onClick(item.id)}
      aria-current={isViewing ? 'true' : undefined}
      className="w-full min-w-0 flex-1 text-left"
    >
      <span className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-2.5 gap-y-0.5">
        <span
          ref={nameRef}
          className="block w-full min-w-0 truncate text-sm font-semibold text-foreground"
        >
          {stockName}
        </span>
        <span className="flex shrink-0 items-center justify-end gap-1" data-testid="history-card-actions">
          {isMarketReview ? (
            <span className="whitespace-nowrap text-xs text-secondary-text">{t('stockBar.market')}</span>
          ) : sentimentScore !== null ? (
            <RowScoreFigure score={sentimentScore} label={operationLabel} />
          ) : null}
        </span>
        <span className="col-span-2 flex min-w-0 items-center gap-2 font-mono text-xs text-muted-text" data-testid="history-card-meta">
          <span>{item.stockCode}</span>
          {item.lastAnalysisTime ? <span data-figure="">{formatDateTime(item.lastAnalysisTime)}</span> : null}
        </span>
      </span>
      <RowFacts testId="history-card-facts" facts={facts} />
    </button>
  );

  return (
    <div className={`home-history-item selectable-row ${isViewing ? 'selectable-row-selected' : ''} flex w-full min-w-0 items-start gap-2 px-4 py-2 group`}>
      {leading}
      <Tooltip content={stockName} disabled={!nameTruncated} className="w-full min-w-0 flex-1">
        {itemButton}
      </Tooltip>
      {onDelete && (
        <Button
          variant="ghost"
          size="xsm"
          onClick={() => onDelete(item.stockCode)}
          disabled={isDeleting}
          className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity h-6 w-6 shrink-0 p-0 flex items-center justify-center"
          aria-label={t('history.deleteRecord', { name: item.stockName || item.stockCode })}
        >
          <svg className="h-3.5 w-3.5 text-danger" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </Button>
      )}
    </div>
  );
};
