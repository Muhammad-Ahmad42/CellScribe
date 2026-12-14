import { Pressable, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import type { WaitingSession } from "@/lib/sync/queue-schema";

import { useSyncFormat } from "../hooks/use-sync-format";
import { progressPhase } from "../lib/progress";
import type { RowState } from "../lib/sync-view";
import { SyncStatePill } from "./sync-state-pill";
import { UploadProgress } from "./upload-progress";

type WaitingSessionRowProps = {
  item: WaitingSession;
  state: RowState;
  onOpen: (item: WaitingSession) => void;
};

export function WaitingSessionRow({
  item,
  state,
  onOpen,
}: WaitingSessionRowProps) {
  const t = useTranslations("sync");
  const f = useSyncFormat();
  const title = t("waiting.title", {
    label: item.visit_label,
    plan: item.plan_name,
  });
  const time = t("waiting.time", {
    day: f.day(item.started_at),
    start: f.time(item.started_at),
    end: f.time(item.ended_at),
  });
  const counts = t("waiting.counts", {
    samples: item.samples_waiting,
    results: item.results_waiting,
    size: f.size(item.bytes_waiting),
  });
  const server = item.server_count;
  const phase = item.progress
    ? progressPhase(item.progress)
    : server
      ? { kind: server.kind, sent: server.received, total: server.expected }
      : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("waiting.rowLabel", {
        title,
        time,
        counts,
        state: t(`pill.${state}`, { count: 0 }),
      })}
      accessibilityHint={t("waiting.openHint")}
      onPress={() => onOpen(item)}
      className="min-h-target-field w-full gap-2 rounded-lg border border-border bg-surface-1 p-4 shadow-card active:bg-surface-2"
    >
      <View className="w-full flex-row flex-wrap items-start gap-2">
        <Text
          numberOfLines={2}
          className="flex-1 text-body-mobile font-semibold text-text"
        >
          {title}
        </Text>
        <SyncStatePill state={state} />
      </View>
      <Text numberOfLines={2} className="text-secondary text-text-muted">
        {time}
      </Text>
      <Text numberOfLines={2} className="text-secondary text-text">
        {counts}
      </Text>
      {phase ? <UploadProgress phase={phase} /> : null}
    </Pressable>
  );
}
// A waiting session on K8: its title and state Pill, the recording time, counts and size, and its progress while uploading or incomplete.
