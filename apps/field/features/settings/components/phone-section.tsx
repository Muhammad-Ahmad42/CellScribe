import { useTranslations } from "use-intl";

import { Card } from "@/components/card";
import { ListRow } from "@/components/list-row";
import { Skeleton } from "@/components/skeleton";
import { appVersion } from "@/lib/config/app-config";
import { useWorkspaceZone } from "@/lib/session/hooks";
import { useSyncSummary } from "@/lib/sync/hooks";

import {
  useDetailsStatus,
  useDeviceDetails,
  usePhone,
  useSettingsNow,
} from "../hooks/use-settings";
import { isSameDay, timeParts } from "../lib/times";

export function PhoneSection() {
  const t = useTranslations("settings.phone");
  const phone = usePhone();
  const details = useDeviceDetails();
  const loading = useDetailsStatus() === "loading";
  const lastSynced = useSyncSummary()?.last_synced_at ?? null;
  const now = useSettingsNow();
  const zone = useWorkspaceZone() ?? "UTC";
  const enrolled = details ? timeParts(details.enrolled_at, zone) : null;
  const last = lastSynced ? timeParts(lastSynced, zone) : null;
  const lastValue = !last
    ? t("notSynced")
    : now && lastSynced && isSameDay(lastSynced, now, zone)
      ? t("today", { time: last.time })
      : t("dated", { date: last.date, time: last.time });
  const system = phone
    ? t(phone.platform === "ios" ? "ios" : "android", {
        version: phone.os_version,
      })
    : "—";
  return (
    <Card title={t("title")} flush>
      <ListRow title={t("model")} value={phone?.model ?? "—"} />
      <ListRow title={t("system")} value={system} />
      <ListRow title={t("appVersion")} value={appVersion} />
      {loading || !enrolled ? (
        <Skeleton row />
      ) : (
        <ListRow
          title={t("enrolled")}
          value={t("dated", { date: enrolled.fullDate, time: enrolled.time })}
        />
      )}
      <ListRow title={t("lastSync")} value={lastValue} />
    </Card>
  );
}
// K9's This phone section, read only: model, system, app version, enrolment time and last sync, in the workspace's zone.
