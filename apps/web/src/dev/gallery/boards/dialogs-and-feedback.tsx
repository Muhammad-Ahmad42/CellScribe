import { getTranslations } from "next-intl/server";

import { DrawerStage } from "../dialogs/drawer-stage";
import { FeedbackList } from "../dialogs/feedback-list";
import { RejectDialog } from "../dialogs/reject-dialog";
import { RevokeDialog } from "../dialogs/revoke-dialog";
import { SendDialog } from "../dialogs/send-dialog";
import { SessionEnding } from "../dialogs/session-ending";
import { DocFrame } from "../doc-frame";
import { DocSection } from "../doc-section";

export async function DialogsAndFeedbackBoard() {
  const t = await getTranslations("gallery.dialogs-and-feedback");
  return (
    <DocFrame board="dialogs-and-feedback">
      <DocSection title={t("dialogs.title")}>
        <div className="grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,1fr)] gap-6">
          <SendDialog />
          <RejectDialog />
          <RevokeDialog />
        </div>
      </DocSection>
      <div className="grid grid-cols-2 gap-6">
        <DocSection title={t("drawer.title")}>
          <DrawerStage />
        </DocSection>
        <div className="flex min-w-0 flex-col gap-6">
          <DocSection title={t("feedback.title")}>
            <FeedbackList />
          </DocSection>
          <DocSection title={t("session.title")}>
            <SessionEnding />
          </DocSection>
        </div>
      </div>
    </DocFrame>
  );
}
// The Dialogs and feedback board of the gallery (05 §14): three confirmations, the drawer, toasts and banners, and session ending.
