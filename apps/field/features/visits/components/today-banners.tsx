import { View } from "react-native";
import { useTranslations } from "use-intl";

import { Banner } from "@/components/banner";
import { useDeviceSession, useRefreshSession } from "@/lib/session/hooks";
import { useLoadSync } from "@/lib/sync/hooks";

import { useVisitFormat } from "../hooks/use-visit-format";
import type { TodayVisits } from "../schemas/visit";
import { isStale } from "../lib/visit-rules";

type TodayBannersProps = { data: TodayVisits | null; stopped: boolean };

export function TodayBanners({ data, stopped }: TodayBannersProps) {
  const t = useTranslations("visits.banners");
  const format = useVisitFormat();
  const session = useDeviceSession();
  const refreshSession = useRefreshSession();
  const loadSync = useLoadSync();
  const last = data?.download.last_download_at;
  const stale =
    data && last && isStale(data)
      ? `${format.day(last)} · ${format.time(last)}`
      : null;
  if (!stopped && !stale) return null;
  const checkAgain = async () => {
    await refreshSession();
    await loadSync();
  };
  return (
    <View className="gap-2 px-4 pt-3">
      {stopped ? (
        <Banner
          tone="critical"
          action={{ label: t("checkAgain"), onPress: () => void checkAgain() }}
          lead={t("stoppedLead")}
        >
          {t("stoppedBody", {
            workspace: session?.workspace.name ?? "",
          })}
        </Banner>
      ) : null}
      {stale ? (
        <Banner tone="warning" lead={t("staleLead", { when: stale })}>
          {t("staleBody")}
        </Banner>
      ) : null}
    </View>
  );
}
// K2's banner slot: access changed (with "Check again") and stale visits, in that order, only when they apply.
