import { create } from 'zustand';

/** How long a success toast stays on screen, in milliseconds (paused while hovered or focused). */
export const TOAST_DURATION_MS = 5000;

export type ToastAction = { label: string; onSelect: () => void };

export type Toast = {
  id: string;
  message: string;
  action?: ToastAction;
};

/** What is holding a toast open: the pointer over it, or keyboard focus inside it. */
export type ToastPauseReason = 'hover' | 'focus';

type ToastTimer = {
  handle: ReturnType<typeof setTimeout> | null;
  remaining: number;
  startedAt: number;
  /** Active pause reasons; the countdown resumes only once this is empty. */
  pausedBy: Set<ToastPauseReason>;
};

interface ToastState {
  toasts: Toast[];
  pushToast: (toast: { message: string; action?: ToastAction }) => string;
  dismissToast: (id: string) => void;
  /**
   * Stop the countdown while the pointer is over the toast or focus is inside it. Hover and focus are
   * tracked separately: leaving with the pointer while focus is still inside keeps the toast paused.
   */
  pauseToast: (id: string, reason: ToastPauseReason) => void;
  /** Clear one pause reason; the countdown restarts only when neither hover nor focus holds it. */
  resumeToast: (id: string, reason: ToastPauseReason) => void;
}

// Timers live outside React state: pushing works even when no ToastViewport is mounted (unit tests).
const timers = new Map<string, ToastTimer>();
let sequence = 0;

function clearTimer(id: string) {
  const timer = timers.get(id);
  if (timer?.handle) clearTimeout(timer.handle);
  timers.delete(id);
}

export const useToastStore = create<ToastState>((set, get) => {
  const schedule = (id: string, delay: number) => {
    timers.set(id, {
      handle: setTimeout(() => get().dismissToast(id), delay),
      remaining: delay,
      startedAt: Date.now(),
      pausedBy: new Set(),
    });
  };

  return {
    toasts: [],
    pushToast: ({ message, action }) => {
      sequence += 1;
      const id = `toast-${sequence}`;
      set((state) => ({ toasts: [...state.toasts, { id, message, action }] }));
      schedule(id, TOAST_DURATION_MS);
      return id;
    },
    dismissToast: (id) => {
      clearTimer(id);
      set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) }));
    },
    pauseToast: (id, reason) => {
      const timer = timers.get(id);
      if (!timer) return;
      timer.pausedBy.add(reason);
      if (!timer.handle) return;
      clearTimeout(timer.handle);
      timer.handle = null;
      timer.remaining = Math.max(0, timer.remaining - (Date.now() - timer.startedAt));
      timer.startedAt = 0;
    },
    resumeToast: (id, reason) => {
      const timer = timers.get(id);
      if (!timer) return;
      timer.pausedBy.delete(reason);
      if (timer.handle || timer.pausedBy.size > 0) return;
      schedule(id, timer.remaining);
    },
  };
});

/** Announce the result of a successful action. Safe to call from anywhere, mounted viewport or not. */
export const pushToast = (toast: { message: string; action?: ToastAction }): string => useToastStore.getState().pushToast(toast);

export const dismissToast = (id: string): void => useToastStore.getState().dismissToast(id);
