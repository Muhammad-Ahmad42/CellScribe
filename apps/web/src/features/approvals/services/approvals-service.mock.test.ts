import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MOCK_SLOW_MS } from "@/lib/mock";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { approvalsService } from "./approvals-service.mock";

const WS = NORTH.id;

describe("approvalsService (mock)", () => {
  beforeEach(() => setMockControls(DEFAULT_CONTROLS));
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.useRealTimers();
  });

  it("answers 3 in the default scenario", async () => {
    await expect(approvalsService.getWaitingCount(WS)).resolves.toEqual({
      count: 3,
    });
  });

  it("answers 0 in the empty scenario", async () => {
    setMockControls({ scenario: "empty" });
    await expect(approvalsService.getWaitingCount(WS)).resolves.toEqual({
      count: 0,
    });
  });

  it("picks the none and many variants", async () => {
    setMockControls({ variants: { approvals: "none" } });
    await expect(approvalsService.getWaitingCount(WS)).resolves.toEqual({
      count: 0,
    });
    setMockControls({ variants: { approvals: "many" } });
    await expect(approvalsService.getWaitingCount(WS)).resolves.toEqual({
      count: 120,
    });
  });

  it("fails as unavailable in the error scenario", async () => {
    setMockControls({ scenario: "error" });
    await expect(approvalsService.getWaitingCount(WS)).rejects.toMatchObject({
      kind: "unavailable",
    });
  });

  it("fails as a permission error with no permission", async () => {
    setMockControls({ scenario: "no_permission" });
    await expect(approvalsService.getWaitingCount(WS)).rejects.toMatchObject({
      kind: "permission",
    });
  });

  it("fails this count alone in the partial scenario", async () => {
    setMockControls({ scenario: "partial" });
    await expect(approvalsService.getWaitingCount(WS)).rejects.toMatchObject({
      kind: "unavailable",
    });
  });

  it("answers after a delay in the slow scenario", async () => {
    vi.useFakeTimers();
    setMockControls({ scenario: "slow" });
    const answer = approvalsService.getWaitingCount(WS);
    await vi.advanceTimersByTimeAsync(MOCK_SLOW_MS);
    await expect(answer).resolves.toEqual({ count: 3 });
  });

  it("signals a change of its own scenario only", () => {
    const listener = vi.fn();
    const stop = approvalsService.subscribe?.(listener);
    setMockControls({ overrides: { session: "error" } });
    expect(listener).not.toHaveBeenCalled();
    setMockControls({ overrides: { approvals: "error" } });
    expect(listener).toHaveBeenCalledTimes(1);
    stop?.();
  });
});
// Tests the mock approvals service under each scenario and its change signal.
