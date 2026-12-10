import { getTranslations } from "next-intl/server";

import { DrawerPanel } from "@/components/overlays/drawer-panel";
import { Button } from "@/components/ui/button";

import { doc } from "../doc-styles";
import { DrawerPreview } from "./drawer-preview";

const ROWS = ["first", "second", "third", "fourth", "fifth", "sixth"] as const;

export async function DrawerStage() {
  const t = await getTranslations("gallery.dialogs-and-feedback.drawer");
  const footer = (
    <>
      <Button kind="primary" size="sm">
        {t("panel.open")}
      </Button>
      <Button kind="secondary" size="sm">
        {t("panel.assign")}
      </Button>
    </>
  );
  return (
    <div className={`${doc.stage} h-(--doc-dialogs-drawer-stage-height)`}>
      <div aria-hidden="true" className="absolute inset-0 p-4">
        <div className="overflow-hidden rounded-lg border border-border bg-surface-1">
          <div className="h-(--doc-dialogs-bar-height) border-b border-border bg-surface-2" />
          {ROWS.map((row, index) => (
            <div
              key={row}
              className={`flex h-12 items-center gap-3 border-border px-(--doc-dialogs-row-inline) ${index < ROWS.length - 1 ? "border-b" : ""} ${index === 0 ? "bg-primary-soft" : ""}`}
            >
              <span className="font-medium">{t(`rows.${row}.cell`)}</span>
              <span className="text-text-muted">{t(`rows.${row}.kpi`)}</span>
            </div>
          ))}
        </div>
      </div>
      <DrawerPanel
        detached
        title={t("panel.title")}
        description={t("panel.line")}
        closeLabel={t("panel.close")}
        footer={footer}
        className="absolute inset-y-0 end-0 w-(--doc-dialogs-drawer-width)"
      >
        <DrawerPreview />
      </DrawerPanel>
    </div>
  );
}
// The Drawer stage: a worklist sketch with its first row selected, and the issue preview drawer at the inline end.
