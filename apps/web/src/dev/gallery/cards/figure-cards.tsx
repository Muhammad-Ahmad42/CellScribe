import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import {
  chevronRightGlyph,
  octagonAlertGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import { doc } from "../doc-styles";

import { CardSpark } from "./card-spark";
import { CARD_SPARK } from "./spark-data";

const FIGURE = "flex h-(--doc-cards-figure-height) flex-col gap-stack-tight";

const LABEL = "text-label tracking-label text-text-muted";
const VALUE = "text-figure-lg tabular-nums";

export async function FigureCards() {
  const t = await getTranslations("gallery.cards.figures");
  return (
    <div className="grid grid-cols-4 gap-6">
      <Card padding="screen" className={FIGURE}>
        <span className={LABEL}>{t("cells.label")}</span>
        <span className={VALUE}>{t("cells.value")}</span>
        <span className={`${doc.note} mt-auto`}>{t("cells.note")}</span>
      </Card>
      <Card padding="screen" className={FIGURE}>
        <span className={LABEL}>{t("issues.label")}</span>
        <span className={VALUE}>{t("issues.value")}</span>
        <span className="mt-auto flex gap-stack-tight">
          <Pill tone="critical" icon={octagonAlertGlyph}>
            {t("issues.critical")}
          </Pill>
          <Pill tone="warning" icon={triangleAlertGlyph}>
            {t("issues.major")}
          </Pill>
        </span>
      </Card>
      <Card padding="screen" className={FIGURE}>
        <span className={LABEL}>{t("pscell.label")}</span>
        <div className="flex items-end justify-between gap-3">
          <span className="flex flex-col">
            <span className={VALUE}>{t("pscell.value")}</span>
            <span className={`${doc.note} tabular-nums`}>
              {t("pscell.versus")}
            </span>
          </span>
          <CardSpark shape={CARD_SPARK} />
        </div>
        <span className={`${doc.note} mt-auto`}>{t("pscell.note")}</span>
      </Card>
      <Card tone="tint" padding="screen" className={FIGURE}>
        <span className={LABEL}>{t("waiting.label")}</span>
        <span className={VALUE}>{t("waiting.value")}</span>
        <div className="mt-auto flex items-center justify-between gap-2">
          <span className={doc.note}>{t("waiting.note")}</span>
          <Button
            asChild
            kind="tertiary"
            size="sm"
            className="-me-(--doc-cards-link-pull-end)"
          >
            <a href="#">
              {t("waiting.action")}
              <Icon glyph={chevronRightGlyph} />
            </a>
          </Button>
        </div>
      </Card>
    </div>
  );
}
// The Cards board's four figure cards: a count, two severities, a figure with its sparkline, and the tinted approvals card.
