import { runStepKeyValues } from "@cellscribe/contracts";

import type { RunStep } from "../schemas/run-parts-schema";
import type { Run } from "../schemas/run-schema";
import { doneStep, exhausted } from "./run-steps.fixtures";
import { runsFixtures } from "./runs.fixtures";

const at = (now: number) => new Date(now).toISOString();

const running = (step: RunStep, now: number): RunStep => ({
  ...step,
  state: "running",
  started_at: at(now),
  finished_at: null,
  reason: null,
});

const finished = (step: RunStep, now: number): RunStep => ({
  ...doneStep(step.key),
  done_by_load: false,
  started_at: step.started_at,
  finished_at: at(now),
});

export const currentStep = (run: Run) =>
  run.steps.findIndex(({ state }) => state === "running");

function ended(run: Run, state: Run["state"], now: number): Run {
  const done = state === "done";
  return {
    ...run,
    state,
    finished_at: at(now),
    summary: done ? runsFixtures.day17Nov.summary : null,
    allowed_actions: state === "failed" ? ["retry"] : [],
  };
}

export function failStep(run: Run, now: number): Run {
  const index = currentStep(run);
  const steps = run.steps.map((step, position) => {
    if (position === index) {
      return {
        ...step,
        state: "failed" as const,
        finished_at: at(now),
        reason: exhausted,
      };
    }
    return position > index ? { ...step, state: "not_run" as const } : step;
  });
  return {
    ...ended({ ...run, steps }, "failed", now),
    failure: exhausted.text,
  };
}

export function nextStep(run: Run, now: number): Run {
  const index = currentStep(run);
  const stopping = run.state === "stopping";
  const steps = run.steps.map((step, position) => {
    if (position === index) return finished(step, now);
    if (position !== index + 1) return step;
    return stopping
      ? { ...step, state: "not_run" as const }
      : running(step, now);
  });
  const rest = steps.map((step, position) =>
    stopping && position > index
      ? { ...step, state: "not_run" as const }
      : step,
  );
  if (stopping) return ended({ ...run, steps: rest }, "cancelled", now);
  if (index === runStepKeyValues.length - 1)
    return ended({ ...run, steps }, "done", now);
  return { ...run, state: "running", steps };
}

export function retried(run: Run, now: number): Run {
  const failed = run.steps.findIndex(({ state }) => state === "failed");
  const steps = run.steps.map((step, position) => {
    if (position === failed) return running(step, now);
    return position > failed ? { ...step, state: "waiting" as const } : step;
  });
  return {
    ...run,
    state: "running",
    steps,
    failure: null,
    finished_at: null,
    allowed_actions: ["cancel"],
  };
}

export function stopping(run: Run): Run {
  return { ...run, state: "stopping", allowed_actions: [] };
}
// Mock only: one step of a started run's walk (E5 §5): the next step, a failure leaving the rest not run, a cancel, a retry.
