import { now } from "@/lib/clock";
import { emitMockLiveEvent } from "@/lib/realtime/mocks";

import type {
  SourceTest,
  SourceTestAccepted,
} from "../schemas/data-sources-schema";
import { failSources } from "./data-sources-access";
import { checkWrite, heldSource, storeSource } from "./data-sources-mock-state";
import { runningTest } from "./data-sources.fixtures";

export const TEST_STEP_MS = 1200;
const STEPS: readonly SourceTest["step"][] = [
  "checking_file",
  "checking_columns",
];
const timers = new Set<ReturnType<typeof setTimeout>>();
let jobs = 1900;

export function resetMockTestWalks() {
  for (const timer of timers) clearTimeout(timer);
  timers.clear();
}

function finished(test: SourceTest): SourceTest {
  return {
    ...test,
    state: "passed",
    step: null,
    finished_at: new Date(now()).toISOString(),
    columns_found: 16,
    columns_mapped: 16,
  };
}

function advance(
  workspaceId: string,
  sourceId: string,
  jobId: string,
  at: number,
) {
  const source = heldSource(workspaceId, sourceId);
  const test = source.last_test;
  if (!test || test.state !== "running") return;
  const step = STEPS[at];
  const next = step ? { ...test, step } : finished(test);
  storeSource(workspaceId, { ...source, last_test: next });
  emitMockLiveEvent({
    type: "job.progress",
    resource_type: "source_test",
    resource_id: jobId,
    version: String(at),
  });
  if (step) schedule(workspaceId, sourceId, jobId, at + 1);
}

function schedule(
  workspaceId: string,
  sourceId: string,
  jobId: string,
  at: number,
) {
  const timer = setTimeout(() => {
    timers.delete(timer);
    advance(workspaceId, sourceId, jobId, at);
  }, TEST_STEP_MS);
  timers.add(timer);
}

export function startMockTest(
  workspaceId: string,
  sourceId: string,
): SourceTestAccepted {
  checkWrite(workspaceId);
  const source = heldSource(workspaceId, sourceId);
  if (source.last_test?.state === "running") failSources("testRunning");
  const file = source.last_file;
  if (!file) return failSources("unavailable");
  const test = { ...runningTest("checking_file"), file_name: file.name };
  storeSource(workspaceId, { ...source, last_test: test });
  jobs += 1;
  const job = { id: String(jobs) };
  schedule(workspaceId, sourceId, job.id, 1);
  return { test: structuredClone(test), job };
}
// Mock only: J7's test as a job (0010 · J7-Q6): running through its steps, each raising job.progress, then passed; one at a time.
