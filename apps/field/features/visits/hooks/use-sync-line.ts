import { useTranslations } from "use-intl";

import type { SyncSummary } from "@/lib/sync/sync-schema";

import { useVisitFormat } from "./use-visit-format";

export function useSyncLine(summary: SyncSummary, asOf: string): string {
  const t = useTranslations("visits.strip");
  const format = useVisitFormat();
  const last = summary.last_synced_at;
  const time = !last
    ? t("never")
    : format.day(last) === format.day(asOf)
      ? format.time(last)
      : t("otherDay", { day: format.day(last), time: format.time(last) });
  return t(summary.state, {
    time,
    count: summary.waiting_count || summary.failed_count,
  });
}
// The words of K2's sync strip: the state, when it last synced in the workspace's zone, and what is waiting.
