import { afterEach, describe, expect, it, vi } from "vitest";

import { isAppError, onSessionLost } from "@/lib/errors";
import { type FakeAdapter, installFakeAdapter } from "@/lib/http/fake-adapter";

import { meFixtures } from "../mocks/me.fixtures";
import {
  EXPIRES_HEADER,
  LIMIT_HEADER,
  sessionService,
} from "./session-service.http";

const EXPIRES = "2026-11-17T06:10:00Z";
const LIMIT = "2026-11-17T16:55:00Z";

let fake: FakeAdapter | null = null;

afterEach(() => {
  fake?.restore();
  fake = null;
});

describe("the live session service (06 §5, 06 Q7)", () => {
  it("reads GET /v1/me with its end times from the session headers", async () => {
    fake = installFakeAdapter(() => ({
      status: 200,
      data: meFixtures.twoWorkspaces,
      headers: { [EXPIRES_HEADER]: EXPIRES, [LIMIT_HEADER]: LIMIT },
    }));
    const snapshot = await sessionService.getMe();
    expect(fake.requests[0]?.url).toBe("/v1/me");
    expect(fake.requests[0]?.method).toBe("get");
    expect(snapshot.me).toEqual(meFixtures.twoWorkspaces);
    expect(snapshot.expiresAt).toBe(Date.parse(EXPIRES));
    expect(snapshot.limitAt).toBe(Date.parse(LIMIT));
  });

  it("holds no end time when the headers are missing", async () => {
    fake = installFakeAdapter(() => ({
      status: 200,
      data: meFixtures.twoWorkspaces,
    }));
    const snapshot = await sessionService.getMe();
    expect(snapshot.expiresAt).toBeNull();
    expect(snapshot.limitAt).toBeNull();
  });

  it("fails as a defect when the answer breaks the contract", async () => {
    fake = installFakeAdapter(() => ({ status: 200, data: { user: {} } }));
    const failure: unknown = await sessionService.getMe().catch((e) => e);
    expect(isAppError(failure) && failure.kind).toBe("defect");
  });

  it("fails as a session error on a 401 and tells the session's listeners", async () => {
    const lost = vi.fn();
    const stop = onSessionLost(lost);
    fake = installFakeAdapter(() => ({
      status: 401,
      data: {
        type: "/problems/unauthorized",
        title: "Signed out",
        status: 401,
      },
    }));
    const failure: unknown = await sessionService.getMe().catch((e) => e);
    stop();
    expect(isAppError(failure) && failure.kind).toBe("session");
    expect(lost).toHaveBeenCalledOnce();
  });

  it("sends the active mark to the session handler and reads the new times", async () => {
    fake = installFakeAdapter(() => ({
      status: 204,
      headers: { [EXPIRES_HEADER]: EXPIRES, [LIMIT_HEADER]: LIMIT },
    }));
    const times = await sessionService.markActive();
    expect(fake.requests[0]?.url).toBe("/session/active");
    expect(fake.requests[0]?.method).toBe("post");
    expect(times.expiresAt).toBe(Date.parse(EXPIRES));
  });

  it("signs out through the session handler", async () => {
    fake = installFakeAdapter(() => ({ status: 204 }));
    await sessionService.signOut();
    expect(fake.requests[0]?.url).toBe("/session/sign-out");
  });
});
// Contract test of the live session service against a fake Axios adapter: /v1/me parsed, its headers, a defect, a 401 and its signal.
