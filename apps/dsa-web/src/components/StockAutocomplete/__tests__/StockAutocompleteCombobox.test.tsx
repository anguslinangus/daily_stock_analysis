/**
 * Combobox highlight with the real useAutocomplete hook: one highlight shared by keyboard and pointer,
 * named by the input's aria-activedescendant.
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { StockIndexItem } from '../../../types/stockIndex';
import { StockAutocomplete } from '../StockAutocomplete';

const item = (code: string, name: string): StockIndexItem => ({
  canonicalCode: code,
  displayCode: code,
  nameZh: name,
  pinyinFull: name.toLowerCase(),
  pinyinAbbr: name.toLowerCase(),
  aliases: [],
  market: 'US',
  assetType: 'stock',
  active: true,
  popularity: 100,
});

const INDEX = [item('PLTR', 'Palantir'), item('PLUG', 'Plug Power'), item('PLD', 'Prologis')];

vi.mock('../../../hooks/useStockIndex', () => ({
  useStockIndex: () => ({ index: INDEX, loading: false, fallback: false, error: null, loaded: true }),
}));

function Harness() {
  const [value, setValue] = useState('');
  return <StockAutocomplete value={value} onChange={setValue} onSubmit={vi.fn()} ariaLabel="Stock code" />;
}

describe('StockAutocomplete combobox highlight', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const openWith = (text: string) => {
    render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'Stock code' });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: text } });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    // The dropdown is positioned on the next animation frame.
    act(() => {
      vi.advanceTimersByTime(50);
    });
    return input;
  };

  it('names the second suggestion after ArrowDown twice and highlights only it', () => {
    const input = openWith('PL');
    const listbox = screen.getByRole('listbox');
    expect(input).toHaveAttribute('aria-controls', listbox.id);
    expect(input).toHaveAttribute('aria-expanded', 'true');
    const options = within(listbox).getAllByRole('option');
    expect(options.length).toBeGreaterThanOrEqual(2);
    expect(input).not.toHaveAttribute('aria-activedescendant');

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });

    const second = within(listbox).getAllByRole('option')[1];
    expect(second.id).toBeTruthy();
    expect(input).toHaveAttribute('aria-activedescendant', second.id);
    const selected = within(listbox).getAllByRole('option').filter((option) => option.getAttribute('aria-selected') === 'true');
    expect(selected).toEqual([second]);
    // Solid --hover with a 1px --input left edge, no partial opacity.
    expect(second).toHaveClass('bg-hover', 'border-input', 'border-l');
    expect(second.className).not.toMatch(/\/25|autocomplete-hover-bg/);
  });

  it('moves the single highlight to the suggestion under the pointer and continues from there', () => {
    const input = openWith('PL');
    const listbox = screen.getByRole('listbox');
    fireEvent.keyDown(input, { key: 'ArrowDown' });

    fireEvent.mouseEnter(within(listbox).getAllByRole('option')[2]);
    let options = within(listbox).getAllByRole('option');
    expect(options.filter((option) => option.getAttribute('aria-selected') === 'true')).toEqual([options[2]]);
    expect(input).toHaveAttribute('aria-activedescendant', options[2].id);

    fireEvent.keyDown(input, { key: 'ArrowUp' });
    options = within(listbox).getAllByRole('option');
    expect(input).toHaveAttribute('aria-activedescendant', options[1].id);
  });
});
