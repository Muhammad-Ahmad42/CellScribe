import { requireOptionalNativeModule } from "expo";
import { z } from "zod";

import { ProblemError } from "@/lib/http/problem";

import { STOP_REASONS } from "../schemas/results";
import type {
  TestHandle,
  TestOutcome,
  TestProgress,
  TestRequest,
} from "./speedtest.mock";

type Subscription = { remove: () => void };

export type SpeedTestModule = {
  run: (kind: string, server: string, token: string | null) => Promise<unknown>;
  cancel: () => void;
  addListener: (
    event: "progress",
    handler: (payload: TestProgress) => void,
  ) => Subscription;
};

export type SpeedTestServer = {
  url: string;
  token: string | null;
  expires_at: string | null;
};

const outcomeSchema = z.object({
  state: z.enum(["done", "stopped"]),
  value: z.number().nullable(),
  jitter_ms: z.number().nullable(),
  stop_reason: z.enum(STOP_REASONS).nullable(),
});

const server: { current: SpeedTestServer | null } = {
  current: process.env.EXPO_PUBLIC_SPEEDTEST_SERVER
    ? {
        url: process.env.EXPO_PUBLIC_SPEEDTEST_SERVER,
        token: null,
        expires_at: null,
      }
    : null,
};

let renewPass: () => Promise<void> = () => Promise.resolve();

const native = requireOptionalNativeModule<SpeedTestModule>(
  "CellScribeSpeedTest",
);

export function configureSpeedTest(next: SpeedTestServer | null): void {
  server.current = next;
}

export function onExpiredPass(renew: () => Promise<void>): void {
  renewPass = renew;
}

export const currentSpeedTestServer = (): SpeedTestServer | null =>
  server.current;

export const isPassExpired = (
  target: SpeedTestServer,
  now: number = Date.now(),
): boolean =>
  target.expires_at !== null && Date.parse(target.expires_at) <= now;

export async function freshSpeedTestServer(): Promise<SpeedTestServer | null> {
  const target = server.current;
  if (target && isPassExpired(target)) await renewPass();
  return server.current;
}

export function setSpeedTestPace(): void {}

const NO_SERVER: TestOutcome = {
  state: "stopped",
  value: null,
  jitter_ms: null,
  stop_reason: "server_unreachable",
};

export function runSpeedTestOn(
  module: SpeedTestModule | null,
  target: SpeedTestServer | null,
  { kind, onProgress }: TestRequest,
): TestHandle {
  if (!module) {
    const missing = new ProblemError({
      type: "/problems/speed-test-unavailable",
      title: "Speed test unavailable",
      status: 0,
    });
    return { stop: () => undefined, done: Promise.reject(missing) };
  }
  if (!target)
    return { stop: () => undefined, done: Promise.resolve(NO_SERVER) };
  const progress = module.addListener("progress", onProgress);
  const done = module
    .run(kind, target.url, target.token)
    .then((outcome): TestOutcome => outcomeSchema.parse(outcome))
    .finally(() => progress.remove());
  return { stop: () => module.cancel(), done };
}

export function runFreshSpeedTest(
  module: SpeedTestModule | null,
  request: TestRequest,
): TestHandle {
  let handle: TestHandle | null = null;
  let stopped = false;
  const done = freshSpeedTestServer().then((target) => {
    handle = runSpeedTestOn(module, target, request);
    if (stopped) handle.stop();
    return handle.done;
  });
  const stop = () => {
    stopped = true;
    handle?.stop();
  };
  return { stop, done };
}

export const runSpeedTest = (request: TestRequest): TestHandle =>
  runFreshSpeedTest(native, request);
// The speed test on the phone: the Kotlin module's run, cancel and progress on the configured server, its pass renewed first if expired.
