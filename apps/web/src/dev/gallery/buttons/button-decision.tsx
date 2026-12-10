import { getTranslations } from "next-intl/server";

import { ButtonDecisionCard } from "./button-decision-card";

export async function ButtonDecision() {
  const t = await getTranslations("gallery.buttons.decision");
  return (
    <div className="flex flex-col gap-3">
      {(["external", "internal"] as const).map((bar) => (
        <ButtonDecisionCard
          key={bar}
          external={bar === "external"}
          pill={t(`${bar}.pill`)}
          title={t(`${bar}.title`)}
          note={t(`${bar}.note`)}
          reject={t("reject")}
          edit={t("edit")}
          approve={t(`${bar}.approve`)}
        />
      ))}
    </div>
  );
}
// The Buttons board's Decision bar: the external and the internal approval bars.
