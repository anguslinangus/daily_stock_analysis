/**
 * Real useAutocomplete + StockAutocomplete with the live search API mocked: a listing missing from
 * the frozen index is suggested from the live search and submits exactly like an index row.
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { StockIndexItem } from '../../../types/stockIndex';
import { StockAutocomplete } from '../StockAutocomplete';

const { searchLiveMock } = vi.hoisted(() => ({ searchLiveMock: vi.fn() }));

vi.mock('../../../api/stocks', () => ({
  stocksApi: { searchLive: searchLiveMock },
}));

const INDEX: StockIndexItem[] = [{
  canonicalCode: 'PLTR',
  displayCode: 'PLTR',
  nameZh: 'Palantir',
  pinyinFull: 'palantir',
  pinyinAbbr: 'palantir',
  aliases: [],
  market: 'US',
  assetType: 'stock',
  active: true,
  popularity: 100,
}];

vi.mock('../../../hooks/useStockIndex', () => ({
  useStockIndex: () => ({ index: INDEX, loading: false, fallback: false, error: null, loaded: true }),
}));

describe('StockAutocomplete live search fallback', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    searchLiveMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('suggests a listing missing from the index and submits it like an index row', async () => {
    searchLiveMock.mockResolvedValue([
      { canonicalCode: 'ANT', displayCode: 'ANT', name: 'Anthropic, PBC', market: 'US', assetType: 'stock', exchange: 'NYQ' },
    ]);
    const onSubmit = vi.fn();
    function Harness() {
      const [value, setValue] = useState('');
      return <StockAutocomplete value={value} onChange={setValue} onSubmit={onSubmit} ariaLabel="Stock code" />;
    }
    render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'Stock code' });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'anthropic' } });

    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    act(() => {
      vi.advanceTimersByTime(50);
    });

    expect(searchLiveMock).toHaveBeenCalledTimes(1);
    expect(searchLiveMock.mock.calls[0][0]).toBe('anthropic');
    const option = within(screen.getByRole('listbox')).getByRole('option');
    expect(option).toHaveTextContent('Anthropic, PBC');

    fireEvent.click(option);
    expect(onSubmit).toHaveBeenCalledWith('ANT', 'Anthropic, PBC', 'autocomplete', { market: 'US', displayCode: 'ANT' });
    expect(input).toHaveValue('ANT');
  });

  it('does not call the live search for a one-character query', async () => {
    render(<StockAutocomplete value="" onChange={vi.fn()} onSubmit={vi.fn()} ariaLabel="Stock code" />);
    const input = screen.getByRole('combobox', { name: 'Stock code' });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'P' } });
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    expect(searchLiveMock).not.toHaveBeenCalled();
  });
});
