import { asAppError } from "@/lib/errors";

import type { SessionSnapshot } from "./services/session-service";
import type {
  SessionActions,
  SessionDeps,
  SessionGet,
  SessionSet,
} from "./session-types";

type Loads = Pick<SessionActions, "load" | "retry" | "refresh" | "check">;

interface LoadContext {
  deps: SessionDeps;
  set: SessionSet;
  get: SessionGet;
  inflight: Promise<void> | null;
}

function settle(context: LoadContext, snapshot: SessionSnapshot) {
  if (context.get().status === "expired") return;
  const { me, expiresAt, limitAt } = snapshot;
  const now = context.deps.clock.now();
  context.set({ status: "ready", me, expiresAt, limitAt, error: null, now });
}

function fail(context: LoadContext, failure: unknown, keepData: boolean) {
  const error = asAppError(failure);
  if (error.kind === "session") return context.get().expire("lost");
  if (context.get().status === "expired") return;
  context.set(keepData ? { error } : { status: "error", error });
}

function run(context: LoadContext, keepData: boolean): Promise<void> {
  if (context.inflight) return context.inflight;
  if (context.get().status === "expired") return Promise.resolve();
  if (!keepData) context.set({ status: "loading", error: null });
  context.inflight = context.deps.service
    .getMe()
    .then(
      (snapshot) => settle(context, snapshot),
      (failure: unknown) => fail(context, failure, keepData),
    )
    .finally(() => {
      context.inflight = null;
    });
  return context.inflight;
}

async function check(context: LoadContext): Promise<boolean> {
  await run(context, context.get().me !== null);
  const { status, error } = context.get();
  return status === "ready" && error === null;
}

export function createSessionLoads(
  deps: SessionDeps,
  set: SessionSet,
  get: SessionGet,
): Loads {
  const context: LoadContext = { deps, set, get, inflight: null };
  return {
    load: () =>
      get().status === "ready" ? Promise.resolve() : run(context, false),
    retry: () => run(context, false),
    refresh: () => run(context, get().me !== null),
    check: () => check(context),
  };
}
// The session store's reads of /v1/me: load once, retry, refresh in the background, check the session; a 401 ends it.
