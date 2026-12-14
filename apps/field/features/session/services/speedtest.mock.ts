import { problemFixtures } from "@/lib/mock/problem.fixtures";
import { currentScenario } from "@/lib/mock/scenario-store";
import { ProblemError } from "@/lib/http/problem";

import { LIVE_FIGURES, SCRIPT_SECONDS } from "../mocks/tests.fixtures";
import type { StopReason } from "../schemas/results";
import type { TestKind } from "../schemas/session";
import { currentVariant } from "./variant.mock";

export type TestProgress = {
  elapsed_s: number;
  duration_s: number;
  live_value: number | null;
};

export type TestOutcome = {
  state: "done" | "stopped";
  value: number | null;
  jitter_ms: number | null;
  stop_reason: StopReason | null;
};

export type TestHandle = { stop: () => void; done: Promise<TestOutcome> };

export type TestRequest = {
  kind: TestKind;
  fromSecond?: number;
  onProgress: (progress: TestProgress) => void;
};

const pace = { ms: 1000 };

export function setSpeedTestPace(ms: number): void {
  pace.ms = ms;
}

function stopped(reason: StopReason): TestOutcome {
  return {
    state: "stopped",
    value: null,
    jitter_ms: null,
    stop_reason: reason,
  };
}

function liveValue(kind: TestKind, elapsed: number): number {
  const figure = LIVE_FIGURES[kind].value;
  const share = 0.85 + (0.15 * elapsed) / SCRIPT_SECONDS[kind];
  return Math.round(figure * share * 10) / 10;
}

function failureNow(): TestOutcome | null {
  if (currentScenario() === "offline") return stopped("no_connection");
  if (currentVariant() === "serverDown") return stopped("server_unreachable");
  return null;
}

export function runSpeedTest({
  kind,
  fromSecond = 0,
  onProgress,
}: TestRequest): TestHandle {
  const duration = SCRIPT_SECONDS[kind];
  let timer: ReturnType<typeof setTimeout> | undefined;
  let finish: (outcome: TestOutcome) => void = () => undefined;
  const done = new Promise<TestOutcome>((resolve, reject) => {
    if (currentScenario() === "error")
      return reject(new ProblemError(problemFixtures.serverError));
    finish = (outcome) => {
      clearTimeout(timer);
      resolve(outcome);
    };
    const early = failureNow();
    if (early) return void (timer = setTimeout(() => finish(early), pace.ms));
    let elapsed = fromSecond;
    const tick = () => {
      elapsed += 1;
      onProgress({
        elapsed_s: elapsed,
        duration_s: duration,
        live_value: liveValue(kind, elapsed),
      });
      if (elapsed < duration) return void (timer = setTimeout(tick, pace.ms));
      const figures = LIVE_FIGURES[kind];
      finish({
        state: "done",
        value: figures.value,
        jitter_ms: figures.jitter,
        stop_reason: null,
      });
    };
    timer = setTimeout(tick, pace.ms);
  });
  return { stop: () => finish(stopped("stopped_by_you")), done };
}
// The speed test on mock data: each test ticks once a second to its fixture figure, or stops with a reason.
