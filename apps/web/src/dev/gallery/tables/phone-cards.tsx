import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { Confidence } from "@/components/ui/confidence";
import { Pill } from "@/components/ui/pill";

import { marks } from "./marks";
import { SEVERITY } from "./worklist-data";

const CARDS = [
  { key: "nr0412", severity: "critical", confidence: 82 },
  { key: "nr0388", severity: "major", confidence: 58 },
] as const;

export async function PhoneCards() {
  const t = await getTranslations("gallery.tables.phone.cards");
  return (
    <Card className="flex h-(--doc-tables-panel-height) justify-center bg-surface-2">
      <div className="flex w-(--doc-tables-phone-width) flex-col gap-2">
        {CARDS.map(({ key, severity, confidence }) => (
          <Card
            key={key}
            className="flex flex-col gap-(--doc-tables-phone-gap) px-(--doc-tables-phone-inline) py-3"
          >
            <span className="flex items-center justify-between">
              <span className="font-semibold">{t(`${key}.cell`)}</span>
              <Pill
                tone={SEVERITY[severity].tone}
                icon={SEVERITY[severity].icon}
              >
                {t(`${key}.severity`)}
              </Pill>
            </span>
            <span className="flex justify-between text-(length:--text-secondary)">
              <span>{t(`${key}.kpi`)}</span>
              <span className="font-medium tabular-nums">
                {t.rich(`${key}.now`, marks)}
              </span>
            </span>
            <span className="inline-flex items-center gap-2 text-secondary whitespace-nowrap">
              <span>{t(`${key}.cause`)}</span>
              <Confidence value={confidence}>
                <span className="text-text-muted tabular-nums">
                  {t(`${key}.level`)}
                </span>
              </Confidence>
            </span>
          </Card>
        ))}
      </div>
    </Card>
  );
}
// The Tables board's phone view: each worklist row becomes a card with its cell, severity, KPI against normal and likely cause.
