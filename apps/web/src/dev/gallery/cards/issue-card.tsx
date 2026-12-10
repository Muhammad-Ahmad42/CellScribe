import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { Confidence } from "@/components/ui/confidence";
import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph, octagonAlertGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import { doc } from "../doc-styles";

import { CardSpark } from "./card-spark";
import { CAUSES, HERO_SPARK } from "./spark-data";

const ROW =
  "grid h-(--doc-cards-cause-row) grid-cols-[minmax(0,1fr)_var(--doc-cards-cause-col)] items-center border-t border-border";

export async function IssueCard() {
  const t = await getTranslations("gallery.cards.issue");
  return (
    <Card className="flex h-(--doc-cards-issue-height) flex-col gap-(--doc-cards-issue-gap)">
      <CardHead
        level={3}
        title={
          <span className="flex flex-col gap-stack-text">
            <span>{t("heading")}</span>
            <span className={`${doc.note} font-normal tabular-nums`}>
              {t("meta")}
            </span>
          </span>
        }
      >
        <Pill tone="critical" icon={octagonAlertGlyph}>
          {t("severity")}
        </Pill>
      </CardHead>
      <CardSpark shape={HERO_SPARK} fluid label={t("chartLabel")}>
        <text
          className="fill-text text-axis font-medium"
          x={606}
          y={98}
          textAnchor="end"
        >
          {t("chartValue")}
        </text>
        <text className="fill-text-muted text-axis" x={0} y={118}>
          {t("chartStart")}
        </text>
        <text
          className="fill-text-muted text-axis"
          x={620}
          y={118}
          textAnchor="end"
        >
          {t("chartEnd")}
        </text>
      </CardSpark>
      <div className="flex flex-col">
        <span className="pb-cause-list-head text-label tracking-label text-text-muted">
          {t("causes")}
        </span>
        {CAUSES.map(({ key, value, strong }) => (
          <div key={key} className={ROW}>
            <span className={strong ? "font-medium" : ""}>
              {t(`causeItems.${key}.name`)}
            </span>
            <Confidence value={value}>
              <span className="tabular-nums">
                {t(`causeItems.${key}.level`)}
              </span>
            </Confidence>
          </div>
        ))}
      </div>
      <div className="mt-auto flex items-center gap-2">
        <Button size="sm">{t("accept")}</Button>
        <Button kind="tertiary" size="sm">
          {t("other")}
        </Button>
        <Button asChild kind="tertiary" size="sm" className="ms-auto">
          <a href="#">
            {t("open")}
            <Icon glyph={chevronRightGlyph} />
          </a>
        </Button>
      </div>
    </Card>
  );
}
// The Cards board's Issue card: its head with severity, the chart, the likely causes with their confidence, and three actions.
