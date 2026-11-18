import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StickyActionBar, StickyActionBarLiveStatus } from '../StickyActionBar';

describe('StickyActionBar', () => {
  it('keeps the legacy output when no new props are passed', () => {
    const { container } = render(
      <StickyActionBar className="extra">
        <button type="button">保存</button>
      </StickyActionBar>,
    );
    expect(container.innerHTML).toBe(
      '<div class="sticky bottom-[calc(4rem+env(safe-area-inset-bottom)+0.75rem)] z-20 rounded-[var(--radius)] border border-border bg-card p-3 md:bottom-4 extra">'
        + '<div class="flex flex-wrap items-center justify-end gap-2"><button type="button">保存</button></div></div>',
    );
  });

  it('renders a labelled region with a polite status, data-state and an error above the buttons', () => {
    render(
      <StickyActionBar
        ariaLabel="儲存變更"
        data-state="error"
        status={<span>1 項未儲存</span>}
        statusId="bar-status"
        error={<div role="alert">儲存失敗</div>}
      >
        <button type="button">儲存設定</button>
      </StickyActionBar>,
    );
    const region = screen.getByRole('region', { name: '儲存變更' });
    expect(region).toHaveAttribute('data-state', 'error');
    const status = screen.getByText('1 項未儲存').parentElement as HTMLElement;
    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(status).toHaveAttribute('id', 'bar-status');
    const error = screen.getByRole('alert');
    const button = screen.getByRole('button', { name: '儲存設定' });
    // The error row precedes the button row in document order.
    expect(error.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(region).toHaveClass('sticky', 'bg-card', 'border-border');
    expect(region.className).not.toMatch(/shadow/);
  });

  it('keeps an external live status mounted across the bar mounting, so the first status is announced', () => {
    const Page = ({ status }: { status: string | null }) => (
      <>
        <StickyActionBarLiveStatus id="bar-live">{status ?? ''}</StickyActionBarLiveStatus>
        {status ? (
          <StickyActionBar ariaLabel="儲存變更" data-state="dirty" liveStatus={false} status={<span>{status}</span>}>
            <button type="button" aria-describedby="bar-live">儲存設定</button>
          </StickyActionBar>
        ) : null}
      </>
    );
    const { container, rerender } = render(<Page status={null} />);
    const live = container.querySelector('[data-sticky-action-live]') as HTMLElement;
    expect(live).toHaveAttribute('aria-live', 'polite');
    expect(live).toHaveAttribute('aria-atomic', 'true');
    expect(live).toHaveAttribute('id', 'bar-live');
    expect(live).toHaveClass('sr-only');
    expect(live).toBeEmptyDOMElement();
    expect(screen.queryByRole('region')).not.toBeInTheDocument();

    rerender(<Page status="1 項未儲存" />);
    // Same node before and after the bar mounts; only its text changed.
    expect(container.querySelector('[data-sticky-action-live]')).toBe(live);
    expect(live).toHaveTextContent('1 項未儲存');
    const region = screen.getByRole('region', { name: '儲存變更' });
    expect(region.contains(live)).toBe(false);
    // The visible status is not a second live region and is hidden from AT (no double announcement).
    expect(region.querySelector('[aria-live]')).toBeNull();
    const visible = within(region).getByText('1 項未儲存').parentElement as HTMLElement;
    expect(visible).toHaveAttribute('aria-hidden', 'true');
    expect(visible).not.toHaveAttribute('id');
    expect(screen.getByRole('button', { name: '儲存設定' })).toHaveAccessibleDescription('1 項未儲存');

    rerender(<Page status={null} />);
    expect(container.querySelector('[data-sticky-action-live]')).toBe(live);
    expect(live).toBeEmptyDOMElement();
  });
});
