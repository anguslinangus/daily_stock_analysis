import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dismissToast, pushToast, TOAST_DURATION_MS, useToastStore } from '../toastStore';

describe('toastStore', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    for (const toast of useToastStore.getState().toasts) dismissToast(toast.id);
    vi.useRealTimers();
  });

  it('pushes a toast without a mounted viewport and returns its id', () => {
    const action = { label: 'View report', onSelect: vi.fn() };
    const id = pushToast({ message: 'Added to watchlist: PLTR', action });

    expect(useToastStore.getState().toasts).toEqual([{ id, message: 'Added to watchlist: PLTR', action }]);
  });

  it('removes a toast after 5 seconds', () => {
    const id = pushToast({ message: 'Saved' });

    vi.advanceTimersByTime(TOAST_DURATION_MS - 1);
    expect(useToastStore.getState().toasts.map((toast) => toast.id)).toEqual([id]);
    vi.advanceTimersByTime(1);
    expect(useToastStore.getState().toasts).toEqual([]);
    expect(TOAST_DURATION_MS).toBe(5000);
  });

  it('pauses the countdown while hovered or focused and resumes with the remaining time', () => {
    const id = pushToast({ message: 'Saved' });
    const { pauseToast, resumeToast } = useToastStore.getState();

    vi.advanceTimersByTime(3000);
    pauseToast(id, 'hover');
    vi.advanceTimersByTime(10_000);
    expect(useToastStore.getState().toasts).toHaveLength(1);

    resumeToast(id, 'hover');
    vi.advanceTimersByTime(1999);
    expect(useToastStore.getState().toasts).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(useToastStore.getState().toasts).toHaveLength(0);
  });

  it('stays paused until both hover and focus have cleared', () => {
    const id = pushToast({ message: 'Saved' });
    const { pauseToast, resumeToast } = useToastStore.getState();

    vi.advanceTimersByTime(1000);
    pauseToast(id, 'hover');
    pauseToast(id, 'focus');
    // Pointer leaves while focus is still inside: no countdown.
    resumeToast(id, 'hover');
    vi.advanceTimersByTime(20_000);
    expect(useToastStore.getState().toasts).toHaveLength(1);

    // Pointer comes back, focus leaves: still paused.
    pauseToast(id, 'hover');
    resumeToast(id, 'focus');
    vi.advanceTimersByTime(20_000);
    expect(useToastStore.getState().toasts).toHaveLength(1);

    resumeToast(id, 'hover');
    vi.advanceTimersByTime(3999);
    expect(useToastStore.getState().toasts).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(useToastStore.getState().toasts).toHaveLength(0);
  });

  it('dismisses a toast immediately', () => {
    const id = pushToast({ message: 'Saved' });
    dismissToast(id);
    expect(useToastStore.getState().toasts).toEqual([]);
    // A dismissed toast's timer no longer fires.
    vi.advanceTimersByTime(TOAST_DURATION_MS);
    expect(useToastStore.getState().toasts).toEqual([]);
  });
});
