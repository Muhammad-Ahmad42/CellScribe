"use client";

import { Card } from "@/components/ui/card";
import { RuleRow } from "@/components/ui/rule-row";
import { fillTemplate, type ZoneClock, zoneOffset } from "@/lib/format";

import { sideRows } from "../lib/progress-view";
import type { ProgressWords } from "../lib/progress-words";
import type { Run } from "../schemas/run-schema";
import { RunFiles } from "./run-files";

type RunSummaryCardProps = {
  workspaceId: string;
  run: Run | null;
  clock: ZoneClock;
  words: ProgressWords;
};

const SIDE = "min-w-0 grow basis-detail-side wide:max-w-detail-side-wide";
const DASH = "—";

function rowsOf(run: Run | null, clock: ZoneClock, words: ProgressWords) {
  if (run) return sideRows(run, clock, words);
  const { side } = words;
  return [side.kind, side.started, side.day, side.cells, side.kpis].map(
    (label) => ({ label, value: DASH }),
  );
}

export function RunSummaryCard(props: RunSummaryCardProps) {
  const { workspaceId, run, clock, words } = props;
  const hint = fillTemplate(words.side.hint, {
    zone: clock.zone,
    offset: zoneOffset(clock.zone, clock.now),
  });
  return (
    <Card
      asChild
      padding="side"
      className={`${SIDE} flex flex-col gap-card-tight`}
    >
      <aside
        aria-labelledby="run-side-title"
        aria-busy={run ? undefined : true}
      >
        <h2 id="run-side-title" className="text-card-heading">
          {words.side.title}
        </h2>
        <dl className="m-0 flex flex-col">
          {rowsOf(run, clock, words).map((row) => (
            <RuleRow
              described
              key={row.label}
              item={row.label}
              approver={row.value}
            />
          ))}
        </dl>
        {run ? (
          <RunFiles workspaceId={workspaceId} files={run.files} words={words} />
        ) : null}
        <p className="text-meta text-text-muted">{hint}</p>
      </aside>
    </Card>
  );
}
// E5's side card (E5 §4): "This run" with its kind, start, day, cells, KPIs and finish, the files as links to E4, and the zone.
