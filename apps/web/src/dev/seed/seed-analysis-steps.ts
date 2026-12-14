import { runStepKeyValues } from "@cellscribe/contracts";

import type { RunListItem } from "@/features/analyses/schemas/run-list-schema";
import { unreadable } from "@/features/analyses/mocks/run-steps.fixtures";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import type { SeedRunStep } from "./seed-analysis-types";

const BY_LOAD = new Set(["read_files", "check_data_health"]);
const STEP_COUNT = runStepKeyValues.length;
const FALLBACK_MS = 8 * 60_000;
const READ_STEPS = 3;
const RAN_STEPS = 5;

type StepState = SeedRunStep["state"];

const stamp = (at: number) => new Date(at).toISOString().replace(".000Z", "Z");

function figureOf(key: string, item: RunListItem): SeedRunStep["figure"] {
  if (key === "check_data_health" && item.health_score !== null)
    return { value: item.health_score, of: 100, unit: "points" };
  if (key === "rank_impact" && item.issue_counts)
    return { value: item.issue_counts.all, of: null, unit: "issues" };
  return null;
}

function stateAt(item: RunListItem, index: number): StepState {
  if (item.state === "failed") return index === 0 ? "failed" : "not_run";
  if (item.state === "cancelled")
    return index < READ_STEPS ? "done" : "not_run";
  if (item.state !== "running") return "done";
  if (index < RAN_STEPS - 1) return "done";
  return index === RAN_STEPS - 1 ? "running" : "waiting";
}

export function stepsOf(item: RunListItem): SeedRunStep[] {
  const begin = Date.parse(item.started_at);
  const end = item.finished_at
    ? Date.parse(item.finished_at)
    : begin + FALLBACK_MS;
  const unit = (end - begin) / STEP_COUNT;
  return runStepKeyValues.map((key, index) => {
    const state = stateAt(item, index);
    const touched =
      state === "done" || state === "failed" || state === "running";
    return {
      workspace: NORTH.id,
      run: item.id,
      key,
      state,
      started_at: touched ? stamp(begin + unit * index) : null,
      finished_at:
        state === "running" || !touched
          ? null
          : stamp(begin + unit * (index + 1)),
      figure: state === "done" ? figureOf(key, item) : null,
      warnings: [],
      failure: state === "failed" ? { ...unreadable, trace_id: null } : null,
      done_by_load: state === "done" && BY_LOAD.has(key),
    };
  });
}

// The eight steps of a seeded run from its list row: done, running on rank by impact, failed on a file, or stopped.
