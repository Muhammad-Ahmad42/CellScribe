import { getTranslations } from "next-intl/server";

import { doc } from "../doc-styles";
import { DocFrame } from "../doc-frame";
import { DocSection } from "../doc-section";
import { DesktopFrame } from "../navigation/desktop-frame";
import { SmallerScreens } from "../navigation/smaller-screens";
import { TabCard } from "../navigation/tab-card";
import { WorkspaceSwitcher } from "../navigation/workspace-switcher";

export async function NavigationBoard() {
  const t = await getTranslations("gallery.navigation");
  return (
    <DocFrame board="navigation">
      <DocSection title={t("desktop.title")}>
        <DesktopFrame />
        <p className={doc.note}>{t("desktop.note")}</p>
      </DocSection>
      <DocSection title={t("smaller.title")}>
        <SmallerScreens />
      </DocSection>
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-6">
        <DocSection title={t("tabs.title")}>
          <TabCard />
        </DocSection>
        <DocSection title={t("switcher.title")}>
          <WorkspaceSwitcher />
        </DocSection>
      </div>
    </DocFrame>
  );
}
// The Navigation board of the gallery (05 §14): the desktop frame, the smaller screens, tabs in a page and the workspace switcher.
