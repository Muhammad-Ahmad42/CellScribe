import { getTranslations } from "next-intl/server";

import { DialogPanel } from "@/components/overlays/dialog-panel";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import {
  circleCheckGlyph,
  sendGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import { DialogStage } from "./dialog-stage";
import { SendMessage } from "./send-message";

export async function SendDialog() {
  const t = await getTranslations("gallery.dialogs-and-feedback.dialogs.send");
  const actions = (
    <>
      <Button kind="secondary">{t("back")}</Button>
      <Button kind="primary" icon={sendGlyph}>
        {t("approve")}
      </Button>
    </>
  );
  return (
    <DialogStage block caption={t("caption")} note={t("note")}>
      <DialogPanel
        detached
        title={t("title")}
        closeLabel={t("close")}
        actions={actions}
        className="absolute inset-x-(--doc-dialogs-send-inline) top-(--doc-dialogs-send-top)"
      >
        <Banner tone="warning" icon={triangleAlertGlyph}>
          {t("warning")}
        </Banner>
        <SendMessage />
        <div className="flex items-center gap-2 text-secondary">
          <Pill tone="success" icon={circleCheckGlyph}>
            {t("check")}
          </Pill>
          <span>{t("checkResult")}</span>
        </div>
      </DialogPanel>
    </DialogStage>
  );
}
// The Dialogs row's first stage: confirming an external send, with the warning, the reply and its number check.
