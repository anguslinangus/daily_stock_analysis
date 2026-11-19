import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BarChart3, Check, History, Search, SlidersHorizontal } from 'lucide-react';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { MarketReviewRegion } from '../../types/analysis';
import { cn } from '../../utils/cn';
import { Button } from '../common';
import { MarketReviewRegionSelector } from '../market-review/MarketReviewRegionSelector';
import { StockAutocomplete } from '../StockAutocomplete';
import { useMediaQuery } from '../../hooks/useMediaQuery';

export type HomeStrategyOption = { id: string; name: string; description?: string };

export type HomeAnalysisBarProps = {
  query: string;
  onQueryChange: (value: string) => void;
  onSubmit: (stockCode?: string, stockName?: string, selectionSource?: 'manual' | 'autocomplete') => void;
  isAnalyzing: boolean;
  hasInputError?: boolean;
  strategyOptions: HomeStrategyOption[];
  selectedStrategyId: string;
  onStrategyChange: (strategyId: string) => void;
  marketReviewRegion?: MarketReviewRegion[];
  onMarketReviewRegionChange: (value: MarketReviewRegion[] | undefined) => void;
  notify: boolean;
  onNotifyChange: (value: boolean) => void;
  isSubmittingMarketReview: boolean;
  onTriggerMarketReview: () => void;
  showHistoryButton: boolean;
  onOpenHistory: () => void;
  /** Receives `focusSearch()` (moves focus to the 股票代碼 input) on mount and `null` on unmount. */
  onRegisterFocus?: (focusSearch: (() => void) | null) => void;
};

// 34px controls on desktop, 44px touch targets below 768px.
const CONTROL_HEIGHT = 'h-11 md:h-[34px]';
const ICON_BUTTON = cn(
  CONTROL_HEIGHT,
  'inline-flex w-11 shrink-0 items-center justify-center rounded-full border border-input bg-transparent text-secondary-text transition-colors md:w-[34px]',
  'hover:border-foreground/40 hover:bg-hover hover:text-foreground active:border-foreground/40 active:bg-pressed active:text-foreground disabled:cursor-not-allowed disabled:opacity-50',
);

type PopoverPosition = { top: number; right: number };

/**
 * Home analysis controls for the shell top bar slot: history drawer button (below 1180px),
 * stock search, the inverse-neutral 分析 action, 大盤復盤 (1024px and up) and an 分析選項
 * popover with the strategy, market review region and push-notification settings.
 */
