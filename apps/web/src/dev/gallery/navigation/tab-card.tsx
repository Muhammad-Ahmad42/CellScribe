import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { octagonAlertGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { Tabs } from "@/components/ui/tabs";

import { doc } from "../doc-styles";

const TABS = [
  "overview",
  "kpis",
  "issues",
  "neighbours",
  "changed",
  "capacity",
] as const;

export async function TabCard() {
  const t = await getTranslations("gallery.navigation.tabs");
  return (
    <Card
      padding="none"
      className="flex h-(--doc-navigation-tab-card-height) flex-col gap-3 px-(--doc-navigation-tab-card-inline) pt-(--doc-navigation-tab-card-top)"
    >
      <div className="flex items-center justify-between">
        <span className="flex flex-col">
          <span className="text-head-count">{t("cell")}</span>
          <span className={doc.note}>{t("detail")}</span>
        </span>
        <Pill tone="critical" icon={octagonAlertGlyph}>
          {t("critical")}
        </Pill>
      </div>
      <Tabs
        label={t("label")}
        defaultValue="kpis"
        className="mt-auto"
        items={TABS.map((tab) => ({ value: tab, label: t(`items.${tab}`) }))}
      />
    </Card>
  );
}
// The Navigation board's tabs inside a page: a cell's head, then six tabs with KPIs and baseline selected.
