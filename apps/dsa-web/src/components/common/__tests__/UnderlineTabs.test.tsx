import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { UnderlineTabs } from '../UnderlineTabs';

const ITEMS = [
  { id: 'a', label: 'Alpha', panelId: 'panel-a' },
  { id: 'b', label: 'Beta', panelId: 'panel-b' },
  { id: 'c', label: 'Gamma', panelId: 'panel-c' },
];

function Harness({ mode = 'tabs' as const, onChange = vi.fn() }: { mode?: 'tabs' | 'filter'; onChange?: (id: string) => void }) {
  const [value, setValue] = useState('a');
  return (
    <UnderlineTabs
      items={ITEMS}
      value={value}
      mode={mode}
      ariaLabel="Sections"
      onChange={(id) => {
        setValue(id);
        onChange(id);
      }}
    />
  );
}

describe('UnderlineTabs', () => {
  it('renders ARIA tabs with a roving tabindex in tabs mode', () => {
    render(<Harness />);

    expect(screen.getByRole('tablist', { name: 'Sections' })).toBeInTheDocument();
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(3);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(tabs[0]).toHaveAttribute('aria-controls', 'panel-a');
    expect(tabs[0]).toHaveAttribute('tabindex', '0');
    expect(tabs[1]).toHaveAttribute('aria-selected', 'false');
    expect(tabs[1]).not.toHaveAttribute('aria-controls');
    expect(tabs[1]).toHaveAttribute('tabindex', '-1');
  });

  it('keeps the first tab as the Tab stop when the value matches no item', () => {
    render(<UnderlineTabs items={ITEMS} value="missing" ariaLabel="Sections" onChange={vi.fn()} />);

    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((tab) => tab.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
    expect(tabs.every((tab) => tab.getAttribute('aria-selected') === 'false')).toBe(true);
  });

  it('moves and wraps with the arrow keys, Home and End', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    const tabs = screen.getAllByRole('tab');

    fireEvent.keyDown(tabs[0], { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith('c');
    expect(document.activeElement).toBe(tabs[2]);
    fireEvent.keyDown(tabs[2], { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('a');
    expect(document.activeElement).toBe(tabs[0]);
    fireEvent.keyDown(tabs[0], { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith('c');
    fireEvent.keyDown(tabs[2], { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith('a');
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
  });

  it('renders aria-pressed buttons in filter mode', () => {
    render(<Harness mode="filter" />);

    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Sections' })).toBeInTheDocument();
    const alpha = screen.getByRole('button', { name: 'Alpha' });
    const beta = screen.getByRole('button', { name: 'Beta' });
    expect(alpha).toHaveAttribute('aria-pressed', 'true');
    expect(beta).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(beta);
    expect(beta).toHaveAttribute('aria-pressed', 'true');
    expect(alpha).toHaveAttribute('aria-pressed', 'false');
    fireEvent.keyDown(beta, { key: 'ArrowRight' });
    expect(screen.getByRole('button', { name: 'Gamma' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('draws hover, pressed and selected states with the shared tokens and a 44px phone hit area', () => {
    render(<Harness />);
    const [selected, other] = screen.getAllByRole('tab');

    expect(selected).toHaveClass('text-foreground', 'after:bg-primary', 'active:bg-pressed');
    expect(selected.className).not.toMatch(/hover:/);
    expect(other).toHaveClass('text-secondary-text', 'hover:text-foreground', 'hover:after:bg-input', 'active:bg-pressed');
    for (const tab of [selected, other]) {
      expect(tab).toHaveClass('min-h-11', 'min-w-11');
    }
  });
});
