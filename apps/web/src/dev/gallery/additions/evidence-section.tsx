import { getTranslations } from "next-intl/server";

import { Card } from "@/components/ui/card";
import { EvidenceRow } from "@/components/ui/evidence-row";
import { FigureLink } from "@/components/ui/figure-link";
import { FigureSourceRow } from "@/components/ui/figure-source-row";
import { SourceLink } from "@/components/ui/source-link";

import { doc } from "../doc-styles";

const STATES = ["hover", "focus", "pressed"] as const;

export async function EvidenceSection() {
  const t = await getTranslations("gallery.additions.evidence");
  return (
    <div className="grid grid-cols-2 gap-6">
      <Card className="flex flex-col gap-3">
        <h3 className={doc.h3}>{t("figure.title")}</h3>
        <p className="text-secondary">
          {t("figure.before")}
          <FigureLink>{t("figure.default")}</FigureLink>
          {t("figure.middle")}
          <FigureLink open>{t("figure.open")}</FigureLink>
        </p>
        <p className="text-secondary">
          <FigureLink variant="note">{t("figure.note")}</FigureLink>
          {t("figure.noteAfter")}
        </p>
        <p className="text-secondary">
          {t("figure.replyBefore")}
          <FigureLink variant="reply">{t("figure.reply")}</FigureLink>
          {t("figure.replyAfter")}
          <FigureLink variant="reply" open>
            {t("figure.replyOpen")}
          </FigureLink>
        </p>
        <p className="text-secondary">
          {STATES.map((state) => (
            <FigureLink key={state} data-demo={state}>
              {t(`states.${state}`)}
            </FigureLink>
          ))}
        </p>
      </Card>
      <Card className="flex flex-col gap-3">
        <h3 className={doc.h3}>{t("source.title")}</h3>
        <div className="flex flex-wrap items-center gap-2">
          <SourceLink>{t("source.md")}</SourceLink>
          <SourceLink size="sm">{t("source.sm")}</SourceLink>
          {STATES.map((state) => (
            <SourceLink key={state} data-demo={state}>
              {t(`states.${state}`)}
            </SourceLink>
          ))}
        </div>
        <h3 className={doc.h3}>{t("rows.title")}</h3>
        <div>
          <EvidenceRow
            stance="for"
            stanceLabel={t("rows.for")}
            text={t("rows.forText")}
            sources={<SourceLink size="sm">{t("source.sm")}</SourceLink>}
          />
          <EvidenceRow
            stance="against"
            stanceLabel={t("rows.against")}
            text={t("rows.againstText")}
            sources={<SourceLink size="sm">{t("source.md")}</SourceLink>}
          />
        </div>
        <FigureSourceRow
          label={t("rows.figureLabel")}
          figure={t("rows.figure")}
          sources={<SourceLink size="sm">{t("source.sm")}</SourceLink>}
        />
        <FigureSourceRow
          label={t("rows.figureLabelTwo")}
          figure={t("rows.figureTwo")}
          sources={<SourceLink size="sm">{t("source.md")}</SourceLink>}
        />
      </Card>
    </div>
  );
}
// The additions page's evidence group: FigureLink in its variants, SourceLink in two sizes and states, EvidenceRow and FigureSourceRow.
