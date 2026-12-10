import { getTranslations } from "next-intl/server";

import { HealthRing } from "@/components/data-viz/health-ring";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { triangleAlertGlyph } from "@/components/ui/icons";

import { doc } from "../doc-styles";

const ITEMS = ["zero", "missing", "outages", "late", "duplicates"] as const;

export async function HealthCard() {
  const t = await getTranslations("gallery.cards.health");
  return (
    <Card
      padding="side"
      className="flex h-(--doc-cards-health-height) items-center gap-6"
    >
      <HealthRing score={92} label={t("ring")} />
      <div className="grid flex-1 grid-cols-3 gap-x-6 gap-y-3">
        {ITEMS.map((item) => (
          <div key={item} className="flex flex-col">
            <span className={doc.note}>{t(`items.${item}.label`)}</span>
            <span className="font-medium tabular-nums">
              {t(`items.${item}.value`)}
            </span>
          </div>
        ))}
        <div className="flex flex-col">
          <span className={doc.note}>{t("alarm.label")}</span>
          <span className="flex items-center gap-stack-tight font-medium text-warning">
            <Icon glyph={triangleAlertGlyph} size="sm" />
            {t("alarm.value")}
          </span>
        </div>
      </div>
    </Card>
  );
}
// The Cards board's Data health card: the score ring and six counts, the alarm data flagged as missing.
