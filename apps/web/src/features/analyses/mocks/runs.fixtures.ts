import type { Run } from "../schemas/run-schema";
import { LOAD_ID, RUN_ID } from "./loads.fixtures";
import { stepsFixtures } from "./run-steps.fixtures";

export const REPORT_ID = "019a8c5a-1b32-7c43-8d54-9e65af7b8c90";
export const NEWER_RUN_ID = "019a8c50-2d3e-7f40-8a51-b6c7d8e9f001";

const CHECKED_AT = "2026-11-18T05:40:00Z";
const READ = { status: "ok", checked_at: CHECKED_AT, trace_id: null } as const;
const GONE = {
  status: "unavailable",
  checked_at: CHECKED_AT,
  trace_id: "4bf92f3577b34da6a3ce929d0e0e4736",
} as const;

const RUN_FILES: Run["files"] = [
  { load_id: LOAD_ID, file_name: "KPI_NR_17Nov.xlsx", health_score: 94 },
  {
    load_id: "019a8c39-6a87-7198-a2a9-e3b4c5d6e7f8",
    file_name: "kpi_daily_17nov.csv",
    health_score: 91,
  },
  {
    load_id: "019a8c39-7b98-72a9-b3ba-f4c5d6e7f809",
    file_name: "KPI_NR_17Nov_mobility.xlsx",
    health_score: 93,
  },
  {
    load_id: "019a8c39-8ca9-73ba-84cb-05d6e7f8091a",
    file_name: "KPI_NR_17Nov_throughput.csv",
    health_score: 90,
  },
];

const day17Nov: Run = {
  id: RUN_ID,
  kind: "daily",
  trigger: "schedule",
  day: "2026-11-17",
  state: "done",
  scope: {
    cells: { kind: "all" },
    group_name: null,
    excluded_cell_ids: [],
    cell_count: 956,
    kpi_slots: null,
    kpi_count: null,
  },
  started_at: "2026-11-18T03:12:00Z",
  finished_at: "2026-11-18T03:38:00Z",
  file_count: 4,
  cell_count: 956,
  health_score: 92,
  load_id: LOAD_ID,
  report_id: REPORT_ID,
  superseded_by: null,
  superseded_by_started_at: null,
  failure: null,
  steps: stepsFixtures.done,
  files: RUN_FILES,
  summary: {
    issues: { all: 31, critical: 4, major: 11, minor: 16 },
    episodes: { count: 2, cells: 32 },
    notes: {
      ...READ,
      value: { waiting: 6, for_you: 1, for_others: 5, approved: 9 },
    },
    figures: { ...READ, value: { matched: 147, total: 148, held: 1 } },
  },
  allowed_actions: [],
  withheld_actions: [],
  partial: null,
  stale: null,
  checked_at: CHECKED_AT,
};

const unfinished = { finished_at: null, summary: null, report_id: null };

export const runsFixtures = {
  day17Nov,
  partial: {
    ...day17Nov,
    file_count: 3,
    partial: { files_loaded: 3, files_expected: 4, load_id: LOAD_ID },
  },
  stale: {
    ...day17Nov,
    stale: { last_file_at: "2026-11-17T03:12:00Z", usual_at: "06:00" },
  },
  running: {
    ...day17Nov,
    ...unfinished,
    state: "running",
    steps: stepsFixtures.running,
    allowed_actions: ["cancel"],
  },
  failed: {
    ...day17Nov,
    ...unfinished,
    state: "failed",
    failure: "The load step could not read KPI_NR_17Nov.xlsx.",
    steps: stepsFixtures.failed,
    allowed_actions: ["retry"],
  },
  failedRetryable: {
    ...day17Nov,
    ...unfinished,
    state: "failed",
    failure: "Find the likely causes stopped after 3 attempts.",
    steps: stepsFixtures.failedRetryable,
    allowed_actions: ["retry"],
  },
  stopping: {
    ...day17Nov,
    ...unfinished,
    state: "stopping",
    steps: stepsFixtures.running,
  },
  cancelled: {
    ...day17Nov,
    ...unfinished,
    state: "cancelled",
    finished_at: "2026-11-18T03:21:00Z",
    steps: stepsFixtures.cancelled,
  },
  notEnoughData: { ...day17Nov, steps: stepsFixtures.notEnoughData },
  superseded: {
    ...day17Nov,
    state: "superseded",
    superseded_by: NEWER_RUN_ID,
    superseded_by_started_at: "2026-11-18T04:55:00Z",
  },
  noReport: { ...day17Nov, report_id: null },
  notScored: { ...day17Nov, health_score: null },
  empty: {
    ...day17Nov,
    summary: {
      issues: { all: 0, critical: 0, major: 0, minor: 0 },
      episodes: { count: 0, cells: 0 },
      notes: {
        ...READ,
        value: { waiting: 0, for_you: 0, for_others: 0, approved: 0 },
      },
      figures: { ...READ, value: { matched: 0, total: 0, held: 0 } },
    },
  },
  notesUnavailable: {
    ...day17Nov,
    summary: {
      issues: { all: 31, critical: 4, major: 11, minor: 16 },
      episodes: { count: 2, cells: 32 },
      notes: { ...GONE, value: null },
      figures: { ...GONE, value: null },
    },
  },
} satisfies Record<string, Run>;
// The run fixtures of E5 and E6 §6: the 17 Nov run with its steps, files and stat cards, partial, stale, running, failed, replaced, empty.
