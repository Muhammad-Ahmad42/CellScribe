import { createStore, type StoreApi } from "zustand";

export type LeaveReason = "leave" | "signOut" | "switch";

export interface UnsavedState {
  dirty: ReadonlySet<string>;
  asking: LeaveReason | null;
  passing: boolean;
  mark(id: string, dirty: boolean): void;
  ask(reason: LeaveReason): Promise<boolean>;
  answer(leave: boolean): void;
  resume(): void;
}

export type UnsavedStore = StoreApi<UnsavedState>;

export function createUnsavedStore(): UnsavedStore {
  let resolve: (leave: boolean) => void = () => undefined;
  return createStore<UnsavedState>()((set, get) => ({
    dirty: new Set(),
    asking: null,
    passing: false,
    mark: (id, dirty) => {
      const next = new Set(get().dirty);
      if (dirty) next.add(id);
      else next.delete(id);
      set({ dirty: next, passing: next.size > 0 && get().passing });
      if (next.size === 0) get().answer(false);
    },
    ask: (reason) => {
      if (get().dirty.size === 0) return Promise.resolve(true);
      resolve(false);
      set({ asking: reason });
      return new Promise<boolean>((settle) => {
        resolve = settle;
      });
    },
    answer: (leave) => {
      if (!get().asking) return;
      set({ asking: null, passing: leave && get().dirty.size > 0 });
      resolve(leave);
    },
    resume: () => set({ passing: false }),
  }));
}
// The unsaved-changes guard's state (06 §10): which forms hold input, what is being asked, and whether the person chose to go on.
