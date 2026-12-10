import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { ToastBar } from "@/components/overlays/toast-bar";
import { Banner } from "@/components/ui/banner";
import {
  clockGlyph,
  lockGlyph,
  octagonAlertGlyph,
} from "@/components/ui/icons";

const bold = (chunks: ReactNode) => (
  <span className="font-semibold">{chunks}</span>
);

export async function FeedbackList() {
  const t = await getTranslations("gallery.dialogs-and-feedback.feedback");
  return (
    <div className="flex flex-col gap-(--doc-dialogs-toast-gap)">
      <div className="flex gap-(--doc-dialogs-toast-gap)">
        <ToastBar
          detached
          message={t("sent")}
          action={{ label: t("view"), altText: t("viewAlt") }}
          className="flex-1"
        />
        <ToastBar
          detached
          alert
          message={t("failed")}
          action={{ label: t("retry"), altText: t("retryAlt") }}
          className="flex-1"
        />
      </div>
      <Banner tone="warning" icon={clockGlyph}>
        {t.rich("stale", { b: bold })}
      </Banner>
      <Banner tone="critical" icon={octagonAlertGlyph}>
        {t.rich("mailbox", { b: bold })}
      </Banner>
      <Banner tone="info" icon={lockGlyph}>
        {t.rich("viewOnly", { b: bold })}
      </Banner>
    </div>
  );
}
// The Toasts and banners section: a status and an alert toast side by side, then the stale, critical and view-only banners.
