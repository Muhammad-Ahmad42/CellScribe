import { useTranslations } from "use-intl";

import { SyncStatus } from "@/components/sync-status";
import type { SyncSummary } from "@/lib/sync/sync-schema";

import { useSyncLine } from "../hooks/use-sync-line";

type TodaySyncStatusProps = {
  summary: SyncSummary;
  asOf: string;
  onPress: () => void;
};

export function TodaySyncStatus({
  summary,
  asOf,
  onPress,
}: TodaySyncStatusProps) {
  const t = useTranslations("visits.strip");
  const line = useSyncLine(summary, asOf);
  return (
    <SyncStatus
      state={summary.state}
      line={line}
      hint={t("hint")}
      onPress={onPress}
    />
  );
}
// K2's sync strip: the kit SyncStatus with K2's words; the whole strip opens K8.
