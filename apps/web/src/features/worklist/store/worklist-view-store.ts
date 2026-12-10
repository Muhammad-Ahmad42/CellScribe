import { createStore, type StoreApi } from "zustand";

export type Density = "comfortable" | "compact";

export type WorklistViewState = {
  density: Density;
  setDensity: (density: Density) => void;
};

export function createWorklistView(): StoreApi<WorklistViewState> {
  return createStore<WorklistViewState>()((set) => ({
    density: "comfortable",
    setDensity: (density) => set({ density }),
  }));
}
// D2's row height (D2 §7; N8): Comfortable or Compact, kept in the worklist's store for the visit and saved nowhere.
