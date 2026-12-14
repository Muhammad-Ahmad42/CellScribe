import { create } from "zustand";

import type { SessionVariant } from "../lib/variants";
import { variants } from "../services";
import { useLiveRadioStore } from "./live-radio-store";
import { useSessionResultStore } from "./session-result-store";
import { useFieldSessionStore } from "./session-store";
import { stopTests } from "./test-run-actions";
import { useTestRunStore } from "./test-run-store";

type VariantState = {
  variant: SessionVariant;
  pick: (variant: SessionVariant) => void;
};

export function resetSessionStores(): void {
  stopTests();
  useLiveRadioStore.getState().stop();
  useFieldSessionStore.getState().reset();
  useTestRunStore.getState().reset();
  useSessionResultStore.getState().reset();
}

export const useVariantStore = create<VariantState>((set) => ({
  variant: "standard",
  pick: (variant) => {
    variants.setVariant(variant);
    resetSessionStores();
    set({ variant });
  },
}));
// Development only: the session fixture in use; picking one clears K4 to K6's stores so each screen reads it again.
