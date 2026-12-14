import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import type { OtherItem } from "@/lib/sync/queue-schema";

import { useSyncFormat } from "../hooks/use-sync-format";
import type { RowState } from "../lib/sync-view";
import { SyncStatePill } from "./sync-state-pill";

type OtherItemRowProps = {
  item: OtherItem;
  state: RowState;
};

export function OtherItemRow({ item, state }: OtherItemRowProps) {
  const t = useTranslations("sync.waiting");
  const { size } = useSyncFormat();
  const title = t(item.kind === "photos" ? "photos" : "visitFinished", {
    label: item.visit_label,
  });
  return (
    <View
      accessible
      className="min-h-target-field w-full flex-row flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-1 p-4 shadow-card"
    >
      <View className="flex-1 gap-1">
        <Text numberOfLines={2} className="text-body-mobile text-text">
          {title}
        </Text>
        <Text numberOfLines={1} className="text-secondary text-text-muted">
          {size(item.bytes)}
        </Text>
      </View>
      <SyncStatePill state={state} />
    </View>
  );
}
// A small waiting item on K8, such as a finished visit: its title, its size and its state Pill.
