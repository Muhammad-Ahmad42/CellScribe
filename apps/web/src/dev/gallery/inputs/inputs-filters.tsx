import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { InputsChips } from "./inputs-chips";
import { InputsDayFilter } from "./inputs-day-filter";
import { InputsViewSwitch } from "./inputs-view-switch";

const LABEL = "text-label tracking-label text-text";

export async function InputsFilters() {
  const t = await getTranslations("gallery.inputs.filters");
  return (
    <Card className="flex h-(--doc-inputs-card-height) flex-col gap-(--doc-inputs-card-gap) p-(--doc-inputs-card-padding)">
      <div className="flex flex-col gap-field">
        <span className={LABEL}>{t("day")}</span>
        <InputsDayFilter
          label={t("day")}
          text={t("date")}
          previous={t("previous")}
          next={t("next")}
          nextReason={t("nextReason")}
        />
      </div>
      <div className="flex flex-col gap-field">
        <span className={LABEL}>{t("view")}</span>
        <InputsViewSwitch
          label={t("view")}
          options={[
            { value: "day", label: t("byDay") },
            { value: "hour", label: t("byHour") },
            { value: "table", label: t("table") },
          ]}
        />
      </div>
      <div className="flex flex-col gap-field">
        <span className={LABEL}>{t("active")}</span>
        <InputsChips
          add={t("add")}
          chips={[
            { label: t("severity"), remove: t("removeSeverity") },
            { label: t("band"), remove: t("removeBand") },
          ]}
        />
      </div>
    </Card>
  );
}
// The Inputs board's Filters card: a day stepper, a view switch and filter chips.
