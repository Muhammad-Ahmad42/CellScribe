import { useShallow } from "zustand/react/shallow";

import type { OutboxInput } from "./outbox";
import { useSyncStore } from "./sync-store";

export type { OutboxInput } from "./outbox";

export const useSyncSummary = () => useSyncStore((state) => state.summary);
export const useSyncStatus = () => useSyncStore((state) => state.status);
export const useSyncRunning = () => useSyncStore((state) => state.running);
export const useLoadSync = () => useSyncStore((state) => state.load);
export const useSyncNow = () => useSyncStore((state) => state.syncNow);
export const useSetWifiOnly = () => useSyncStore((state) => state.setWifiOnly);
export const useEnqueueOutbox = () => useSyncStore((state) => state.enqueue);

export const enqueueOutbox = (input: OutboxInput) =>
  useSyncStore.getState().enqueue(input);

export const useSyncBadge = () =>
  useSyncStore(
    useShallow((state) => ({
      count:
        (state.summary?.waiting_count ?? 0) +
        (state.summary?.failed_count ?? 0),
      critical: (state.summary?.failed_count ?? 0) > 0,
    })),
  );
// Selector hooks on the shared sync store: the Sync tab's count, and the outbox hook (and its call for store actions).
