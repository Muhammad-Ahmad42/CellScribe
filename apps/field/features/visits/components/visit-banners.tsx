import { View } from "react-native";
import { useTranslations } from "use-intl";

import { Banner } from "@/components/banner";
import { useSyncSummary } from "@/lib/sync/hooks";

import { useTodayData } from "../hooks/use-today-visits";
import { useVisitFormat } from "../hooks/use-visit-format";
import { isStale } from "../lib/visit-rules";
import type { Visit } from "../schemas/visit";

type VisitBannersProps = { visit: Visit; onOpenSync: () => void };

export function VisitBanners({ visit, onOpenSync }: VisitBannersProps) {
  const t = useTranslations("visits.states");
  const format = useVisitFormat();
  const summary = useSyncSummary();
  const today = useTodayData();
  const last = today?.download.last_download_at;
  const stale =
    today && last && isStale(today)
      ? `${format.day(last)} · ${format.time(last)}`
      : null;
  const finished = visit.finished_at;
  return (
    <View className="w-full gap-2">
      {summary?.state === "stopped" ? (
        <Banner
          tone="critical"
          compact
          action={{ label: t("openSync"), onPress: onOpenSync }}
          lead={t("stoppedLead")}
        >
          {t("stoppedBody")}
        </Banner>
      ) : null}
      {finished ? (
        <Banner
          tone="success"
          compact
          lead={t("finishedLead", { time: format.time(finished) })}
        >
          {t("finishedBody")}
        </Banner>
      ) : null}
      {!visit.plan ? (
        <Banner tone="warning" compact lead={t("partialLead")}>
          {t("partialBody")}
        </Banner>
      ) : null}
      {stale ? (
        <Banner tone="warning" compact lead={t("staleLead", { when: stale })}>
          {t("staleBody")}
        </Banner>
      ) : null}
      {summary?.connection === "none" ? (
        <Banner tone="info" compact lead={t("offlineLead")}>
          {t("offlineBody")}
        </Banner>
      ) : null}
    </View>
  );
}
// K3's banner slot: access changed, finished, partial, stale and offline, in that order, only when they apply.
