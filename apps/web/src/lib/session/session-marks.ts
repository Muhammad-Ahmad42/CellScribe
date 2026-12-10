import { type AppError, asAppError } from "@/lib/errors";

import type { SessionTimes } from "./services/session-service";
import { readSessionClock, type SessionEndReason } from "./session-clock";
import {
  IDLE_RENEWAL,
  type SessionActions,
  type SessionDeps,
  type SessionGet,
  type SessionSet,
  type SessionState,
} from "./session-types";
import { ACTIVE_MARK_INTERVAL_MS } from "@/config/session";

const SIGNED_OUT = {
  status: "expired",
  reason: "signed_out",
  me: null,
  expiresAt: null,
  limitAt: null,
} as const;

type Marks = Pick<
  SessionActions,
  "markActive" | "renew" | "signOut" | "expire" | "tick"
>;

interface MarkContext {
  deps: SessionDeps;
  set: SessionSet;
  get: SessionGet;
  lastMarkAt: number;
}

function apply(
  context: MarkContext,
  times: SessionTimes,
  extra: Partial<SessionState> = {},
) {
  if (context.get().status !== "ready") return;
  context.set({ ...times, ...extra, now: context.deps.clock.now() });
}

function unlessLost(context: MarkContext, failure: unknown): AppError | null {
  const error = asAppError(failure);
  if (error.kind !== "session") return error;
  context.get().expire("lost");
  return null;
}

async function markActive(context: MarkContext) {
  const state = context.get();
  const now = context.deps.clock.now();
  if (state.status !== "ready") return;
  if (now - context.lastMarkAt < ACTIVE_MARK_INTERVAL_MS) return;
  if (readSessionClock(state, now).form !== "none") return;
  context.lastMarkAt = now;
  try {
    apply(context, await context.deps.service.markActive());
  } catch (failure) {
    unlessLost(context, failure);
  }
}

async function renew(context: MarkContext) {
  const { status, renewal } = context.get();
  if (status !== "ready" || renewal.status === "renewing") return;
  context.set({ renewal: { status: "renewing", error: null } });
  try {
    const times = await context.deps.service.markActive();
    context.lastMarkAt = context.deps.clock.now();
    apply(context, times, { renewal: IDLE_RENEWAL });
  } catch (failure) {
    const error = unlessLost(context, failure);
    if (error) context.set({ renewal: { status: "failed", error } });
  }
}

async function signOut({ deps, set }: MarkContext) {
  try {
    await deps.service.signOut();
  } catch (failure) {
    throw asAppError(failure);
  }
  set({ ...SIGNED_OUT, renewal: IDLE_RENEWAL });
}

function expire({ get, set }: MarkContext, reason: SessionEndReason) {
  if (get().status === "expired") return;
  set({ status: "expired", reason, renewal: IDLE_RENEWAL });
}

export function createSessionMarks(
  deps: SessionDeps,
  set: MarkContext["set"],
  get: MarkContext["get"],
): Marks {
  const context: MarkContext = { deps, set, get, lastMarkAt: -Infinity };
  return {
    markActive: () => markActive(context),
    renew: () => renew(context),
    signOut: () => signOut(context),
    expire: (reason) => expire(context, reason),
    tick: () => set({ now: deps.clock.now() }),
  };
}
// The session store's marks: activity moves the idle clock at most once a minute, O14 renews, sign-out ends it, and expiry.
