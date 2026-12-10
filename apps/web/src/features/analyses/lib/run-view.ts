import {
  dayDistance,
  fillTemplate,
  formatClock,
  formatInstantDay,
  formatShortDay,
  pluralTemplate,
  type ZoneClock,
} from "@/lib/format";

import type { Run } from "../schemas/run-schema";
import type { AnalysesWords } from "./analyses-words";

type RunWords = AnalysesWords["run"];

const CRUMBS = {
  daily: "crumb",
  ad_hoc: "crumbAdHoc",
  verification: "crumbVerification",
} as const;

export function crumbOf(run: Run, words: RunWords): string {
  return fillTemplate(words[CRUMBS[run.kind]], {
    day: formatShortDay(run.day),
  });
}

export function titleOf(run: Run, words: RunWords): string {
  return fillTemplate(words.title, { day: formatShortDay(run.day) });
}

function finishedOf(run: Run, clock: ZoneClock, words: RunWords): string {
  if (!run.finished_at) return words.notFinished;
  const time = formatClock(run.finished_at, clock.zone);
  if (dayDistance(run.finished_at, clock.now, clock.zone) === "today") {
    return fillTemplate(words.finished, { time });
  }
  const day = formatInstantDay(run.finished_at, clock.zone);
  return fillTemplate(words.finishedEarlier, { day, time });
}

export function metaOf(
  run: Run,
  clock: ZoneClock,
  words: RunWords,
  load: AnalysesWords["load"],
): string {
  const values = {
    finished: finishedOf(run, clock, words),
    files: pluralTemplate(load.files, run.file_count),
    cells: pluralTemplate(load.cells, run.cell_count),
  };
  if (run.health_score === null)
    return fillTemplate(words.metaNoHealth, values);
  return fillTemplate(words.meta, { ...values, score: run.health_score });
}

export type RunStage = "pending" | "running" | "failed" | "superseded" | "done";

export function stageOf(run: Run | null): RunStage {
  if (!run) return "pending";
  if (["queued", "running", "stopping"].includes(run.state)) return "running";
  if (run.state === "failed" || run.state === "cancelled") return "failed";
  if (run.state === "superseded") return "superseded";
  return "done";
}
// What E6's header shows for a run (E6 §6): the crumb as E1 names runs, the title, the meta line in the zone, and the run's stage.
