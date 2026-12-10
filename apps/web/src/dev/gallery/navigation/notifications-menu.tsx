import { getTranslations } from "next-intl/server";

import { MenuSeparator } from "@/components/overlays/menu-separator";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { slidersHorizontalGlyph } from "@/components/ui/icons";

import { doc } from "../doc-styles";
import { StaticMenu } from "./static-menu";
import { StaticMenuItem } from "./static-menu-item";

const ITEMS = [
  { key: "note", unread: true },
  { key: "email", unread: true },
  { key: "report", unread: false },
  { key: "analysis", unread: false },
] as const;

export async function NotificationsMenu() {
  const t = await getTranslations("gallery.navigation.desktop.notifications");
  return (
    <StaticMenu
      label={t("title")}
      className="absolute end-(--doc-navigation-menu-end) top-(--doc-navigation-menu-top) w-menu-wide p-2"
      head={
        <div className="flex items-center justify-between ps-(--doc-navigation-menu-head-start) pe-1 pt-1 pb-2">
          <span className="font-semibold">{t("title")}</span>
          <Button kind="tertiary" size="sm">
            {t("markRead")}
          </Button>
        </div>
      }
    >
      {ITEMS.map(({ key, unread }, index) => (
        <StaticMenuItem
          key={key}
          data-demo={index === 0 ? "hover" : undefined}
          className="h-auto items-start p-menu-item-pad"
        >
          <span
            className={`mt-(--doc-navigation-unread-top) size-dot shrink-0 rounded-full ${unread ? "bg-forest" : ""}`}
          />
          <span className="flex flex-col">
            <span className={unread ? "font-medium" : undefined}>
              {t(`items.${key}.title`)}
            </span>
            <span className={doc.note}>{t(`items.${key}.detail`)}</span>
          </span>
        </StaticMenuItem>
      ))}
      <MenuSeparator />
      <StaticMenuItem>
        <Icon glyph={slidersHorizontalGlyph} className="text-text-muted" />
        {t("preferences")}
      </StaticMenuItem>
    </StaticMenu>
  );
}
// The Navigation board's notifications menu, open under the bell: two unread, two read, and the link to preferences.
