import type React from 'react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { StockBarItem } from '../../types/analysis';
import { StockBarItemComponent } from '../history/StockBarItem';
import { DeskPanel } from '../report/DeskPanel';

type CompactHistoryListProps = {
  items: StockBarItem[];
  selectedRecordId?: number;
  onItemClick: (recordId: number) => void;
  onViewAll: () => void;
  limit?: number;
};

/** Phone-only tail of the workspace: the latest history items and a 查看全部 control for the drawer. */
export const CompactHistoryList: React.FC<CompactHistoryListProps> = ({
  items,
  selectedRecordId,
  onItemClick,
  onViewAll,
  limit = 6,
}) => {
  const { t } = useUiLanguage();
  if (items.length === 0) {
    return null;
  }
  return (
    <DeskPanel title={t('home.recentHistory')} data-testid="home-compact-history">
      <ul>
        {items.slice(0, limit).map((item) => (
          <li key={item.id} className="border-t border-border px-2 py-1">
            <StockBarItemComponent
              item={item}
              isViewing={item.id === selectedRecordId}
              onClick={onItemClick}
              isMarketReview={item.reportType === 'market_review'}
            />
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onViewAll}
        className="block min-h-11 w-full border-t border-border px-4 text-left text-xs text-secondary-text transition-colors hover:text-foreground"
      >
        {t('home.viewAllHistory')}
      </button>
    </DeskPanel>
  );
};
