import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { Pill, type PillLook } from "@/components/ui/pill";
import { Tabs } from "@/components/ui/tabs";

import { doc } from "../doc-styles";

const ROW =
  "grid h-(--doc-navigation-row-height) grid-cols-[var(--doc-navigation-col-kind)_minmax(0,1fr)_var(--doc-navigation-col-who)_var(--doc-navigation-col-wait)_var(--doc-navigation-col-action)] items-center gap-4 px-4";

const ROWS: readonly { key: string; pill: PillLook }[] = [
  { key: "note", pill: { tone: "neutral" } },
  { key: "reply", pill: { tone: "warning", icon: triangleAlertGlyph } },
  { key: "pack", pill: { tone: "neutral" } },
];

const TABS = ["you", "others", "decided"] as const;

export async function ApprovalsPage() {
  const t = await getTranslations("gallery.navigation");
  return (
    <div className="flex flex-1 flex-col gap-4 px-6 py-(--doc-navigation-main-block)">
      <h3 className="text-page-title">{t("areas.approvals")}</h3>
      <Tabs
        label={t("areas.approvals")}
        defaultValue="you"
        items={TABS.map((tab) => ({
          value: tab,
          label: t(`desktop.tabs.${tab}`),
        }))}
      />
      <Card padding="none" className="overflow-hidden">
        {ROWS.map(({ key, pill }, index) => (
          <div
            key={key}
            className={`${ROW} ${index < ROWS.length - 1 ? "border-b border-border" : ""}`}
          >
            <span>
              <Pill {...pill}>{t(`desktop.rows.${key}.kind`)}</Pill>
            </span>
            <span className="flex flex-col">
              <span className="font-medium">
                {t(`desktop.rows.${key}.title`)}
              </span>
              <span className={doc.note}>
                {t(`desktop.rows.${key}.detail`)}
              </span>
            </span>
            <span className="text-(length:--text-secondary) text-text-muted">
              {t(`desktop.rows.${key}.who`)}
            </span>
            <span className="text-(length:--text-secondary) text-text-muted tabular-nums">
              {t(`desktop.rows.${key}.wait`)}
            </span>
            <Button asChild kind="secondary" size="sm">
              <a>{t("desktop.review")}</a>
            </Button>
          </div>
        ))}
      </Card>
    </div>
  );
}
// The Navigation board's desktop page: the Approvals title, its three tabs and the waiting list.
