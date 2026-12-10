import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { isAppError } from "@/lib/errors";
import { MOCK_SLOW_MS } from "@/lib/mock";
import {
  DEFAULT_CONTROLS,
  type Scenario,
  setMockControls,
} from "@/lib/mock/controls";

import { meFixtures } from "../mocks/me.fixtures";
import {
  AT_LIMIT_VARIANT,
  resetMockSession,
} from "../mocks/mock-session-times";
import { SOUTH } from "../mocks/mock-directory";
import { IDLE_MS, LIMIT_MS, SECOND_MS } from "@/config/session";
import { sessionService } from "./session-service.mock";

const NOW = Date.parse("2026-11-17T05:40:00Z");

const scenario = (name: Scenario) => setMockControls({ scenario: name });

describe("the mock session service (06 §5)", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
    resetMockSession();
  });

  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.useRealTimers();
  });

  it("answers twoWorkspaces with a 30-minute idle end and a 12-hour limit by default", async () => {
    const snapshot = await sessionService.getMe();
    expect(snapshot.me).toEqual(meFixtures.twoWorkspaces);
    expect(snapshot.expiresAt).toBe(NOW + IDLE_MS);
    expect(snapshot.limitAt).toBe(NOW + LIMIT_MS);
  });

  it.each(["empty", "partial", "stale"] as const)(
    "answers the default under the %s scenario, which /v1/me does not have",
    async (name) => {
      scenario(name);
      expect((await sessionService.getMe()).me).toEqual(
        meFixtures.twoWorkspaces,
      );
    },
  );

  it("answers after a delay under the slow scenario", async () => {
    scenario("slow");
    const answer = vi.fn();
    void sessionService.getMe().then(answer);
    await vi.advanceTimersByTimeAsync(MOCK_SLOW_MS - 1);
    expect(answer).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(answer).toHaveBeenCalledOnce();
  });

  it("fails with an unavailable AppError under the error scenario", async () => {
    scenario("error");
    const failure: unknown = await sessionService.getMe().catch((e) => e);
    expect(isAppError(failure) && failure.kind).toBe("unavailable");
  });

  it("answers with no capabilities under the no permission scenario (C1 §8)", async () => {
    scenario("no_permission");
    const { me } = await sessionService.getMe();
    expect(me.workspaces).toHaveLength(2);
    for (const holder of [...me.workspaces, ...me.organisations]) {
      expect(holder.capabilities).toEqual([]);
    }
    await expect(sessionService.markActive()).resolves.toMatchObject({
      limitAt: NOW + LIMIT_MS,
    });
  });

  it("builds /v1/me from the toolbar's role preset, workspace and release", async () => {
    setMockControls({
      rolePreset: "engineer",
      workspaceId: SOUTH.id,
      release: "mvp",
    });
    const { me } = await sessionService.getMe();
    expect(me.workspaces.map(({ role }) => role)).toEqual([
      "Viewer",
      "Engineer",
    ]);
    expect(me.workspaces[1]?.flags.web_workspace).toBe(false);
  });

  it("brings the end close when the toolbar sets sessionEndsInSeconds", async () => {
    await sessionService.getMe();
    setMockControls({ sessionEndsInSeconds: 120 });
    const { expiresAt, limitAt } = await sessionService.getMe();
    expect(expiresAt).toBe(NOW + 120 * SECOND_MS);
    expect(limitAt).toBe(NOW + LIMIT_MS);
  });

  it("puts the limit at the end too under the atLimit variant", async () => {
    setMockControls({
      sessionEndsInSeconds: 90,
      variants: { session: AT_LIMIT_VARIANT },
    });
    const { expiresAt, limitAt } = await sessionService.getMe();
    expect(limitAt).toBe(expiresAt);
  });

  it("renews the idle end on an active mark, never past the limit", async () => {
    setMockControls({ sessionEndsInSeconds: 60 });
    await sessionService.getMe();
    vi.advanceTimersByTime(10 * SECOND_MS);
    const times = await sessionService.markActive();
    expect(times.expiresAt).toBe(NOW + 10 * SECOND_MS + IDLE_MS);
  });

  it("signs out under any scenario, so the error state's Sign out works", async () => {
    scenario("error");
    await expect(sessionService.signOut()).resolves.toBeUndefined();
  });

  it.each([
    ["oneWorkspace", 1],
    ["manyWorkspaces", 12],
    ["noMembership", 0],
  ] as const)("answers the %s session variant", async (variant, count) => {
    setMockControls({ variants: { session: variant } });
    const { me } = await sessionService.getMe();
    expect(me).toEqual(meFixtures[variant]);
    expect(me.workspaces).toHaveLength(count);
  });

  it("tells its subscriber when a toolbar control changes", () => {
    const listener = vi.fn();
    const stop = sessionService.subscribe?.(listener);
    setMockControls({ rolePreset: "viewer" });
    expect(listener).toHaveBeenCalledOnce();
    stop?.();
    setMockControls({ rolePreset: "manager" });
    expect(listener).toHaveBeenCalledOnce();
  });
});
// Unit tests of the mock session service: each runMock scenario, the toolbar's preset, workspace, release and end controls.
