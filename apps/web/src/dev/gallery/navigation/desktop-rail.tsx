import { getTranslations } from "next-intl/server";

import { Rail } from "@/components/layout/rail";
import { IconButton } from "@/components/ui/icon-button";
import { panelLeftGlyph } from "@/components/ui/icons";

import { GalleryLink } from "./gallery-link";
import { DESKTOP_GROUPS, SETTINGS, railEntry } from "./rail-areas";

export async function DesktopRail() {
  const t = await getTranslations("gallery.navigation.areas");
  const word = (key: string) => t(key);
  return (
    <Rail
      label={t("main")}
      className="p-3"
      head={
        <div className="mb-2 flex h-rail-logo items-center justify-between ps-3 pe-1">
          <span className="text-wordmark">{t("wordmark")}</span>
          <IconButton icon={panelLeftGlyph} label={t("collapse")} size="sm" />
        </div>
      }
      groups={DESKTOP_GROUPS.map((group) =>
        group.map((area) => railEntry(area, word)),
      )}
      foot={[railEntry(SETTINGS, word)]}
      link={GalleryLink}
    />
  );
}
// The Navigation board's desktop rail: the text-only logo row with its collapse button, four groups and Settings at the foot.
