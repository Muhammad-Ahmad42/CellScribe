import { emitMockLiveEvent } from "@/lib/realtime/mocks";

import type { Run } from "../schemas/run-schema";
import { analysesVariant } from "./analyses-mock-variant";
import { currentStep, failStep, nextStep, retried, stopping } from "./run-walk";

export const STEP_MS = 1500;
const FAILS_AT = 2;

type Held = { run: Run; version: number; failedOnce: boolean };

const held = new Map<string, Held>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const listeners = new Set<() => void>();

function publish(entry: Held) {
  entry.version += 1;
  const { id } = entry.run;
  const version = String(entry.version);
  emitMockLiveEvent({
    type: "job.progress",
    resource_type: "run",
    resource_id: id,
    version,
  });
  for (const listener of [...listeners]) listener();
}

const walking = (run: Run) =>
  run.state === "running" || run.state === "stopping";

function schedule(entry: Held) {
  clearTimeout(timers.get(entry.run.id));
  if (!walking(entry.run)) return;
  timers.set(
    entry.run.id,
    setTimeout(() => tick(entry), STEP_MS),
  );
}

function failsNow(entry: Held) {
  if (entry.failedOnce || entry.run.state !== "running") return false;
  return (
    analysesVariant() === "runWillFail" && currentStep(entry.run) === FAILS_AT
  );
}

function tick(entry: Held) {
  const now = Date.now();
  const failing = failsNow(entry);
  entry.failedOnce ||= failing;
  entry.run = failing ? failStep(entry.run, now) : nextStep(entry.run, now);
  publish(entry);
  schedule(entry);
}

export function addStartedRun(run: Run) {
  const entry = { run, version: 0, failedOnce: false };
  held.set(run.id, entry);
  publish(entry);
  schedule(entry);
}

export const startedRun = (runId: string): Run | null => {
  const entry = held.get(runId);
  return entry ? structuredClone(entry.run) : null;
};

export const startedRuns = (): Run[] =>
  [...held.values()].map(({ run }) => structuredClone(run)).reverse();

function change(
  runId: string,
  allowed: (run: Run) => boolean,
  next: (run: Run) => Run,
) {
  const entry = held.get(runId);
  if (!entry || !allowed(entry.run)) return null;
  entry.run = next(entry.run);
  publish(entry);
  schedule(entry);
  return structuredClone(entry.run);
}

export const cancelStartedRun = (runId: string) =>
  change(runId, (run) => run.allowed_actions.includes("cancel"), stopping);

export const retryStartedRun = (runId: string) =>
  change(
    runId,
    (run) => run.state === "failed",
    (run) => retried(run, Date.now()),
  );

export function subscribeStartedRuns(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function resetStartedRuns() {
  for (const timer of timers.values()) clearTimeout(timer);
  timers.clear();
  held.clear();
}
// Mock only: the runs started in this tab, each walking a step every 1.5 s and raising job.progress, with cancel and retry.
