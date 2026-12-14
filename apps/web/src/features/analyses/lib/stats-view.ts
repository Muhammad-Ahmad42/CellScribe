import { fillTemplate, pluralTemplate } from "@/lib/format";

import type {
  FigureCounts,
  NoteCounts,
  RunSummary,
} from "../schemas/run-schema";
import type { AnalysesWords } from "./analyses-words";

type StatsWords = AnalysesWords["stats"];
type LoadWords = AnalysesWords["load"];

export type StatPart = {
  text: string;
  tone: "critical" | "warning" | "muted" | "plain";
};

export function issueParts(
  { issues }: RunSummary,
  words: StatsWords,
  load: LoadWords,
): StatPart[] {
  if (issues.all === 0) return [{ text: words.noIssues, tone: "muted" }];
  const parts: StatPart[] = [
    {
      text: fillTemplate(load.critical, { count: issues.critical }),
      tone: "critical",
    },
    {
      text: fillTemplate(load.major, { count: issues.major }),
      tone: "warning",
    },
    { text: fillTemplate(words.minor, { count: issues.minor }), tone: "muted" },
  ];
  const counts = [issues.critical, issues.major, issues.minor];
  return parts.filter((_, index) => (counts[index] ?? 0) > 0);
}

export function episodeLine({ episodes }: RunSummary, words: StatsWords) {
  if (episodes.count === 0) return words.noEpisodes;
  return pluralTemplate(words.folded, episodes.count, {
    cells: episodes.cells,
  });
}

export function noteParts(notes: NoteCounts, words: StatsWords): string[] {
  if (notes.waiting === 0 && notes.approved === 0) return [words.noNotes];
  const parts = [
    notes.for_you ? fillTemplate(words.forYou, { count: notes.for_you }) : "",
    notes.for_others
      ? fillTemplate(words.forOthers, { count: notes.for_others })
      : "",
    notes.approved
      ? fillTemplate(words.approved, { count: notes.approved })
      : "",
  ];
  return parts.filter(Boolean);
}

export function figureLine(figures: FigureCounts, words: StatsWords) {
  if (figures.total === 0) return { text: words.noFigures, held: false };
  if (figures.held === 0) return { text: words.allMatch, held: false };
  return { text: pluralTemplate(words.held, figures.held), held: true };
}
// The lines of E6's four stat cards (E6 §4.1, §8): issues by severity with zero parts left out, episodes, notes and number checks.
