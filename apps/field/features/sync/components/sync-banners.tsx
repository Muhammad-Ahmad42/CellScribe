import { View } from "react-native";
import { useTranslations } from "use-intl";

import { Banner } from "@/components/banner";
import type { SyncQueue } from "@/lib/sync/queue-schema";
import type { SyncSummary } from "@/lib/sync/sync-schema";

import { useSyncFormat } from "../hooks/use-sync-format";
import { isLowOnSpace, isSilent } from "../lib/sync-view";

type SyncBannersProps = {
  summary: SyncSummary;
  queue: SyncQueue;
  workspace: string;
  onCheckAgain: () => void;
};

export function SyncBanners({
  summary,
  queue,
  workspace,
  onCheckAgain,
}: SyncBannersProps) {
  const t = useTranslations("sync.banner");
  const f = useSyncFormat();
  const contact = queue.last_contact_at;
  return (
    <View className="w-full gap-2">
      {summary.state === "stopped" ? (
        <Banner
          tone="critical"
          lead={t("stoppedTitle")}
          action={{ label: t("checkAgain"), onPress: onCheckAgain }}
        >
          {t("stoppedBody", { workspace })}
        </Banner>
      ) : null}
      {contact && isSilent(queue) ? (
        <Banner
          tone="warning"
          lead={t("silentTitle", {
            day: f.day(contact),
            time: f.time(contact),
          })}
        >
          {t("silentBody")}
        </Banner>
      ) : null}
      {isLowOnSpace(summary) ? (
        <Banner tone="warning" lead={t("lowSpaceTitle")}>
          {t("lowSpaceBody", { size: f.size(summary.space_left_bytes ?? 0) })}
        </Banner>
      ) : null}
    </View>
  );
}
// K8's banner slot: access changed, a silent phone and low space, in that order.
