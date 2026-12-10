import { createStore, type StoreApi } from "zustand";

export const TOAST_LIMIT = 3;

export type ToastTone = "status" | "alert";

export type ToastInput = {
  tone: ToastTone;
  message: string;
  action?: { label: string; onAct: () => void };
  retryAfter?: number;
};

export type ToastItem = ToastInput & { id: string };

export type ToastState = {
  toasts: readonly ToastItem[];
  show: (input: ToastInput) => string;
  dismiss: (id: string) => void;
};

export type ToastStore = StoreApi<ToastState>;

export function createToastStore(): ToastStore {
  let counter = 0;
  return createStore<ToastState>((set) => ({
    toasts: [],
    show: (input) => {
      counter += 1;
      const id = `toast-${counter}`;
      set((state) => ({
        toasts: [...state.toasts, { ...input, id }].slice(-TOAST_LIMIT),
      }));
      return id;
    },
    dismiss: (id) =>
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
  }));
}
// The toast store factory: at most three toasts, a newer one pushes out the oldest, and dismissing removes by ID.
