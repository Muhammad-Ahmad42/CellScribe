import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Divider } from "@/components/ui/divider";
import { Switch } from "@/components/ui/switch";

const GROUP = "m-0 flex flex-col gap-2 border-0 p-0";
const LEGEND = "mb-1 p-0 text-label tracking-label text-text";

export async function InputsChoices() {
  const t = await getTranslations("gallery.inputs.choices");
  return (
    <Card className="flex h-(--doc-inputs-card-height) flex-col gap-3 p-(--doc-inputs-card-padding)">
      <fieldset className={GROUP}>
        <legend className={LEGEND}>{t("severity")}</legend>
        <Checkbox label={t("critical")} defaultChecked />
        <Checkbox label={t("major")} defaultChecked />
        <Checkbox label={t("minor")} />
      </fieldset>
      <Divider />
      <fieldset className={GROUP}>
        <legend className={LEGEND}>{t("daily")}</legend>
        <Checkbox
          type="radio"
          name="sched"
          label={t("everyDay")}
          defaultChecked
        />
        <Checkbox type="radio" name="sched" label={t("weekdays")} />
      </fieldset>
      <Divider />
      <div className="flex items-center justify-between gap-3">
        <span id="inputs-wait">{t("wait")}</span>
        <Switch aria-labelledby="inputs-wait" defaultChecked />
      </div>
    </Card>
  );
}
// The Inputs board's Choices card: checkboxes, radios and a switch.
