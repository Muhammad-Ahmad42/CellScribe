import { useSyncQueueStore } from "./sync-queue-store";

export const useQueue = () => useSyncQueueStore((state) => state.queue);
export const useQueueReady = () =>
  useSyncQueueStore(
    (state) => state.status === "ready" && state.queue !== null,
  );
export const useQueueNotice = () => useSyncQueueStore((state) => state.notice);
export const useSyncFailure = () => useSyncQueueStore((state) => state.failure);
export const useIsRetrying = (itemId: string) =>
  useSyncQueueStore((state) => state.retrying.includes(itemId));
export const useLoadQueue = () => useSyncQueueStore((state) => state.load);
export const useSettleQueue = () =>
  useSyncQueueStore((state) => state.settleAfterSync);
export const useRetryItem = () => useSyncQueueStore((state) => state.retry);
export const useNoteSyncFailure = () =>
  useSyncQueueStore((state) => state.noteFailure);
export const useClearQueueNotice = () =>
  useSyncQueueStore((state) => state.clearNotice);
// Selector hooks on the sync queue store: the queue, its notice and failure, the retrying items and the queue's actions.
