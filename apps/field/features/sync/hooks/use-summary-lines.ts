import { useTranslations } from "use-intl";

import type { SyncFailure } from "@/lib/sync/sync-queue-store";
import type { SyncQueue } from "@/lib/sync/queue-schema";
import type { SyncSummary } from "@/lib/sync/sync-schema";

import { bytesWaiting, minutesUntil, type SyncView } from "../lib/sync-view";
import { useSyncFormat } from "./use-sync-format";

export type SummaryLines = {
  main: string | null;
  muted: string | null;
  failure: string | null;
};

function useFailureLine(
  summary: SyncSummary,
  failure: SyncFailure | null,
): string | null {
  const t = useTranslations("sync.summary");
  const f = useSyncFormat();
  if (!failure) return null;
  if (failure.retryAfter !== null)
    return t("rateLimited", { seconds: failure.retryAfter });
  return t("couldNotSync", {
    time: f.time(failure.at),
    minutes: minutesUntil(failure.at, summary.next_try_at),
  });
}

function useIncompleteLine(queue: SyncQueue): string | null {
  const t = useTranslations("sync.summary");
  const f = useSyncFormat();
  const incomplete = queue.waiting.find((item) => item.server_count);
  return incomplete?.server_count
    ? t("incomplete", {
        kind: incomplete.server_count.kind,
        received: f.count(incomplete.server_count.received),
        expected: f.count(incomplete.server_count.expected),
        label: incomplete.visit_label,
      })
    : null;
}

export function useSummaryLines(
  view: SyncView,
  summary: SyncSummary,
  queue: SyncQueue,
  failure: SyncFailure | null,
): SummaryLines {
  const t = useTranslations("sync.summary");
  const f = useSyncFormat();
  const count = queue.waiting.length;
  const last = summary.last_synced_at
    ? t("lastSynced", { when: f.when(summary.last_synced_at, queue.read_at) })
    : null;
  const waits = t("waits", { count, size: f.size(bytesWaiting(queue)) });
  const incompleteLine = useIncompleteLine(queue);
  const failureLine = useFailureLine(summary, failure);
  const lines: Record<SyncView, Omit<SummaryLines, "failure">> = {
    loading: { main: null, muted: null },
    waiting: { main: waits, muted: last },
    waitingForWifi: { main: waits, muted: last },
    uploading: { main: t("resultsFollow"), muted: last },
    incomplete: { main: incompleteLine ?? waits, muted: last },
    failed: {
      main: count > 0 ? waits : null,
      muted: summary.last_synced_at
        ? t("failed", { when: f.when(summary.last_synced_at, queue.read_at) })
        : null,
    },
    synced: { main: t("synced"), muted: last },
    offline: { main: t("offline", { count }), muted: t("keeps") },
    stopped: { main: count > 0 ? waits : null, muted: last },
  };
  return { ...lines[view], failure: failureLine };
}
// The words of K8's summary card for each state, with the last sync, the failed try and the rate limit.
