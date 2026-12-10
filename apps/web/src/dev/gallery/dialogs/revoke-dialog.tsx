import { getTranslations } from "next-intl/server";

import { DialogPanel } from "@/components/overlays/dialog-panel";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { DialogStage } from "./dialog-stage";

export async function RevokeDialog() {
  const t = await getTranslations(
    "gallery.dialogs-and-feedback.dialogs.revoke",
  );
  const actions = (
    <>
      <Button kind="secondary">{t("cancel")}</Button>
      <Button kind="danger" disabled>
        {t("confirm")}
      </Button>
    </>
  );
  return (
    <DialogStage caption={t("caption")} note={t("note")}>
      <DialogPanel
        detached
        alert
        title={t("title")}
        description={t("line")}
        actions={actions}
        className="absolute inset-x-4 top-(--doc-dialogs-revoke-top)"
      >
        <Field label={t("label")}>
          {(control) => (
            <Input
              {...control}
              readOnly
              defaultValue={t("typed")}
              data-demo="focus"
            />
          )}
        </Field>
      </DialogPanel>
    </DialogStage>
  );
}
// The Dialogs row's third stage: the long confirmation, its red button asleep until the name is typed.
