import {
  fillTemplate,
  formatClock,
  formatDayWithYear,
  formatInstantDayWithYear,
  formatShortDay,
  pluralTemplate,
  type ZoneClock,
} from "@/lib/format";

import type { Run } from "../schemas/run-schema";
import type { ProgressWords } from "./progress-words";
import { runLabel } from "./run-label";

export const crumbOfRun = (run: Run, words: ProgressWords) =>
  runLabel(run, words.labels);

export const titleOfRun = (run: Run, words: ProgressWords) =>
  fillTemplate(words.title, { day: formatShortDay(run.day) });

export function metaOfRun(run: Run, clock: ZoneClock, words: ProgressWords) {
  return fillTemplate(words.meta, {
    trigger: words.triggers[run.trigger],
    time: formatClock(run.started_at, clock.zone),
    files: pluralTemplate(words.files, run.file_count),
    cells: pluralTemplate(words.side.cellsCount, run.cell_count),
  });
}

function cellsOf(run: Run, words: ProgressWords["side"]) {
  const { scope } = run;
  const count = pluralTemplate(words.cellsCount, scope.cell_count);
  if (scope.cells.kind === "list") return count;
  if (scope.cells.kind === "group") {
    return [scope.group_name, count].filter(Boolean).join(" · ");
  }
  const left = scope.excluded_cell_ids.length;
  if (left === 0) return words.cellsAll;
  return fillTemplate(words.cellsAllLeft, { count: left });
}

export type SideRow = { label: string; value: string };

export function sideRows(
  run: Run,
  clock: ZoneClock,
  words: ProgressWords,
): SideRow[] {
  const { side } = words;
  const { zone } = clock;
  const kpis = run.scope.kpi_count;
  const rows: SideRow[] = [
    { label: side.kind, value: side.kinds[run.kind] },
    {
      label: side.started,
      value: fillTemplate(side.startedValue, {
        trigger: words.triggers[run.trigger],
        day: formatInstantDayWithYear(run.started_at, zone),
        time: formatClock(run.started_at, zone),
      }),
    },
    { label: side.day, value: formatDayWithYear(run.day) },
    { label: side.cells, value: cellsOf(run, side) },
    {
      label: side.kpis,
      value: kpis === null ? side.kpisAll : pluralTemplate(side.kpisSome, kpis),
    },
  ];
  if (run.state === "done" && run.finished_at) {
    rows.push({
      label: side.finished,
      value: formatClock(run.finished_at, zone),
    });
  }
  return rows;
}
// What E5's header and side card say of a run (E5 §4): the crumb, title and meta line, and the side card's rows in the zone.
