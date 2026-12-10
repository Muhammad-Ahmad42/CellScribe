import type { LoadPage, LoadSummary } from "../schemas/load-schema";

export const LOAD_ID = "019a8c39-5f76-7087-9198-d2a3b4c5d6e7";
export const RUN_ID = "019a8c3a-4e65-7f76-b087-c19daebfc005";
const CHECKED_AT = "2026-11-18T05:40:00Z";

const referenceLoad: LoadSummary = {
  id: LOAD_ID,
  day: "2026-11-17",
  state: "loaded",
  arrived_at: "2026-11-18T03:12:00Z",
  file_count: 4,
  cell_count: 956,
  health_score: 92,
  run: {
    id: RUN_ID,
    state: "done",
    finished_at: "2026-11-18T03:38:00Z",
    issue_counts: { all: 31, critical: 4, major: 11, minor: 16 },
  },
  partial: null,
  stale: null,
};

const runningRun = {
  id: RUN_ID,
  state: "running",
  finished_at: null,
  issue_counts: null,
} satisfies LoadSummary["run"];

const earlierLoad: LoadSummary = {
  ...referenceLoad,
  day: "2026-11-16",
  arrived_at: "2026-11-17T05:15:00Z",
  run: {
    ...runningRun,
    state: "done",
    finished_at: "2026-11-17T05:41:00Z",
    issue_counts: { all: 27, critical: 3, major: 9, minor: 15 },
  },
};

function page(...data: LoadSummary[]): LoadPage {
  return { data, next_cursor: null, checked_at: CHECKED_AT };
}

export const loadsFixtures = {
  referenceDay: page(referenceLoad),
  earlier: page(earlierLoad),
  stale: page({
    ...earlierLoad,
    arrived_at: "2026-11-17T03:12:00Z",
    stale: { last_file_at: "2026-11-17T03:12:00Z", usual_at: "06:00" },
  }),
  partial: page({
    ...referenceLoad,
    file_count: 3,
    partial: { files_loaded: 3, files_expected: 4, load_id: LOAD_ID },
  }),
  checking: page({
    ...referenceLoad,
    state: "checking",
    health_score: null,
    run: null,
  }),
  notScored: page({ ...referenceLoad, health_score: null }),
  running: page({ ...referenceLoad, run: runningRun }),
  failed: page({ ...referenceLoad, run: { ...runningRun, state: "failed" } }),
  loadFailed: page({
    ...referenceLoad,
    state: "failed",
    health_score: 41,
    run: null,
  }),
  none: page(),
} satisfies Record<string, LoadPage>;
// The load fixtures of D1 §6: 17 Nov analysed at 06:38, earlier, stale, partial, checking, not scored, running, failed, unloaded, none.
