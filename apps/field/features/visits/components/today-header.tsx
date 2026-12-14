import { View } from "react-native";
import { useTranslations } from "use-intl";

import { PageHeader } from "@/components/page-header";
import { useDeviceSession } from "@/lib/session/hooks";
import type { SyncSummary } from "@/lib/sync/sync-schema";

import { useVisitFormat } from "../hooks/use-visit-format";
import type { TodayVisits } from "../schemas/visit";
import { TodaySyncStatus } from "./today-sync-status";
import { TodayBanners } from "./today-banners";
import { VisitFixtureMenu } from "./visit-fixture-menu";

type TodayHeaderProps = {
  data: TodayVisits | null;
  asOf: string;
  summary: SyncSummary | null;
  onOpenSync: () => void;
};

export function TodayHeader({
  data,
  asOf,
  summary,
  onOpenSync,
}: TodayHeaderProps) {
  const t = useTranslations("visits.today");
  const format = useVisitFormat();
  const session = useDeviceSession();
  const workspace = session?.workspace.name ?? "";
  return (
    <View className="w-full">
      <View
        accessible
        accessibilityLabel={t("lineSpoken", {
          date: format.spokenDay(asOf),
          workspace,
          zone: format.zone,
        })}
        className="px-4 pb-2 pt-4"
      >
        <PageHeader
          title={t("title")}
          line={t("line", { date: format.longDay(asOf), workspace })}
        />
      </View>
      {summary ? (
        <TodaySyncStatus summary={summary} asOf={asOf} onPress={onOpenSync} />
      ) : null}
      <TodayBanners data={data} stopped={summary?.state === "stopped"} />
      <VisitFixtureMenu />
    </View>
  );
}
// K2's list header: the title and date line, the sync strip, the banner slot and, in development, the visit fixture picker.
