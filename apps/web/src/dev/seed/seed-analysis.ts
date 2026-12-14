import {
  JOB_RUN_ID,
  jobsFixtures,
} from "@/features/email-agent/mocks/jobs.fixtures";
import {
  runListFixtures,
  runListItems,
} from "@/features/analyses/mocks/run-list.fixtures";
import { seededRuns } from "@/features/analyses/mocks/run-list-seed";
import { NEWER_RUN_ID } from "@/features/analyses/mocks/runs.fixtures";
import type { RunListItem } from "@/features/analyses/schemas/run-list-schema";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { stepsOf } from "./seed-analysis-steps";
import type {
  SeedRun,
  SeedRunLoad,
  SeedRunScope,
  SeedRunStep,
} from "./seed-analysis-types";
import { groups } from "./seed-catalogue";
import { loads } from "./seed-loads";

const ANALYSE_JOB = jobsFixtures.list.find(
  (each) => each.label === "Analyse a day" && each.target?.id === JOB_RUN_ID,
);
const JOB_ID = Number(ANALYSE_JOB?.id);
const ALL_LOADS = loads();
const NEWER_ITEM: RunListItem = {
  ...(runListItems.find((each) => each.day === "2026-11-17") as RunListItem),
  id: NEWER_RUN_ID,
  kind: "ad_hoc",
  trigger: "manual",
  day: "2026-11-16",
  started_at: "2026-11-17T08:05:00Z",
  finished_at: "2026-11-17T08:31:00Z",
};
const ALL_ITEMS: readonly RunListItem[] = [
  NEWER_ITEM,
  ...runListItems,
  ...seededRuns,
];
const DAYS = new Set(ALL_LOADS.map((each) => each.first_day));
const items = () =>
  ALL_ITEMS.filter((item) => DAYS.has(item.day) || item.id === JOB_RUN_ID);

function scopeOf(item: RunListItem): SeedRunScope {
  const grouped = item.scope.cells === "group";
  const group = groups().find((each) => each.name === item.scope.group_name);
  const count = item.scope.kpi_count;
  return {
    cells: {
      kind: item.scope.cells,
      group_id: grouped ? (group?.id ?? null) : null,
      group_name: item.scope.group_name,
    },
    cell_ids: null,
    excluded_cell_ids: [],
    kpi_slots: count ? Array.from({ length: count }, (_, at) => at + 1) : null,
    trigger: item.trigger,
  };
}

function runOf(item: RunListItem): SeedRun {
  const whole = item.scope.cells === "all" && item.scope.kpi_count === null;
  return {
    id: item.id,
    workspace: NORTH.id,
    kind: item.kind,
    scope_kind: whole ? "day" : "scoped",
    day: item.day,
    scope: scopeOf(item),
    state: item.state as SeedRun["state"],
    failed_step: item.state === "failed" ? "read_files" : null,
    health_score: item.health_score,
    superseded_by: item.superseded_by,
    started_at: item.started_at,
    finished_at: item.finished_at,
    cell_count: item.scope.cell_count,
    job_id: item.id === JOB_RUN_ID ? JOB_ID : null,
  };
}

export const runs = (): SeedRun[] => items().map(runOf);
export const runSteps = (): SeedRunStep[] => items().flatMap(stepsOf);

export const runLoads = (): SeedRunLoad[] =>
  items().flatMap((item) =>
    ALL_LOADS.filter((each) => each.first_day === item.day)
      .slice(0, item.file_count)
      .map((each) => ({ workspace: NORTH.id, run: item.id, load: each.id })),
  );

export const runPage = () => ({
  ...runListFixtures.list,
  data: [...runListItems, ...seededRuns],
  next_cursor: null,
});

// E1's runs as seed rows: those on a loaded day, with their steps and the loads of their day; the run page is the mock's whole answer.
