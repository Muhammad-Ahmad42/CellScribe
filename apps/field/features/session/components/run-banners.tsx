import { useTranslations } from "use-intl";

import { Banner } from "@/components/banner";

import { useSessionFormat } from "../hooks/use-session-format";
import type { TestKind, VisitContext } from "../schemas/session";

type RunBannersProps = {
  context: VisitContext;
  lostAt: string | null;
  lostKind: TestKind | null;
  point: { number: number; distance_m: number; radius_m: number } | null;
  canRecord: boolean;
};

export function RunBanners({
  context,
  lostAt,
  lostKind,
  point,
  canRecord,
}: RunBannersProps) {
  const t = useTranslations("session");
  const format = useSessionFormat();
  const environment = context.environment;
  const server = environment.server;
  const k = point?.number ?? 1;
  if (lostAt) {
    const test = t(`tests.lowerNames.${lostKind ?? "download"}`);
    return (
      <Banner
        tone="warning"
        lead={t("runBanners.lostLead", {
          time: format.timeWithSeconds(lostAt),
        })}
      >
        {t("runBanners.lostBody", { test, k })}
      </Banner>
    );
  }
  if (environment.access === "changed")
    return (
      <Banner
        tone="warning"
        lead={t("banners.accessLead", { workspace: context.workspace_name })}
      >
        {t("banners.accessBody")}
      </Banner>
    );
  if (!canRecord)
    return (
      <Banner lead={t("banners.viewOnlyLead")}>
        {t("runBanners.viewOnlyBody")}
      </Banner>
    );
  if (!server)
    return (
      <Banner
        tone="warning"
        lead={t("runBanners.noServerLead", {
          workspace: context.workspace_name,
        })}
      >
        {t("runBanners.noServerBody")}
      </Banner>
    );
  if (server.state === "expired")
    return (
      <Banner tone="warning" lead={t("runBanners.passLead")}>
        {t("runBanners.passBody")}
      </Banner>
    );
  if (environment.connection === "offline")
    return (
      <Banner lead={t("runBanners.offlineLead")}>
        {t("runBanners.offlineBody")}
      </Banner>
    );
  if (server.state === "unreachable")
    return (
      <Banner tone="warning" lead={t("runBanners.serverLead")}>
        {t("runBanners.serverBody")}
      </Banner>
    );
  if (point && point.distance_m > point.radius_m)
    return (
      <Banner
        tone="warning"
        lead={t("runBanners.farLead", { n: point.distance_m, k })}
      >
        {t("runBanners.farBody")}
      </Banner>
    );
  if (point && environment.accuracy_m > point.radius_m)
    return (
      <Banner lead={t("runBanners.roughLead", { n: environment.accuracy_m })}>
        {t("runBanners.roughBody")}
      </Banner>
    );
  if (context.session?.state === "paused")
    return (
      <Banner lead={t("runBanners.pausedLead")}>
        {t("runBanners.pausedBody")}
      </Banner>
    );
  return null;
}
// K5's banner slot, one at a time: signal lost, access, view only, no server or pass, offline, server down, far, rough, paused.
