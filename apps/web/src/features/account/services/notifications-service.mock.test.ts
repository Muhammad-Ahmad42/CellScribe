import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MOCK_SLOW_MS } from "@/lib/mock";
import { DEFAULT_CONTROLS, setMockControls } from "@/lib/mock/controls";

import { notificationsService } from "./notifications-service.mock";

const WS = "11111111-1111-4111-8111-111111111111";

describe("notificationsService (mock)", () => {
  beforeEach(() => setMockControls(DEFAULT_CONTROLS));
  afterEach(() => {
    setMockControls(DEFAULT_CONTROLS);
    vi.useRealTimers();
  });

  it("answers 2 in the default scenario", async () => {
    await expect(notificationsService.getUnreadCount(WS)).resolves.toEqual({
      count: 2,
    });
  });

  it("answers 0 in the empty scenario", async () => {
    setMockControls({ scenario: "empty" });
    await expect(notificationsService.getUnreadCount(WS)).resolves.toEqual({
      count: 0,
    });
  });

  it("picks the none variant", async () => {
    setMockControls({ variants: { account: "none" } });
    await expect(notificationsService.getUnreadCount(WS)).resolves.toEqual({
      count: 0,
    });
  });

  it("fails as unavailable in the error scenario", async () => {
    setMockControls({ scenario: "error" });
    await expect(notificationsService.getUnreadCount(WS)).rejects.toMatchObject(
      {
        kind: "unavailable",
      },
    );
  });

  it("fails as a permission error with no permission", async () => {
    setMockControls({ scenario: "no_permission" });
    await expect(notificationsService.getUnreadCount(WS)).rejects.toMatchObject(
      {
        kind: "permission",
      },
    );
  });

  it("still answers in the partial scenario, as only approvals fails", async () => {
    setMockControls({ scenario: "partial" });
    await expect(notificationsService.getUnreadCount(WS)).resolves.toEqual({
      count: 2,
    });
  });

  it("answers after a delay in the slow scenario", async () => {
    vi.useFakeTimers();
    setMockControls({ scenario: "slow" });
    const answer = notificationsService.getUnreadCount(WS);
    await vi.advanceTimersByTimeAsync(MOCK_SLOW_MS);
    await expect(answer).resolves.toEqual({ count: 2 });
  });

  it("signals a change of its own scenario only", () => {
    const listener = vi.fn();
    const stop = notificationsService.subscribe?.(listener);
    setMockControls({ overrides: { session: "error" } });
    expect(listener).not.toHaveBeenCalled();
    setMockControls({ overrides: { account: "error" } });
    expect(listener).toHaveBeenCalledTimes(1);
    stop?.();
  });
});
// Tests the mock notifications service under each scenario and its change signal.
