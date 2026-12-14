import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PageHeader } from "@/components/page-header";
import type { SyncQueue } from "@/lib/sync/queue-schema";
import type { SyncSummary } from "@/lib/sync/sync-schema";

import type { SyncView } from "../lib/sync-view";
import { FailedItemRow } from "./failed-item-row";
import { SyncBanners } from "./sync-banners";
import { SyncSkeleton } from "./sync-skeleton";
import { SyncSummaryCard } from "./sync-summary-card";

type SyncListHeaderProps = {
  view: SyncView;
  summary: SyncSummary | null;
  queue: SyncQueue | null;
  workspace: string;
  zone: string;
  onRetry: (itemId: string) => void;
  onCheckAgain: () => void;
};

export function SyncListHeader({
  view,
  summary,
  queue,
  workspace,
  zone,
  onRetry,
  onCheckAgain,
}: SyncListHeaderProps) {
  const t = useTranslations("sync");
  const waiting = queue ? queue.waiting.length + queue.others.length : 0;
  return (
    <View className="w-full gap-4 pb-4">
      <PageHeader
        title={t("title")}
        line={workspace ? t("headerLine", { workspace, zone }) : undefined}
      />
      {view === "loading" || !summary || !queue ? (
        <SyncSkeleton />
      ) : (
        <>
          <SyncSummaryCard view={view} summary={summary} queue={queue} />
          <SyncBanners
            summary={summary}
            queue={queue}
            workspace={workspace}
            onCheckAgain={onCheckAgain}
          />
          {queue.failed.length > 0 ? (
            <View className="w-full gap-2">
              <Text
                accessibilityRole="header"
                className="text-section-heading text-text"
              >
                {t("failed.heading")}
              </Text>
              {queue.failed.map((item) => (
                <FailedItemRow
                  key={item.item_id}
                  item={item}
                  onRetry={onRetry}
                />
              ))}
            </View>
          ) : null}
          {waiting > 0 ? (
            <Text
              accessibilityRole="header"
              className="text-section-heading text-text"
            >
              {t("waiting.heading")}
            </Text>
          ) : null}
        </>
      )}
    </View>
  );
}
// The head of K8's list: the header, the summary card, the banner slot, the failed items and the "Waiting" title, or the skeleton.
