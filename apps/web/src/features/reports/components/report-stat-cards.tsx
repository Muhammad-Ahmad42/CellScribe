import { fillTemplate, formatCount } from "@/lib/format";

import type { PreviewWords } from "../lib/report-preview-words";
import type { ReportRead } from "../schemas/report-schema";
import { ReportStatLine, type StatPart } from "./report-stat-line";
import { StatCard } from "@/components/ui/stat-card";

type ReportStatCardsProps = {
  report: ReportRead;
  words: PreviewWords["cards"];
};

const LINE = "text-secondary text-text-muted tabular-nums";

const shown = (
  template: string,
  count: number,
  tone: StatPart["tone"],
): StatPart[] =>
  count > 0 ? [{ text: fillTemplate(template, { count }), tone }] : [];

export function ReportStatCards({ report, words }: ReportStatCardsProps) {
  const { counts, cells, health_score: score } = report;
  const issues = [
    ...shown(words.critical, counts.critical, "critical"),
    ...shown(words.major, counts.major, "warning"),
    ...shown(words.minor, counts.minor, "muted"),
  ];
  const notes = [
    ...shown(words.approved, counts.approved_notes, "plain"),
    ...shown(words.pending, counts.pending_notes, "plain"),
  ];
  const folded = fillTemplate(words.folded, {
    cells: counts.episode_cells,
    episodes: counts.episodes,
  });
  return (
    <ul aria-label={words.label} className="grid grid-fit-kpi-grid gap-4">
      <StatCard
        label={words.health}
        figure={
          score === null ? (
            words.noScore
          ) : (
            <>
              {score}{" "}
              <span className="text-figure-unit text-text-muted">
                {words.ofHundred}
              </span>
            </>
          )
        }
      >
        <span className={LINE}>
          {cells ? fillTemplate(words.cellsReported, cells) : words.noScore}
        </span>
      </StatCard>
      <StatCard label={words.issues} figure={formatCount(counts.issues)}>
        <ReportStatLine parts={issues} none={words.noneFound} />
      </StatCard>
      <StatCard
        tint
        label={words.notes}
        figure={formatCount(counts.approved_notes + counts.pending_notes)}
      >
        <ReportStatLine parts={notes} none={words.noneWritten} />
      </StatCard>
      <StatCard label={words.episodes} figure={formatCount(counts.episodes)}>
        <ReportStatLine
          parts={counts.episodes > 0 ? [{ text: folded, tone: "muted" }] : []}
          none={words.noneFound}
        />
      </StatCard>
    </ul>
  );
}
// G2's four stat cards (G2 §4.1, §8): data health, issues, notes (tinted) and episodes, a list named "Summary".
