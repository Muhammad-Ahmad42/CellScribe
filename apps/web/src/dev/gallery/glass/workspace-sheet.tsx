import { getTranslations } from "next-intl/server";

import { MenuItem } from "@/components/overlays/menu-item";
import { Sheet } from "@/components/overlays/sheet";
import { Icon } from "@/components/ui/icon";
import { checkGlyph } from "@/components/ui/icons";

import { doc } from "../doc-styles";

const REGIONS = ["north", "south", "central"] as const;

export async function WorkspaceSheet() {
  const t = await getTranslations("gallery.glass.over.phone");
  const current = (
    <Icon
      glyph={checkGlyph}
      size="lg"
      label={t("current")}
      className="text-primary-text"
    />
  );
  return (
    <Sheet inline title={t("sheet")} heading="label">
      {REGIONS.map((region, index) => (
        <MenuItem
          key={region}
          asChild
          size="sheet"
          trailing={index === 0 ? current : undefined}
        >
          <a href={`#${region}`}>
            <span className="flex flex-col leading-(--doc-glass-sheet-leading)">
              <span className="font-medium">{t(`regions.${region}.name`)}</span>
              <span className={doc.note}>{t(`regions.${region}.role`)}</span>
            </span>
          </a>
        </MenuItem>
      ))}
      <span className={`${doc.note} px-1 pt-(--doc-glass-sheet-note-top)`}>
        {t("reload")}
      </span>
    </Sheet>
  );
}
// The Glass board's phone sheet, open in place: the three workspaces, the current one checked, and the reload note.
