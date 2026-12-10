import { afterEach, describe, expect, it, vi } from "vitest";

import { isAppError } from "@/lib/errors/app-error";
import { errorCause } from "@/lib/errors/error-cause";
import { onPermissionDenied } from "@/lib/errors/failure-signals";
import {
  DEFAULT_CONTROLS,
  type Scenario,
  setMockControls,
} from "@/lib/mock/controls";
import { onMockControlsChanged } from "@/lib/mock/mock-changes";
import { problemFixtures } from "@/lib/mock/problem.fixtures";
import { MOCK_SLOW_MS, runMock } from "@/lib/mock/run-mock";

const fixture = { count: 3 };
const shapes = {
  empty: { count: 0 },
  partial: { count: 2 },
  stale: { count: 1 },
};

function answer(scenario: Scenario, withShapes = true) {
  setMockControls({ scenario });
  return runMock("approvals", () => ({ ...fixture }), withShapes ? shapes : {});
}

afterEach(() => {
  setMockControls(DEFAULT_CONTROLS);
  vi.useRealTimers();
});

describe("runMock, one case per scenario (06 §7)", () => {
  it("default produces the fixture", async () => {
    expect(await answer("default")).toEqual({ count: 3 });
  });

  it("empty, partial and stale use their shapes", async () => {
    expect(await answer("empty")).toEqual({ count: 0 });
    expect(await answer("partial")).toEqual({ count: 2 });
    expect(await answer("stale")).toEqual({ count: 1 });
  });

  it("partial and stale produce the fixture when no shape is given", async () => {
    expect(await answer("partial", false)).toEqual({ count: 3 });
    expect(await answer("stale", false)).toEqual({ count: 3 });
  });

  it("returns copies, so a caller cannot change a shape", async () => {
    const first = await answer("empty");
    first.count = 99;
    expect(await answer("empty")).toEqual({ count: 0 });
  });

  it("slow waits, then produces", async () => {
    vi.useFakeTimers();
    const pending = answer("slow");
    let settled = false;
    void pending.then(() => (settled = true));
    await vi.advanceTimersByTimeAsync(MOCK_SLOW_MS - 1);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(await pending).toEqual({ count: 3 });
  });

  it("error rejects with the unavailable problem fixture", async () => {
    const error: unknown = await answer("error").catch(
      (caught: unknown) => caught,
    );
    expect(isAppError(error)).toBe(true);
    expect(error).toEqual(problemFixtures.unavailable);
  });

  it("error takes the time-out or rate limit fixture its variant names", async () => {
    setMockControls({ variants: { approvals: "rateLimited" } });
    await expect(answer("error")).rejects.toMatchObject({
      kind: "rate_limited",
      retryAfter: 30,
    });
    setMockControls({ variants: { approvals: "timeout" } });
    const error = await answer("error").catch((caught: unknown) => caught);
    expect(isAppError(error) && errorCause(error)).toBe("timeout");
  });

  it("no_permission rejects with a 403 carrying required roles", async () => {
    await expect(answer("no_permission")).rejects.toMatchObject({
      kind: "permission",
      status: 403,
      requiredRoles: ["Reviewer", "Manager"],
    });
  });

  it("follows a per-source override over the scenario for all", async () => {
    setMockControls({ scenario: "default", overrides: { approvals: "empty" } });
    expect(await runMock("approvals", () => fixture, shapes)).toEqual({
      count: 0,
    });
    expect(await runMock("account", () => fixture, shapes)).toEqual({
      count: 3,
    });
  });
});

describe("onMockControlsChanged", () => {
  it("fires for a source only when its scenario or variant changes", () => {
    const listener = vi.fn();
    const stop = onMockControlsChanged(listener, "approvals");
    setMockControls({ rolePreset: "engineer" });
    setMockControls({ overrides: { account: "error" } });
    expect(listener).not.toHaveBeenCalled();
    setMockControls({ overrides: { approvals: "error" } });
    setMockControls({ variants: { approvals: "waitingCountMany" } });
    stop();
    setMockControls({ scenario: "slow" });
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("fires for any change without a source", () => {
    const listener = vi.fn();
    const stop = onMockControlsChanged(listener);
    setMockControls({ release: "v2" });
    setMockControls({ release: "v2" });
    stop();
    expect(listener).toHaveBeenCalledOnce();
  });
});

describe("problemFixtures (C1 §6)", () => {
  it("are AppErrors of the kinds the states need", () => {
    expect(Object.values(problemFixtures).every(isAppError)).toBe(true);
    expect(errorCause(problemFixtures.timeout)).toBe("timeout");
    expect(errorCause(problemFixtures.unavailable)).toBe("server");
    expect(problemFixtures.rateLimited.kind).toBe("rate_limited");
    expect(problemFixtures.forbidden.kind).toBe("permission");
  });
});

describe("mock failures signal as live ones do (06 §5, §6.2)", () => {
  it("asks for a /v1/me refresh on a mock 403, naming its source", async () => {
    const denied = vi.fn();
    const stop = onPermissionDenied(denied);
    await answer("no_permission").catch(() => undefined);
    await answer("error").catch(() => undefined);
    stop();
    expect(denied).toHaveBeenCalledOnce();
    expect(denied.mock.calls[0]?.[1]).toEqual({
      url: null,
      method: null,
      source: "approvals",
    });
  });
});
// Tests runMock under every scenario, the variant's problem fixture, overrides, the change signal and the problem fixtures.
