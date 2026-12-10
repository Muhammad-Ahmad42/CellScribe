import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { searchGlyph } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";

export async function InputsTextFields() {
  const t = await getTranslations("gallery.inputs.text");
  return (
    <Card className="p-6">
      <div className="grid grid-cols-3 gap-x-8 gap-y-6">
        <Field label={t("workspace.label")} help={t("workspace.help")}>
          {(c) => (
            <Input
              {...c}
              type="text"
              placeholder={t("workspace.placeholder")}
            />
          )}
        </Field>
        <Field label={t("search.label")} help={t("search.help")}>
          {(c) => (
            <Input
              {...c}
              type="search"
              icon={searchGlyph}
              data-demo="focus"
              readOnly
              value={t("search.value")}
            />
          )}
        </Field>
        <Field label={t("mail.label")} help={t("mail.help")}>
          {(c) => (
            <Input {...c} type="email" readOnly value={t("mail.value")} />
          )}
        </Field>
        <Field label={t("invite.label")} error={t("invite.error")}>
          {(c) => (
            <Input {...c} type="email" readOnly value={t("invite.value")} />
          )}
        </Field>
        <Field label={t("zone.label")} help={t("zone.help")}>
          {(c) => <Input {...c} type="text" disabled value={t("zone.value")} />}
        </Field>
        <Field label={t("id.label")} help={t("id.help")}>
          {(c) => (
            <Input
              {...c}
              type="text"
              readOnly
              value={t("id.value")}
              className="font-mono text-(length:--doc-inputs-id-size)"
            />
          )}
        </Field>
      </div>
    </Card>
  );
}
// The Inputs board's Text fields card: default, focus, read-only, error, disabled and a monospaced value.
