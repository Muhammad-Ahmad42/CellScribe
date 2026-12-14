import { useShallow } from "zustand/react/shallow";

import { useSyncStore } from "./sync-store";

export const useSyncSummary = () => useSyncStore((state) => state.summary);
export const useSyncStatus = () => useSyncStore((state) => state.status);
export const useSyncRunning = () => useSyncStore((state) => state.running);
export const useLoadSync = () => useSyncStore((state) => state.load);
export const useSyncNow = () => useSyncStore((state) => state.syncNow);
export const useSetWifiOnly = () => useSyncStore((state) => state.setWifiOnly);

export const useSyncBadge = () =>
  useSyncStore(
    useShallow((state) => ({
      count:
        (state.summary?.waiting_count ?? 0) +
        (state.summary?.failed_count ?? 0),
      critical: (state.summary?.failed_count ?? 0) > 0,
    })),
  );
// Selector hooks on the shared sync store, including the Sync tab's count.
