import { useQueue, useQueueReady } from "@/lib/sync/queue-hooks";
import {
  useSyncRunning,
  useSyncStatus,
  useSyncSummary,
} from "@/lib/sync/hooks";

import { deriveView } from "../lib/sync-view";

export function useSyncView() {
  const summary = useSyncSummary();
  const queue = useQueue();
  const running = useSyncRunning();
  const status = useSyncStatus();
  const ready = useQueueReady();
  const loading = !ready || status === "loading" || status === "idle";
  return {
    summary,
    queue,
    running,
    view: loading ? ("loading" as const) : deriveView(summary, queue, running),
  };
}
// K8's screen state: the shared summary and the queue joined into one view.
