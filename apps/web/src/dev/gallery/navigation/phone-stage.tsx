import { getTranslations } from "next-intl/server";

import { BottomBar } from "@/components/layout/bottom-bar";
import { BottomItem } from "@/components/layout/bottom-item";
import { WorkspaceButton } from "@/components/layout/workspace-button";
import { ellipsisGlyph } from "@/components/ui/icons";

import { GalleryLink } from "./gallery-link";
import { PHONE_AREAS, railEntry } from "./rail-areas";
import { SketchBlocks } from "./sketch-blocks";
import { StageCaption } from "./stage-caption";

export const PHONE_FRAME =
  "relative flex h-(--doc-navigation-stage-height) flex-col overflow-hidden rounded-(--doc-navigation-phone-radius) border border-border-strong bg-bg";

export async function PhoneStage() {
  const t = await getTranslations("gallery.navigation");
  const word = (key: string) => t(`areas.${key}`);
  return (
    <div className="flex flex-col gap-(--doc-navigation-stage-gap)">
      <div className={PHONE_FRAME}>
        <div className="flex h-12 items-center gap-2 border-b border-border px-3">
          <WorkspaceButton
            compact
            size="sm"
            name={t("areas.workspace")}
            label={t("areas.workspaceLabel")}
            mark={t("areas.mark")}
          />
          <span className="font-semibold">{t("areas.approvals")}</span>
        </div>
        <SketchBlocks count={3} phone />
        <BottomBar
          label={t("areas.main")}
          className="px-(--doc-navigation-bottom-inline)"
        >
          {PHONE_AREAS.map((area) => {
            const { id, label, href, icon, current } = railEntry(area, word);
            return (
              <BottomItem
                key={id}
                label={label}
                href={href}
                icon={icon}
                current={current}
                link={GalleryLink}
                narrow
              />
            );
          })}
          <BottomItem label={t("areas.more")} icon={ellipsisGlyph} narrow />
        </BottomBar>
      </div>
      <StageCaption
        name={t("smaller.phone.name")}
        note={t("smaller.phone.note")}
      />
    </div>
  );
}
// The Navigation board's phone stage: the 48-high head with the workspace mark, and the bottom bar with Approvals current and More.
