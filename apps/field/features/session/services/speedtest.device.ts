import { requireOptionalNativeModule } from "expo";

import { ProblemError } from "@/lib/http/problem";

import type { TestHandle, TestOutcome, TestRequest } from "./speedtest.mock";

type Subscription = { remove: () => void };

type SpeedTestModule = {
  run: (kind: string) => Promise<TestOutcome>;
  cancel: () => void;
  addListener: (
    event: "progress",
    handler: (payload: {
      elapsed_s: number;
      duration_s: number;
      live_value: number | null;
    }) => void,
  ) => Subscription;
};

const speedtest = requireOptionalNativeModule<SpeedTestModule>(
  "CellScribeSpeedTest",
);

export function setSpeedTestPace(): void {}

export function runSpeedTest({ kind, onProgress }: TestRequest): TestHandle {
  if (!speedtest) {
    const missing = new ProblemError({
      type: "/problems/speed-test-unavailable",
      title: "Speed test unavailable",
      status: 0,
    });
    return { stop: () => undefined, done: Promise.reject(missing) };
  }
  const progress = speedtest.addListener("progress", onProgress);
  const done = speedtest.run(kind).finally(() => progress.remove());
  return { stop: () => speedtest.cancel(), done };
}
// The speed test on the phone: the future Kotlin LibreSpeed module's run, cancel and progress events, behind the mock's signatures.
