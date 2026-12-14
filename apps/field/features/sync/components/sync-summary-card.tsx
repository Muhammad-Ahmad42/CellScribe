import { Text, View } from "react-native";

import { useSyncFailure } from "@/lib/sync/queue-hooks";
import type { SyncQueue } from "@/lib/sync/queue-schema";
import type { SyncSummary } from "@/lib/sync/sync-schema";

import { useSummaryLines } from "../hooks/use-summary-lines";
import { progressPhase } from "../lib/progress";
import type { SyncView } from "../lib/sync-view";
import { SyncStatePill } from "./sync-state-pill";
import { UploadProgress } from "./upload-progress";

type SyncSummaryCardProps = {
  view: Exclude<SyncView, "loading">;
  summary: SyncSummary;
  queue: SyncQueue;
};

export function SyncSummaryCard({
  view,
  summary,
  queue,
}: SyncSummaryCardProps) {
  const failure = useSyncFailure();
  const lines = useSummaryLines(view, summary, queue, failure);
  const moving =
    queue.waiting.find((item) => item.progress !== null)?.progress ?? null;
  return (
    <View
      accessibilityLiveRegion="polite"
      className="w-full gap-2 rounded-lg border border-border bg-surface-1 p-4 shadow-card"
    >
      <SyncStatePill state={view} count={queue.failed.length} />
      {view === "uploading" && moving ? (
        <UploadProgress phase={progressPhase(moving)} />
      ) : null}
      {lines.main ? (
        <Text className="text-body-mobile text-text">{lines.main}</Text>
      ) : null}
      {lines.failure ? (
        <Text className="text-secondary text-text">{lines.failure}</Text>
      ) : null}
      {lines.muted ? (
        <Text className="text-secondary text-text-muted">{lines.muted}</Text>
      ) : null}
    </View>
  );
}
// K8's summary card: the state Pill, the upload progress, what waits and its size, a failed try, and the last sync, spoken politely.
