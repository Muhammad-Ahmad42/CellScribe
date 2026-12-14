import { formatDayWithYear } from "@/lib/format";

import type { RunRequest, RunsStarted } from "../schemas/run-command-schema";
import type { Run } from "../schemas/run-schema";
import { LOAD_ID } from "./loads.fixtures";
import { NORTH_CLUSTER_ID, runRefusals } from "./run-commands.fixtures";
import { doneStep, pendingStep } from "./run-steps.fixtures";
import { runsFixtures } from "./runs.fixtures";

const MAX_DAYS = 31;
const FIRST_LOADED = "2026-10-19";
const LAST_LOADED = "2026-11-18";
const KNOWN_CELL = /^NR_(?!0000|[5-9]\d{3})\d{4}_[1-3]$/;
const ALL_CELLS = 956;
const CLUSTER_CELLS = 214;

export const isLoadedDay = (day: string) =>
  day >= FIRST_LOADED && day <= LAST_LOADED;

function daysOf({ first_day, last_day }: RunRequest): string[] {
  const days: string[] = [];
  const end = Date.parse(`${last_day}T00:00:00Z`);
  for (
    let at = Date.parse(`${first_day}T00:00:00Z`);
    at <= end;
    at += 86_400_000
  ) {
    days.push(new Date(at).toISOString().slice(0, 10));
  }
  return days;
}

function cellCount(request: RunRequest): number {
  const { cells, excluded_cell_ids } = request;
  const total =
    cells.kind === "all"
      ? ALL_CELLS
      : cells.kind === "group"
        ? CLUSTER_CELLS
        : cells.names.length;
  return Math.max(total - excluded_cell_ids.length, 0);
}

export function checkRequest(request: RunRequest): string[] {
  const days = daysOf(request);
  if (days.length === 0 || days.length > MAX_DAYS)
    throw runRefusals.rangeTooLong();
  const missing = days.find((day) => !isLoadedDay(day));
  if (missing) throw runRefusals.noDataForDay(formatDayWithYear(missing));
  const { cells } = request;
  const unknown =
    cells.kind === "list"
      ? cells.names.filter((name) => !KNOWN_CELL.test(name))
      : [];
  if (unknown.length > 0) throw runRefusals.unknownCells(unknown);
  return days;
}

function scopeOf(request: RunRequest): Run["scope"] {
  const { cells, excluded_cell_ids, kpi_slots } = request;
  const group_name =
    cells.kind === "group" && cells.group_id === NORTH_CLUSTER_ID
      ? "North cluster"
      : null;
  const cell_count = cellCount(request);
  const kpi_count = kpi_slots?.length ?? null;
  return {
    cells,
    group_name,
    excluded_cell_ids,
    cell_count,
    kpi_slots,
    kpi_count,
  };
}

function firstSteps(at: string): Run["steps"] {
  return runsFixtures.day17Nov.steps.map(({ key }, index) => {
    if (index < 2) return doneStep(key);
    const waiting = pendingStep(key, "waiting");
    return index === 2
      ? { ...waiting, state: "running", started_at: at }
      : waiting;
  });
}

export function newRun(request: RunRequest, day: string, now: number): Run {
  const at = new Date(now).toISOString();
  const scope = scopeOf(request);
  return {
    ...runsFixtures.day17Nov,
    id: crypto.randomUUID(),
    kind: "ad_hoc",
    trigger: "manual",
    day,
    state: "running",
    scope,
    started_at: at,
    finished_at: null,
    cell_count: scope.cell_count,
    load_id: LOAD_ID,
    report_id: null,
    summary: null,
    steps: firstSteps(at),
    allowed_actions: ["cancel"],
    checked_at: at,
  };
}

export function startedAnswer(runs: readonly Run[]): RunsStarted {
  const runsMade = runs.map(({ id, day }, index) => ({
    id,
    day,
    job: { id: String(1843 + index) },
  }));
  return { runs: runsMade, job: runsMade[0]!.job };
}
// Mock only: E2's and E4's start, checked as the API checks it (31 days, a load for every day, known cells), one ad hoc run per day.