export const HomeAnalysisBar: React.FC<HomeAnalysisBarProps> = ({
  query,
  onQueryChange,
  onSubmit,
  isAnalyzing,
  hasInputError = false,
  strategyOptions,
  selectedStrategyId,
  onStrategyChange,
  marketReviewRegion,
  onMarketReviewRegionChange,
  notify,
  onNotifyChange,
  isSubmittingMarketReview,
  onTriggerMarketReview,
  showHistoryButton,
  onOpenHistory,
  onRegisterFocus,
}) => {
  const { t } = useUiLanguage();
  const barRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!onRegisterFocus) {
      return undefined;
    }
    onRegisterFocus(() => {
      barRef.current?.querySelector<HTMLInputElement>('input')?.focus();
    });
    return () => onRegisterFocus(null);
  }, [onRegisterFocus]);
  // 768–1179px: the slot shares the bar with the clock, so the search hint is shortened.
  const isCompactBar = useMediaQuery('(min-width: 768px) and (max-width: 1179px)');
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [position, setPosition] = useState<PopoverPosition | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const strategyRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const canAnalyze = query.trim().length > 0 && !isAnalyzing;

  const closeOptions = useCallback((restoreFocus: boolean) => {
    setOptionsOpen(false);
    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  const updatePosition = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) {
      return;
    }
    setPosition({ top: rect.bottom + 6, right: Math.max(8, window.innerWidth - rect.right) });
  }, []);

  useEffect(() => {
    if (!optionsOpen) {
      return undefined;
    }
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [optionsOpen, updatePosition]);

  useEffect(() => {
    if (!optionsOpen) {
      return undefined;
    }
    const focusTimer = window.setTimeout(() => {
      const selectedIndex = Math.max(0, strategyOptions.findIndex((option) => option.id === selectedStrategyId));
      const target = strategyOptions.length > 1
        ? strategyRefs.current[selectedIndex]
        : popoverRef.current?.querySelector<HTMLElement>('button, input');
      target?.focus();
    }, 0);
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) {
        return;
      }
      if (popoverRef.current?.contains(target) || triggerRef.current?.contains(target)) {
        return;
      }
      closeOptions(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [closeOptions, optionsOpen, selectedStrategyId, strategyOptions]);

  const handleStrategyKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = strategyOptions.length;
    let next: number | null = null;
    if (event.key === 'ArrowDown') next = (index + 1) % count;
    else if (event.key === 'ArrowUp') next = (index - 1 + count) % count;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = count - 1;
    if (next !== null) {
      event.preventDefault();
      strategyRefs.current[next]?.focus();
    }
  };

  const showAnalyzeReason = !isAnalyzing && !query.trim();

  const marketReviewButton = (className?: string) => (
    <Button
      type="button"
      variant="secondary"
      isLoading={isSubmittingMarketReview}
      loadingText={t('home.submitMarketReview')}
      onClick={onTriggerMarketReview}
      className={cn(CONTROL_HEIGHT, 'shrink-0 whitespace-nowrap rounded-full px-4 font-semibold', className)}
    >
      <BarChart3 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
      {t('home.marketReview')}
    </Button>
  );

  return (
    <div ref={barRef} className="flex w-full min-w-0 items-center gap-2 max-md:flex-wrap max-md:gap-y-1 md:w-auto" data-testid="home-analysis-bar">
      {showHistoryButton ? (
        <button
          type="button"
          onClick={onOpenHistory}
          aria-label={t('home.historyDrawer')}
          className={cn(ICON_BUTTON, 'min-[1180px]:hidden')}
        >
          <History className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
      ) : null}

      <div className="relative min-w-[96px] flex-1 min-[1180px]:w-[260px] min-[1180px]:flex-initial">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted-text"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <StockAutocomplete
          value={query}
          onChange={onQueryChange}
          onSubmit={(stockCode, stockName, selectionSource) => onSubmit(stockCode, stockName, selectionSource)}
          placeholder={isCompactBar ? t('home.searchPlaceholderShort') : t('home.searchPlaceholder')}
          ariaLabel={t('home.stockCodeLabel')}
          disabled={isAnalyzing}
          className={cn(
            CONTROL_HEIGHT,
            'rounded-full border-input pl-9 pr-3 font-mono text-base placeholder:font-sans md:text-[13px]',
            hasInputError && 'border-danger/60',
            // While 分析 is disabled for an empty code, its reason floats over the field's right end (from
            // 768px): reserve that room inside the field so the placeholder ends with an ellipsis, not under it.
            showAnalyzeReason && 'text-ellipsis md:pr-[132px]',
          )}
        />
      </div>

      <Button
        type="button"
        variant="primary"
        onClick={() => onSubmit()}
        disabled={!canAnalyze}
        disabledReason={showAnalyzeReason ? t('home.analyzeDisabledReason') : undefined}
        // From 768px the top bar has no spare row: the reason floats left of the button, over the end of the
        // empty search field, inside the bar. Below 768px it takes
        // its own reserved full-width row under the bar, so the search field keeps its width.
        disabledReasonPlacement="overlay"
        wrapperClassName="shrink-0"
        isLoading={isAnalyzing}
        loadingText={t('home.submittingAnalysis')}
        className={cn(CONTROL_HEIGHT, 'shrink-0 whitespace-nowrap rounded-full px-3.5 font-semibold min-[1180px]:px-4')}
      >
        {t('home.analyze')}
      </Button>

      {marketReviewButton('hidden lg:inline-flex')}

      <button
        ref={triggerRef}
        type="button"
        aria-label={t('home.analysisOptions')}
        aria-haspopup="dialog"
        aria-expanded={optionsOpen}
        onClick={() => {
          if (optionsOpen) {
            closeOptions(false);
            return;
          }
          updatePosition();
          setOptionsOpen(true);
        }}
        className={cn(ICON_BUTTON, optionsOpen && 'border-foreground/40 text-foreground')}
      >
        <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
      </button>

      {optionsOpen && position ? createPortal(
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={t('home.analysisOptions')}
          data-testid="home-analysis-options"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              closeOptions(true);
            }
          }}
          onBlur={(event) => {
            // Tabbing out of the popover closes it (focus is not trapped in a non-modal popover).
            const next = event.relatedTarget;
            if (next instanceof Node && (popoverRef.current?.contains(next) || triggerRef.current?.contains(next))) {
              return;
            }
            if (next !== null) {
              closeOptions(false);
            }
          }}
          style={{ position: 'fixed', top: position.top, right: position.right }}
          className="z-[120] w-[min(22rem,calc(100vw-1rem))] rounded-[var(--radius)] border border-border bg-card text-sm text-foreground"
        >
          {strategyOptions.length > 1 ? (
            <section className="border-b border-border p-2">
              <h3 className="px-2 pb-1.5 pt-1 text-xs font-medium text-muted-text">{t('home.analysisOptions.stock')}</h3>
              <div role="radiogroup" aria-label={t('home.strategy')} className="max-h-64 overflow-y-auto">
                {strategyOptions.map((option, index) => {
                  const selected = option.id === selectedStrategyId;
                  return (
                    <button
                      key={option.id || 'default'}
                      ref={(node) => {
                        strategyRefs.current[index] = node;
                      }}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => onStrategyChange(option.id)}
                      onKeyDown={(event) => handleStrategyKeyDown(event, index)}
                      className="flex min-h-10 w-full items-start gap-2 rounded-[var(--radius)] px-2 py-2 text-left transition-colors hover:bg-hover active:bg-pressed focus-visible:[outline-offset:-2px]"
                    >
                      <Check className={cn('mt-0.5 h-4 w-4 shrink-0', selected ? 'opacity-100' : 'opacity-0')} aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="block font-medium">{option.name}</span>
                        {option.description ? (
                          <span className="mt-0.5 line-clamp-2 block text-xs leading-5 text-muted-text">{option.description}</span>
                        ) : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}
          <section className="space-y-2 p-3">
            <h3 className="text-xs font-medium text-muted-text">{t('home.analysisOptions.marketReview')}</h3>
            <MarketReviewRegionSelector
              value={marketReviewRegion}
              disabled={isSubmittingMarketReview}
              onChange={onMarketReviewRegionChange}
            />
            <label className="flex min-h-10 cursor-pointer select-none items-center gap-2 text-xs text-secondary-text has-disabled:cursor-not-allowed has-disabled:opacity-50">
              <input
                type="checkbox"
                checked={notify}
                disabled={isSubmittingMarketReview}
                onChange={(event) => onNotifyChange(event.target.checked)}
                className="h-4 w-4 rounded border-border accent-foreground"
              />
              {t('home.notify')}
            </label>
            <div className="lg:hidden">{marketReviewButton('w-full')}</div>
          </section>
        </div>,
        document.body,
      ) : null}
    </div>
  );
};
