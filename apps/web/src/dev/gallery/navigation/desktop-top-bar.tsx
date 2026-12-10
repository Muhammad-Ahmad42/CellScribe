import { getTranslations } from "next-intl/server";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { TopBar } from "@/components/layout/top-bar";
import { WorkspaceButton } from "@/components/layout/workspace-button";
import { Avatar } from "@/components/ui/avatar";
import { IconButton } from "@/components/ui/icon-button";
import { bellGlyph, circleHelpGlyph } from "@/components/ui/icons";

export async function DesktopTopBar() {
  const t = await getTranslations("gallery.navigation");
  return (
    <TopBar
      shell={false}
      className="pe-4"
      actions={
        <>
          <IconButton
            icon={circleHelpGlyph}
            iconSize="lg"
            label={t("desktop.help")}
          />
          <IconButton
            icon={bellGlyph}
            iconSize="lg"
            label={t("desktop.bell")}
            dot
            aria-expanded
            data-demo="hover"
          />
          <button
            type="button"
            className="inline-grid h-control w-account-button place-items-center rounded-md border border-transparent px-(--doc-navigation-account-pad-inline) py-(--doc-navigation-account-pad-block) focus-visible:focus-ring"
          >
            <Avatar
              initials={t("desktop.initials")}
              label={t("desktop.account")}
            />
          </button>
        </>
      }
    >
      <WorkspaceButton
        name={t("areas.workspace")}
        label={t("areas.workspaceLabel")}
        mark={t("areas.mark")}
      />
      <Breadcrumbs
        label={t("desktop.crumbs")}
        items={[{ label: t("areas.approvals") }]}
        leading
      />
    </TopBar>
  );
}
// The Navigation board's desktop top bar: the workspace button and "/ Approvals", then help, the bell with its menu open, and the account.
