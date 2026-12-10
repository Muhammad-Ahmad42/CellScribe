import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { WorkspaceButton } from "@/components/layout/workspace-button";
import { Icon } from "@/components/ui/icon";
import { checkGlyph } from "@/components/ui/icons";

import { doc } from "../doc-styles";
import { StaticMenu } from "./static-menu";
import { StaticMenuItem } from "./static-menu-item";

const muted = (chunks: ReactNode) => (
  <span className="text-text-muted">{chunks}</span>
);

export async function WorkspaceSwitcher() {
  const t = await getTranslations("gallery.navigation");
  return (
    <div className={`${doc.stage} h-(--doc-navigation-tab-card-height)`}>
      <div className="absolute start-4 top-(--doc-navigation-switcher-top)">
        <WorkspaceButton
          name={t("areas.workspace")}
          label={t("areas.workspaceLabel")}
          mark={t("areas.mark")}
          aria-expanded
        />
      </div>
      <StaticMenu
        label={t("switcher.label")}
        className="absolute inset-x-4 top-(--doc-navigation-switcher-menu-top)"
      >
        <StaticMenuItem
          role="menuitemradio"
          aria-checked
          className="justify-between"
        >
          <span>{t.rich("switcher.north", { muted })}</span>
          <Icon glyph={checkGlyph} className="text-primary-text" />
        </StaticMenuItem>
        <StaticMenuItem role="menuitemradio" aria-checked={false}>
          <span>{t.rich("switcher.south", { muted })}</span>
        </StaticMenuItem>
        <span
          className={`${doc.note} px-(--doc-navigation-switcher-note-inline) pt-1 pb-(--doc-navigation-switcher-note-bottom)`}
        >
          {t("switcher.note")}
        </span>
      </StaticMenu>
    </div>
  );
}
// The Navigation board's workspace switcher: the button with its menu open, the current workspace checked.
