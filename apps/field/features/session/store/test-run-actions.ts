import { nextPoint, remainingAt } from "../lib/run-plan";
import type { TestKind } from "../schemas/session";
import { resultRecords } from "../services";
import type { TestOutcome } from "../services/speedtest.mock";
import { resumeSession } from "./session-actions";
import { useFieldSessionStore } from "./session-store";
import { IDLE_ROUTE, useTestRunStore } from "./test-run-store";
import { record, runOne, stopCurrent, testsOf } from "./test-steps";

type Resume = { kind: TestKind; elapsed_s: number };

const run = () => useTestRunStore.getState();
const patch = useTestRunStore.setState;
const session = () => useFieldSessionStore.getState();
const now = () => new Date().toISOString();

let halted = false;

export async function loadRun(): Promise<void> {
  const context = session().context;
  patch({ status: "loading" });
  const seed = await resultRecords.readRun(context?.session?.id ?? null);
  const points = context?.points ?? [];
  const next = seed.lostAt
    ? points[1]
    : nextPoint(points, seed.results, testsOf());
  patch({
    status: "ready",
    results: seed.results,
    selectedPointId: (next ?? points[0])?.id ?? null,
    phase: seed.lostAt ? "lost" : "ready",
    lostAt: seed.lostAt,
    stoppedKind: seed.lostAt ? "download" : null,
    running: null,
    justDone: null,
    route: IDLE_ROUTE,
  });
  if (seed.live) void startTests(seed.live);
}

const NOT_RUN: TestOutcome = {
  state: "stopped",
  value: null,
  jitter_ms: null,
  stop_reason: null,
};

async function endEarly(
  pointId: string,
  rest: TestKind[],
  kind: TestKind,
  lost: boolean,
): Promise<void> {
  for (const later of rest) await record(pointId, later, NOT_RUN, "notRun");
  patch({
    phase: lost ? "lost" : "stopped",
    stoppedKind: kind,
    lostAt: lost ? now() : null,
  });
  const point = session().context?.points.find((row) => row.id === pointId);
  if (!lost)
    session().tell({
      key: "testsStopped",
      values: { k: point?.number ?? 1 },
      tone: "status",
    });
}

export async function runAt(
  pointId: string,
  from?: Resume,
): Promise<"done" | "halted" | "error"> {
  const kinds = remainingAt(run().results, pointId, testsOf());
  for (const [index, kind] of kinds.entries()) {
    const outcome = await runOne(
      kind,
      from?.kind === kind ? from.elapsed_s : 0,
    );
    if (!outcome) return "error";
    await record(pointId, kind, outcome);
    const reason = outcome.stop_reason;
    if (halted || reason === "stopped_by_you" || reason === "signal_lost") {
      await endEarly(
        pointId,
        kinds.slice(index + 1),
        kind,
        reason === "signal_lost",
      );
      return "halted";
    }
  }
  return "done";
}

async function ensureRecording(): Promise<void> {
  if (session().context?.session?.state !== "paused") return;
  await resumeSession();
  session().tell({ key: "recordingResumed", tone: "status" });
}

export async function startTests(from?: Resume): Promise<void> {
  if (run().phase === "running" || !session().context?.plan) return;
  await ensureRecording();
  const pointId = run().selectedPointId ?? `point-here-${Date.now()}`;
  halted = false;
  patch({
    phase: "running",
    selectedPointId: pointId,
    lostAt: null,
    justDone: null,
  });
  const outcome = await runAt(pointId, from);
  if (outcome !== "done") return patch({ running: null });
  const next = nextPoint(
    session().context?.points ?? [],
    run().results,
    testsOf(),
  );
  patch({
    phase: "ready",
    running: null,
    justDone: pointId,
    selectedPointId: next?.id ?? pointId,
  });
}

export function armTests(): void {
  halted = false;
}

export function stopTests(): void {
  halted = true;
  stopCurrent();
}
// K5's test runs: the script at the selected point in order, each result saved as it ends, a stop, a lost signal and the next point.
