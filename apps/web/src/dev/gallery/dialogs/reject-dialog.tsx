import { getTranslations } from "next-intl/server";

import { DialogPanel } from "@/components/overlays/dialog-panel";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

import { DialogStage } from "./dialog-stage";

const REASONS = ["cause", "figure", "needless", "other"] as const;

export async function RejectDialog() {
  const t = await getTranslations(
    "gallery.dialogs-and-feedback.dialogs.reject",
  );
  const actions = (
    <>
      <Button kind="secondary">{t("cancel")}</Button>
      <Button kind="danger">{t("confirm")}</Button>
    </>
  );
  return (
    <DialogStage caption={t("caption")} note={t("note")}>
      <DialogPanel
        detached
        title={t("title")}
        description={t("line")}
        actions={actions}
        className="absolute inset-x-4 top-(--doc-dialogs-reject-top)"
      >
        <fieldset className="m-0 flex flex-col gap-(--doc-dialogs-choice-gap) border-0 p-0">
          <legend className="mb-(--doc-dialogs-legend-gap) p-0 text-label tracking-label text-text">
            {t("reason")}
          </legend>
          {REASONS.map((reason, index) => (
            <Checkbox
              key={reason}
              type="radio"
              name="dialogs-reason"
              label={t(reason)}
              defaultChecked={index === 0}
              className="min-h-8"
            />
          ))}
        </fieldset>
        <Field label={t("noteLabel")} help={t("noteHelp")}>
          {(control) => (
            <Textarea
              {...control}
              placeholder={t("notePlaceholder")}
              className="min-h-(--doc-dialogs-note-height)"
            />
          )}
        </Field>
      </DialogPanel>
    </DialogStage>
  );
}
// The Dialogs row's second stage: rejecting a note with a short list of reasons and an optional note.
