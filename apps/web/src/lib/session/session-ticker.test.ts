import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fakeSession, storeWith } from "./mocks/session-test-kit";
import { readSessionClock, type SessionClock } from "./session-clock";
import { startSessionTicker } from "./session-ticker";
import type { SessionStore } from "./session-types";

const NOW = Date.parse("2026-11-17T05:40:00Z");
const MINUTE = 60_000;

const readingOf = (store: SessionStore) =>
  readSessionClock(store.getState(), store.getState().now);

let stop: (() => void) | null = null;

beforeEach(() => vi.useFakeTimers({ now: NOW }));
afterEach(() => {
  stop?.();
  stop = null;
  vi.useRealTimers();
});

function ticking(initial: Parameters<typeof storeWith>[1]) {
  const store = storeWith(fakeSession(), { status: "ready", ...initial });
  stop = startSessionTicker(store, {
    now: () => Date.now(),
    setTimeout: (run, delay) => setTimeout(run, delay),
    clearTimeout: (handle) => clearTimeout(handle as number),
  } satisfies SessionClock);
  return store;
}

describe("the session ticker (O14 §3)", () => {
  it("opens the warning at 2:00 and does not tick before it", () => {
    const store = ticking({ expiresAt: NOW + 30 * MINUTE });
    const before = store.getState().now;
    vi.advanceTimersByTime(28 * MINUTE - 1);
    expect(readingOf(store).form).toBe("none");
    expect(store.getState().now).toBe(before);
    vi.advanceTimersByTime(1);
    expect(readingOf(store)).toMatchObject({
      form: "warning",
      secondsLeft: 120,
    });
  });

  it("counts down each second from the session's end", () => {
    const store = ticking({ expiresAt: NOW + 2 * MINUTE });
    expect(readingOf(store).secondsLeft).toBe(120);
    vi.advanceTimersByTime(55_000);
    expect(readingOf(store).secondsLeft).toBe(65);
  });

  it("ends the session as idle at 0:00", () => {
    const store = ticking({ expiresAt: NOW + 2 * MINUTE });
    vi.advanceTimersByTime(2 * MINUTE);
    expect(store.getState()).toMatchObject({
      status: "expired",
      reason: "idle",
    });
  });

  it("ends the session as limit when the 12-hour limit comes first", () => {
    const store = ticking({
      expiresAt: NOW + 30 * MINUTE,
      limitAt: NOW + MINUTE,
    });
    expect(readingOf(store).form).toBe("limit");
    vi.advanceTimersByTime(MINUTE);
    expect(store.getState()).toMatchObject({
      status: "expired",
      reason: "limit",
    });
  });

  it("closes the warning when a renewal moves the end", () => {
    const store = ticking({ expiresAt: NOW + MINUTE });
    expect(readingOf(store).form).toBe("warning");
    store.setState({ expiresAt: NOW + 30 * MINUTE, now: Date.now() });
    expect(readingOf(store).form).toBe("none");
    vi.advanceTimersByTime(5 * MINUTE);
    expect(store.getState().status).toBe("ready");
  });

  it("stops ticking once stopped", () => {
    const store = ticking({ expiresAt: NOW + MINUTE });
    stop?.();
    stop = null;
    vi.advanceTimersByTime(2 * MINUTE);
    expect(store.getState().status).toBe("ready");
  });
});
// Unit tests of the session ticker on fake timers: the 2:00 warning, the count, the idle and limit ends, a renewal, a stop.
