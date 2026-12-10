/**
 * Live search suggestions render like index rows, with the source badge in the match-type slot.
 */
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { StockSuggestion } from '../../../types/stockIndex';
import { SuggestionsList } from '../SuggestionsList';

const indexRow: StockSuggestion = {
  canonicalCode: 'SPCX',
  displayCode: 'SPCX',
  nameZh: 'SPACE EXPLORATION TECHNOLOGIES',
  market: 'US',
  matchType: 'exact',
  matchField: 'code',
  score: 100,
};

const liveRow: StockSuggestion = {
  canonicalCode: '2330.TW',
  displayCode: '2330.TW',
  nameZh: 'Taiwan Semiconductor Manufacturing Company Limited',
  market: 'TW',
  matchType: 'fuzzy',
  matchField: 'name',
  score: 0,
  source: 'live',
};

describe('SuggestionsList live rows', () => {
  it('shows the TW market badge and a live badge instead of the match type, and selects like an index row', () => {
    const onSelect = vi.fn();
    render(
      <SuggestionsList suggestions={[indexRow, liveRow]} highlightedIndex={-1} onSelect={onSelect} onMouseEnter={vi.fn()} />,
    );

    const [first, second] = screen.getAllByRole('option');
    expect(within(first).getByText('精确')).toBeInTheDocument();
    expect(within(first).queryByText('实时')).not.toBeInTheDocument();
    expect(within(second).getByText('台股')).toBeInTheDocument();
    expect(within(second).getByText('实时')).toBeInTheDocument();
    expect(within(second).queryByText('模糊')).not.toBeInTheDocument();

    fireEvent.click(second);
    expect(onSelect).toHaveBeenCalledWith(liveRow);
  });
});
