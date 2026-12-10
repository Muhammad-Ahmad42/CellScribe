import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { FigureLink } from "@/components/ui/figure-link";
import { circleCheckGlyph, clockGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { Tag } from "@/components/ui/tag";

import { FactRow } from "./fact-row";

const FACTS = ["figure", "kpi", "day", "source"] as const;

export async function NoteCard() {
  const t = await getTranslations("gallery.cards.note");
  const muted = (chunks: ReactNode) => (
    <span className="text-text-muted">{chunks}</span>
  );
  return (
    <Card className="flex h-(--doc-cards-issue-height) flex-col gap-3">
      <CardHead
        level={3}
        title={
          <span className="flex items-center gap-2">
            {t("heading")}
            <Tag>{t("tag")}</Tag>
          </span>
        }
      >
        <Pill tone="neutral" icon={clockGlyph}>
          {t("status")}
        </Pill>
      </CardHead>
      <p className="text-prose">
        {t.rich("body", {
          open: (chunks) => <FigureLink open>{chunks}</FigureLink>,
          fig: (chunks) => <FigureLink>{chunks}</FigureLink>,
        })}
      </p>
      <div className="grid grid-cols-[var(--doc-cards-glass-col)_minmax(0,1fr)] gap-x-(--doc-cards-glass-gap-inline) gap-y-(--doc-cards-glass-gap-block) rounded-(--doc-cards-glass-radius) glass px-(--doc-cards-glass-inline) py-(--doc-cards-glass-block) text-meta">
        {FACTS.map((fact) => (
          <FactRow key={fact} fact={fact} />
        ))}
      </div>
      <div className="flex flex-col gap-stack-tight text-secondary">
        <span className="flex items-center gap-2">
          <Pill tone="success" icon={circleCheckGlyph}>
            {t("check")}
          </Pill>
          {t("checkResult")}
        </span>
        <span>{t.rich("used", { muted })}</span>
        <span>{t.rich("missing", { muted })}</span>
      </div>
      <div className="mt-auto flex justify-end gap-2">
        <Button kind="danger-quiet" size="sm">
          {t("reject")}
        </Button>
        <Button size="sm">{t("edit")}</Button>
        <Button kind="primary" size="sm">
          {t("approve")}
        </Button>
      </div>
    </Card>
  );
}
// The Cards board's Note card: the model's text with its checked figures, the facts behind it, the number check and the decision.
