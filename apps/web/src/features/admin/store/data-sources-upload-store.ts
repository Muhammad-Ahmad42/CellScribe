import { createStore, type StoreApi } from "zustand";

import { type AppError, asAppError } from "@/lib/errors";

import { checkSiteFile } from "../lib/data-sources-file-checks";
import type { TopologyImport } from "../schemas/data-sources-import-schema";
import { dataSourcesImportsService } from "../services";

export type SitePhase =
  | "uploading"
  | "checking"
  | "done"
  | "wrong_type"
  | "too_large"
  | "dropped"
  | "server"
  | "stopped";

export interface SiteRow {
  name: string;
  size: number;
  phase: SitePhase;
  percent: number;
  result: TopologyImport | null;
}

export type SiteOutcome =
  | { kind: "done"; result: TopologyImport }
  | { kind: "failed"; error: AppError }
  | { kind: "refused" | "stopped" };

export interface SiteUploadState {
  row: SiteRow | null;
  start(file: File): Promise<SiteOutcome>;
  retry(): Promise<SiteOutcome>;
  stop(): void;
}

export type SiteUploadStore = StoreApi<SiteUploadState>;

interface Desk {
  workspaceId: string;
  file: File | null;
  key: string;
  controller: AbortController | null;
  patch(change: Partial<SiteRow>): void;
}

const failedPhase = (error: AppError): SitePhase =>
  error.cause === "network" || error.cause === "timeout" ? "dropped" : "server";

async function send(desk: Desk, chosen: File): Promise<SiteOutcome> {
  const controller = new AbortController();
  desk.controller = controller;
  desk.patch({ phase: "uploading", percent: 0 });
  const onProgress = (percent: number) =>
    desk.patch({ percent, phase: percent >= 100 ? "checking" : "uploading" });
  try {
    const accepted = await dataSourcesImportsService.upload(
      desk.workspaceId,
      chosen,
      { idempotencyKey: desk.key, signal: controller.signal, onProgress },
    );
    desk.patch({ phase: "done", percent: 100, result: accepted.import });
    return { kind: "done", result: accepted.import };
  } catch (caught) {
    if (controller.signal.aborted) return { kind: "stopped" };
    const error = asAppError(caught);
    desk.patch({ phase: failedPhase(error) });
    return { kind: "failed", error };
  }
}

function begin(desk: Desk, chosen: File, set: (row: SiteRow) => void) {
  desk.controller?.abort();
  desk.file = chosen;
  desk.key = crypto.randomUUID();
  const check = checkSiteFile(chosen);
  const base = { name: chosen.name, size: chosen.size, percent: 0 };
  const phase = check === "ready" ? "uploading" : check;
  set({ ...base, phase, result: null });
  if (check !== "ready")
    return Promise.resolve<SiteOutcome>({ kind: "refused" });
  return send(desk, chosen);
}

export function createSiteUploadStore(workspaceId: string): SiteUploadStore {
  return createStore<SiteUploadState>()((set, get) => {
    const desk: Desk = {
      workspaceId,
      file: null,
      key: "",
      controller: null,
      patch: (change) => {
        const row = get().row;
        if (row) set({ row: { ...row, ...change } });
      },
    };
    return {
      row: null,
      start: (chosen) => begin(desk, chosen, (row) => set({ row })),
      retry: () =>
        desk.file
          ? send(desk, desk.file)
          : Promise.resolve({ kind: "refused" }),
      stop() {
        desk.controller?.abort();
        desk.patch({ phase: "stopped" });
      },
    };
  });
}
// J7's site file row: checked in the browser, sent with one key kept for its retries, its progress, stopped, failed or imported.
