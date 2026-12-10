import type { WorklistPage, WorklistRow } from "../lib/worklist-page-types";
import { RUN_17_NOV } from "./issue-row-builder";
import { LOAD_17_NOV } from "./issue-nr04122";
import { BOARD_WORKLIST } from "./worklist-board-rows";
import { generatedWorklist } from "./worklist-generated";

export const ANALYSED_DAYS = Array.from({ length: 28 }, (_, index) => {
  const day = new Date(Date.UTC(2026, 10, 17 - index));
  return day.toISOString().slice(0, 10);
});

export const REPORT_17_NOV = "019a8c60-1a2b-7c3d-8e4f-5a6b7c8d9e10";

const ROWS: readonly WorklistRow[] = [
  ...BOARD_WORKLIST,
  ...generatedWorklist(),
];

const base: WorklistPage = {
  checked_at: "2026-11-18T05:40:00Z",
  data: [],
  next_cursor: null,
  prev_cursor: null,
  total: 0,
  day: "2026-11-17",
  analysed_days: ANALYSED_DAYS,
  run_id: RUN_17_NOV,
  cells_checked: 956,
  report_id: null,
  group: null,
  signature: null,
  ignored_filters: [],
  partial: null,
  stale: null,
};

export const worklistRows = (): WorklistRow[] => structuredClone([...ROWS]);

export const worklistPageFixtures = {
  worklist17Nov: base,
  worklistQuietDay: { ...base, report_id: REPORT_17_NOV },
  worklistPartial: {
    ...base,
    partial: {
      files_loaded: 3,
      files_expected: 4,
      load_id: LOAD_17_NOV,
      missing: ["Alarm data"],
    },
  },
  worklistStale: {
    ...base,
    stale: { last_file_at: "2026-11-16T03:12:00Z", usual_at: "06:00" },
  },
  worklistNoRun: { ...base, run_id: null, cells_checked: null },
} satisfies Record<string, WorklistPage>;
// D2's fixtures (D2 §6): the 17 Nov page frame over its 312 rows, the quiet day, partial, stale and no-analysis forms.
