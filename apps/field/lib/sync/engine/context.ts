import { ProblemError } from "@/lib/http/problem";

export type DeviceFacts = { model: string; os: string; app_version: string };

export type EngineContext = {
  workspaceId: () => string | null;
  device: () => DeviceFacts;
  now: () => Date;
  random: () => number;
};

let context: EngineContext = {
  workspaceId: () => null,
  device: () => ({
    model: "Unknown phone",
    os: "Android",
    app_version: "0.0.0",
  }),
  now: () => new Date(),
  random: Math.random,
};

export function configureSyncEngine(next: Partial<EngineContext>): void {
  context = { ...context, ...next };
}

export function engineContext(): EngineContext {
  return context;
}

export function requireWorkspace(): string {
  const workspaceId = context.workspaceId();
  if (!workspaceId)
    throw new ProblemError({
      type: "/problems/not-enrolled",
      title: "This phone isn't enrolled",
      status: 0,
    });
  return workspaceId;
}
// What the sync engine needs from outside: the workspace of the enrolled phone, the clock and a random source, set once at start.
