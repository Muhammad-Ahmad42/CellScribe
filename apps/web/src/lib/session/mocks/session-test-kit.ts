import { vi } from "vitest";

import type {
  Me,
  SessionService,
  SessionSnapshot,
  SessionTimes,
} from "../services/session-service";
import { systemClock } from "../session-clock";
import { createSessionStore } from "../session-store";
import { IDLE_MS, LIMIT_MS } from "@/config/session";
import type { SessionData, SessionStore } from "../session-types";
import { meFixtures } from "./me.fixtures";

export interface FakeSession {
  service: {
    getMe: ReturnType<typeof vi.fn<SessionService["getMe"]>>;
    markActive: ReturnType<typeof vi.fn<SessionService["markActive"]>>;
    signOut: ReturnType<typeof vi.fn<SessionService["signOut"]>>;
  };
  limitAt: number;
}

export function fakeSession(me: Me = meFixtures.twoWorkspaces): FakeSession {
  const limitAt = Date.now() + LIMIT_MS;
  const times = (): SessionTimes => ({
    expiresAt: Date.now() + IDLE_MS,
    limitAt,
  });
  const snapshot = (): SessionSnapshot => ({ me, ...times() });
  return {
    limitAt,
    service: {
      getMe: vi.fn<SessionService["getMe"]>(async () => snapshot()),
      markActive: vi.fn<SessionService["markActive"]>(async () => times()),
      signOut: vi.fn<SessionService["signOut"]>(async () => undefined),
    },
  };
}

export function storeWith(
  fake: FakeSession,
  initial?: Partial<SessionData>,
): SessionStore {
  return createSessionStore(
    { service: fake.service, clock: systemClock },
    initial,
  );
}

export function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  let reject: (reason: unknown) => void = () => undefined;
  const promise = new Promise<T>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}
// Test kit for the session: a fake service on the real clock (fake timers drive it), a store on it, and a deferred answer.
