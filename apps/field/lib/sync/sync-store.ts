import { create } from "zustand";

import { toAppError, type AppError } from "@/lib/http/problem";

import type { OutboxInput } from "./outbox";
import { syncService } from "./services";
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
  enqueue: (input: OutboxInput) => Promise<void>;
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
    void syncService.saveWifiOnly(wifiOnly);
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
  enqueue: async (input) => {
    const counts = await syncService.enqueue(input);
    const summary = get().summary;
    if (counts) get().applyCounts(counts);
    else if (summary)
      get().applyCounts({
        waiting: summary.waiting_count + 1,
        failed: summary.failed_count,
      });
  },
  reset: () => set(INITIAL),
}));
// The shared sync store: the summary, one sync at a time, Wi-Fi only, the stop when access changes, the outbox and the tab count.
