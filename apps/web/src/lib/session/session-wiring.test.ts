import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { appError, signalFailure } from "@/lib/errors";

import { fakeSession, storeWith } from "./mocks/session-test-kit";
import { systemClock } from "./session-clock";
import { connectSession, isMeRequest } from "./session-wiring";

const NOW = Date.parse("2026-11-17T05:40:00Z");

let stop: (() => void) | null = null;

beforeEach(() => vi.useFakeTimers({ now: NOW }));
afterEach(() => {
  stop?.();
  stop = null;
  vi.useRealTimers();
});

async function connected() {
  const fake = fakeSession();
  const listeners = new Set<() => void>();
  const service = {
    ...fake.service,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  const store = storeWith({ ...fake, service });
  await store.getState().load();
  stop = connectSession(store, { service, clock: systemClock });
  const changeControls = () => listeners.forEach((listener) => listener());
  return { fake, store, changeControls };
}

describe("connecting the session store (06 §5, §6.2)", () => {
  it("ends the session as lost when any call answers 401", async () => {
    const { store } = await connected();
    signalFailure(appError("session"), {
      url: "/v1/reports",
      method: "get",
      source: null,
    });
    expect(store.getState()).toMatchObject({
      status: "expired",
      reason: "lost",
    });
  });

  it("refreshes /v1/me after a 403 elsewhere", async () => {
    const { fake } = await connected();
    signalFailure(appError("permission"), {
      url: "/v1/x",
      method: "post",
      source: null,
    });
    expect(fake.service.getMe).toHaveBeenCalledTimes(2);
  });

  it("never refreshes /v1/me after a 403 on /v1/me itself", async () => {
    const { fake } = await connected();
    signalFailure(appError("permission"), {
      url: "/v1/me",
      method: "get",
      source: null,
    });
    expect(fake.service.getMe).toHaveBeenCalledOnce();
    const context = { method: "get", source: null };
    expect(isMeRequest({ ...context, url: "/v1/me?x=1" })).toBe(true);
    expect(isMeRequest({ ...context, url: "/v1/members" })).toBe(false);
    expect(isMeRequest({ url: null, method: null, source: "session" })).toBe(
      true,
    );
  });

  it("refreshes when the service says its answer changed", async () => {
    const { fake, changeControls } = await connected();
    changeControls();
    expect(fake.service.getMe).toHaveBeenCalledTimes(2);
  });

  it("never counts a key press that code dispatched as activity", async () => {
    const { fake } = await connected();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "a" }));
    expect(fake.service.markActive).not.toHaveBeenCalled();
  });

  it("stops listening once disconnected", async () => {
    const { fake } = await connected();
    stop?.();
    stop = null;
    signalFailure(appError("permission"), {
      url: "/v1/x",
      method: "get",
      source: null,
    });
    expect(fake.service.getMe).toHaveBeenCalledOnce();
  });
});
// Unit tests of the session wiring: a 401 ends it, a 403 refreshes /v1/me without a loop, control changes, no fake activity, disconnect.
