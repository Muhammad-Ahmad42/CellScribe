import type { RunListItem, RunPage } from "../schemas/run-list-schema";
import type { Run } from "../schemas/run-schema";
import { LOAD_ID, RUN_ID } from "./loads.fixtures";
import { NEWER_RUN_ID } from "./runs.fixtures";

const ALL = {
  cells: "all",
  group_name: null,
  cell_count: 956,
  kpi_count: null,
} as const;
const notScored = { code: "not_scored_yet", text: "Not scored yet" } as const;
const notRanked = { code: "not_ranked_yet", text: "Not ranked yet" } as const;

const daily = (
  id: string,
  day: string,
  started: string,
  finished: string,
): RunListItem => ({
  id,
  kind: "daily",
  day,
  trigger: "schedule",
  scope: ALL,
  started_at: started,
  finished_at: finished,
  state: "done",
  file_count: 4,
  health_score: 92,
  health_missing: null,
  issue_counts: { all: 31, critical: 4, major: 11, minor: 16 },
  issues_missing: null,
  superseded_by: null,
  superseded_by_started_at: null,
  partial: null,
});

const adHocRunning: RunListItem = {
  ...daily(
    "019a8d10-3c4b-7a5e-9f60-1b2c3d4e5f60",
    "2026-11-18",
    "2026-11-18T05:20:00Z",
    "",
  ),
  kind: "ad_hoc",
  trigger: "manual",
  scope: {
    cells: "group",
    group_name: "North cluster",
    cell_count: 214,
    kpi_count: 3,
  },
  finished_at: null,
  state: "running",
  health_score: null,
  health_missing: notScored,
  issue_counts: null,
  issues_missing: notRanked,
};

const failed9Nov: RunListItem = {
  ...daily(
    "019a6c10-2b3c-7d4e-8f50-6a7b8c9d0e1f",
    "2026-11-09",
    "2026-11-10T03:12:00Z",
    "2026-11-10T03:13:10Z",
  ),
  state: "failed",
  health_score: null,
  health_missing: {
    code: "file_unreadable",
    text: "Not scored: a file couldn't be read",
  },
  issue_counts: null,
  issues_missing: {
    code: "stopped_before_ranking",
    text: "Stopped before ranking",
  },
};

const replaced16Nov: RunListItem = {
  ...daily(
    "019a7b20-4c5d-7e6f-8a01-2b3c4d5e6f70",
    "2026-11-16",
    "2026-11-17T03:12:00Z",
    "2026-11-17T03:40:00Z",
  ),
  state: "superseded",
  superseded_by: NEWER_RUN_ID,
  superseded_by_started_at: "2026-11-17T08:05:00Z",
};

const fromEmail15Nov: RunListItem = {
  ...daily(
    "019a7a10-5d6e-7f80-9a12-3c4d5e6f7a81",
    "2026-11-15",
    "2026-11-16T06:02:00Z",
    "2026-11-16T06:30:00Z",
  ),
  trigger: "email",
  file_count: 3,
  partial: {
    files_loaded: 3,
    files_expected: 4,
    load_id: "019a7a0f-1b2c-7d3e-8f40-5a6b7c8d9e0f",
  },
};

const page = (data: RunListItem[]): RunPage => ({
  data,
  next_cursor: null,
  stale: null,
  allowed_actions: ["start"],
  withheld_actions: [],
});

export const runListItems: readonly RunListItem[] = [
  adHocRunning,
  daily(RUN_ID, "2026-11-17", "2026-11-18T03:12:00Z", "2026-11-18T03:38:00Z"),
  replaced16Nov,
  fromEmail15Nov,
  daily(
    "019a7910-6e7f-7081-8b23-4d5e6f7a8b92",
    "2026-11-14",
    "2026-11-15T03:12:00Z",
    "2026-11-15T03:37:00Z",
  ),
  failed9Nov,
];

const marked = { files_loaded: 3, files_expected: 4, load_id: LOAD_ID };

export const runListFixtures = {
  list: page([...runListItems]),
  empty: page([]),
  stale: {
    ...page([...runListItems]),
    stale: { last_file_at: "2026-11-17T03:12:00Z", usual_at: "06:00" },
  },
  partial: page(
    runListItems.map((item, index) =>
      index === 1 ? { ...item, file_count: 3, partial: marked } : item,
    ),
  ),
};

export function listItemOf(run: Run): RunListItem {
  const { id, kind, day, trigger, started_at, finished_at, state, file_count } =
    run;
  const { cells, group_name, cell_count, kpi_count } = run.scope;
  const done = state === "done";
  const issue_counts = done ? (run.summary?.issues ?? null) : null;
  const issues_missing = done ? null : notRanked;
  const scope = { cells: cells.kind, group_name, cell_count, kpi_count };
  const marks = {
    superseded_by: run.superseded_by,
    superseded_by_started_at: run.superseded_by_started_at,
    partial: run.partial,
  };
  return {
    id,
    kind,
    day,
    trigger,
    scope,
    started_at,
    finished_at,
    state,
    file_count,
    health_score: run.health_score,
    health_missing: null,
    issue_counts,
    issues_missing,
    ...marks,
  };
}
// The run list fixtures of E1 §6: North's runs newest first (running, done, replaced, by email, failed), and a started run as a row.
