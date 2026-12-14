import { useTranslations } from "use-intl";

import { Banner } from "@/components/banner";

import type { SessionResult } from "../schemas/results";

type ResultBannersProps = {
  result: SessionResult;
  canSave: boolean;
  onOpenQueue: () => void;
};

export function ResultBanners({
  result,
  canSave,
  onOpenQueue,
}: ResultBannersProps) {
  const t = useTranslations("session");
  const unsaved = !["saved", "synced"].includes(result.session.state);
  const incomplete = result.points.find((point) =>
    point.results.some((row) => !row.replaced && row.state !== "done"),
  );
  if (result.sync?.state === "failed") {
    const action = { label: t("result.openQueue"), onPress: onOpenQueue };
    return (
      <Banner tone="warning" lead={t("result.failedLead")} action={action}>
        {t("result.failedBody", { reason: result.sync.reason ?? "" })}
      </Banner>
    );
  }
  if (result.environment.access === "changed")
    return (
      <Banner
        tone="warning"
        lead={t("banners.accessLead", { workspace: result.workspace_name })}
      >
        {t("banners.accessBody")}
      </Banner>
    );
  if (!canSave)
    return (
      <Banner lead={t("banners.viewOnlyLead")}>
        {t("result.viewOnlyBody")}
      </Banner>
    );
  if (unsaved && incomplete)
    return (
      <Banner
        tone="warning"
        lead={t("result.incompleteLead", { k: incomplete.number })}
      >
        {t("result.incompleteBody")}
      </Banner>
    );
  return null;
}
// K6's banner slot: a refused upload with the way to the queue, access changed, view only, or a point left incomplete.
