import { createStore, type StoreApi } from "zustand";

import { type AppError, asAppError } from "@/lib/errors";

import type { RejectedRow, RejectPage } from "../schemas/load-health-schema";
import { type LoadsService, loadsService } from "../services";

export const REJECTS_PAGE = 25;

export interface RejectsState {
  loadId: string | null;
  fileName: string;
  total: number;
  rows: RejectedRow[];
  next: string | null;
  status: "idle" | "loading" | "error";
  error: AppError | null;
  seed(first: RejectPage): void;
  more(workspaceId: string): Promise<void>;
}

export type RejectsStore = StoreApi<RejectsState>;

export const rejectsKey = (workspaceId: string, loadId: string) =>
  `analyses.load-rejects:${workspaceId}:${loadId}`;

const seeded = (first: RejectPage) => ({
  loadId: first.load_id,
  fileName: first.file_name,
  total: first.total,
  rows: first.data,
  next: first.next_cursor,
  status: "idle" as const,
  error: null,
});

export function createRejectsStore(
  service: LoadsService = loadsService,
): RejectsStore {
  return createStore<RejectsState>()((set, get) => ({
    ...{ loadId: null, fileName: "", total: 0, rows: [], next: null },
    ...{ status: "idle", error: null },
    seed(first) {
      const held = get();
      const same = held.loadId === first.load_id && held.total === first.total;
      if (!same) set(seeded(first));
    },
    async more(workspaceId) {
      const { loadId, next, status } = get();
      if (!loadId || !next || status === "loading") return;
      set({ status: "loading", error: null });
      try {
        const options = { cursor: next, limit: REJECTS_PAGE };
        const page = await service.listLoadRejects(
          workspaceId,
          loadId,
          options,
        );
        const rows = [...get().rows, ...page.data];
        set({ rows, next: page.next_cursor, status: "idle" });
      } catch (failure) {
        set({ status: "error", error: asAppError(failure) });
      }
    },
  }));
}
// E4's rejected rows of one file (E4 §4): the load's first page as the seed, then "Show more rows" through the rejects cursor.
