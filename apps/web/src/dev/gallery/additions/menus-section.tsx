import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";

import { MenusDemo } from "./menus-demo";

const KEYS = ["nr", "lte", "wcdma"] as const;

export async function MenusSection() {
  const t = await getTranslations("gallery.additions.menus");
  const options = KEYS.map((key, index) => ({
    value: key,
    label: t(`options.${key}.label`),
    detail: t(`options.${key}.detail`),
    current: index === 0,
  }));
  const words = {
    search: t("search"),
    list: t("list"),
    box: t("box"),
    placeholder: t("placeholder"),
    shown: t("shown"),
    none: t("none"),
    switchTrigger: t("switchTrigger"),
    switchMenu: t("switchMenu"),
    group: t("group"),
    alerts: t("alerts"),
    digest: t("digest"),
    chosen: t("chosen"),
  };
  return (
    <Card className="flex h-(--doc-additions-menu-height) flex-col gap-3">
      <p className="text-meta text-text-muted">{t("note")}</p>
      <MenusDemo words={words} options={options} />
    </Card>
  );
}
// The additions page's menus group: the SearchMenu popover and the Menu switch item, opened by Buttons.
