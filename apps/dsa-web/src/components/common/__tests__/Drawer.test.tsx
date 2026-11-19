import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Drawer } from '../Drawer';

const Harness = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>open drawer</button>
      <Drawer isOpen={open} onClose={() => setOpen(false)} title="歷史報告" side="left">
        <button type="button">first item</button>
        <button type="button">last item</button>
      </Drawer>
    </>
  );
};

describe('Drawer', () => {
  it('gives the close button a 44×44 hit area below 768px and a pressed state', () => {
    render(<Drawer isOpen onClose={() => undefined} title="更多" closeLabel="关闭"><p>body</p></Drawer>);
    const close = screen.getByRole('button', { name: '关闭' });
    expect(close).toHaveClass('h-11', 'w-11', 'md:h-10', 'md:w-10', 'active:bg-pressed');
  });

  it('moves focus to the close button, traps Tab and restores focus on close', () => {
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'open drawer' });
    opener.focus();
    fireEvent.click(opener);

    const dialog = screen.getByRole('dialog', { name: '歷史報告' });
    const close = screen.getByRole('button', { name: '关闭抽屉' });
    expect(close).toHaveFocus();
    expect(dialog).not.toHaveTextContent('DETAIL VIEW');

    screen.getByRole('button', { name: 'last item' }).focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(close).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(screen.getByRole('button', { name: 'last item' })).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });
});
