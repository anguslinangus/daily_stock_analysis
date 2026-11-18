/**
 * Stock search suggestion list.
 */

import type { CSSProperties } from 'react';
import type { StockSuggestion } from '../../types/stockIndex';
import { Badge } from '../common';
import { cn } from '../../utils/cn';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { STOCK_SUGGESTION_MARKET_LABELS, STOCK_SUGGESTION_MATCH_LABELS } from '../../locales/featureText';

export interface SuggestionsListProps {
  /** Suggestion list */
  suggestions: StockSuggestion[];
  /** Highlighted index */
  highlightedIndex: number;
  /** Selection callback */
  onSelect: (suggestion: StockSuggestion) => void;
  /** Mouse hover callback */
  onMouseEnter: (index: number) => void;
  /** Custom style (for Portal fixed positioning) */
  style?: CSSProperties;
}

export function SuggestionsList({
  suggestions,
  highlightedIndex,
  onSelect,
  onMouseEnter,
  style,
}: SuggestionsListProps) {
  if (suggestions.length === 0) {
    return null;
  }

  return (
    <ul
      id="suggestions-list"
      className="z-[100] border-x border-b rounded-b-lg rounded-t-none max-h-60 overflow-auto"
      style={{
        ...style,
        backgroundColor: 'hsl(var(--popover))',
        borderColor: 'hsl(var(--border))',
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.3), -4px 0 15px -3px rgba(0, 0, 0, 0.2), 4px 0 15px -3px rgba(0, 0, 0, 0.2)',
      }}
      role="listbox"
    >
      {suggestions.map((suggestion, index) => (
        <li
          key={suggestion.canonicalCode}
          role="option"
          aria-selected={index === highlightedIndex}
          className={cn(
            'px-4 py-1 cursor-pointer flex items-center justify-between',
            'hover:bg-[var(--autocomplete-hover-bg)]/25',
            index === highlightedIndex && 'bg-[var(--autocomplete-hover-bg)]/25',
          )}
          onClick={() => onSelect(suggestion)}
          onMouseEnter={() => onMouseEnter(index)}
        >
          <div className="flex items-center gap-3">
            <MarketBadge market={suggestion.market} />

            <div className="flex flex-col">
              <span className="text-sm font-medium text-primary-text">
                {suggestion.nameZh}
              </span>
              <span className="text-sm text-secondary-text">
                {suggestion.displayCode}
              </span>
            </div>
          </div>

          <MatchTypeBadge matchType={suggestion.matchType} />
        </li>
      ))}
    </ul>
  );
}

const MARKET_BADGE_CONFIG = {
  CN: { className: 'border-border bg-hover text-secondary-text' },
  HK: { className: 'border-border bg-hover text-secondary-text' },
  US: { className: 'border-border bg-hover text-secondary-text' },
  JP: { className: 'border-border bg-hover text-secondary-text' },
  KR: { className: 'border-border bg-hover text-secondary-text' },
  INDEX: { className: 'border-border bg-hover text-secondary-text' },
  ETF: { className: 'border-border bg-hover text-secondary-text' },
  BSE: { className: 'border-border bg-hover text-secondary-text' },
} as const;

function MarketBadge({ market }: { market: string }) {
  const { language } = useUiLanguage();
  const marketKey = market as keyof typeof MARKET_BADGE_CONFIG;
  const config = MARKET_BADGE_CONFIG[marketKey];

  if (!config) {
    throw new Error(`Unsupported market in stock suggestion: ${market}`);
  }

  return (
    <Badge variant="default" size="sm" className={cn('min-w-[3rem] justify-center shadow-none', config.className)}>
      {STOCK_SUGGESTION_MARKET_LABELS[language][marketKey]}
    </Badge>
  );
}

function MatchTypeBadge({ matchType }: { matchType: string }) {
  const { language } = useUiLanguage();
  const configMap = {
    exact: { className: 'border-border bg-hover text-secondary-text' },
    prefix: { className: 'border-border bg-hover text-secondary-text' },
    contains: { className: 'border-warning/25 bg-warning/10 text-warning' },
    fuzzy: { className: 'border-border/55 bg-elevated/75 text-muted-text' },
  };

  const matchKey = Object.hasOwn(configMap, matchType) ? (matchType as keyof typeof configMap) : 'fuzzy';
  const config = configMap[matchKey];

  return (
    <Badge variant="default" size="sm" className={cn('shrink-0 shadow-none', config.className)}>
      {STOCK_SUGGESTION_MATCH_LABELS[language][matchKey]}
    </Badge>
  );
}

export default SuggestionsList;
