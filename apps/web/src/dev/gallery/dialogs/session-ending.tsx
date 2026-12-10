import { getTranslations } from "next-intl/server";

import { DialogPanel } from "@/components/overlays/dialog-panel";
import { Button } from "@/components/ui/button";

import { doc } from "../doc-styles";

export async function SessionEnding() {
  const t = await getTranslations("gallery.dialogs-and-feedback.session");
  const actions = (
    <>
      <Button kind="tertiary">{t("signOut")}</Button>
      <Button kind="primary">{t("stay")}</Button>
    </>
  );
  return (
    <div
      className={`${doc.stage} grid h-(--doc-dialogs-session-height) place-items-center`}
    >
      <DialogPanel
        detached
        alert
        layout="bar"
        title={t("heading")}
        description={t("line")}
        actions={actions}
        className="w-session-bar px-(--doc-dialogs-session-inline)"
      />
    </div>
  );
}
// The Session ending stage: the glass bar that warns before sign-out, with Sign out and Stay signed in.
