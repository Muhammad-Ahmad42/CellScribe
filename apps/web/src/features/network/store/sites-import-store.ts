import { createStore, type StoreApi } from "zustand";

import { type AppError, asAppError } from "@/lib/errors";

import { checkSitesFile, type SitesFileCheck } from "../lib/sites-file-checks";
import type { TopologyRejectedRow } from "../schemas/sites-import-schema";
import { sitesService } from "../services";

export interface SitesImportResult {
  sitesAdded: number;
  cellsUpdated: number;
  skipped: number;
  rejects: TopologyRejectedRow[];
}

export type SitesImportOutcome =
  | { kind: "done"; result: SitesImportResult }
  | { kind: "failed"; error: AppError }
  | { kind: "idle" };

export interface SitesImportState {
  file: File | null;
  refused: Exclude<SitesFileCheck, "ready"> | null;
  phase: "idle" | "reading" | "done" | "failed";
  result: SitesImportResult | null;
  error: AppError | null;
  choose(file: File): void;
  start(): Promise<SitesImportOutcome>;
  clear(): void;
}

export type SitesImportStore = StoreApi<SitesImportState>;

const CLEARED = {
  file: null,
  refused: null,
  phase: "idle",
  result: null,
  error: null,
} as const;

async function readResult(workspaceId: string, key: string, file: File) {
  const accepted = await sitesService.importFile(workspaceId, file, {
    idempotencyKey: key,
  });
  const latest = await sitesService.latestImport(workspaceId);
  const made = latest.data[0] ?? accepted.import;
  const skipped = made.rows_rejected ?? 0;
  const rejects =
    skipped > 0 ? (await sitesService.rejects(workspaceId, made.id)).data : [];
  return {
    sitesAdded: made.sites_added ?? 0,
    cellsUpdated: made.cells_updated ?? 0,
    skipped,
    rejects,
  };
}

export function createSitesImportStore(workspaceId: string): SitesImportStore {
  let key = "";
  return createStore<SitesImportState>()((set, get) => ({
    ...CLEARED,
    choose(file) {
      const check = checkSitesFile(file);
      key = crypto.randomUUID();
      set({ ...CLEARED, file, refused: check === "ready" ? null : check });
    },
    async start() {
      const { file, refused, phase } = get();
      if (!file || refused || phase === "reading") return { kind: "idle" };
      set({ phase: "reading", error: null });
      try {
        const result = await readResult(workspaceId, key, file);
        set({ phase: "done", result });
        return { kind: "done", result };
      } catch (caught) {
        const error = asAppError(caught);
        set({ phase: "failed", error });
        return { kind: "failed", error };
      }
    },
    clear: () => set(CLEARED),
  }));
}
// J9's import panel (J9 §4.4, §7): the chosen file checked, sent with one key kept for a retry, then its counts and skipped rows read back.
