import { runStepKeyValues } from "@cellscribe/contracts";

import type { RunStep, RunStepKey } from "../schemas/run-parts-schema";

type Times = readonly [string, string];

const DONE_TIMES: Readonly<Record<RunStepKey, Times>> = {
  read_files: ["2026-11-18T03:11:20Z", "2026-11-18T03:12:00Z"],
  check_data_health: ["2026-11-18T03:12:00Z", "2026-11-18T03:12:30Z"],
  compare_baselines: ["2026-11-18T03:12:40Z", "2026-11-18T03:15:00Z"],
  match_signatures: ["2026-11-18T03:15:00Z", "2026-11-18T03:19:00Z"],
  rank_impact: ["2026-11-18T03:19:00Z", "2026-11-18T03:21:00Z"],
  find_causes: ["2026-11-18T03:21:00Z", "2026-11-18T03:27:00Z"],
  write_notes: ["2026-11-18T03:27:00Z", "2026-11-18T03:35:00Z"],
  check_numbers: ["2026-11-18T03:35:00Z", "2026-11-18T03:38:00Z"],
};

const BY_LOAD: ReadonlySet<RunStepKey> = new Set([
  "read_files",
  "check_data_health",
]);

const FIGURES: Partial<Record<RunStepKey, RunStep["figure"]>> = {
  check_data_health: { value: 92, of: 100, unit: "points" },
  rank_impact: { value: 31, of: null, unit: "issues" },
  check_numbers: { value: 147, of: 148, unit: "figures" },
};

const HELD: RunStep["warnings"] = [
  { code: "figures_held_back", count: 1, text: "1 figure held back" },
];

export function pendingStep(key: RunStepKey, state: "waiting" | "not_run") {
  const done_by_load = false;
  return {
    key,
    state,
    started_at: null,
    finished_at: null,
    done_by_load,
    figure: null,
    warnings: [],
    reason: null,
  } satisfies RunStep;
}

export function doneStep(key: RunStepKey): RunStep {
  const [started_at, finished_at] = DONE_TIMES[key];
  const warnings = key === "check_numbers" ? HELD : [];
  const figure = FIGURES[key] ?? null;
  const done_by_load = BY_LOAD.has(key);
  return {
    key,
    state: "done",
    started_at,
    finished_at,
    done_by_load,
    figure,
    warnings,
    reason: null,
  };
}

export function runningStep(key: RunStepKey): RunStep {
  const started_at = DONE_TIMES[key][0];
  return { ...pendingStep(key, "waiting"), state: "running", started_at };
}

export function stepsUpTo(
  current: RunStepKey,
  last: (key: RunStepKey) => RunStep,
  after: "waiting" | "not_run",
) {
  const at = runStepKeyValues.indexOf(current);
  return runStepKeyValues.map((key, index) => {
    if (index < at) return doneStep(key);
    return index === at ? last(key) : pendingStep(key, after);
  });
}

export const unreadable: NonNullable<RunStep["reason"]> = {
  code: "file_unreadable",
  text: "The load step could not read KPI_NR_17Nov.xlsx.",
  file_name: "KPI_NR_17Nov.xlsx",
  load_id: "019a8c39-5f76-7087-9198-d2a3b4c5d6e7",
  rows_rejected: null,
  attempts: null,
  trace_id: "4bf92f3577b34da6a3ce929d0e0e4736",
};

export const exhausted: NonNullable<RunStep["reason"]> = {
  code: "attempts_exhausted",
  text: "This step stopped after 3 attempts.",
  file_name: null,
  load_id: null,
  rows_rejected: null,
  attempts: 3,
  trace_id: "4bf92f3577b34da6a3ce929d0e0e4736",
};

const failedStep = (key: RunStepKey): RunStep => ({
  ...pendingStep(key, "not_run"),
  state: "failed",
  started_at: DONE_TIMES[key][0],
  finished_at: DONE_TIMES[key][1],
  reason: unreadable,
});

const retryable = (key: RunStepKey): RunStep => ({
  ...failedStep(key),
  reason: exhausted,
});

const baselines = (key: RunStepKey): RunStep => ({
  ...doneStep(key),
  warnings: [
    {
      code: "baseline_days",
      count: 12,
      text: "12 cells have too few days for a baseline",
    },
  ],
});

export const stepsFixtures = {
  done: runStepKeyValues.map(doneStep),
  notEnoughData: runStepKeyValues.map((key) =>
    key === "compare_baselines" ? baselines(key) : doneStep(key),
  ),
  failedRetryable: stepsUpTo("find_causes", retryable, "not_run"),
  cancelled: stepsUpTo("rank_impact", doneStep, "not_run"),
  running: stepsUpTo("match_signatures", runningStep, "waiting"),
  failed: stepsUpTo("read_files", failedStep, "not_run"),
} satisfies Record<string, RunStep[]>;
// The run steps of E5 §6: all done, a baseline warning, the signatures running, failed on a file or after 3 tries, cancelled.
