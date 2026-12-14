import { create } from "zustand";

import { toAppError, type AppError } from "@/lib/http/problem";

import type { SyncQueue } from "./queue-schema";
import { useSyncStore } from "./sync-store";
import * as queueService from "./services/sync-queue-service.mock";

export type QueueNotice =
  | { kind: "synced" }
  | { kind: "sent"; label: string }
  | { kind: "stillRefused" }
  | { kind: "couldNotSync"; cause: string }
  | { kind: "rateLimited"; seconds: number };

export type SyncFailure = { at: string; retryAfter: number | null };

type Status = "idle" | "loading" | "ready";

type QueueState = {
  status: Status;
  queue: SyncQueue | null;
  retrying: string[];
  notice: QueueNotice | null;
  failure: SyncFailure | null;
  load: () => Promise<void>;
  settleAfterSync: () => Promise<void>;
  retry: (itemId: string) => Promise<AppError | null>;
  noteFailure: (problem: AppError) => void;
  clearNotice: () => void;
  reset: () => void;
};

function countsOf(queue: SyncQueue) {
  useSyncStore
    .getState()
    .applyCounts({
      waiting: queue.waiting.length + queue.others.length,
      failed: queue.failed.length,
    });
}

const INITIAL = {
  status: "idle" as Status,
  queue: null,
  retrying: [],
  notice: null,
  failure: null,
};

function failureFrom(
  problem: AppError,
  at: string,
): Pick<QueueState, "failure" | "notice"> {
  const retryAfter =
    problem.status === 429 ? (problem.retry_after ?? 60) : null;
  const notice: QueueNotice =
    retryAfter !== null
      ? { kind: "rateLimited", seconds: retryAfter }
      : { kind: "couldNotSync", cause: problem.title };
  return { failure: { at, retryAfter }, notice };
}

export const useSyncQueueStore = create<QueueState>((set, get) => ({
  ...INITIAL,
  load: async () => {
    if (get().status === "loading") return;
    set({ status: "loading" });
    const queue = await queueService.readQueue();
    set({ status: "ready", queue });
    countsOf(queue);
  },
  settleAfterSync: async () => {
    const queue = await queueService.readQueueAfterSync();
    set({ queue, failure: null, notice: { kind: "synced" } });
    countsOf(queue);
  },
  retry: async (itemId) => {
    const queue = get().queue;
    const item = queue?.failed.find((entry) => entry.item_id === itemId);
    if (!queue || !item || get().retrying.includes(itemId)) return null;
    set({ retrying: [...get().retrying, itemId], notice: null });
    try {
      await queueService.retryItem(itemId);
      const failed = queue.failed.filter((entry) => entry.item_id !== itemId);
      const next = { ...queue, failed };
      set({
        queue: next,
        notice: { kind: "sent", label: item.visit_label },
        failure: null,
      });
      countsOf(next);
      return null;
    } catch (error) {
      const problem = toAppError(error);
      if (problem.status === 422) set({ notice: { kind: "stillRefused" } });
      else set(failureFrom(problem, queue.read_at));
      return problem;
    } finally {
      set({ retrying: get().retrying.filter((id) => id !== itemId) });
    }
  },
  noteFailure: (problem) =>
    set(failureFrom(problem, get().queue?.read_at ?? new Date().toISOString())),
  clearNotice: () => set({ notice: null }),
  reset: () => set(INITIAL),
}));

useSyncStore.subscribe((state, previous) => {
  if (state.status === "idle" && previous.status !== "idle")
    useSyncQueueStore.getState().reset();
});
// The sync queue store (K8): the outbox read, the queue after a sync, retry, the last failure, and the tab count kept in step.
