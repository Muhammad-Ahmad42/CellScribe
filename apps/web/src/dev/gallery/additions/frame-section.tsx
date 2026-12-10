import { getTranslations } from "next-intl/server";

import { SettingsMenu } from "@/components/layout/settings-menu";
import { TopBar } from "@/components/layout/top-bar";
import { WorkspaceButton } from "@/components/layout/workspace-button";
import { Card } from "@/components/ui/card";
import { Divider } from "@/components/ui/divider";
import { IconButton } from "@/components/ui/icon-button";
import {
  bellGlyph,
  chevronLeftGlyph,
  chevronRightGlyph,
  houseGlyph,
  squareCheckGlyph,
} from "@/components/ui/icons";

import { doc } from "../doc-styles";

export async function FrameSection() {
  const t = await getTranslations("gallery.additions.frame");
  const groups = [
    {
      id: "workspace",
      title: t("workspaceGroup"),
      entries: [
        { id: "general", label: t("general"), href: "#general", current: true },
        { id: "sources", label: t("sources"), href: "#sources" },
      ],
    },
    {
      id: "account",
      title: t("accountGroup"),
      entries: [{ id: "profile", label: t("profile"), href: "#profile" }],
    },
  ];
  return (
    <div className="grid grid-cols-2 gap-6">
      <Card className="flex flex-col gap-3">
        <h3 className={doc.h3}>{t("buttonsTitle")}</h3>
        <div className="flex items-center gap-3 rounded-md bg-rail-panel p-3">
          <IconButton icon={houseGlyph} label={t("home")} tone="rail" />
          <IconButton
            icon={squareCheckGlyph}
            label={t("approvals")}
            tone="rail"
            current
          />
          <IconButton avatar={t("initials")} label={t("account")} />
          <IconButton icon={chevronRightGlyph} label={t("show")} size="xs" />
          <IconButton
            icon={chevronLeftGlyph}
            label={t("previous")}
            size="sm"
            disabled
          />
        </div>
      </Card>
      <Card className="flex flex-col gap-3">
        <h3 className={doc.h3}>{t("barTitle")}</h3>
        <div className={doc.stage}>
          <TopBar
            scrolled
            actions={
              <IconButton
                icon={bellGlyph}
                iconSize="lg"
                label={t("bell")}
                dot
              />
            }
          >
            <WorkspaceButton name={t("workspace")} label={t("workspace")} />
          </TopBar>
        </div>
        <h3 className={doc.h3}>{t("dividerTitle")}</h3>
        <div className="rounded-md glass p-3">
          <Divider tone="glass" />
        </div>
      </Card>
      <div className="flex flex-col gap-3">
        <h3 className={doc.h3}>{t("menuTitle")}</h3>
        <SettingsMenu label={t("settings")} groups={groups} form="column" />
      </div>
    </div>
  );
}
// The additions page's frame parts (B43): the IconButton's rail, current, account and 24 forms, the glass top bar and divider, the menu.
