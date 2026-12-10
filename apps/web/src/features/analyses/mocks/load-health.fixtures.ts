import type { LoadFile, LoadHealth } from "../schemas/load-health-schema";
import { LOAD_ID, RUN_ID } from "./loads.fixtures";
import { failedRejects } from "./load-rejects.fixtures";

export const FAILED_LOAD_ID = "019a8c64-3f40-7b52-8c63-d7e8f9a0b124";
export const NEWER_LOAD_ID = "019a8c62-1d2e-7f30-8a41-b5c6d7e8f902";
export const FILE_LOAD_IDS = [
  LOAD_ID,
  "019a8c39-6a87-7198-a2a9-e3b4c5d6e7f8",
  "019a8c39-7b98-72a9-b3ba-f4c5d6e7f809",
  "019a8c39-8ca9-73ba-84cb-05d6e7f8091a",
] as const;
export const KNOWN_LOAD_IDS: readonly string[] = [
  ...FILE_LOAD_IDS,
  FAILED_LOAD_ID,
  NEWER_LOAD_ID,
];

const ID_OF_FILE = "019a8c38-4e65-7f76-8087-c1d2e3f4a5b6";

function loaded(index: number, over: Partial<LoadFile> = {}): LoadFile {
  const names = [
    "KPI_NR_17Nov.xlsx",
    "kpi_daily_17nov.csv",
    "KPI_NR_17Nov_mobility.xlsx",
    "KPI_NR_17Nov_throughput.csv",
  ];
  const rows = [12082, 22941, 11470, 11470];
  const slash = [38, 61, 22, 44];
  const nil = [19, 27, 9, 15];
  const score = [94, 91, 93, 90];
  return {
    load_id: FILE_LOAD_IDS[index] ?? null,
    file_id: ID_OF_FILE,
    file_name: names[index] ?? "",
    via: index === 0 ? "upload" : "mailbox",
    received_at: "2026-11-18T03:12:00Z",
    usual_at: "06:00",
    expected_by: null,
    rows_read: rows[index] ?? 0,
    rows_rejected: 0,
    slash_zero: slash[index] ?? 0,
    nil: nil[index] ?? 0,
    health_score: score[index] ?? 0,
    state: "loaded",
    step: null,
    replaced_at: null,
    replaced_by_name: null,
    duplicate_of: null,
    ...over,
  };
}

const duplicate: LoadFile = {
  load_id: null,
  file_id: null,
  file_name: "KPI_NR_16Nov.xlsx",
  via: "upload",
  received_at: "2026-11-18T03:20:00Z",
  usual_at: null,
  expected_by: null,
  rows_read: null,
  rows_rejected: null,
  slash_zero: null,
  nil: null,
  health_score: null,
  state: "duplicate",
  step: null,
  replaced_at: null,
  replaced_by_name: null,
  duplicate_of: {
    load_id: "019a8779-3b4c-7d5e-9f60-7b8c9d0e1f2a",
    loaded_at: "2026-11-17T03:12:00Z",
  },
};

const day17Nov: LoadHealth = {
  id: LOAD_ID,
  state: "loaded",
  superseded_by: null,
  period: { first_day: "2026-11-17", last_day: "2026-11-17" },
  health_score: 92,
  health_missing: null,
  health_threshold: 80,
  cells: { expected: 956, reported: 944 },
  figures: {
    slash_zero_share: 0.004,
    nil_share: 0.002,
    outage_share: 0.181,
    missing_cell_days: 12,
    late_files: 0,
    duplicates_refused: 1,
  },
  partial: null,
  files: [0, 1, 2, 3].map((index) => loaded(index)).concat(duplicate),
  rejects: null,
  run: {
    id: RUN_ID,
    state: "done",
    finished_at: "2026-11-18T03:38:00Z",
    issue_counts: { all: 31, critical: 4, major: 11, minor: 16 },
  },
  allowed_actions: ["start", "replace"],
  withheld_actions: [],
  checked_at: "2026-11-18T05:40:00Z",
};

const nothing = {
  slash_zero_share: null,
  nil_share: null,
  outage_share: null,
  missing_cell_days: null,
  late_files: null,
  duplicates_refused: null,
};

const notReceived = loaded(3, {
  load_id: null,
  file_id: null,
  via: null,
  received_at: null,
  expected_by: "2026-11-18T04:30:00Z",
  rows_read: null,
  rows_rejected: null,
  slash_zero: null,
  nil: null,
  health_score: null,
  state: "not_received",
});

const badFile = loaded(0, {
  load_id: FAILED_LOAD_ID,
  file_name: failedRejects.file_name,
  rows_rejected: failedRejects.total,
  slash_zero: null,
  nil: null,
  health_score: null,
  state: "failed",
});

const checkingFile = (index: number) =>
  loaded(index, {
    rows_read: null,
    rows_rejected: null,
    slash_zero: null,
    nil: null,
    health_score: null,
    state: "checking",
    step: index === 0 ? "loading_rows" : "mapping_columns",
  });

export const loadHealthFixtures = {
  day17Nov,
  belowThreshold: { ...day17Nov, health_score: 74 },
  notAnalysed: { ...day17Nov, run: null },
  running: {
    ...day17Nov,
    run: {
      id: RUN_ID,
      state: "running",
      finished_at: null,
      issue_counts: null,
    },
  },
  failedRun: {
    ...day17Nov,
    run: { id: RUN_ID, state: "failed", finished_at: null, issue_counts: null },
  },
  partial: {
    ...day17Nov,
    partial: { files_loaded: 3, files_expected: 4, load_id: LOAD_ID },
    cells: { expected: 956, reported: 700 },
    files: [loaded(0), loaded(1), loaded(2), notReceived, duplicate],
  },
  lateFiles: {
    ...day17Nov,
    figures: { ...day17Nov.figures, late_files: 1 },
    files: [
      loaded(0),
      loaded(1, { received_at: "2026-11-18T04:00:00Z", state: "late" }),
      loaded(2, {
        state: "superseded",
        replaced_at: "2026-11-18T03:50:00Z",
        replaced_by_name: "KPI_NR_17Nov_mobility_v2.xlsx",
      }),
      loaded(3),
      duplicate,
    ],
  },
  checking: {
    ...day17Nov,
    state: "checking",
    health_score: null,
    health_missing: {
      code: "still_checking",
      text: "Still checking the files",
    },
    cells: { expected: 956, reported: 0 },
    figures: nothing,
    files: [0, 1, 2, 3].map(checkingFile),
    run: null,
  },
  failed: {
    ...day17Nov,
    id: FAILED_LOAD_ID,
    state: "failed",
    health_score: null,
    health_missing: {
      code: "file_unreadable",
      text: "Not scored: the file couldn't be read",
    },
    cells: { expected: 956, reported: 0 },
    figures: nothing,
    files: [badFile],
    rejects: failedRejects,
    run: null,
  },
  superseded: {
    ...day17Nov,
    state: "superseded",
    superseded_by: NEWER_LOAD_ID,
    files: [
      loaded(0, {
        state: "superseded",
        replaced_at: "2026-11-18T05:12:00Z",
        replaced_by_name: "KPI_NR_17Nov_corrected.xlsx",
      }),
    ],
  },
} satisfies Record<string, LoadHealth>;
// The load fixtures of E4 §6: 17 Nov with four files and a refused duplicate, and its partial, late, checking, failed and replaced shapes.
