import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { dismissToast, pushToast, useToastStore } from '../../../stores/toastStore';
import { ToastViewport } from '../ToastViewport';

describe('ToastViewport', () => {
  afterEach(() => {
    for (const toast of useToastStore.getState().toasts) dismissToast(toast.id);
  });

  it('is an always-mounted polite live region that lists pushed toasts', () => {
    render(<ToastViewport />);

    const region = screen.getByRole('status');
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region).toBeEmptyDOMElement();

    act(() => {
      pushToast({ message: 'Added to watchlist: PLTR' });
    });
    expect(within(region).getByText('Added to watchlist: PLTR')).toBeInTheDocument();
  });

  it('runs the follow-up action once and closes the toast', () => {
    const onSelect = vi.fn();
    render(<ToastViewport />);
    act(() => {
      pushToast({ message: 'Analysis submitted', action: { label: 'View report', onSelect } });
    });

    fireEvent.click(screen.getByRole('button', { name: 'View report' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Analysis submitted')).not.toBeInTheDocument();
  });

  it('pauses while hovered', () => {
    vi.useFakeTimers();
    render(<ToastViewport />);
    act(() => {
      pushToast({ message: 'Saved' });
    });

    fireEvent.mouseEnter(screen.getByText('Saved').parentElement as HTMLElement);
    act(() => {
      vi.advanceTimersByTime(8000);
    });
    expect(screen.getByText('Saved')).toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByText('Saved').parentElement as HTMLElement);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
    vi.useRealTimers();
  });
});
