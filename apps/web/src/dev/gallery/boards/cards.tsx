import { getTranslations } from "next-intl/server";

import { DocFrame } from "../doc-frame";
import { DocSection } from "../doc-section";
import { FigureCards } from "../cards/figure-cards";
import { HealthCard } from "../cards/health-card";
import { HighlightCard } from "../cards/highlight-card";
import { IssueCard } from "../cards/issue-card";
import { NoteCard } from "../cards/note-card";
import { StateCards } from "../cards/state-cards";

export async function CardsBoard() {
  const t = await getTranslations("gallery.cards");
  return (
    <DocFrame board="cards">
      <DocSection title={t("figures.title")}>
        <FigureCards />
      </DocSection>
      <div className="grid grid-cols-2 gap-6">
        <DocSection title={t("issue.title")}>
          <IssueCard />
        </DocSection>
        <DocSection title={t("note.title")}>
          <NoteCard />
        </DocSection>
      </div>
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-6">
        <DocSection title={t("health.title")}>
          <HealthCard />
        </DocSection>
        <DocSection title={t("highlight.title")}>
          <HighlightCard />
        </DocSection>
      </div>
      <DocSection title={t("states.title")}>
        <StateCards />
      </DocSection>
    </DocFrame>
  );
}
// The Cards board of the gallery (05 §14): figures, an issue, a note, data health, a highlight and the four states.
