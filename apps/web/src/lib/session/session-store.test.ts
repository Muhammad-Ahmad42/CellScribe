import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { appError } from "@/lib/errors";

import { meFixtures } from "./mocks/me.fixtures";
import { deferred, fakeSession, storeWith } from "./mocks/session-test-kit";
import type { SessionSnapshot } from "./services/session-service";
import { IDLE_MS, SECOND_MS } from "@/config/session";

const NOW = Date.parse("2026-11-17T05:40:00Z");
const lost = appError("session", { status: 401 });
const down = appError("unavailable", { status: 503 });

beforeEach(() => vi.useFakeTimers({ now: NOW }));
afterEach(() => vi.useRealTimers());

describe("the session store's reads (C1 §8)", () => {
  it("starts loading and becomes ready with /v1/me and both end times", async () => {
    const fake = fakeSession();
    const store = storeWith(fake);
    expect(store.getState().status).toBe("loading");
    await store.getState().load();
    expect(store.getState()).toMatchObject({
      status: "ready",
      me: meFixtures.twoWorkspaces,
      expiresAt: NOW + IDLE_MS,
      limitAt: fake.limitAt,
      error: null,
    });
  });

  it("drops a repeated load while one is still running", async () => {
    const fake = fakeSession();
    const answer = deferred<SessionSnapshot>();
    fake.service.getMe.mockReturnValueOnce(answer.promise);
    const store = storeWith(fake);
    const first = store.getState().load();
    const second = store.getState().load();
    answer.resolve({ me: meFixtures.twoWorkspaces, expiresAt: 1, limitAt: 2 });
    await Promise.all([first, second]);
    expect(fake.service.getMe).toHaveBeenCalledOnce();
  });

  it("shows the error state, then retries into ready", async () => {
    const fake = fakeSession();
    fake.service.getMe.mockRejectedValueOnce(down);
    const store = storeWith(fake);
    await store.getState().load();
    expect(store.getState()).toMatchObject({ status: "error", error: down });
    await store.getState().retry();
    expect(store.getState().status).toBe("ready");
  });

  it("ends the session as lost on a 401", async () => {
    const fake = fakeSession();
    fake.service.getMe.mockRejectedValueOnce(lost);
    const store = storeWith(fake);
    await store.getState().load();
    expect(store.getState()).toMatchObject({
      status: "expired",
      reason: "lost",
    });
  });

  it("keeps /v1/me when a background refresh fails", async () => {
    const fake = fakeSession();
    const store = storeWith(fake);
    await store.getState().load();
    fake.service.getMe.mockRejectedValueOnce(down);
    await store.getState().refresh();
    expect(store.getState()).toMatchObject({
      status: "ready",
      me: meFixtures.twoWorkspaces,
      error: down,
    });
  });

  it("ignores an answer that arrives after the session ended", async () => {
    const fake = fakeSession();
    const answer = deferred<SessionSnapshot>();
    fake.service.getMe.mockReturnValueOnce(answer.promise);
    const store = storeWith(fake);
    const loading = store.getState().load();
    store.getState().expire("idle");
    answer.resolve({ me: meFixtures.twoWorkspaces, expiresAt: 1, limitAt: 2 });
    await loading;
    expect(store.getState()).toMatchObject({ status: "expired", me: null });
  });

  it("checks the session for the stream: good, down, or ended", async () => {
    const fake = fakeSession();
    const store = storeWith(fake);
    await store.getState().load();
    expect(await store.getState().check()).toBe(true);
    fake.service.getMe.mockRejectedValueOnce(down);
    expect(await store.getState().check()).toBe(false);
    fake.service.getMe.mockRejectedValueOnce(lost);
    expect(await store.getState().check()).toBe(false);
    expect(store.getState().status).toBe("expired");
  });

  it("keeps the first reason when the session ends twice", () => {
    const store = storeWith(fakeSession());
    store.getState().expire("limit");
    store.getState().expire("lost");
    expect(store.getState().reason).toBe("limit");
  });
});

describe("the session store's marks (06 §5, O14)", () => {
  it("sends the active mark at most once a minute", async () => {
    const fake = fakeSession();
    const store = storeWith(fake);
    await store.getState().load();
    await store.getState().markActive();
    await store.getState().markActive();
    expect(fake.service.markActive).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(60 * SECOND_MS);
    await store.getState().markActive();
    expect(fake.service.markActive).toHaveBeenCalledTimes(2);
    expect(store.getState().expiresAt).toBe(NOW + 60 * SECOND_MS + IDLE_MS);
  });

  it("lets activity no longer renew once the warning shows", async () => {
    const fake = fakeSession();
    const store = storeWith(fake, { status: "ready", expiresAt: NOW + 90_000 });
    await store.getState().markActive();
    expect(fake.service.markActive).not.toHaveBeenCalled();
  });

  it("renews from O14 and goes back to idle", async () => {
    const fake = fakeSession();
    const store = storeWith(fake, { status: "ready", expiresAt: NOW + 90_000 });
    const renewing = store.getState().renew();
    expect(store.getState().renewal.status).toBe("renewing");
    await renewing;
    expect(store.getState().renewal).toEqual({ status: "idle", error: null });
    expect(store.getState().expiresAt).toBe(NOW + IDLE_MS);
  });

  it("reports a failed renewal and keeps counting", async () => {
    const fake = fakeSession();
    fake.service.markActive.mockRejectedValueOnce(down);
    const store = storeWith(fake, { status: "ready", expiresAt: NOW + 90_000 });
    await store.getState().renew();
    expect(store.getState().renewal).toEqual({ status: "failed", error: down });
    expect(store.getState().expiresAt).toBe(NOW + 90_000);
  });

  it("ends the session as lost when the renewal answers 401", async () => {
    const fake = fakeSession();
    fake.service.markActive.mockRejectedValueOnce(lost);
    const store = storeWith(fake, { status: "ready", expiresAt: NOW + 90_000 });
    await store.getState().renew();
    expect(store.getState()).toMatchObject({
      status: "expired",
      reason: "lost",
    });
  });

  it("raises a failed sign-out as an AppError for the caller's toast", async () => {
    const fake = fakeSession();
    fake.service.signOut.mockRejectedValueOnce(new Error("offline"));
    const store = storeWith(fake, { status: "ready" });
    await expect(store.getState().signOut()).rejects.toMatchObject({
      kind: "defect",
    });
    expect(store.getState().status).toBe("ready");
  });

  it("ends the session as signed out, with no person and no clocks", async () => {
    const fake = fakeSession();
    const store = storeWith(fake);
    await store.getState().load();
    await store.getState().signOut();
    expect(store.getState()).toMatchObject({
      status: "expired",
      reason: "signed_out",
      me: null,
      expiresAt: null,
      limitAt: null,
    });
  });
});
// Unit tests of the session store: load, a repeated load dropped, error and retry, a 401, refresh, active marks, renewal, sign-out.
