import { useTranslations } from "use-intl";

import { Banner } from "@/components/banner";

import { useSessionFormat } from "../hooks/use-session-format";
import type { RadioReading } from "../schemas/radio";
import type { VisitContext } from "../schemas/session";

type RadioBannersProps = {
  context: VisitContext;
  reading: RadioReading | null;
  stale: boolean;
  phoneStateSkipped: boolean;
  canRecord: boolean;
};

export function RadioBanners({
  context,
  reading,
  stale,
  phoneStateSkipped,
  canRecord,
}: RadioBannersProps) {
  const t = useTranslations("session.banners");
  const format = useSessionFormat();
  const environment = context.environment;
  if (phoneStateSkipped || environment.phone_state === "refused")
    return <Banner lead={t("phoneStateLead")}>{t("phoneStateBody")}</Banner>;
  if (reading?.mode === "nsa" && reading.rat === "lte")
    return <Banner lead={t("nsaLead")}>{t("nsaBody")}</Banner>;
  if (stale && reading)
    return (
      <Banner
        tone="warning"
        lead={t("staleLead", {
          time: format.timeWithSeconds(reading.taken_at),
        })}
      >
        {t("staleBody")}
      </Banner>
    );
  if (environment.access === "changed")
    return (
      <Banner
        tone="warning"
        lead={t("accessLead", { workspace: context.workspace_name })}
      >
        {t("accessBody")}
      </Banner>
    );
  if (!canRecord)
    return <Banner lead={t("viewOnlyLead")}>{t("viewOnlyBody")}</Banner>;
  if (context.session?.state === "paused")
    return <Banner lead={t("pausedLead")}>{t("pausedBody")}</Banner>;
  return null;
}
// K4's banner slot: one banner at a time, the most serious first: phone state, the LTE anchor, a stale reading, access, view only, paused.
