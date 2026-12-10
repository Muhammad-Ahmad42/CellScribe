import { emitMockLiveEvent } from "@/lib/realtime/mocks";

import { OWN } from "./run-forms";
import { attemptRunId } from "./run-ids";

export const WALK_MS = 1500;
const FIRST = OWN.indexOf("classifying");

export interface Walk {
  attempt: number;
  startedAt: string;
  position: number;
  finishedAt: string | null;
}

const walks = new Map<string, Walk>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const listeners = new Set<() => void>();

export const walkOf = (emailId: string): Walk | null =>
  walks.get(emailId) ?? null;

function raise(emailId: string, walk: Walk) {
  const version = String(walk.position);
  const runId = attemptRunId(emailId, walk.attempt);
  emitMockLiveEvent({
    type: "reply.updated",
    resource_type: "agent_run",
    resource_id: runId,
    version,
  });
  if (walk.finishedAt) {
    emitMockLiveEvent({
      type: "reply.updated",
      resource_type: "reply",
      resource_id: emailId,
      version,
    });
  }
  for (const listener of [...listeners]) listener();
}

function tick(emailId: string, walk: Walk) {
  walk.position += 1;
  if (walk.position >= OWN.length - 1) {
    walk.position = OWN.length - 1;
    walk.finishedAt = new Date().toISOString();
  }
  raise(emailId, walk);
  schedule(emailId, walk);
}

function schedule(emailId: string, walk: Walk) {
  clearTimeout(timers.get(emailId));
  if (walk.finishedAt) return;
  timers.set(
    emailId,
    setTimeout(() => tick(emailId, walk), WALK_MS),
  );
}

export function startWalk(emailId: string, attempt: number, from?: number) {
  const startedAt = new Date().toISOString();
  const walk: Walk = {
    attempt,
    startedAt,
    position: from ?? FIRST,
    finishedAt: null,
  };
  walks.set(emailId, walk);
  raise(emailId, walk);
  schedule(emailId, walk);
}

export function subscribeWalks(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function resetWalks() {
  for (const timer of timers.values()) clearTimeout(timer);
  timers.clear();
  walks.clear();
}
// Mock only: a run that moves on step by step, each step ending with a reply.updated event, started by a run again or a processing email.
