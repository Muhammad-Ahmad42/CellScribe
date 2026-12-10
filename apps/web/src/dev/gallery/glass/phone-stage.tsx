import { getTranslations } from "next-intl/server";

import { WorkspaceButton } from "@/components/layout/workspace-button";
import { Scrim } from "@/components/overlays/scrim";
import { Card } from "@/components/ui/card";

import { doc } from "../doc-styles";

import { GlassStage } from "./glass-stage";
import { WorkspaceSheet } from "./workspace-sheet";

const CARDS = ["note", "reply", "pack"] as const;

export async function PhoneStage() {
  const t = await getTranslations("gallery.glass.over.phone");
  return (
    <GlassStage
      theme="dark"
      name={t("name")}
      note={t("note")}
      className="grid place-items-center"
    >
      <div className="relative h-(--doc-glass-phone-height) w-(--doc-glass-phone-width) overflow-hidden rounded-(--doc-glass-phone-radius) border border-border-strong bg-bg text-text">
        <div className="flex h-(--doc-glass-phone-bar) items-center justify-between border-b border-border px-(--doc-glass-card-pad)">
          <span className="font-semibold">{t("title")}</span>
          <WorkspaceButton
            compact
            name={t("workspace")}
            label={t("workspaceLabel")}
            mark={t("mark")}
          />
        </div>
        <div className="flex flex-col gap-2 p-3">
          {CARDS.map((card) => (
            <Card
              key={card}
              className="flex flex-col gap-(--doc-glass-phone-card-gap) p-3"
            >
              <span className="font-medium">{t(`cards.${card}.title`)}</span>
              <span className={doc.note}>{t(`cards.${card}.state`)}</span>
            </Card>
          ))}
        </div>
        <Scrim className="absolute" initial={false} />
        <WorkspaceSheet />
      </div>
    </GlassStage>
  );
}
// The Glass board's third stage: a dark phone under the scrim, with the workspace sheet risen from its foot.
