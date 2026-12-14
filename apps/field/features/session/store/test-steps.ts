import { uuid7 } from "@/lib/db";

import { summarise } from "../lib/radio-summary";
import { orderedTests, withResult } from "../lib/run-plan";
import type { TestResult } from "../schemas/results";
import type { TestKind } from "../schemas/session";
import { resultRecords, speedTest } from "../services";
import type { TestHandle, TestOutcome } from "../services/speedtest.mock";
import { useLiveRadioStore } from "./live-radio-store";
import { useFieldSessionStore } from "./session-store";
import { useTestRunStore } from "./test-run-store";

const run = () => useTestRunStore.getState();
const patch = useTestRunStore.setState;
const session = () => useFieldSessionStore.getState();
const now = () => new Date().toISOString();

export const testsOf = () => orderedTests(session().context?.plan?.tests ?? []);

let handle: TestHandle | null = null;

export function stopCurrent(): void {
  handle?.stop();
}

export async function record(
  pointId: string,
  kind: TestKind,
  outcome: TestOutcome,
  state: TestResult["state"] = outcome.state,
): Promise<void> {
  const sessionId = session().context?.session?.id;
  if (!sessionId) return;
  const lost = outcome.stop_reason === "signal_lost";
  const result: TestResult = {
    id: uuid7(),
    point_id: pointId,
    kind,
    ended_at: now(),
    value: outcome.value,
    jitter_ms: outcome.jitter_ms,
    state,
    stop_reason: outcome.stop_reason,
    radio: lost ? null : summarise(useLiveRadioStore.getState().reading),
    replaced: false,
  };
  await resultRecords.saveResult(sessionId, result);
  patch({ results: withResult(run().results, result) });
  if (state !== "notRun")
    session().say("testEnded", { test: kind, value: outcome.value ?? "none" });
}

export async function runOne(
  kind: TestKind,
  from: number,
): Promise<TestOutcome | null> {
  const tests = testsOf();
  const running = {
    kind,
    index: tests.indexOf(kind) + 1,
    total: tests.length,
    elapsed_s: from,
    duration_s: 0,
    live_value: null,
  };
  patch({ running });
  session().say("testStarted", { test: kind });
  handle = speedTest.runSpeedTest({
    kind,
    fromSecond: from,
    onProgress: (progress) => patch({ running: { ...running, ...progress } }),
  });
  try {
    return await handle.done;
  } catch {
    patch({ phase: "error", running: null });
    return null;
  } finally {
    handle = null;
  }
}

// One test step on K5: run a test with its live progress and save its result with the radio at that moment.
