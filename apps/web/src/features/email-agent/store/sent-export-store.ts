import { createStore, type StoreApi } from "zustand";

import { type AppError, asAppError } from "@/lib/errors";

import { repliesService } from "../services";
import type { RepliesExport, SentFilters } from "../services/replies-service";

export type ExportFilters = Omit<SentFilters, "cursor" | "limit">;

export type ExportOutcome =
  { ok: true; file: RepliesExport } | { ok: false; error: AppError };

export interface ExportState {
  pending: boolean;
  start(filters: ExportFilters): Promise<ExportOutcome>;
}

export function createSentExportStore(
  workspaceId: string,
): StoreApi<ExportState> {
  return createStore<ExportState>()((set) => ({
    pending: false,
    async start(filters) {
      set({ pending: true });
      try {
        const file = await repliesService.exportReplies(workspaceId, filters);
        return { ok: true, file };
      } catch (error) {
        return { ok: false, error: asAppError(error) };
      } finally {
        set({ pending: false });
      }
    },
  }));
}
// F6's export of one workspace (F6 §7): the CSV for the filters, with its pending flag, or the error it failed with.
