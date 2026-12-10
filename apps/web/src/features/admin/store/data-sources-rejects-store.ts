import { createStore, type StoreApi } from "zustand";

import { type AppError, asAppError } from "@/lib/errors";

import type { TopologyRejectedRow } from "../schemas/data-sources-import-schema";
import { dataSourcesImportsService } from "../services";

export interface RejectsState {
  rows: readonly TopologyRejectedRow[];
  total: number;
  fileName: string;
  next: string | null;
  status: "idle" | "loading" | "ready" | "error";
  error: AppError | null;
  more(): Promise<void>;
}

export type RejectsStore = StoreApi<RejectsState>;

export const rejectsKey = (workspaceId: string, importId: string) =>
  `admin.data-sources.rejects:${workspaceId}:${importId}`;

export function createRejectsStore(
  workspaceId: string,
  importId: string,
): RejectsStore {
  return createStore<RejectsState>()((set, get) => ({
    rows: [],
    total: 0,
    fileName: "",
    next: null,
    status: "idle",
    error: null,
    async more() {
      const { status, next, rows } = get();
      if (status === "loading") return;
      if (status === "ready" && next === null) return;
      set({ status: "loading", error: null });
      try {
        const page = await dataSourcesImportsService.rejects(
          workspaceId,
          importId,
          next,
        );
        set({
          rows: [...rows, ...page.data],
          total: page.total,
          fileName: page.file_name,
          next: page.next_cursor,
          status: "ready",
        });
      } catch (error) {
        set({ status: "error", error: asAppError(error) });
      }
    },
  }));
}
// J7's rejected rows of one import: the first page, then each next page by its cursor joining at the foot, or the failure kept.
