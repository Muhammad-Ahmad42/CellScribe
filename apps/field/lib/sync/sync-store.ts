import { create } from "zustand";

import { toAppError, type AppError } from "@/lib/http/problem";

import * as syncService from "./services/sync-service.mock";
import type { SyncSummary } from "./sync-schema";

type Status = "idle" | "loading" | "ready" | "error";

type SyncStoreState = {
  status: Status;
  summary: SyncSummary | null;
  running: boolean;
  lastError: AppError | null;
  load: () => Promise<void>;
  syncNow: () => Promise<AppError | null>;
  setWifiOnly: (wifiOnly: boolean) => void;
  stop: () => void;
  applyCounts: (counts: { waiting: number; failed: number }) => void;
  reset: () => void;
};

const INITIAL = {
  status: "idle" as Status,
  summary: null,
  running: false,
  lastError: null,
};

export const useSyncStore = create<SyncStoreState>((set, get) => ({
  ...INITIAL,
  load: async () => {
    if (get().status === "loading") return;
    set({ status: "loading" });
    try {
      set({ status: "ready", summary: await syncService.readSyncSummary() });
    } catch (error) {
      set({ status: "error", lastError: toAppError(error) });
    }
  },
  syncNow: async () => {
    if (get().running) return null;
    set({ running: true, lastError: null });
    try {
      const summary = await syncService.runSync();
      set({ running: false, summary, status: "ready" });
      return null;
    } catch (error) {
      const problem = toAppError(error);
      set({ running: false, lastError: problem });
      return problem;
    }
  },
  setWifiOnly: (wifiOnly) => {
    const summary = get().summary;
    if (summary) set({ summary: { ...summary, wifi_only: wifiOnly } });
  },
  stop: () => {
    const summary = get().summary;
    if (summary) set({ summary: { ...summary, state: "stopped" } });
  },
  applyCounts: ({ waiting, failed }) => {
    const summary = get().summary;
    if (summary)
      set({
        summary: { ...summary, waiting_count: waiting, failed_count: failed },
      });
  },
  reset: () => set(INITIAL),
}));
// The shared sync store: the summary, one sync at a time, Wi-Fi only, the stop when access changes, and K8's counts.
