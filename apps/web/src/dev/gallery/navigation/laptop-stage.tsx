import { getTranslations } from "next-intl/server";

import { Rail } from "@/components/layout/rail";
import { TopBar } from "@/components/layout/top-bar";
import { WorkspaceButton } from "@/components/layout/workspace-button";

import { doc } from "../doc-styles";
import { GalleryLink } from "./gallery-link";
import { MVP_AREAS, SETTINGS, railEntry } from "./rail-areas";
import { SketchBlocks } from "./sketch-blocks";
import { StageCaption } from "./stage-caption";

export async function LaptopStage() {
  const t = await getTranslations("gallery.navigation");
  const word = (key: string) => t(`areas.${key}`);
  return (
    <div className="flex flex-col gap-(--doc-navigation-stage-gap)">
      <div className={`${doc.stage} flex h-(--doc-navigation-stage-height)`}>
        <Rail
          compact
          label={t("smaller.laptop.label")}
          head={
            <span className="mb-2 grid size-8 place-items-center rounded-(--doc-navigation-tile-radius) bg-deep-moss font-semibold text-pearl">
              {t("smaller.laptop.tile")}
            </span>
          }
          groups={[MVP_AREAS.map((area) => railEntry(area, word))]}
          foot={[railEntry(SETTINGS, word)]}
          link={GalleryLink}
        />
        <div className="relative flex min-w-0 flex-1 flex-col">
          <TopBar shell={false} className="h-12 px-3">
            <WorkspaceButton
              size="sm"
              chevron={false}
              name={t("areas.workspace")}
              label={t("areas.workspaceLabel")}
              mark={t("areas.mark")}
            />
          </TopBar>
          <SketchBlocks count={3} bar />
          <span
            role="tooltip"
            className="absolute start-(--doc-navigation-tooltip-start) top-(--doc-navigation-tooltip-top) rounded-tooltip bg-inverse px-tooltip-inline py-tooltip-block text-label text-on-inverse shadow-(--shadow-raised)"
          >
            {t("smaller.laptop.tooltip")}
          </span>
        </div>
      </div>
      <StageCaption
        name={t("smaller.laptop.name")}
        note={t("smaller.laptop.note")}
      />
    </div>
  );
}
// The Navigation board's laptop stage: the icon rail with Approvals current, its tooltip shown in place, and the top bar.
