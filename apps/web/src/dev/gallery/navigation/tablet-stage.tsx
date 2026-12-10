import { getTranslations } from "next-intl/server";

import { NavItem } from "@/components/layout/nav-item";
import { TopBar } from "@/components/layout/top-bar";
import { Scrim } from "@/components/overlays/scrim";
import { IconButton } from "@/components/ui/icon-button";
import { menuGlyph, xGlyph } from "@/components/ui/icons";

import { doc } from "../doc-styles";
import { GalleryLink } from "./gallery-link";
import { MVP_AREAS, SETTINGS, railEntry } from "./rail-areas";
import { SketchBlocks } from "./sketch-blocks";
import { StageCaption } from "./stage-caption";

export async function TabletStage() {
  const t = await getTranslations("gallery.navigation");
  const word = (key: string) => t(`areas.${key}`);
  const entries = [...MVP_AREAS, SETTINGS].map((area) => railEntry(area, word));
  return (
    <div className="flex flex-col gap-(--doc-navigation-stage-gap)">
      <div className={`${doc.stage} h-(--doc-navigation-stage-height)`}>
        <div aria-hidden="true" className="absolute inset-0 flex flex-col">
          <TopBar shell={false} className="h-12 px-2">
            <IconButton
              icon={menuGlyph}
              iconSize="lg"
              label={t("areas.main")}
              tabIndex={-1}
            />
            <span className="font-semibold">{t("areas.approvals")}</span>
          </TopBar>
          <SketchBlocks count={3} />
        </div>
        <Scrim className="absolute" initial={false} />
        <nav
          aria-label={t("areas.main")}
          className="absolute inset-y-0 start-0 flex w-rail flex-col gap-menu-stack rounded-e-lg border-e border-glass-line bg-glass p-3 shadow-(--shadow-glass) [backdrop-filter:var(--glass-backdrop)]"
        >
          <div className="mb-(--doc-navigation-sheet-head-after) flex h-sheet-head items-center justify-between ps-3">
            <span className="text-(length:--text-body-mobile) font-semibold">
              {t("areas.wordmark")}
            </span>
            <IconButton icon={xGlyph} label={t("areas.close")} size="sm" />
          </div>
          {entries.map(({ id, ...entry }) => (
            <NavItem
              key={id}
              size="touch"
              link={GalleryLink}
              {...entry}
              icon={undefined}
            />
          ))}
        </nav>
      </div>
      <StageCaption
        name={t("smaller.tablet.name")}
        note={t("smaller.tablet.note")}
      />
    </div>
  );
}
// The Navigation board's tablet stage: the menu sheet open over the scrim, drawn in place with the Sheet's glass, 44-high rows.
