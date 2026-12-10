import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

import { doc } from "../doc-styles";

export async function InputsLongText() {
  const t = await getTranslations("gallery.inputs.long");
  return (
    <Card className="flex h-(--doc-inputs-wide-height) flex-col gap-4 p-(--doc-inputs-card-padding)">
      <Field label={t("label")} help={t("help")}>
        {(c) => <Textarea {...c} readOnly defaultValue={t("value")} />}
      </Field>
      <div className="flex items-center justify-between gap-3">
        <span className={`${doc.note} tabular-nums`}>{t("count")}</span>
        <Button kind="primary">{t("save")}</Button>
      </div>
    </Card>
  );
}
// The Inputs board's Long text card: a read-only textarea, its count and the save button.
