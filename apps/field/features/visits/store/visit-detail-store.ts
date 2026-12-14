import { create } from "zustand";

import { toAppError, type AppError } from "@/lib/http/problem";

import type { Visit } from "../schemas/visit";
import { enqueueOutbox } from "@/lib/sync/hooks";

import { visitsService } from "../services";
import { useVisitsStore } from "./visits-store";

export type VisitStatus = "idle" | "loading" | "ready" | "removed" | "error";

type VisitDetailState = {
  status: VisitStatus;
  visitId: string | null;
  visit: Visit | null;
  error: AppError | null;
  finishing: boolean;
  finishFailed: boolean;
  load: (visitId: string) => Promise<void>;
  finish: () => Promise<boolean>;
  reset: () => void;
};

const INITIAL = {
  status: "idle" as VisitStatus,
  visitId: null,
  visit: null,
  error: null,
  finishing: false,
  finishFailed: false,
};

export const useVisitDetailStore = create<VisitDetailState>((set, get) => ({
  ...INITIAL,
  load: async (visitId) => {
    set({ ...INITIAL, status: "loading", visitId });
    try {
      const visit = await visitsService.readVisit(visitId);
      set({ visit, status: visit ? "ready" : "removed" });
    } catch (error) {
      set({ status: "error", error: toAppError(error) });
    }
  },
  finish: async () => {
    const { visit, finishing } = get();
    if (!visit || finishing) return false;
    set({ finishing: true, finishFailed: false });
    try {
      const finishedAt = new Date().toISOString();
      const done = await visitsService.finishVisit(visit.id, finishedAt);
      await enqueueOutbox({
        kind: "visit_finish",
        visit_id: visit.id,
        finished_at: finishedAt,
        label: visit.site.code,
      });
      set({ finishing: false, visit: done });
      await useVisitsStore.getState().reload();
      useVisitsStore
        .getState()
        .setNotice({ kind: "finished", site: visit.site.code });
      return true;
    } catch {
      set({ finishing: false, finishFailed: true });
      return false;
    }
  },
  reset: () => set(INITIAL),
}));
// K3's store: one visit from the local store, its removed and error states, and finishing it through the outbox, with K2's toast.
